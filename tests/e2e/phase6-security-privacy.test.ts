import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { _electron as electron, type ElectronApplication } from 'playwright-core';
import { createServer, type Server } from 'http';
import { mkdtempSync, readFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';
import type { CookieDomainSummary, LumenAPI, PrivacyStats } from '@shared/types';

type LumenWindow = Window & { lumen: LumenAPI };

describe('Phase 6: Real Tracker Blocking, Cookie Management & OS Keychain Encryption (Live E2E)', () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'lumen-phase6-e2e-'));
  const mainEntry = resolve(process.cwd(), 'out/main/index.js');
  let server: Server;
  let baseUrl = '';
  let trackerHits = 0;
  let app: ElectronApplication | null = null;

  beforeAll(async () => {
    server = createServer((req, res) => {
      if (req.url === '/tracker.js' || req.url === '/ads/banner.js') {
        trackerHits++;
        res.writeHead(200, { 'Content-Type': 'application/javascript' });
        res.end('window.__trackerLoaded = true;');
        return;
      }
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Set-Cookie': 'lumen_test_cookie=active; Path=/',
      });
      res.end(`
        <!doctype html>
        <html>
          <head>
            <title>Privacy Shield Test</title>
            <script src="/tracker.js"></script>
            <script src="/ads/banner.js"></script>
          </head>
          <body><h1>Privacy Test</h1></body>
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
  });

  it('blocks tracker & ad requests when enabled, allows when disabled, manages cookies, and encrypts passwords via OS keychain', async () => {
    app = await electron.launch({
      args: [mainEntry],
      env: { ...process.env, NODE_ENV: 'production', LUMEN_SESSION_DIR: dataDir },
    });
    const page = await app.firstWindow();
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(350);

    // 1. Navigate with tracker blocking ENABLED (default)
    trackerHits = 0;
    await page.evaluate(async (url) => {
      const w = window as unknown as LumenWindow;
      const snap = await w.lumen.tabs.getState();
      await w.lumen.tabs.navigate(snap.activeTabId, url);
    }, baseUrl);

    await page.waitForFunction(
      async () => {
        const w = window as unknown as LumenWindow;
        const stats: PrivacyStats = await w.lumen.security.getPrivacyStats();
        return stats.totalBlocked >= 2;
      },
      { timeout: 10000 }
    );

    expect(trackerHits).toBe(0); // Neither /tracker.js nor /ads/banner.js ever reached the server!

    // 2. Disable tracker blocking → reload → server MUST now receive both tracker requests
    await page.evaluate(async () => {
      const w = window as unknown as LumenWindow;
      await w.lumen.security.setTrackerBlocking(false);
      await w.lumen.tabs.reload();
    });
    await page.waitForTimeout(800);
    expect(trackerHits).toBeGreaterThanOrEqual(2);

    // 3. Verify cookie management sees and deletes the 127.0.0.1 cookie
    const cookiesBefore: CookieDomainSummary[] = await page.evaluate(() =>
      (window as unknown as LumenWindow).lumen.security.listCookieDomains()
    );
    expect(cookiesBefore.some((c) => c.domain === '127.0.0.1')).toBe(true);

    const cookiesAfter: CookieDomainSummary[] = await page.evaluate(() =>
      (window as unknown as LumenWindow).lumen.security.clearDomainCookies('127.0.0.1')
    );
    expect(cookiesAfter.some((c) => c.domain === '127.0.0.1')).toBe(false);

    // 4. Verify OS Keychain encrypted password storage (never plaintext on disk!)
    const credTest = await page.evaluate(async () => {
      const w = window as unknown as LumenWindow;
      const listed = await w.lumen.security.listCredentials();
      if (!listed.available) return { available: false, revealed: null };
      const saved = await w.lumen.security.saveCredential({
        origin: 'https://example.com',
        siteName: 'Example Vault',
        username: 'alice@example.com',
        password: 'super-secret-lumen-password-999!',
      });
      const revealed = await w.lumen.security.revealCredential(saved.id);
      return { available: true, revealed, id: saved.id };
    });

    if (credTest.available) {
      expect(credTest.revealed).toBe('super-secret-lumen-password-999!');
      // Inspect raw SQLite file bytes on disk to prove plaintext is NOT stored
      const dbBytes = readFileSync(join(dataDir, 'profiles', 'default', 'lumen.db')).toString('utf-8');
      expect(dbBytes).not.toContain('super-secret-lumen-password-999!');
    }

    await app.close();
    app = null;
  }, 60000);
});
