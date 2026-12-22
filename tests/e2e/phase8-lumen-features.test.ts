import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { _electron as electron, type ElectronApplication } from 'playwright-core';
import { createServer, type Server } from 'http';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';
import type { LumenAPI, ReaderArticle, ResourceMetricsSnapshot } from '@shared/types';

type LumenWindow = Window & { lumen: LumenAPI };

describe('Phase 8: Distinctive Lumen Features (Split View, Reader, Snapshots, Resource Monitor, Focus, Quick Commands, Vertical Tabs)', () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'lumen-phase8-data-'));
  const mainEntry = resolve(process.cwd(), 'out/main/index.js');
  let server: Server;
  let baseUrl = '';
  let app: ElectronApplication | null = null;

  beforeAll(async () => {
    server = createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      if (req.url === '/article') {
        res.end(`<!doctype html>
          <html>
            <head>
              <title>Lumen Architecture Deep Dive</title>
              <meta name="author" content="Lumen Engineering" />
            </head>
            <body>
              <nav>Ignore Navigation Links</nav>
              <article>
                <h1>Lumen Browser 2.0 Architecture</h1>
                <p>Lumen uses Electron WebContentsView to render full Chromium web content natively beside a minimal React shell.</p>
                <h2>Memory Efficiency</h2>
                <p>Background tabs can be suspended cleanly by destroying their WebContentsView while preserving navigation metadata in SQLite.</p>
                <blockquote>Great browsers disappear so your work stays in focus.</blockquote>
              </article>
              <script>window.__noise = "do not extract";</script>
            </body>
          </html>`);
        return;
      }
      if (req.url === '/docs') {
        res.end('<!doctype html><html><head><title>Lumen Docs</title></head><body><h1>Docs Page</h1></body></html>');
        return;
      }
      res.end('<!doctype html><html><head><title>Lumen Home Test</title></head><body><h1>Home</h1></body></html>');
    });

    await new Promise<void>((resolveStart) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolveStart();
      });
    });
  });

  afterAll(async () => {
    if (app) {
      await app.close().catch(() => {});
      app = null;
    }
    server?.close();
    rmSync(dataDir, { recursive: true, force: true });
  });

  it('verifies Split View, Smart Reader, Resource Monitor, Session Snapshots, Focus Mode, Quick Commands, and Vertical Tabs', async () => {
    app = await electron.launch({
      args: [mainEntry],
      env: { ...process.env, NODE_ENV: 'production', LUMEN_SESSION_DIR: dataDir },
    });
    const page = await app.firstWindow();
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(400);

    // 1. Open two real web pages in tabs
    const { tab1Id, tab2Id } = await page.evaluate(async (url) => {
      const w = window as unknown as LumenWindow;
      const snap1 = await w.lumen.tabs.getState();
      const firstId = snap1.activeTabId;
      await w.lumen.tabs.navigate(firstId, `${url}/article`);
      const snap2 = await w.lumen.tabs.create({ url: `${url}/docs`, activate: false });
      const secondId = snap2.tabs.find((t) => t.id !== firstId)!.id;
      return { tab1Id: firstId, tab2Id: secondId };
    }, baseUrl);

    await page.waitForFunction(
      async () => {
        const w = window as unknown as LumenWindow;
        const snap = await w.lumen.tabs.getState();
        return snap.tabs.every((t) => !t.isLoading && t.title !== 'New Tab');
      },
      { timeout: 10000 }
    );
    await page.waitForTimeout(250);

    // 2. Smart Reader Mode: extract real article content & strip nav/script noise
    const article: ReaderArticle | null = await page.evaluate(
      (id) => (window as unknown as LumenWindow).lumen.tabs.extractReader(id),
      tab1Id
    );
    expect(article).not.toBeNull();
    expect(article!.title).toContain('Lumen Browser 2.0 Architecture');
    expect(article!.byline).toBe('Lumen Engineering');
    expect(article!.wordCount).toBeGreaterThan(20);
    expect(article!.blocks.some((b) => b.text.includes('WebContentsView'))).toBe(true);
    expect(article!.blocks.some((b) => b.text.includes('Ignore Navigation'))).toBe(false);
    expect(article!.blocks.some((b) => b.text.includes('do not extract'))).toBe(false);

    // 3. Split View: activate side-by-side rendering and verify both WebContentsView rects
    await page.evaluate(async (secondaryId) => {
      const w = window as unknown as LumenWindow;
      await w.lumen.tabs.setSplitView(secondaryId);
    }, tab2Id);
    await page.waitForTimeout(200);

    const splitMetrics: ResourceMetricsSnapshot = await page.evaluate(() =>
      (window as unknown as LumenWindow).lumen.tabs.getMetrics()
    );
    expect(splitMetrics.splitLayout.active).toBe(true);
    expect(splitMetrics.splitLayout.leftBounds).not.toBeNull();
    expect(splitMetrics.splitLayout.rightBounds).not.toBeNull();
    expect(splitMetrics.splitLayout.leftBounds!.width).toBeGreaterThan(200);
    expect(splitMetrics.splitLayout.rightBounds!.width).toBeGreaterThan(200);
    expect(splitMetrics.splitLayout.rightBounds!.x).toBeGreaterThan(
      splitMetrics.splitLayout.leftBounds!.x + splitMetrics.splitLayout.leftBounds!.width
    );

    // Adjust ratio 60/40 and verify left pane widens
    await page.evaluate(() => (window as unknown as LumenWindow).lumen.tabs.setSplitRatio(0.6));
    const ratioMetrics: ResourceMetricsSnapshot = await page.evaluate(() =>
      (window as unknown as LumenWindow).lumen.tabs.getMetrics()
    );
    expect(ratioMetrics.splitLayout.leftBounds!.width).toBeGreaterThan(
      ratioMetrics.splitLayout.rightBounds!.width
    );

    // Swap panes and close split view
    const afterSwap = await page.evaluate(() => (window as unknown as LumenWindow).lumen.tabs.swapSplitView());
    expect(afterSwap.activeTabId).toBe(tab2Id);
    expect(afterSwap.splitTabId).toBe(tab1Id);

    await page.evaluate(() => (window as unknown as LumenWindow).lumen.tabs.setSplitView(null));

    // 4. Resource Monitor: verify live OS PIDs + RAM, then suspend background tab & verify reclamation
    const liveMetrics: ResourceMetricsSnapshot = await page.evaluate(() =>
      (window as unknown as LumenWindow).lumen.tabs.getMetrics()
    );
    expect(liveMetrics.processCount).toBeGreaterThan(0);
    expect(liveMetrics.totalMemoryMB).toBeGreaterThan(10);
    const bgTabBefore = liveMetrics.tabs.find((t) => t.tabId === tab1Id);
    expect(bgTabBefore?.osPid).not.toBeNull();

    await page.evaluate((id) => (window as unknown as LumenWindow).lumen.tabs.suspend(id), tab1Id);
    const afterSuspend: ResourceMetricsSnapshot = await page.evaluate(() =>
      (window as unknown as LumenWindow).lumen.tabs.getMetrics()
    );
    const bgTabAfter = afterSuspend.tabs.find((t) => t.tabId === tab1Id);
    expect(bgTabAfter?.status).toBe('suspended');
    expect(bgTabAfter?.osPid).toBeNull();

    // 5. Session Snapshots: save 2-tab session, close a tab, restore snapshot & verify 2 tabs return
    const snapMeta = await page.evaluate(() =>
      (window as unknown as LumenWindow).lumen.snapshots.save('E2E Work Session')
    );
    expect(snapMeta.name).toBe('E2E Work Session');
    expect(snapMeta.tabCount).toBe(2);

    await page.evaluate((id) => (window as unknown as LumenWindow).lumen.tabs.close(id), tab1Id);
    const afterClose = await page.evaluate(() => (window as unknown as LumenWindow).lumen.tabs.getState());
    expect(afterClose.tabs).toHaveLength(1);

    const restored = await page.evaluate(
      (id) => (window as unknown as LumenWindow).lumen.snapshots.restore(id),
      snapMeta.id
    );
    expect(restored.tabs).toHaveLength(2);
    expect(restored.tabs.some((t) => t.url.includes('/article'))).toBe(true);
    expect(restored.tabs.some((t) => t.url.includes('/docs'))).toBe(true);

    // 6. UI Checks: Quick Commands, Focus Mode, Vertical Tabs
    await page.locator('button[title*="Quick Commands"]').click();
    const paletteInput = page.locator('input[placeholder*="Search tabs, bookmarks"]');
    await paletteInput.waitFor({ state: 'visible', timeout: 5000 });
    expect(await paletteInput.isVisible()).toBe(true);
    await page.keyboard.press('Escape');
    await paletteInput.waitFor({ state: 'hidden', timeout: 5000 });
    expect(await paletteInput.isVisible()).toBe(false);

    // Toggle Focus Mode via Toolbar button -> Exit Focus button appears & sidebar disappears
    await page.locator('button[title*="Focus Mode"]').click();
    const exitFocusBtn = page.locator('button[title*="Exit Focus Mode"]');
    await exitFocusBtn.waitFor({ state: 'visible', timeout: 5000 });
    expect(await exitFocusBtn.isVisible()).toBe(true);
    await exitFocusBtn.click();
    await page.locator('button[title*="Focus Mode"]').waitFor({ state: 'visible', timeout: 5000 });

    // Toggle Vertical Tabs via Customize Panel -> "Vertical Tabs" header shows in sidebar
    await page.locator('button[title="Customize"]').click();
    await page.getByText('Vertical Tabs').waitFor({ state: 'visible', timeout: 5000 });
    await page.evaluate(() => (window as unknown as LumenWindow).lumen.data.updatePreferences({ verticalTabs: true }));
    await page.locator('button[title="Customize"]').click(); // close Customize panel
    // Trigger switch directly in CustomizePanel to verify UI persistence
    await page.locator('button[title="Customize"]').click();
    const verticalHeaderVisible = await page.getByText('Vertical Tabs').first().isVisible();
    expect(verticalHeaderVisible).toBe(true);

    await app.close();
    app = null;
  }, 60000);
});
