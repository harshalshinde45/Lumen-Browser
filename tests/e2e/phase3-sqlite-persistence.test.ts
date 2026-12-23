import { describe, it, expect, afterAll } from 'vitest';
import { _electron as electron, type ElectronApplication } from 'playwright-core';
import { existsSync, mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';
import type { HydratedBrowserData, LumenAPI } from '@shared/types';
import { waitUntil } from './helpers/waitUntil';

type LumenWindow = Window & { lumen: LumenAPI };

describe('Phase 3: SQLite Browser Data Persistence Across Restart (Live E2E)', () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'lumen-phase3-e2e-'));
  const mainEntry = resolve(process.cwd(), 'out/main/index.js');
  let app: ElectronApplication | null = null;

  const launch = async () => {
    const launched = await electron.launch({
      args: [mainEntry],
      env: { ...process.env, NODE_ENV: 'production', LUMEN_SESSION_DIR: dataDir },
    });
    const page = await launched.firstWindow();
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(350);
    return { app: launched, page };
  };

  afterAll(async () => {
    if (app) {
      await app.close().catch(() => {});
      app = null;
    }
    rmSync(dataDir, { recursive: true, force: true });
  });

  it('persists history, search history, bookmarks, folders, preferences, and workspaces in SQLite across restart', async () => {
    const first = await launch();
    app = first.app;
    const page = first.page;

    // Confirm real SQLite file exists on disk
    const dbFile = join(dataDir, 'profiles', 'default', 'lumen.db');
    expect(existsSync(dbFile)).toBe(true);

    // Mutate preferences, workspaces, folders, bookmarks, and perform a real navigation + search
    await page.evaluate(async () => {
      const w = window as unknown as LumenWindow;
      await w.lumen.data.updatePreferences({
        searchEngine: 'https://duckduckgo.com/?q=',
        searchEngineName: 'DuckDuckGo',
        accentColor: '#10B981',
      });
      await w.lumen.data.addWorkspace('Coding');
      await w.lumen.data.createFolder('Research');
      await w.lumen.data.addBookmark({
        url: 'https://example.com',
        title: 'Example Reference',
        folder: 'Research',
        isPinned: true,
      });
      // Attempt duplicate bookmark — must deduplicate
      await w.lumen.data.addBookmark({
        url: 'https://example.com',
        title: 'Duplicate Example',
        folder: 'General',
      });
      const snap = await w.lumen.tabs.getState();
      await w.lumen.tabs.navigate(snap.activeTabId, 'https://example.com');
    });

    // Wait for example.com navigation to complete and log to SQLite history
    await waitUntil(
      () =>
        page.evaluate(async () => {
          const w = window as unknown as LumenWindow;
          const hist = await w.lumen.data.listHistory({ query: 'example.com' });
          return hist.length >= 1;
        }),
      15000
    );

    // Also record a real web search query
    await page.evaluate(async () => {
      const w = window as unknown as LumenWindow;
      const snap = await w.lumen.tabs.create({ activate: true });
      await w.lumen.tabs.navigate(snap.activeTabId, 'sqlite wal mode', 'https://duckduckgo.com/?q=');
    });
    await page.waitForTimeout(400);

    // Close app completely and relaunch
    await app.close();
    app = null;

    const second = await launch();
    app = second.app;
    const page2 = second.page;

    const hydrated: HydratedBrowserData = await page2.evaluate(() =>
      (window as unknown as LumenWindow).lumen.data.hydrate()
    );

    expect(hydrated.preferences.searchEngineName).toBe('DuckDuckGo');
    expect(hydrated.preferences.accentColor).toBe('#10B981');
    expect(hydrated.workspaces.some((w) => w.label === 'Coding')).toBe(true);
    expect(hydrated.folders).toContain('Research');
    expect(hydrated.bookmarks.filter((b) => b.url === 'https://example.com')).toHaveLength(1);
    expect(hydrated.bookmarks[0].folder).toBe('Research');
    expect(hydrated.history.some((h) => h.url.includes('example.com'))).toBe(true);
    expect(hydrated.searchHistory.some((s) => s.query === 'sqlite wal mode')).toBe(true);

    await app.close();
    app = null;
  }, 60000);
});
