import { describe, it, expect, afterAll } from 'vitest';
import { _electron as electron, type ElectronApplication } from 'playwright-core';
import { createServer, type Server } from 'http';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';
import type { LumenAPI } from '@shared/types';
import { waitUntil } from './helpers/waitUntil';

type LumenWindow = Window & { lumen: LumenAPI };

describe('Aurora Design System: Bento Start Page, Contextual Side Panel & Responsive Layout (Live E2E)', () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'lumen-aurora-e2e-'));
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

  it('renders Aurora tokens, Bento Start Page with real data, interactive 5-tab Contextual Right Panel, and responsive toolbar across window sizes', async () => {
    server = createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<!doctype html><html><head><title>Aurora Article ${req.url}</title></head><body><article><h1>Aurora Design ${req.url}</h1><p>This is a live test page for Lumen Browser.</p></article></body></html>`);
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
    await page.waitForTimeout(200);

    // 1. Verify Aurora Dark tokens active on root
    const tokens = await page.evaluate(() => {
      const s = getComputedStyle(document.documentElement);
      return {
        theme: document.documentElement.getAttribute('data-theme'),
        bgApp: s.getPropertyValue('--bg-app').trim().toUpperCase(),
        accent: s.getPropertyValue('--accent').trim().toUpperCase(),
      };
    });
    expect(tokens.theme).toBe('dark');
    expect(tokens.bgApp).toBe('#090A0F');
    expect(tokens.accent).toBe('#9B72FF');

    // 2. Verify Bento Start Page sections render cleanly
    const bento = page.locator('section[aria-label="Lumen Bento Overview"]');
    await bento.waitFor({ state: 'visible', timeout: 5000 });
    expect(await bento.getByText('Jump Back In').isVisible()).toBe(true);
    expect(await bento.getByText('Space & Bookmarks').isVisible()).toBe(true);
    expect(await bento.getByText('Browsing Insights').isVisible()).toBe(true);
    expect(await bento.getByText('Workspace Deck').isVisible()).toBe(true);

    // 3. Navigate to a real page
    await page.evaluate(async (url) => {
      const w = window as unknown as LumenWindow;
      const snap = await w.lumen.tabs.getState();
      await w.lumen.tabs.navigate(snap.activeTabId, `${url}/aurora`);
    }, baseUrl);

    await waitUntil(
      () =>
        page.evaluate(async () => {
          const w = window as unknown as LumenWindow;
          const snap = await w.lumen.tabs.getState();
          const active = snap.tabs.find((t) => t.id === snap.activeTabId);
          return Boolean(active && !active.isLoading && active.title === 'Aurora Article /aurora');
        }),
      10000
    );

    // 4. Open Contextual Right Panel alongside live webpage & test all 5 tabs
    await page.locator('button[aria-label="Toggle Side Panel"]').click();
    const rightPanel = page.locator('aside[aria-label="Contextual Side Panel"]');
    await rightPanel.waitFor({ state: 'visible', timeout: 5000 });

    // 4a. Reading List tab: Save current page to Reading List -> persists in SQLite
    await rightPanel.getByRole('button', { name: /Save Page to Reading List/i }).click();
    await waitUntil(() => rightPanel.getByText('Reading List (1)').isVisible().catch(() => false), 5000);

    // 4b. Notes tab: Create a quick note side-by-side
    await rightPanel.locator('button[role="tab"][aria-label="Notes"]').click();
    await rightPanel.locator('input[aria-label="Side panel note title"]').fill('Aurora Spec');
    await rightPanel.locator('textarea[aria-label="Side panel note content"]').fill('Glass surfaces look crisp.');
    await rightPanel.getByRole('button', { name: /Save Note/i }).click();
    await waitUntil(() => rightPanel.locator('input[value="Aurora Spec"]').isVisible().catch(() => false), 5000);

    // 4c. Activity tab: Confirm live visited page appears in Recent History
    await rightPanel.locator('button[role="tab"][aria-label="Activity"]').click();
    await waitUntil(() => rightPanel.getByText('Aurora Article /aurora').isVisible().catch(() => false), 5000);

    // 4d. Workspace tab: Confirm active workspace tabs listed
    await rightPanel.locator('button[role="tab"][aria-label="Workspace"]').click();
    expect(await rightPanel.getByText(/Tabs in Study/i).isVisible()).toBe(true);

    // 4e. Page Tools tab: Zoom live page to 110%
    await rightPanel.locator('button[role="tab"][aria-label="Page Tools"]').click();
    await rightPanel.locator('button[aria-label="Zoom in page"]').click();
    await waitUntil(() => rightPanel.getByText('110%').isVisible().catch(() => false), 5000);

    // Close Contextual Panel
    await rightPanel.locator('button[aria-label="Close Contextual Side Panel"]').click();
    await rightPanel.waitFor({ state: 'hidden', timeout: 5000 });

    // 5. Open a blank tab from Sidebar & confirm Jump Back In + Quick Bookmarks updated with real data
    await page.locator('button[aria-label="Open a blank tab"]').click();
    await bento.waitFor({ state: 'visible', timeout: 5000 });
    await waitUntil(() => bento.getByText('Aurora Article /aurora').first().isVisible().catch(() => false), 5000);

    // 6. Test responsive address bar width across 1280x800, 1024x768, and 900x660
    for (const [w, h] of [
      [1280, 800],
      [1024, 768],
      [900, 660],
    ]) {
      await app.evaluate(({ BrowserWindow }, [width, height]) => {
        BrowserWindow.getAllWindows()[0].setSize(width, height);
      }, [w, h] as [number, number]);
      await page.waitForTimeout(150);
      const addrBox = await page.locator('input[aria-label="Address and search bar"]').boundingBox();
      expect(addrBox).not.toBeNull();
      expect(addrBox!.width).toBeGreaterThanOrEqual(220);
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  }, 60000);
});
