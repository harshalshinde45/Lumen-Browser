import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { _electron as electron, type ElectronApplication } from 'playwright-core';
import { createServer, type Server } from 'http';
import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';
import type { InstalledExtension, LumenAPI } from '@shared/types';

type LumenWindow = Window & { lumen: LumenAPI };

describe('Phase 7: Real Chromium Extension Loading, Content Script Execution & Lifecycle (Live E2E)', () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'lumen-phase7-data-'));
  const extDir = mkdtempSync(join(tmpdir(), 'lumen-phase7-ext-'));
  const mainEntry = resolve(process.cwd(), 'out/main/index.js');
  let server: Server;
  let baseUrl = '';
  let app: ElectronApplication | null = null;

  beforeAll(async () => {
    // Create a genuine unpacked MV3 Chromium extension
    writeFileSync(
      join(extDir, 'manifest.json'),
      JSON.stringify(
        {
          manifest_version: 3,
          name: 'Lumen Test Title Extension',
          version: '1.0.0',
          description: 'Verifies real Chromium content script injection in Lumen 2.0',
          permissions: ['storage'],
          content_scripts: [
            {
              matches: ['http://127.0.0.1/*'],
              js: ['content.js'],
              run_at: 'document_end',
            },
          ],
        },
        null,
        2
      ),
      'utf-8'
    );
    writeFileSync(
      join(extDir, 'content.js'),
      'document.title = "Extension Injected OK";\n',
      'utf-8'
    );

    server = createServer((_req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<!doctype html><html><head><title>Original Page Title</title></head><body><h1>Hello</h1></body></html>');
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
    rmSync(extDir, { recursive: true, force: true });
  });

  it('installs a real unpacked MV3 extension, executes its content script, disables it, and removes it', async () => {
    app = await electron.launch({
      args: [mainEntry],
      env: { ...process.env, NODE_ENV: 'production', LUMEN_SESSION_DIR: dataDir },
    });
    const page = await app.firstWindow();
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(350);

    // 1. Install real unpacked MV3 extension
    const installRes = await page.evaluate(
      (dir) => (window as unknown as LumenWindow).lumen.extensions.installFromPath(dir),
      extDir
    );
    expect(installRes.installed).toBe(true);
    expect(installRes.extension?.name).toBe('Lumen Test Title Extension');
    expect(installRes.extension?.isLoaded).toBe(true);
    expect(installRes.extension?.permissions).toContain('storage');

    // 2. Navigate to local test page → extension content.js MUST rewrite document.title!
    await page.evaluate(async (url) => {
      const w = window as unknown as LumenWindow;
      const snap = await w.lumen.tabs.getState();
      await w.lumen.tabs.navigate(snap.activeTabId, url);
    }, baseUrl);

    await page.waitForFunction(
      async () => {
        const w = window as unknown as LumenWindow;
        const snap = await w.lumen.tabs.getState();
        const active = snap.tabs.find((t) => t.id === snap.activeTabId);
        return active && active.title === 'Extension Injected OK';
      },
      { timeout: 10000 }
    );

    // 3. Disable extension → verify isLoaded becomes false
    const extId = installRes.extension!.id;
    const afterDisable: InstalledExtension[] = await page.evaluate(
      (id) => (window as unknown as LumenWindow).lumen.extensions.toggle(id),
      extId
    );
    expect(afterDisable[0].enabled).toBe(false);
    expect(afterDisable[0].isLoaded).toBe(false);

    // 4. Remove extension → verify list is empty
    const afterRemove: InstalledExtension[] = await page.evaluate(
      (id) => (window as unknown as LumenWindow).lumen.extensions.remove(id),
      extId
    );
    expect(afterRemove).toHaveLength(0);

    await app.close();
    app = null;
  }, 60000);
});
