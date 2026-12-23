import { _electron as electron } from 'playwright-core';
import { createServer } from 'http';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';

/**
 * Reproducible Electron performance benchmark for Lumen Browser 2.0.
 * Measures:
 * - Cold startup & warm startup (launch -> first window DOM ready)
 * - New tab creation latency & tab switch latency
 * - Real OS memory (app.getAppMetrics workingSetSize) at 5, 10, 20, and 30 open tabs
 * - Real memory reclamation after suspending 29 inactive background tabs
 * - SQLite history search latency
 */
async function launchAndMeasureStartup(mainEntry, dataDir) {
  const t0 = performance.now();
  const app = await electron.launch({
    args: [mainEntry],
    env: {
      ...process.env,
      NODE_ENV: 'production',
      LUMEN_SESSION_DIR: dataDir,
      LUMEN_OFFLINE_ADBLOCK: '1',
    },
  });
  const page = await app.firstWindow();
  await page.waitForLoadState('domcontentloaded');
  const ms = Math.round(performance.now() - t0);
  return { app, page, ms };
}

async function runBenchmark() {
  const dataDir = mkdtempSync(join(tmpdir(), 'lumen-bench-'));
  const mainEntry = resolve(process.cwd(), 'out/main/index.js');

  const server = createServer((req, res) => {
    const id = req.url || '/';
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<!doctype html><html><head><title>Bench Page ${id}</title></head><body>
      <h1>Benchmark Page ${id}</h1>
      <p>${'Lumen Browser 2.0 performance measurement payload. '.repeat(40)}</p>
    </body></html>`);
  });

  const baseUrl = await new Promise((resolveStart) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolveStart(`http://127.0.0.1:${addr.port}`);
    });
  });

  // 1. Cold startup (fresh profile)
  const cold = await launchAndMeasureStartup(mainEntry, dataDir);
  const coldStartupMs = cold.ms;
  await cold.page.waitForTimeout(250);
  await cold.app.close();

  // 2. Warm startup (existing SQLite profile)
  const warm = await launchAndMeasureStartup(mainEntry, dataDir);
  const warmStartupMs = warm.ms;
  const { app, page } = warm;

  await page.waitForTimeout(300);
  const baselineMetrics = await page.evaluate(() => window.lumen.tabs.getMetrics());

  // Measure single navigation latency
  const tNav0 = performance.now();
  await page.evaluate(async (url) => {
    const snap = await window.lumen.tabs.getState();
    await window.lumen.tabs.navigate(snap.activeTabId, `${url}/tab-1`);
  }, baseUrl);
  await page.waitForTimeout(150);
  const navigationIpcMs = Math.round((performance.now() - tNav0) * 10) / 10;

  const milestones = [5, 10, 20, 30];
  const results = [];
  let currentTabs = 1;
  const tabCreationSamples = [];

  for (const target of milestones) {
    while (currentTabs < target) {
      currentTabs++;
      const tTab0 = performance.now();
      await page.evaluate(
        ({ url, n }) => window.lumen.tabs.create({ url: `${url}/tab-${n}`, activate: false }),
        { url: baseUrl, n: currentTabs }
      );
      tabCreationSamples.push(performance.now() - tTab0);
    }

    await page.waitForTimeout(700);
    const metrics = await page.evaluate(() => window.lumen.tabs.getMetrics());
    results.push({
      openTabs: target,
      totalMemoryMB: metrics.totalMemoryMB,
      processCount: metrics.processCount,
      activeWebTabs: metrics.tabs.filter((t) => !t.isSuspended && t.status !== 'internal').length,
      suspendedTabs: metrics.tabs.filter((t) => t.isSuspended).length,
    });
  }

  // Measure tab-switch latency across 10 switches
  const tabSwitchSamples = [];
  const snapAll = await page.evaluate(() => window.lumen.tabs.getState());
  for (let i = 0; i < Math.min(10, snapAll.tabs.length); i++) {
    const targetId = snapAll.tabs[i].id;
    const ts0 = performance.now();
    await page.evaluate((id) => window.lumen.tabs.select(id), targetId);
    tabSwitchSamples.push(performance.now() - ts0);
  }
  const avgTabSwitchMs =
    Math.round((tabSwitchSamples.reduce((a, b) => a + b, 0) / tabSwitchSamples.length) * 10) / 10;

  // Suspend all inactive tabs at 30 tabs and measure reclaimed memory
  const tSuspend0 = performance.now();
  await page.evaluate(async () => {
    const snap = await window.lumen.tabs.getState();
    for (const t of snap.tabs) {
      if (t.id !== snap.activeTabId) {
        await window.lumen.tabs.suspend(t.id);
      }
    }
  });
  const suspendMs = Math.round(performance.now() - tSuspend0);
  await page.waitForTimeout(600);
  const afterSuspendMetrics = await page.evaluate(() => window.lumen.tabs.getMetrics());

  const avgNewTabMs =
    Math.round((tabCreationSamples.reduce((a, b) => a + b, 0) / tabCreationSamples.length) * 10) / 10;

  // Measure SQLite history search performance
  const tSearch0 = performance.now();
  const histResult = await page.evaluate(() => window.lumen.data.listHistory({ query: 'tab-1', limit: 100 }));
  const historySearchMs = Math.round((performance.now() - tSearch0) * 10) / 10;

  await app.close();
  server.close();
  rmSync(dataDir, { recursive: true, force: true });

  const report = {
    platform: `${process.platform} (${process.arch})`,
    node: process.version,
    coldStartupMs,
    warmStartupMs,
    baselineMemoryMB: baselineMetrics.totalMemoryMB,
    navigationIpcMs,
    avgNewTabCreateMs: avgNewTabMs,
    avgTabSwitchMs,
    historySearchMs,
    historySearchMatches: histResult.length,
    tabScaling: results,
    afterSuspending29BackgroundTabs: {
      suspendDurationMs: suspendMs,
      totalMemoryMB: afterSuspendMetrics.totalMemoryMB,
      processCount: afterSuspendMetrics.processCount,
      suspendedTabs: afterSuspendMetrics.tabs.filter((t) => t.isSuspended).length,
      reclaimedMB: Math.max(0, (results[results.length - 1]?.totalMemoryMB || 0) - afterSuspendMetrics.totalMemoryMB),
    },
  };

  console.log(JSON.stringify(report, null, 2));
}

runBenchmark().catch((err) => {
  console.error(err);
  process.exit(1);
});
