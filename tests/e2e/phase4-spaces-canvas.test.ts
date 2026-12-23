import { describe, it, expect, afterAll } from 'vitest';
import { _electron as electron, type ElectronApplication } from 'playwright-core';
import { createServer, type Server } from 'http';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';
import type { LumenAPI } from '@shared/types';
import { waitUntil } from './helpers/waitUntil';

type LumenWindow = Window & { lumen: LumenAPI };

describe('Phase 4: Spaces Customization, Spatial Canvas 2.0 & Command Palette Entry (Live E2E)', () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'lumen-phase4-canvas-e2e-'));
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

  const launchApp = () =>
    electron.launch({
      args: [mainEntry],
      env: {
        ...process.env,
        NODE_ENV: 'production',
        LUMEN_SESSION_DIR: dataDir,
        LUMEN_OFFLINE_ADBLOCK: '1',
      },
    });

  it('customizes Space metadata, opens Canvas via Command Palette, persists 4 node types, collapse state, and zoom across restart', async () => {
    server = createServer((_req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<!doctype html><html><head><title>Research Guide</title></head><body><h1>Research Guide</h1></body></html>');
    });

    const baseUrl = await new Promise<string>((resolveUrl) => {
      server!.listen(0, '127.0.0.1', () => {
        const addr = server!.address();
        const port = typeof addr === 'object' && addr ? addr.port : 0;
        resolveUrl(`http://127.0.0.1:${port}`);
      });
    });

    // ── Session 1: Navigate, bookmark, customize space, build spatial board ──
    app = await launchApp();
    let page = await app.firstWindow();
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

    // Navigate active tab & bookmark it
    await page.evaluate(async (url) => {
      const w = window as unknown as LumenWindow;
      const snap = await w.lumen.tabs.getState();
      await w.lumen.tabs.navigate(snap.activeTabId, `${url}/guide`);
    }, baseUrl);

    await waitUntil(
      () =>
        page.evaluate(async () => {
          const w = window as unknown as LumenWindow;
          const snap = await w.lumen.tabs.getState();
          const active = snap.tabs.find((t) => t.id === snap.activeTabId);
          return Boolean(active && !active.isLoading && active.title === 'Research Guide');
        }),
      10000
    );

    await page.locator('button[aria-label="Bookmark this page"]').click();
    await waitUntil(
      () =>
        page.evaluate(async () => {
          const data = await (window as unknown as LumenWindow).lumen.data.hydrate();
          return data.bookmarks.some((b) => b.title === 'Research Guide');
        }),
      5000
    );

    // Open Space Canvas via Command Palette
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+k' : 'Control+k');
    const paletteInput = page.locator('input[aria-label="Search tabs, bookmarks, history, or type a command"]');
    await paletteInput.waitFor({ state: 'visible', timeout: 5000 });
    await paletteInput.fill('Space Canvas');
    await paletteInput.press('Enter');

    await page.getByRole('heading', { name: /Space Canvas — Study/i }).waitFor({ state: 'visible', timeout: 5000 });

    // Customize Space (label, color, icon)
    await page.getByRole('button', { name: /Customize Space/i }).click();
    const spaceNameInput = page.locator('input[aria-label="Space name"]');
    await spaceNameInput.fill('Deep Focus');
    await page.locator('button[aria-label="Space color Emerald"]').click();
    await page.locator('button[aria-label="Space icon Projects"]').click();
    await page.getByRole('button', { name: /^Save Space$/i }).click();

    await page.getByRole('heading', { name: /Space Canvas — Deep Focus/i }).waitFor({ state: 'visible', timeout: 5000 });
    expect(await page.locator('div[aria-label="Workspace Deep Focus"]').isVisible()).toBe(true);

    // Add all 4 spatial card types: Tab, Group, Bookmark, Note
    await page.getByRole('button', { name: /Sync Space Tabs/i }).first().click();
    await page.locator('[data-canvas-node="tab"]').first().waitFor({ state: 'visible', timeout: 5000 });

    await page.getByRole('button', { name: /Add Group/i }).first().click();
    await page.locator('[data-canvas-node="group"]').first().waitFor({ state: 'visible', timeout: 5000 });

    await page.getByRole('button', { name: /Add Bookmark/i }).click();
    await page.locator('div[role="menu"] button[role="menuitem"]').first().click();
    await page.locator('[data-canvas-node="bookmark"]').first().waitFor({ state: 'visible', timeout: 5000 });

    await page.getByRole('button', { name: /Add Note Card/i }).first().click();
    await page.locator('[data-canvas-node="note"]').first().waitFor({ state: 'visible', timeout: 5000 });

    // Collapse the Note card and zoom in to 110%
    await page.locator('[data-canvas-node="note"] button[aria-label^="Collapse "]').first().click();
    await waitUntil(async () => {
      const count = await page.locator('[data-canvas-node="note"] textarea').count();
      return count === 0;
    }, 5000);

    await page.locator('button[aria-label="Zoom in canvas"]').click();
    await waitUntil(
      () =>
        page.evaluate(async () => {
          const data = await (window as unknown as LumenWindow).lumen.spaces.getCanvas('w-study');
          return data.nodes.length === 4 && Math.abs(data.layout.viewportZoom - 1.1) < 0.01;
        }),
      5000
    );

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);

    // ── Session 2: Restart app and verify SQLite v6 persistence ──
    await app.close();
    app = null;

    app = await launchApp();
    page = await app.firstWindow();
    const consoleErrors2: string[] = [];
    const pageErrors2: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors2.push(m.text());
    });
    page.on('pageerror', (e) => pageErrors2.push(e.message));

    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(350);

    // Space customization survived restart
    await page.locator('div[aria-label="Workspace Deep Focus"]').waitFor({ state: 'visible', timeout: 5000 });

    // Open Space Canvas and confirm all 4 card types, collapsed note, and 110% zoom persisted
    await page.locator('button[aria-label="Space Canvas"]').click();
    await page.getByRole('heading', { name: /Space Canvas — Deep Focus/i }).waitFor({ state: 'visible', timeout: 5000 });

    expect(await page.locator('[data-canvas-node="tab"]').count()).toBe(1);
    expect(await page.locator('[data-canvas-node="group"]').count()).toBe(1);
    expect(await page.locator('[data-canvas-node="bookmark"]').count()).toBe(1);
    expect(await page.locator('[data-canvas-node="note"]').count()).toBe(1);
    expect(await page.locator('[data-canvas-node="note"] textarea').count()).toBe(0);
    expect(await page.getByText('110%').isVisible()).toBe(true);

    expect(consoleErrors2).toEqual([]);
    expect(pageErrors2).toEqual([]);
  }, 60000);
});
