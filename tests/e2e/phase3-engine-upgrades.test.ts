import { describe, it, expect, afterAll } from 'vitest';
import { _electron as electron, type ElectronApplication } from 'playwright-core';
import { createServer, type Server } from 'http';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';
import type { LumenAPI } from '@shared/types';
import { waitUntil } from './helpers/waitUntil';

type LumenWindow = Window & { lumen: LumenAPI };

describe('Phase 3: Site Security Modal, Allowlist UI, Back-from-Panel & Bulk Tab Suspend (Live E2E)', () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'lumen-phase3-engine-e2e-'));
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

  it('opens Site Security modal, toggles per-site shield, clears site cookies, navigates Back from panel, and suspends background tabs in 1 click', async () => {
    server = createServer((req, res) => {
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Set-Cookie': 'lumen_site_info=1; Path=/',
      });
      res.end(`<!doctype html><html><head><title>Site Info ${req.url}</title></head><body><h1>Page ${req.url}</h1></body></html>`);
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

    // 1. Navigate to local test site that sets a real cookie
    await page.evaluate(async (url) => {
      const w = window as unknown as LumenWindow;
      const snap = await w.lumen.tabs.getState();
      await w.lumen.tabs.navigate(snap.activeTabId, `${url}/main`);
    }, baseUrl);

    await waitUntil(
      () =>
        page.evaluate(async () => {
          const w = window as unknown as LumenWindow;
          const snap = await w.lumen.tabs.getState();
          const active = snap.tabs.find((t) => t.id === snap.activeTabId);
          return Boolean(active && !active.isLoading && active.title === 'Site Info /main');
        }),
      10000
    );

    // 2. Click the interactive address bar security icon -> SiteInfoModal opens
    await page.locator('button[aria-label="Site information and security"]').click();
    const dialog = page.locator('div[role="dialog"][aria-label*="Site security information"]');
    await dialog.waitFor({ state: 'visible', timeout: 5000 });
    expect(await dialog.getByText('Not secure (HTTP)').isVisible()).toBe(true);
    await waitUntil(() => dialog.getByText(/1 cookie stored/i).isVisible().catch(() => false), 5000);

    // 3. Toggle per-site Lumen Shield OFF -> 127.0.0.1 added to allowlist
    await dialog.locator('button[role="switch"]').click();
    await waitUntil(
      () =>
        page.evaluate(async () => {
          const stats = await (window as unknown as LumenWindow).lumen.security.getPrivacyStats();
          return stats.allowlistedHosts.includes('127.0.0.1');
        }),
      5000
    );

    // 4. Clear site cookies right from SiteInfoModal
    await dialog.getByRole('button', { name: /Clear/i }).click();
    await waitUntil(() => dialog.getByText(/0 cookies stored/i).isVisible().catch(() => false), 5000);

    // 5. Open Privacy Dashboard from SiteInfoModal -> verify Allowlisted Sites shows 127.0.0.1 -> Re-enable Shield
    await dialog.getByRole('button', { name: /Open Privacy Dashboard/i }).click();
    await page.getByText('Allowlisted Sites (1)').waitFor({ state: 'visible', timeout: 5000 });
    await page.getByRole('button', { name: /Re-enable Shield/i }).click();
    await page.getByText('Allowlisted Sites (0)').waitFor({ state: 'visible', timeout: 5000 });

    // 6. Click Back while on internal panel (lumen://privacy) -> returns cleanly to active web page
    const backBtn = page.locator('button[aria-label="Back"]');
    expect(await backBtn.isDisabled()).toBe(false);
    await backBtn.click();
    await page.waitForTimeout(250);
    const addrVal = await page.locator('input[aria-label="Address and search bar"]').inputValue();
    expect(addrVal).toContain('/main');

    // 7. Create 2 live background tabs -> open Resource Monitor -> click Suspend Background (2)
    await page.evaluate(async (url) => {
      const w = window as unknown as LumenWindow;
      await w.lumen.tabs.create({ url: `${url}/bg-1`, activate: false });
      await w.lumen.tabs.create({ url: `${url}/bg-2`, activate: false });
    }, baseUrl);
    await page.waitForTimeout(450);

    await page.locator('button[aria-label="Resource Monitor"]').click();
    const suspendBtn = page.getByRole('button', { name: /Suspend Background \(2\)/i });
    await suspendBtn.waitFor({ state: 'visible', timeout: 5000 });
    await suspendBtn.click();

    await waitUntil(
      () =>
        page.evaluate(async () => {
          const snap = await (window as unknown as LumenWindow).lumen.tabs.getState();
          const suspended = snap.tabs.filter((t) => t.isSuspended);
          return suspended.length === 2;
        }),
      5000
    );

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  }, 60000);
});
