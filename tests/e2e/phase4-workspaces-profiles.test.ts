import { describe, it, expect, afterAll } from 'vitest';
import { _electron as electron, type ElectronApplication } from 'playwright-core';
import { existsSync, mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';
import type { HydratedBrowserData, LumenAPI, TabsSnapshot, WindowState } from '@shared/types';

type LumenWindow = Window & { lumen: LumenAPI };

describe('Phase 4: Workspace-Scoped Tabs, Isolated Profiles & Private Windows (Live E2E)', () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'lumen-phase4-e2e-'));
  const mainEntry = resolve(process.cwd(), 'out/main/index.js');
  let app: ElectronApplication | null = null;

  afterAll(async () => {
    if (app) {
      await app.close().catch(() => {});
      app = null;
    }
    rmSync(dataDir, { recursive: true, force: true });
  });

  it('isolates tabs per workspace, isolates SQLite data & partitions per profile, and keeps Private Window history off disk', async () => {
    app = await electron.launch({
      args: [mainEntry],
      env: { ...process.env, NODE_ENV: 'production', LUMEN_SESSION_DIR: dataDir },
    });
    const page = await app.firstWindow();
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(350);

    // 1. Workspace tab isolation
    const wsResult = await page.evaluate(async () => {
      const w = window as unknown as LumenWindow;
      await w.lumen.tabs.create({ url: 'https://example.com', title: 'Study Tab', workspaceId: 'w-study', activate: true });
      const workSnap: TabsSnapshot = await w.lumen.tabs.setWorkspace('w-work');
      const workTabs = workSnap.tabs.filter((t) => t.workspaceId === 'w-work');
      const studyTabs = workSnap.tabs.filter((t) => t.workspaceId === 'w-study');
      return {
        activeWorkspaceId: workSnap.activeWorkspaceId,
        workTabCount: workTabs.length,
        studyHasExample: studyTabs.some((t) => t.url.includes('example.com')),
        workHasExample: workTabs.some((t) => t.url.includes('example.com')),
      };
    });
    expect(wsResult.activeWorkspaceId).toBe('w-work');
    expect(wsResult.workTabCount).toBeGreaterThanOrEqual(1);
    expect(wsResult.studyHasExample).toBe(true);
    expect(wsResult.workHasExample).toBe(false);

    // 2. Profile isolation: save Personal bookmark & preference, then switch to Work profile
    await page.evaluate(async () => {
      const w = window as unknown as LumenWindow;
      await w.lumen.data.addBookmark({ url: 'https://personal-secret.example.com', title: 'Personal Secret' });
      await w.lumen.data.updatePreferences({ accentColor: '#F43F5E' });
    });

    const workProfileRes = await page.evaluate(async () => {
      const w = window as unknown as LumenWindow;
      const switched = await w.lumen.profiles.switch('work');
      const workData: HydratedBrowserData = await w.lumen.data.hydrate();
      return { switched, workData };
    });

    expect(workProfileRes.switched.profile.id).toBe('work');
    expect(workProfileRes.switched.profile.partition).toBe('persist:lumen-profile-work');
    expect(workProfileRes.workData.bookmarks).toHaveLength(0);
    expect(workProfileRes.workData.preferences.accentColor).toBeUndefined();
    expect(existsSync(join(dataDir, 'profiles', 'default', 'lumen.db'))).toBe(true);
    expect(existsSync(join(dataDir, 'profiles', 'work', 'lumen.db'))).toBe(true);

    // Switch back to Personal ('default') → Personal bookmark & preference are intact
    const backToPersonal: HydratedBrowserData = await page.evaluate(async () => {
      const w = window as unknown as LumenWindow;
      await w.lumen.profiles.switch('default');
      return w.lumen.data.hydrate();
    });
    expect(backToPersonal.bookmarks.some((b) => b.url === 'https://personal-secret.example.com')).toBe(true);
    expect(backToPersonal.preferences.accentColor).toBe('#F43F5E');

    // 3. Private Browsing Window
    const privatePagePromise = app.waitForEvent('window');
    await page.evaluate(() => (window as unknown as LumenWindow).lumen.profiles.openPrivateWindow());
    const privatePage = await privatePagePromise;
    await privatePage.waitForLoadState('domcontentloaded');
    await privatePage.waitForTimeout(300);

    const privateState: WindowState = await privatePage.evaluate(() =>
      (window as unknown as LumenWindow).lumen.window.getState()
    );
    expect(privateState.isPrivate).toBe(true);

    // Navigate inside Private Window — must NOT record history
    await privatePage.evaluate(async () => {
      const w = window as unknown as LumenWindow;
      const snap = await w.lumen.tabs.getState();
      await w.lumen.tabs.navigate(snap.activeTabId, 'https://example.com');
    });
    await privatePage.waitForTimeout(800);

    const privateHist = await privatePage.evaluate(() =>
      (window as unknown as LumenWindow).lumen.data.listHistory()
    );
    expect(privateHist).toHaveLength(0);

    await app.close();
    app = null;
  }, 60000);
});
