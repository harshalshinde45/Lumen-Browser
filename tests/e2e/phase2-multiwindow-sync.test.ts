import { describe, it, expect, afterAll } from 'vitest';
import { _electron as electron, type ElectronApplication } from 'playwright-core';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';
import type { LumenAPI } from '@shared/types';
import { waitUntil } from './helpers/waitUntil';

type LumenWindow = Window & { lumen: LumenAPI };

describe('Phase 2: Multi-Window Profile Live State Synchronization (Live E2E)', () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'lumen-phase2-sync-e2e-'));
  const mainEntry = resolve(process.cwd(), 'out/main/index.js');
  let app: ElectronApplication | null = null;

  afterAll(async () => {
    if (app) {
      await app.close().catch(() => {});
      app = null;
    }
    rmSync(dataDir, { recursive: true, force: true });
  });

  it('live-syncs bookmarks, workspaces, and theme changes across sibling windows without reload', async () => {
    app = await electron.launch({
      args: [mainEntry],
      env: {
        ...process.env,
        NODE_ENV: 'production',
        LUMEN_SESSION_DIR: dataDir,
        LUMEN_OFFLINE_ADBLOCK: '1',
      },
    });

    const win1 = await app.firstWindow();
    await win1.waitForLoadState('domcontentloaded');
    await win1.waitForTimeout(350);

    // Open a second window on the same profile
    const win2Promise = app.waitForEvent('window');
    await win1.evaluate(() => (window as unknown as LumenWindow).lumen.window.newWindow());
    const win2 = await win2Promise;
    await win2.waitForLoadState('domcontentloaded');
    await win2.waitForTimeout(350);

    // Verify win2 starts in dark theme
    expect(await win2.evaluate(() => document.documentElement.getAttribute('data-theme'))).toBe('dark');

    // Mutate bookmark, workspace, and theme from win1
    await win1.evaluate(async () => {
      const w = window as unknown as LumenWindow;
      await w.lumen.data.addBookmark({
        url: 'https://developer.mozilla.org',
        title: 'MDN Live Sync',
        folder: 'General',
      });
      await w.lumen.data.addWorkspace('Phase2SyncSpace');
      await w.lumen.data.updatePreferences({ themeMode: 'light', darkMode: false });
    });

    // Assert win2 updates theme and sidebar workspace LIVE without reloading!
    await waitUntil(
      () => win2.evaluate(() => document.documentElement.getAttribute('data-theme') === 'light'),
      8000
    );
    await waitUntil(
      () => win2.getByText('Phase2SyncSpace').first().isVisible().catch(() => false),
      8000
    );

    // Open Bookmarks panel in win2 and verify MDN Live Sync bookmark is already hydrated live
    await win2.locator('button[aria-label="Bookmarks"]').click();
    await waitUntil(
      () => win2.getByText('MDN Live Sync').first().isVisible().catch(() => false),
      8000
    );
    expect(await win2.getByText('MDN Live Sync').first().isVisible()).toBe(true);
  }, 60000);
});
