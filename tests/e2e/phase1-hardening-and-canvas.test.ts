import { describe, it, expect, afterAll } from 'vitest';
import { _electron as electron, type ElectronApplication } from 'playwright-core';
import { createServer, type Server } from 'http';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';
import type { LumenAPI } from '@shared/types';
import { waitUntil } from './helpers/waitUntil';

type LumenWindow = Window & { lumen: LumenAPI };

describe('Phase 1 Hardening, Multi-Window Session Singleton & Spatial Canvas (Live E2E)', () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'lumen-phase1-hardening-e2e-'));
  const mainEntry = resolve(process.cwd(), 'out/main/index.js');
  let app: ElectronApplication | null = null;
  let server: Server | null = null;

  afterAll(async () => {
    if (app) {
      await app.close().catch(() => {});
      app = null;
    }
    if (server) {
      server.close();
      server = null;
    }
    rmSync(dataDir, { recursive: true, force: true });
  });

  it('preserves AdBlocker across multi-window close, isolates partitions, routes lumen:// URLs, persists SQLite v6 canvas, and keeps address bar >= 280px', async () => {
    server = createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      if (req.url === '/tracker-test') {
        res.end(
          '<!doctype html><html><head><title>Tracker Test Page</title></head><body><h1>Tracker Test</h1><script src="/ads/banner.js"></script><img src="/tracking-pixel.gif" /></body></html>'
        );
        return;
      }
      res.end('<!doctype html><html><head><title>OK</title></head><body>OK</body></html>');
    });

    const baseUrl = await new Promise<string>((resolveUrl) => {
      server!.listen(0, '127.0.0.1', () => {
        const addr = server!.address();
        const port = typeof addr === 'object' && addr ? addr.port : 0;
        resolveUrl(`http://127.0.0.1:${port}`);
      });
    });

    app = await electron.launch({
      args: [mainEntry],
      env: {
        ...process.env,
        NODE_ENV: 'production',
        LUMEN_SESSION_DIR: dataDir,
        LUMEN_OFFLINE_ADBLOCK: '1',
      },
    });

    const page = await app.firstWindow();
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text());
    });
    page.on('pageerror', (e) => pageErrors.push(e.message));

    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(350);
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(1440, 900));
    await page.waitForTimeout(250);

    // 1. Partition isolation: fresh LUMEN_SESSION_DIR has zero leaked host cookies
    const cookies = await page.evaluate(() => (window as unknown as LumenWindow).lumen.security.listCookieDomains());
    expect(cookies).toHaveLength(0);

    // 2. Dead Voice Search button removed
    expect(await page.locator('button[aria-label="Voice search"]').count()).toBe(0);

    // 3. Multi-window session singleton: open window 2 -> close window 2 -> AdBlocker still blocks on window 1
    const primaryId = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].id);
    await page.evaluate(() => (window as unknown as LumenWindow).lumen.window.newWindow());
    await page.waitForTimeout(500);
    expect(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length)).toBe(2);

    await app.evaluate(({ BrowserWindow }, keepId) => {
      for (const w of BrowserWindow.getAllWindows()) {
        if (w.id !== keepId) w.close();
      }
    }, primaryId);
    await page.waitForTimeout(400);
    expect(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length)).toBe(1);

    await page.evaluate(async (url) => {
      const w = window as unknown as LumenWindow;
      const snap = await w.lumen.tabs.getState();
      await w.lumen.tabs.navigate(snap.activeTabId, `${url}/tracker-test`);
    }, baseUrl);

    await waitUntil(
      () =>
        page.evaluate(async () => {
          const w = window as unknown as LumenWindow;
          const stats = await w.lumen.security.getPrivacyStats();
          return stats.totalBlocked >= 2;
        }),
      10000
    );

    // 4. Live history title updated from page-title-updated without reload
    await waitUntil(
      () =>
        page.evaluate(async () => {
          const w = window as unknown as LumenWindow;
          const list = await w.lumen.data.listHistory({ query: 'Tracker Test Page' });
          return list.length >= 1;
        }),
      10000
    );

    // 5. lumen://settings & lumen://canvas routing + clean omnibox dropdown dismissal
    const addr = page.locator('input[aria-label="Address and search bar"]');
    await addr.click();
    await addr.fill('lumen://settings');
    await addr.press('Enter');
    await page.waitForTimeout(250);
    expect(await page.locator('h1').first().textContent()).toContain('Settings');
    expect(await addr.inputValue()).toBe('lumen://settings');

    await addr.click();
    await addr.fill('lumen://canvas');
    await addr.press('Enter');
    await page.waitForTimeout(250);
    expect(await page.locator('h1').first().textContent()).toContain('Space Canvas');
    expect(await addr.inputValue()).toBe('lumen://canvas');

    // 6. Spatial Canvas SQLite v6 sync + note persistence across reload
    await page.getByRole('button', { name: /Sync Space Tabs/i }).first().click();
    await page.waitForTimeout(200);
    await page.getByRole('button', { name: /Add Note Card/i }).first().click();
    await page.waitForTimeout(200);

    const canvasBefore = await page.evaluate(() => (window as unknown as LumenWindow).lumen.spaces.getCanvas('w-study'));
    expect(canvasBefore.nodes.length).toBeGreaterThanOrEqual(2);

    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(350);
    const canvasAfter = await page.evaluate(() => (window as unknown as LumenWindow).lumen.spaces.getCanvas('w-study'));
    expect(canvasAfter.nodes.length).toBe(canvasBefore.nodes.length);

    // 7. Responsive address bar >= 280px across 1440..900px without horizontal overflow
    for (const [w, h] of [
      [1440, 900],
      [1280, 800],
      [1024, 768],
      [900, 660],
    ]) {
      await app.evaluate(({ BrowserWindow }, sz) => BrowserWindow.getAllWindows()[0].setSize(sz[0], sz[1]), [w, h]);
      await page.waitForTimeout(200);
      const metrics = await page.evaluate(() => {
        const inp = document.querySelector('input[aria-label="Address and search bar"]');
        return {
          addrW: inp ? Math.round(inp.getBoundingClientRect().width) : 0,
          horizOverflow: document.documentElement.scrollWidth > window.innerWidth,
        };
      });
      expect(metrics.addrW).toBeGreaterThanOrEqual(280);
      expect(metrics.horizOverflow).toBe(false);
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  }, 60000);
});
