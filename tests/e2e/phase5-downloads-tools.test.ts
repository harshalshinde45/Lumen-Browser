import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { _electron as electron, type ElectronApplication } from 'playwright-core';
import { createServer, type Server } from 'http';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';
import type { DownloadRecord, FindResultEvent, LumenAPI, TabsSnapshot } from '@shared/types';
import { waitUntil } from './helpers/waitUntil';

type LumenWindow = Window & { lumen: LumenAPI };

describe('Phase 5: Real Downloads Manager & Browser Tools (Live E2E)', () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'lumen-phase5-data-'));
  const downloadDir = mkdtempSync(join(tmpdir(), 'lumen-phase5-dl-'));
  const mainEntry = resolve(process.cwd(), 'out/main/index.js');
  let server: Server;
  let baseUrl = '';
  let app: ElectronApplication | null = null;

  beforeAll(async () => {
    server = createServer((req, res) => {
      if (req.url === '/download') {
        res.writeHead(200, {
          'Content-Type': 'text/plain',
          'Content-Disposition': 'attachment; filename="lumen-test-file.txt"',
        });
        res.end('Hello from Lumen Browser 2.0 real download engine!');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`
        <!doctype html>
        <html>
          <head><title>Lumen Tools Test Page</title></head>
          <body>
            <h1>Lumen Chromium Test</h1>
            <p>Second occurrence of Lumen Chromium Test</p>
            <p>Third occurrence of Lumen Chromium Test</p>
            <a id="dl-link" href="/download">Download File</a>
          </body>
        </html>
      `);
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
    rmSync(downloadDir, { recursive: true, force: true });
  });

  it('intercepts real downloads to disk, finds text in page, zooms, and opens view-source', async () => {
    app = await electron.launch({
      args: [mainEntry],
      env: {
        ...process.env,
        NODE_ENV: 'production',
        LUMEN_SESSION_DIR: dataDir,
        LUMEN_DOWNLOAD_DIR: downloadDir,
      },
    });
    const page = await app.firstWindow();
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(350);

    // 1. Navigate to our local test page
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
        return active && active.title === 'Lumen Tools Test Page' && !active.isLoading;
      },
      { timeout: 10000 }
    );
    await page.waitForTimeout(300);

    // 2. Test Find in Page (must find all 3 matches of "Lumen Chromium Test")
    const findResult: FindResultEvent = await page.evaluate(
      () =>
        new Promise<FindResultEvent>((resolveFind, rejectFind) => {
          const w = window as unknown as LumenWindow;
          const timer = setTimeout(() => rejectFind(new Error('Find in page timed out')), 5000);
          const unsub = w.lumen.tabs.onFindResult((res) => {
            if (res.finalUpdate) {
              clearTimeout(timer);
              unsub();
              resolveFind(res);
            }
          });
          void w.lumen.tabs.findInPage('Lumen Chromium Test', { forward: true, findNext: false });
        })
    );
    expect(findResult.matches).toBe(3);

    // 3. Test Page Zoom (set to 1.5 → 150% pill visible)
    const zoomedSnap: TabsSnapshot = await page.evaluate(async () => {
      const w = window as unknown as LumenWindow;
      return w.lumen.tabs.setZoom(1.5);
    });
    const zoomedTab = zoomedSnap.tabs.find((t) => t.id === zoomedSnap.activeTabId)!;
    expect(zoomedTab.zoomFactor).toBe(1.5);
    await page.locator('button:has-text("150%")').waitFor({ state: 'visible', timeout: 3000 });

    // 4. Test real file download interception via will-download
    await page.evaluate(async (dlUrl) => {
      const w = window as unknown as LumenWindow;
      const snap = await w.lumen.tabs.getState();
      await w.lumen.tabs.navigate(snap.activeTabId, dlUrl);
    }, `${baseUrl}/download`);

    await waitUntil(
      () =>
        page.evaluate(async () => {
          const w = window as unknown as LumenWindow;
          const list: DownloadRecord[] = await w.lumen.downloads.list();
          return list.some((d) => d.filename === 'lumen-test-file.txt' && d.status === 'completed');
        }),
      10000
    );

    const savedFile = join(downloadDir, 'lumen-test-file.txt');
    expect(existsSync(savedFile)).toBe(true);
    expect(readFileSync(savedFile, 'utf-8')).toBe('Hello from Lumen Browser 2.0 real download engine!');

    // 5. Test View Page Source opens a view-source: tab
    const sourceSnap: TabsSnapshot = await page.evaluate(async () => {
      const w = window as unknown as LumenWindow;
      return w.lumen.tabs.viewSource();
    });
    const sourceTab = sourceSnap.tabs.find((t) => t.id === sourceSnap.activeTabId)!;
    expect(sourceTab.url.startsWith('view-source:')).toBe(true);

    await app.close();
    app = null;
  }, 60000);
});
