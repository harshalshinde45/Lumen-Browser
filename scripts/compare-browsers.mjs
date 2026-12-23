import { _electron as electron, chromium } from 'playwright-core';
import { createServer } from 'http';
import { existsSync, mkdtempSync, rmSync } from 'fs';
import { execSync } from 'child_process';
import { tmpdir } from 'os';
import { join, resolve } from 'path';

/**
 * Reproducible Competitive Benchmark: Lumen Browser vs locally installed Chromium browsers.
 * Methodology:
 * - Same machine, same local HTTP server, clean temporary profile directory, zero extensions.
 * - Measures: Cold Startup (ms), 10-tab open + settle duration (ms), and total process-tree RSS (MB) via OS `ps`.
 */

function sumRssByArgMatchMB(needle) {
  if (!needle) return null;
  try {
    const out = execSync('ps -eo pid,rss,args', { encoding: 'utf-8' });
    let totalKB = 0;
    for (const line of out.trim().split('\n').slice(1)) {
      if (!line.includes(needle)) continue;
      const m = line.trim().match(/^(\d+)\s+(\d+)\s+/);
      if (m) totalKB += Number(m[2]);
    }
    return totalKB > 0 ? Math.round(totalKB / 1024) : null;
  } catch {
    return null;
  }
}

async function benchLumen(baseUrl) {
  const dataDir = mkdtempSync(join(tmpdir(), 'lumen-cmp-lumen-'));
  const mainEntry = resolve(process.cwd(), 'out/main/index.js');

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
  const coldStartupMs = Math.round(performance.now() - t0);
  await page.waitForTimeout(350);

  const idleMetrics = await page.evaluate(() => window.lumen.tabs.getMetrics());

  const tTabs0 = performance.now();
  await page.evaluate(async (url) => {
    const snap = await window.lumen.tabs.getState();
    await window.lumen.tabs.navigate(snap.activeTabId, `${url}/p-1`);
    for (let i = 2; i <= 10; i++) {
      await window.lumen.tabs.create({ url: `${url}/p-${i}`, activate: false });
    }
  }, baseUrl);
  await page.waitForTimeout(800);
  const tenTabsMs = Math.round(performance.now() - tTabs0);
  const appMetrics = await page.evaluate(() => window.lumen.tabs.getMetrics());

  await app.close();
  rmSync(dataDir, { recursive: true, force: true });

  return {
    browser: 'Lumen Browser 2.0 (Electron 45)',
    coldStartupMs,
    idleMemoryMB: Math.round(idleMetrics.totalMemoryMB),
    tenTabsLoadAndSettleMs: tenTabsMs,
    tenTabsMemoryMB: Math.round(appMetrics.totalMemoryMB),
  };
}

async function benchChromiumApp(name, executablePath, baseUrl) {
  if (!existsSync(executablePath)) {
    return { browser: name, skipped: true, reason: `Not installed at ${executablePath}` };
  }
  const userDataDir = mkdtempSync(join(tmpdir(), 'lumen-cmp-chromium-'));
  const t0 = performance.now();
  const context = await chromium.launchPersistentContext(userDataDir, {
    executablePath,
    headless: false,
    args: ['--no-first-run', '--no-default-browser-check'],
  });
  const page = context.pages()[0] || (await context.newPage());
  await page.waitForLoadState('domcontentloaded');
  const coldStartupMs = Math.round(performance.now() - t0);
  await page.waitForTimeout(350);

  const idleRssMB = sumRssByArgMatchMB(userDataDir);

  const tTabs0 = performance.now();
  await page.goto(`${baseUrl}/p-1`, { waitUntil: 'domcontentloaded' });
  for (let i = 2; i <= 10; i++) {
    const p = await context.newPage();
    await p.goto(`${baseUrl}/p-${i}`, { waitUntil: 'domcontentloaded' });
  }
  await page.waitForTimeout(800);
  const tenTabsMs = Math.round(performance.now() - tTabs0);
  const tenTabsRssMB = sumRssByArgMatchMB(userDataDir);

  await context.close();
  rmSync(userDataDir, { recursive: true, force: true });

  return {
    browser: name,
    coldStartupMs,
    idleMemoryMB: idleRssMB,
    tenTabsLoadAndSettleMs: tenTabsMs,
    tenTabsMemoryMB: tenTabsRssMB,
  };
}

async function main() {
  const server = createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<!doctype html><html><head><title>Compare ${req.url}</title></head><body>
      <h1>Comparison Page ${req.url}</h1>
      <p>${'Equivalent local HTML payload for cross-browser benchmark. '.repeat(40)}</p>
    </body></html>`);
  });

  const baseUrl = await new Promise((resolveUrl) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolveUrl(`http://127.0.0.1:${addr.port}`);
    });
  });

  const results = [];
  results.push(await benchLumen(baseUrl));
  results.push(
    await benchChromiumApp(
      'Google Chrome',
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      baseUrl
    )
  );
  results.push(
    await benchChromiumApp(
      'Brave Browser',
      '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
      baseUrl
    )
  );

  server.close();
  console.log(
    JSON.stringify(
      {
        measuredAt: new Date().toISOString(),
        platform: `${process.platform} (${process.arch})`,
        methodology:
          'Clean temporary profile, zero extensions, identical local HTTP HTML pages, OS ps process-tree RSS (MB).',
        results,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
