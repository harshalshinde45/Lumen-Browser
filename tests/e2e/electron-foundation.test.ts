import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { _electron as electron, type ElectronApplication, type Page } from 'playwright-core';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';

describe('Phase 1: Electron Desktop Browser Foundation (Live E2E)', () => {
  const sessionDir = mkdtempSync(join(tmpdir(), 'lumen-phase1-e2e-'));
  let app: ElectronApplication;
  let page: Page;
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  beforeAll(async () => {
    const mainEntry = resolve(process.cwd(), 'out/main/index.js');
    app = await electron.launch({
      args: [mainEntry],
      env: { ...process.env, NODE_ENV: 'production', LUMEN_SESSION_DIR: sessionDir },
    });
    page = await app.firstWindow();
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);
  }, 30000);

  afterAll(async () => {
    if (app) await app.close();
    rmSync(sessionDir, { recursive: true, force: true });
  });

  it('launches as a real desktop window with secure preload bridge and no Node leakage', async () => {
    const security = await page.evaluate(() => ({
      hasLumenApi: typeof (window as unknown as Record<string, unknown>).lumen === 'object',
      hasRequire: typeof (window as unknown as Record<string, unknown>).require !== 'undefined',
      hasProcess: typeof (window as unknown as Record<string, unknown>).process !== 'undefined',
      hasModule: typeof (window as unknown as Record<string, unknown>).module !== 'undefined',
      hasIframes: document.querySelectorAll('iframe').length,
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
    }));

    expect(security.hasLumenApi).toBe(true);
    expect(security.hasRequire).toBe(false);
    expect(security.hasProcess).toBe(false);
    expect(security.hasModule).toBe(false);
    expect(security.hasIframes).toBe(0);
    expect(security.innerWidth).toBeGreaterThanOrEqual(900);
    expect(security.innerHeight).toBeGreaterThanOrEqual(620);

    const appInfo = await page.evaluate(() => (window as unknown as { lumen: { app: { getInfo: () => Promise<{ chromeVersion: string; electronVersion: string }> } } }).lumen.app.getInfo());
    expect(appInfo.chromeVersion).toBeTruthy();
    expect(appInfo.electronVersion).toBeTruthy();
  });

  it('renders NewTabPage without runtime errors', async () => {
    const searchInput = page.locator('input[placeholder*="Search the web"]');
    await searchInput.waitFor({ state: 'visible', timeout: 5000 });
    expect(await searchInput.isVisible()).toBe(true);
    expect(pageErrors).toEqual([]);
  });

  it('loads iframe-restricted websites (GitHub & Google Search) inside genuine Chromium WebContentsView', async () => {
    // Navigate to github.com via address bar
    const addressInput = page.locator('input[placeholder*="Search or enter address"]');
    await addressInput.click();
    await addressInput.fill('github.com');
    await addressInput.press('Enter');

    // Wait for Main Process WebContentsView to navigate and receive real title
    await page.waitForFunction(
      async () => {
        const snap = await (window as unknown as { lumen: { tabs: { getState: () => Promise<{ tabs: Array<{ id: string; url: string; title: string; isLoading: boolean; error: unknown }>; activeTabId: string }> } } }).lumen.tabs.getState();
        const active = snap.tabs.find((t) => t.id === snap.activeTabId);
        return active && active.url.includes('github.com') && !active.isLoading;
      },
      { timeout: 20000 }
    );

    const githubSnap = await page.evaluate(() =>
      (window as unknown as { lumen: { tabs: { getState: () => Promise<{ tabs: Array<{ id: string; url: string; title: string; error: unknown; canGoBack: boolean }>; activeTabId: string }> } } }).lumen.tabs.getState()
    );
    const activeAfterGithub = githubSnap.tabs.find((t) => t.id === githubSnap.activeTabId)!;
    expect(activeAfterGithub.url).toContain('github.com');
    expect(activeAfterGithub.error).toBeNull();
    expect(activeAfterGithub.title.toLowerCase()).toContain('github');
    expect(activeAfterGithub.canGoBack).toBe(true);

    // Verify Main process really has an attached child WebContentsView with real viewport bounds
    await page.waitForTimeout(200);
    const mainViewCheck = await app.evaluate(({ BrowserWindow }) => {
      const win = BrowserWindow.getAllWindows()[0];
      const children = win.contentView.children;
      const boundsList = children.map((c) => c.getBounds());
      return {
        childCount: children.length,
        boundsList,
        hasVisibleBounds: boundsList.some((b) => b.width > 300 && b.height > 300),
      };
    });
    expect(mainViewCheck.childCount).toBeGreaterThanOrEqual(1);
    expect(mainViewCheck.hasVisibleBounds).toBe(true);

    // Now perform a real web search ("React tutorials") in a new tab
    const newTabBtn = page.locator('button[title*="New Tab"]');
    await newTabBtn.click();
    await addressInput.click();
    await addressInput.fill('React tutorials');
    await addressInput.press('Enter');

    await page.waitForFunction(
      async () => {
        const snap = await (window as unknown as { lumen: { tabs: { getState: () => Promise<{ tabs: Array<{ id: string; url: string; isLoading: boolean }>; activeTabId: string }> } } }).lumen.tabs.getState();
        const active = snap.tabs.find((t) => t.id === snap.activeTabId);
        return active && active.url.includes('google.com/search') && !active.isLoading;
      },
      { timeout: 20000 }
    );

    const searchSnap = await page.evaluate(() =>
      (window as unknown as { lumen: { tabs: { getState: () => Promise<{ tabs: Array<{ id: string; url: string; error: unknown }>; activeTabId: string }> } } }).lumen.tabs.getState()
    );
    const searchTab = searchSnap.tabs.find((t) => t.id === searchSnap.activeTabId)!;
    expect(searchTab.url).toContain('google.com/search');
    expect(searchTab.error).toBeNull();
    expect(searchSnap.tabs.length).toBe(2);

    // Also verify YouTube (another iframe-restricted site) renders cleanly in WebContentsView
    await newTabBtn.click();
    await addressInput.click();
    await addressInput.fill('youtube.com');
    await addressInput.press('Enter');

    await page.waitForFunction(
      async () => {
        const snap = await (window as unknown as { lumen: { tabs: { getState: () => Promise<{ tabs: Array<{ id: string; url: string; title: string; isLoading: boolean }>; activeTabId: string }> } } }).lumen.tabs.getState();
        const active = snap.tabs.find((t) => t.id === snap.activeTabId);
        return active && active.url.includes('youtube.com') && !active.isLoading;
      },
      { timeout: 20000 }
    );

    const ytSnap = await page.evaluate(() =>
      (window as unknown as { lumen: { tabs: { getState: () => Promise<{ tabs: Array<{ id: string; url: string; error: unknown }>; activeTabId: string }> } } }).lumen.tabs.getState()
    );
    const ytTab = ytSnap.tabs.find((t) => t.id === ytSnap.activeTabId)!;
    expect(ytTab.url).toContain('youtube.com');
    expect(ytTab.error).toBeNull();
    expect(ytSnap.tabs.length).toBe(3);

    // Back should return from YouTube tab to lumen://newtab cleanly
    await page.evaluate(() =>
      (window as unknown as { lumen: { tabs: { goBack: () => Promise<unknown> } } }).lumen.tabs.goBack()
    );
    await page.waitForTimeout(250);
    const backSnap = await page.evaluate(() =>
      (window as unknown as { lumen: { tabs: { getState: () => Promise<{ tabs: Array<{ id: string; url: string; canGoForward: boolean }>; activeTabId: string }> } } }).lumen.tabs.getState()
    );
    const backTab = backSnap.tabs.find((t) => t.id === backSnap.activeTabId)!;
    expect(backTab.url).toBe('lumen://newtab');
    expect(backTab.canGoForward).toBe(true);

    // Verify no uncaught runtime page errors occurred
    expect(pageErrors).toEqual([]);
  }, 60000);
});
