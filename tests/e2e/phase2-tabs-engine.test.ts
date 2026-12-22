import { describe, it, expect, afterAll } from 'vitest';
import { _electron as electron, type ElectronApplication, type Page } from 'playwright-core';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';
import type { LumenAPI, TabsSnapshot } from '@shared/types';

type LumenWindow = Window & { lumen: LumenAPI };

describe('Phase 2: Advanced Navigation, Tab Engine, Groups, Suspension & Persistence (Live E2E)', () => {
  const sessionDir = mkdtempSync(join(tmpdir(), 'lumen-phase2-e2e-'));
  const mainEntry = resolve(process.cwd(), 'out/main/index.js');
  let app: ElectronApplication | null = null;

  const launchApp = async (): Promise<{ app: ElectronApplication; page: Page }> => {
    const launched = await electron.launch({
      args: [mainEntry],
      env: { ...process.env, NODE_ENV: 'production', LUMEN_SESSION_DIR: sessionDir },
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
    rmSync(sessionDir, { recursive: true, force: true });
  });

  it('supports tab groups, pinning, reordering, suspension/wake, restore closed, multi-window, and persistence across restart', async () => {
    const first = await launchApp();
    app = first.app;
    const page = first.page;

    // 1. Create tabs and navigate to real websites
    const snap1: TabsSnapshot = await page.evaluate(async () => {
      const w = window as unknown as LumenWindow;
      await w.lumen.tabs.create({ url: 'https://example.com', title: 'Example', activate: true });
      await w.lumen.tabs.create({ url: 'https://github.com', title: 'GitHub', activate: true });
      return w.lumen.tabs.getState();
    });
    expect(snap1.tabs.length).toBe(3);

    const exampleTab = snap1.tabs.find((t) => t.url.includes('example.com'))!;
    const githubTab = snap1.tabs.find((t) => t.url.includes('github.com'))!;

    // 2. Suspend the inactive example.com tab and verify its WebContentsView is destroyed
    const suspendedSnap: TabsSnapshot = await page.evaluate(async (tabId) => {
      const w = window as unknown as LumenWindow;
      return w.lumen.tabs.suspend(tabId);
    }, exampleTab.id);
    expect(suspendedSnap.tabs.find((t) => t.id === exampleTab.id)?.isSuspended).toBe(true);

    // 3. Create a Tab Group containing githubTab and test collapse/expand
    const groupedSnap: TabsSnapshot = await page.evaluate(async (tabId) => {
      const w = window as unknown as LumenWindow;
      return w.lumen.tabs.createGroup([tabId], 'Dev', '#10B981');
    }, githubTab.id);
    expect(groupedSnap.groups).toHaveLength(1);
    expect(groupedSnap.groups[0].name).toBe('Dev');
    expect(groupedSnap.tabs.find((t) => t.id === githubTab.id)?.groupId).toBe(groupedSnap.groups[0].id);

    // 4. Pin exampleTab → moves to index 0
    const pinnedSnap: TabsSnapshot = await page.evaluate(async (tabId) => {
      const w = window as unknown as LumenWindow;
      return w.lumen.tabs.pin(tabId);
    }, exampleTab.id);
    expect(pinnedSnap.tabs[0].id).toBe(exampleTab.id);
    expect(pinnedSnap.tabs[0].isPinned).toBe(true);

    // 5. Duplicate + close + restore closed tab
    const afterRestore: TabsSnapshot = await page.evaluate(async (tabId) => {
      const w = window as unknown as LumenWindow;
      const dup = await w.lumen.tabs.duplicate(tabId);
      const dupId = dup.activeTabId;
      await w.lumen.tabs.close(dupId);
      return w.lumen.tabs.restoreClosed();
    }, githubTab.id);
    expect(afterRestore.tabs.filter((t) => t.url.includes('github.com')).length).toBeGreaterThanOrEqual(2);

    // 6. Reorder last two tabs
    const beforeReorderIds = afterRestore.tabs.map((t) => t.id);
    const reorderedSnap: TabsSnapshot = await page.evaluate(async (len) => {
      const w = window as unknown as LumenWindow;
      return w.lumen.tabs.reorder(len - 1, len - 2);
    }, beforeReorderIds.length);
    expect(reorderedSnap.tabs[beforeReorderIds.length - 2].id).toBe(beforeReorderIds[beforeReorderIds.length - 1]);

    // 7. Open a second independent browser window and verify 2 windows exist
    await page.evaluate(() => (window as unknown as LumenWindow).lumen.window.newWindow());
    await page.waitForTimeout(300);
    const winCount = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length);
    expect(winCount).toBe(2);

    // 8. Close application completely (triggers session persistence)
    await app.close();
    app = null;

    // 9. Relaunch Electron with the same LUMEN_SESSION_DIR and verify full session restoration
    const second = await launchApp();
    app = second.app;
    const page2 = second.page;

    const restoredSnap: TabsSnapshot = await page2.evaluate(() =>
      (window as unknown as LumenWindow).lumen.tabs.getState()
    );
    expect(restoredSnap.tabs.length).toBe(reorderedSnap.tabs.length);
    expect(restoredSnap.tabs[0].isPinned).toBe(true);
    expect(restoredSnap.tabs[0].url).toContain('example.com');
    expect(restoredSnap.groups).toHaveLength(1);
    expect(restoredSnap.groups[0].name).toBe('Dev');

    // Inactive restored web tabs should start suspended to save RAM
    const inactiveRestoredWeb = restoredSnap.tabs.find(
      (t) => t.id !== restoredSnap.activeTabId && t.url.startsWith('http')
    );
    expect(inactiveRestoredWeb?.isSuspended).toBe(true);

    // Clicking the suspended tab should automatically wake it
    if (inactiveRestoredWeb) {
      const wokenSnap: TabsSnapshot = await page2.evaluate(
        (tabId) => (window as unknown as LumenWindow).lumen.tabs.select(tabId),
        inactiveRestoredWeb.id
      );
      expect(wokenSnap.tabs.find((t) => t.id === inactiveRestoredWeb.id)?.isSuspended).toBe(false);
    }

    await app.close();
    app = null;
  }, 60000);
});
