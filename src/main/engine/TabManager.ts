import { BrowserWindow, WebContentsView } from 'electron';
import { IPC_CHANNELS } from '@shared/ipcChannels';
import type {
  HistoryVisitEvent,
  NavigationError,
  TabState,
  TabsSnapshot,
  ViewportBounds,
} from '@shared/types';
import {
  DEFAULT_SEARCH_ENGINE_URL,
  INTERNAL_NEWTAB_URL,
  getHostnameTitle,
  isInternalUrl,
  isSafeNavigationUrl,
  normalizeAddressInput,
} from '@shared/url';

interface ManagedTab {
  state: TabState;
  view: WebContentsView | null;
  /** True if the tab originally started on lumen://newtab before loading web URLs */
  hasInternalOrigin: boolean;
  /** True when user pressed Back all the way from a web page back to lumen://newtab */
  isShowingInternalOrigin: boolean;
}

interface ClosedTabRecord {
  url: string;
  title: string;
  favicon: string;
  workspaceId: string;
}

const mkTabId = (): string => `tab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export class TabManager {
  private readonly hostWindow: BrowserWindow;
  private readonly partition: string;
  private tabs: ManagedTab[] = [];
  private activeTabId: string;
  private closedTabStack: ClosedTabRecord[] = [];
  private viewportBounds: ViewportBounds = { x: 0, y: 0, width: 0, height: 0 };
  private viewportVisible = true;
  private isDestroyed = false;

  constructor(hostWindow: BrowserWindow, partition = 'persist:lumen-default') {
    this.hostWindow = hostWindow;
    this.partition = partition;

    const initialTab: ManagedTab = {
      state: this.createDefaultTabState('tab-home', INTERNAL_NEWTAB_URL, 'New Tab', false, 'w-study'),
      view: null,
      hasInternalOrigin: true,
      isShowingInternalOrigin: true,
    };
    this.tabs.push(initialTab);
    this.activeTabId = initialTab.state.id;
  }

  private createDefaultTabState(
    id: string,
    url: string,
    title: string,
    isPinned: boolean,
    workspaceId: string
  ): TabState {
    return {
      id,
      title: title || getHostnameTitle(url),
      url,
      favicon: '',
      isPinned,
      isLoading: false,
      isMuted: false,
      isAudible: false,
      canGoBack: false,
      canGoForward: false,
      workspaceId,
      error: null,
    };
  }

  public getSnapshot(): TabsSnapshot {
    return {
      tabs: this.tabs.map((t) => ({ ...t.state })),
      activeTabId: this.activeTabId,
      canRestoreTab: this.closedTabStack.length > 0,
    };
  }

  private emitState(): void {
    if (this.isDestroyed || this.hostWindow.isDestroyed()) return;
    this.hostWindow.webContents.send(IPC_CHANNELS.TABS.STATE_UPDATED, this.getSnapshot());
  }

  private emitHistoryVisit(tabId: string, url: string, title: string): void {
    if (this.isDestroyed || this.hostWindow.isDestroyed()) return;
    if (isInternalUrl(url)) return;
    const payload: HistoryVisitEvent = {
      tabId,
      url,
      title: title || getHostnameTitle(url),
      visitedAt: new Date().toISOString(),
    };
    this.hostWindow.webContents.send(IPC_CHANNELS.TABS.HISTORY_VISIT, payload);
  }

  private createWebContentsView(managed: ManagedTab): WebContentsView {
    const view = new WebContentsView({
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
        webSecurity: true,
        allowRunningInsecureContent: false,
        partition: this.partition,
      },
    });

    view.setBackgroundColor('#ffffff');
    this.hostWindow.contentView.addChildView(view);
    view.setVisible(false);

    const wc = view.webContents;
    const tabId = managed.state.id;

    // Security: never allow untrusted web content to navigate to unsafe protocols
    wc.on('will-navigate', (event, targetUrl) => {
      if (!isSafeNavigationUrl(targetUrl)) {
        event.preventDefault();
      }
    });

    // Open target="_blank" / window.open() links as real tabs inside Lumen
    wc.setWindowOpenHandler(({ url }) => {
      if (isSafeNavigationUrl(url) && !isInternalUrl(url)) {
        this.createTab({ url, activate: true, workspaceId: managed.state.workspaceId });
      }
      return { action: 'deny' };
    });

    wc.on('did-start-loading', () => {
      if (managed.isShowingInternalOrigin) return;
      managed.state.isLoading = true;
      this.emitState();
    });

    wc.on('did-stop-loading', () => {
      const currentUrl = wc.getURL();
      // Ignore initial empty about:blank stop event while a real URL navigation is pending
      if ((!currentUrl || currentUrl === 'about:blank') && !isInternalUrl(managed.state.url) && !managed.state.error) {
        return;
      }
      managed.state.isLoading = false;
      this.syncNavCapabilities(managed);
      this.emitState();
    });

    wc.on('did-navigate', (_event, url) => {
      if (!url || url === 'about:blank') return;
      managed.isShowingInternalOrigin = false;
      managed.state.url = url;
      managed.state.error = null;
      if (!managed.state.title || managed.state.title === 'New Tab') {
        managed.state.title = getHostnameTitle(url);
      }
      this.syncNavCapabilities(managed);
      this.syncActiveViewVisibility();
      this.emitState();
      this.emitHistoryVisit(tabId, url, managed.state.title);
    });

    wc.on('did-navigate-in-page', (_event, url, isMainFrame) => {
      if (!isMainFrame || !url || url === 'about:blank') return;
      managed.state.url = url;
      this.syncNavCapabilities(managed);
      this.emitState();
    });

    wc.on('page-title-updated', (_event, title) => {
      if (managed.isShowingInternalOrigin) return;
      if (title && title.trim()) {
        managed.state.title = title.trim();
        this.emitState();
      }
    });

    wc.on('page-favicon-updated', (_event, favicons) => {
      if (managed.isShowingInternalOrigin) return;
      if (favicons && favicons.length > 0) {
        managed.state.favicon = favicons[0];
        this.emitState();
      }
    });

    wc.on('media-started-playing', () => {
      managed.state.isAudible = true;
      this.emitState();
    });

    wc.on('media-paused', () => {
      managed.state.isAudible = false;
      this.emitState();
    });

    wc.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
      // Ignore ERR_ABORTED (-3), which occurs during normal redirects or Stop clicks
      if (!isMainFrame || errorCode === -3) return;
      const err: NavigationError = {
        code: errorCode,
        description: errorDescription || 'Failed to load page',
        url: validatedURL || managed.state.url,
      };
      managed.state.error = err;
      managed.state.isLoading = false;
      this.syncNavCapabilities(managed);
      this.syncActiveViewVisibility();
      this.emitState();
    });

    return view;
  }

  private syncNavCapabilities(managed: ManagedTab): void {
    if (!managed.view || managed.view.webContents.isDestroyed()) {
      managed.state.canGoBack = false;
      managed.state.canGoForward = false;
      return;
    }

    const nav = managed.view.webContents.navigationHistory;
    if (managed.isShowingInternalOrigin) {
      managed.state.canGoBack = false;
      managed.state.canGoForward = nav.length() > 0;
    } else {
      managed.state.canGoBack = nav.canGoBack() || managed.hasInternalOrigin;
      managed.state.canGoForward = nav.canGoForward();
    }
  }

  private destroyTabView(managed: ManagedTab): void {
    if (!managed.view) return;
    try {
      if (!this.hostWindow.isDestroyed()) {
        this.hostWindow.contentView.removeChildView(managed.view);
      }
      if (!managed.view.webContents.isDestroyed()) {
        managed.view.webContents.close();
      }
    } catch {
      // Ignore teardown race conditions during app shutdown
    }
    managed.view = null;
  }

  public syncActiveViewVisibility(): void {
    if (this.isDestroyed || this.hostWindow.isDestroyed()) return;

    const hasValidBounds = this.viewportBounds.width > 0 && this.viewportBounds.height > 0;

    for (const managed of this.tabs) {
      if (!managed.view) continue;
      const shouldShow =
        this.viewportVisible &&
        hasValidBounds &&
        managed.state.id === this.activeTabId &&
        !isInternalUrl(managed.state.url) &&
        !managed.isShowingInternalOrigin &&
        !managed.state.error;

      if (shouldShow) {
        managed.view.setBounds(this.viewportBounds);
        managed.view.setVisible(true);
      } else {
        managed.view.setVisible(false);
      }
    }
  }

  public setViewportBounds(bounds: ViewportBounds): void {
    this.viewportBounds = bounds;
    this.syncActiveViewVisibility();
  }

  public setViewportVisible(visible: boolean): void {
    this.viewportVisible = visible;
    this.syncActiveViewVisibility();
  }

  public createTab(options?: {
    url?: string;
    title?: string;
    isPinned?: boolean;
    workspaceId?: string;
    activate?: boolean;
  }): TabsSnapshot {
    const id = mkTabId();
    const rawUrl = options?.url || INTERNAL_NEWTAB_URL;
    const normalized = normalizeAddressInput(rawUrl) || {
      url: INTERNAL_NEWTAB_URL,
      isSearch: false,
      displayTitle: 'New Tab',
    };
    const isInternal = isInternalUrl(normalized.url);
    const workspaceId = options?.workspaceId || 'w-study';

    const managed: ManagedTab = {
      state: this.createDefaultTabState(
        id,
        normalized.url,
        options?.title || normalized.displayTitle,
        Boolean(options?.isPinned),
        workspaceId
      ),
      view: null,
      hasInternalOrigin: isInternal,
      isShowingInternalOrigin: isInternal,
    };

    this.tabs.push(managed);

    if (options?.activate !== false) {
      this.activeTabId = id;
    }

    if (!isInternal) {
      managed.view = this.createWebContentsView(managed);
      managed.state.isLoading = true;
      void managed.view.webContents.loadURL(normalized.url).catch(() => {
        // did-fail-load handles user-visible error state
      });
    }

    this.syncActiveViewVisibility();
    this.emitState();
    return this.getSnapshot();
  }

  public closeTab(tabId: string): TabsSnapshot {
    const idx = this.tabs.findIndex((t) => t.state.id === tabId);
    if (idx === -1) return this.getSnapshot();

    const target = this.tabs[idx];

    if (this.tabs.length === 1) {
      // Last tab: reset cleanly to New Tab instead of closing the window
      if (!isInternalUrl(target.state.url)) {
        this.closedTabStack = [
          {
            url: target.state.url,
            title: target.state.title,
            favicon: target.state.favicon,
            workspaceId: target.state.workspaceId,
          },
          ...this.closedTabStack,
        ].slice(0, 25);
      }
      this.destroyTabView(target);
      target.state = this.createDefaultTabState(
        target.state.id,
        INTERNAL_NEWTAB_URL,
        'New Tab',
        false,
        target.state.workspaceId
      );
      target.hasInternalOrigin = true;
      target.isShowingInternalOrigin = true;
      this.syncActiveViewVisibility();
      this.emitState();
      return this.getSnapshot();
    }

    if (!isInternalUrl(target.state.url)) {
      this.closedTabStack = [
        {
          url: target.state.url,
          title: target.state.title,
          favicon: target.state.favicon,
          workspaceId: target.state.workspaceId,
        },
        ...this.closedTabStack,
      ].slice(0, 25);
    }

    this.destroyTabView(target);
    this.tabs.splice(idx, 1);

    if (this.activeTabId === tabId) {
      const nextIdx = Math.max(0, Math.min(idx - 1, this.tabs.length - 1));
      this.activeTabId = this.tabs[nextIdx].state.id;
    }

    this.syncActiveViewVisibility();
    this.emitState();
    return this.getSnapshot();
  }

  public selectTab(tabId: string): TabsSnapshot {
    if (!this.tabs.some((t) => t.state.id === tabId)) {
      return this.getSnapshot();
    }
    this.activeTabId = tabId;
    this.syncActiveViewVisibility();
    this.emitState();
    return this.getSnapshot();
  }

  public switchRelativeTab(delta: 1 | -1): TabsSnapshot {
    if (this.tabs.length <= 1) return this.getSnapshot();
    const idx = this.tabs.findIndex((t) => t.state.id === this.activeTabId);
    const nextIdx = (idx + delta + this.tabs.length) % this.tabs.length;
    return this.selectTab(this.tabs[nextIdx].state.id);
  }

  public duplicateTab(tabId: string): TabsSnapshot {
    const src = this.tabs.find((t) => t.state.id === tabId);
    if (!src) return this.getSnapshot();
    return this.createTab({
      url: src.state.url,
      title: src.state.title,
      isPinned: src.state.isPinned,
      workspaceId: src.state.workspaceId,
      activate: true,
    });
  }

  public togglePinTab(tabId: string): TabsSnapshot {
    const managed = this.tabs.find((t) => t.state.id === tabId);
    if (!managed) return this.getSnapshot();
    managed.state.isPinned = !managed.state.isPinned;
    this.emitState();
    return this.getSnapshot();
  }

  public toggleMuteTab(tabId: string): TabsSnapshot {
    const managed = this.tabs.find((t) => t.state.id === tabId);
    if (!managed) return this.getSnapshot();
    managed.state.isMuted = !managed.state.isMuted;
    if (managed.view && !managed.view.webContents.isDestroyed()) {
      managed.view.webContents.setAudioMuted(managed.state.isMuted);
    }
    this.emitState();
    return this.getSnapshot();
  }

  public reorderTabs(fromIndex: number, toIndex: number): TabsSnapshot {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= this.tabs.length ||
      toIndex >= this.tabs.length
    ) {
      return this.getSnapshot();
    }
    const [moved] = this.tabs.splice(fromIndex, 1);
    this.tabs.splice(toIndex, 0, moved);
    this.emitState();
    return this.getSnapshot();
  }

  public restoreClosedTab(): TabsSnapshot {
    const last = this.closedTabStack.shift();
    if (!last) return this.getSnapshot();
    return this.createTab({
      url: last.url,
      title: last.title,
      workspaceId: last.workspaceId,
      activate: true,
    });
  }

  public navigate(
    tabId: string,
    rawInput: string,
    searchEngineUrl: string = DEFAULT_SEARCH_ENGINE_URL
  ): TabsSnapshot {
    const managed = this.tabs.find((t) => t.state.id === tabId) || this.tabs.find((t) => t.state.id === this.activeTabId);
    if (!managed) return this.getSnapshot();

    const normalized = normalizeAddressInput(rawInput, searchEngineUrl);
    if (!normalized) return this.getSnapshot();

    if (isInternalUrl(normalized.url)) {
      managed.isShowingInternalOrigin = true;
      managed.hasInternalOrigin = true;
      managed.state.url = normalized.url;
      managed.state.title = normalized.displayTitle;
      managed.state.favicon = '';
      managed.state.isLoading = false;
      managed.state.error = null;
      this.syncNavCapabilities(managed);
      this.syncActiveViewVisibility();
      this.emitState();
      return this.getSnapshot();
    }

    if (!managed.view) {
      managed.view = this.createWebContentsView(managed);
    }

    managed.isShowingInternalOrigin = false;
    managed.state.url = normalized.url;
    managed.state.title = normalized.displayTitle;
    managed.state.isLoading = true;
    managed.state.error = null;
    this.syncNavCapabilities(managed);
    this.syncActiveViewVisibility();
    this.emitState();

    void managed.view.webContents.loadURL(normalized.url).catch(() => {
      // Handled via did-fail-load
    });

    return this.getSnapshot();
  }

  public goBack(tabId?: string): TabsSnapshot {
    const managed = this.tabs.find((t) => t.state.id === (tabId || this.activeTabId));
    if (!managed || !managed.view || managed.view.webContents.isDestroyed()) {
      return this.getSnapshot();
    }

    const nav = managed.view.webContents.navigationHistory;
    if (!managed.isShowingInternalOrigin && nav.canGoBack()) {
      managed.state.error = null;
      nav.goBack();
    } else if (!managed.isShowingInternalOrigin && managed.hasInternalOrigin) {
      // Return cleanly to lumen://newtab while keeping web history available for Forward
      managed.isShowingInternalOrigin = true;
      managed.state.url = INTERNAL_NEWTAB_URL;
      managed.state.title = 'New Tab';
      managed.state.favicon = '';
      managed.state.isLoading = false;
      managed.state.error = null;
      this.syncNavCapabilities(managed);
      this.syncActiveViewVisibility();
      this.emitState();
    }
    return this.getSnapshot();
  }

  public goForward(tabId?: string): TabsSnapshot {
    const managed = this.tabs.find((t) => t.state.id === (tabId || this.activeTabId));
    if (!managed || !managed.view || managed.view.webContents.isDestroyed()) {
      return this.getSnapshot();
    }

    const nav = managed.view.webContents.navigationHistory;
    if (managed.isShowingInternalOrigin && nav.length() > 0) {
      const currentEntry = nav.getEntryAtIndex(nav.getActiveIndex());
      managed.isShowingInternalOrigin = false;
      managed.state.url = currentEntry?.url || managed.view.webContents.getURL();
      managed.state.title = currentEntry?.title || managed.view.webContents.getTitle() || getHostnameTitle(managed.state.url);
      managed.state.error = null;
      this.syncNavCapabilities(managed);
      this.syncActiveViewVisibility();
      this.emitState();
    } else if (nav.canGoForward()) {
      managed.state.error = null;
      nav.goForward();
    }
    return this.getSnapshot();
  }

  public reload(tabId?: string): TabsSnapshot {
    const managed = this.tabs.find((t) => t.state.id === (tabId || this.activeTabId));
    if (!managed || !managed.view || managed.view.webContents.isDestroyed() || managed.isShowingInternalOrigin) {
      return this.getSnapshot();
    }
    managed.state.error = null;
    managed.state.isLoading = true;
    this.syncActiveViewVisibility();
    this.emitState();
    if (managed.view.webContents.getURL() && managed.view.webContents.getURL() !== 'about:blank') {
      managed.view.webContents.reload();
    } else if (!isInternalUrl(managed.state.url)) {
      void managed.view.webContents.loadURL(managed.state.url).catch(() => {});
    }
    return this.getSnapshot();
  }

  public stop(tabId?: string): TabsSnapshot {
    const managed = this.tabs.find((t) => t.state.id === (tabId || this.activeTabId));
    if (!managed || !managed.view || managed.view.webContents.isDestroyed()) {
      return this.getSnapshot();
    }
    managed.view.webContents.stop();
    managed.state.isLoading = false;
    this.emitState();
    return this.getSnapshot();
  }

  public openDevTools(tabId?: string): void {
    const managed = this.tabs.find((t) => t.state.id === (tabId || this.activeTabId));
    if (managed?.view && !managed.view.webContents.isDestroyed() && !managed.isShowingInternalOrigin) {
      if (managed.view.webContents.isDevToolsOpened()) {
        managed.view.webContents.closeDevTools();
      } else {
        managed.view.webContents.openDevTools({ mode: 'detach' });
      }
      return;
    }
    // Fallback for internal pages: toggle Chrome renderer DevTools in detached mode
    if (!this.hostWindow.isDestroyed()) {
      if (this.hostWindow.webContents.isDevToolsOpened()) {
        this.hostWindow.webContents.closeDevTools();
      } else {
        this.hostWindow.webContents.openDevTools({ mode: 'detach' });
      }
    }
  }

  public destroy(): void {
    this.isDestroyed = true;
    for (const managed of this.tabs) {
      this.destroyTabView(managed);
    }
    this.tabs = [];
  }
}
