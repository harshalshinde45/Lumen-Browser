import { app, BrowserWindow, clipboard, dialog, Menu, WebContentsView, type MenuItemConstructorOptions } from 'electron';
import { writeFileSync } from 'fs';
import { IPC_CHANNELS } from '@shared/ipcChannels';
import type {
  FindResultEvent,
  HistoryVisitEvent,
  NavigationError,
  ProcessMetricEntry,
  ReaderArticle,
  ResourceMetricsSnapshot,
  SessionSnapshotMeta,
  TabGroup,
  TabResourceEntry,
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
import type { PersistedClosedTab, PersistedSession, SessionStore } from './SessionStore';
import type { BrowserRepository } from '../data/BrowserRepository';

interface ManagedTab {
  state: TabState;
  view: WebContentsView | null;
  hasInternalOrigin: boolean;
  isShowingInternalOrigin: boolean;
}

const GROUP_COLORS = ['#7C5CFF', '#3B82F6', '#10B981', '#F59E0B', '#F43F5E', '#06B6D4'];
const DEFAULT_IDLE_SUSPEND_MS = 15 * 60 * 1000; // 15 minutes
const SUSPEND_CHECK_INTERVAL_MS = 60 * 1000; // 1 minute

const mkTabId = (): string => `tab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const mkGroupId = (): string => `grp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

export interface TabManagerOptions {
  partition?: string;
  sessionStore?: SessionStore | null;
  repository?: BrowserRepository | null;
  persistSession?: boolean;
  isPrivate?: boolean;
  initialWorkspaceId?: string;
  idleSuspendMs?: number;
}

export class TabManager {
  private readonly hostWindow: BrowserWindow;
  private readonly partition: string;
  private readonly sessionStore: SessionStore | null;
  private readonly repository: BrowserRepository | null;
  private readonly shouldPersistSession: boolean;
  private readonly isPrivate: boolean;
  private readonly idleSuspendMs: number;

  private tabs: ManagedTab[] = [];
  private groups: TabGroup[] = [];
  private activeTabId: string = 'tab-home';
  private splitTabId: string | null = null;
  private splitRatio = 0.5;
  private lastLeftBounds: ViewportBounds | null = null;
  private lastRightBounds: ViewportBounds | null = null;
  private activeWorkspaceId: string = 'w-study';
  private closedTabStack: PersistedClosedTab[] = [];
  private viewportBounds: ViewportBounds = { x: 0, y: 0, width: 0, height: 0 };
  private viewportVisible = true;
  private isDestroyed = false;

  private persistTimer: ReturnType<typeof setTimeout> | null = null;
  private suspendInterval: ReturnType<typeof setInterval> | null = null;

  constructor(hostWindow: BrowserWindow, options: TabManagerOptions = {}) {
    this.hostWindow = hostWindow;
    this.partition = options.partition || 'persist:lumen-profile-default';
    this.sessionStore = options.sessionStore ?? null;
    this.repository = options.repository ?? null;
    this.isPrivate = Boolean(options.isPrivate);
    this.shouldPersistSession = !this.isPrivate && (options.persistSession ?? Boolean(this.repository || this.sessionStore));
    this.idleSuspendMs = options.idleSuspendMs ?? DEFAULT_IDLE_SUSPEND_MS;
    this.activeWorkspaceId =
      options.initialWorkspaceId || this.repository?.listWorkspaces().activeWorkspaceId || 'w-study';

    const restored = this.restoreSession();
    if (!restored) {
      const initialTab: ManagedTab = {
        state: this.createDefaultTabState(
          'tab-home',
          INTERNAL_NEWTAB_URL,
          'New Tab',
          false,
          this.activeWorkspaceId,
          null
        ),
        view: null,
        hasInternalOrigin: true,
        isShowingInternalOrigin: true,
      };
      this.tabs.push(initialTab);
      this.activeTabId = initialTab.state.id;
    } else {
      const active = this.tabs.find((t) => t.state.id === this.activeTabId);
      if (active) this.activeWorkspaceId = active.state.workspaceId;
    }

    // Periodically suspend idle inactive tabs to keep RAM low
    this.suspendInterval = setInterval(() => {
      this.suspendIdleTabs();
    }, SUSPEND_CHECK_INTERVAL_MS);
  }

  private createDefaultTabState(
    id: string,
    url: string,
    title: string,
    isPinned: boolean,
    workspaceId: string,
    groupId: string | null,
    isSuspended = false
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
      isSuspended,
      canGoBack: false,
      canGoForward: false,
      zoomFactor: 1,
      workspaceId,
      groupId,
      lastActiveAt: Date.now(),
      error: null,
    };
  }

  private restoreSession(): boolean {
    if (!this.shouldPersistSession) return false;
    const saved: PersistedSession | null =
      this.repository?.loadSession('primary') ?? this.sessionStore?.load() ?? null;
    if (!saved || saved.tabs.length === 0) return false;

    this.groups = saved.groups;
    this.closedTabStack = saved.closedTabStack;
    this.activeTabId = saved.activeTabId;

    for (const rec of saved.tabs) {
      const internal = isInternalUrl(rec.url);
      const isActive = rec.id === saved.activeTabId;
      // Restored inactive web tabs start suspended so startup stays fast with 20+ tabs
      const shouldStartSuspended = !internal && !isActive;

      const managed: ManagedTab = {
        state: {
          ...this.createDefaultTabState(
            rec.id,
            rec.url,
            rec.title,
            rec.isPinned,
            rec.workspaceId,
            rec.groupId,
            shouldStartSuspended
          ),
          favicon: rec.favicon,
        },
        view: null,
        hasInternalOrigin: internal,
        isShowingInternalOrigin: internal,
      };

      this.tabs.push(managed);

      if (isActive && !internal) {
        this.wakeTab(managed);
      }
    }

    return true;
  }

  private schedulePersist(): void {
    if (!this.shouldPersistSession || this.isDestroyed) return;
    if (this.persistTimer) clearTimeout(this.persistTimer);
    this.persistTimer = setTimeout(() => {
      this.persistNow();
    }, 250);
  }

  public buildPersistedSession(): PersistedSession {
    return {
      version: 1,
      activeTabId: this.activeTabId,
      tabs: this.tabs.map((t) => ({
        id: t.state.id,
        url: t.state.url,
        title: t.state.title,
        favicon: t.state.favicon,
        isPinned: t.state.isPinned,
        workspaceId: t.state.workspaceId,
        groupId: t.state.groupId,
      })),
      groups: this.groups.map((g) => ({ ...g })),
      closedTabStack: this.closedTabStack.slice(0, 25),
      savedAt: new Date().toISOString(),
    };
  }

  public persistNow(): void {
    if (!this.shouldPersistSession) return;
    if (this.persistTimer) {
      clearTimeout(this.persistTimer);
      this.persistTimer = null;
    }
    const payload = this.buildPersistedSession();
    try {
      if (this.repository) {
        this.repository.saveSession(payload, 'primary');
      } else if (this.sessionStore) {
        this.sessionStore.save(payload);
      }
    } catch (err) {
      console.warn('[TabManager] Session persist skipped during teardown:', err);
    }
  }

  public getSnapshot(): TabsSnapshot {
    return {
      tabs: this.tabs.map((t) => ({ ...t.state })),
      groups: this.groups.map((g) => ({ ...g })),
      activeTabId: this.activeTabId,
      splitTabId: this.splitTabId,
      splitRatio: this.splitRatio,
      activeWorkspaceId: this.activeWorkspaceId,
      canRestoreTab: this.closedTabStack.length > 0,
    };
  }

  public getPartition(): string {
    return this.partition;
  }

  public setActiveWorkspace(workspaceId: string): TabsSnapshot {
    this.activeWorkspaceId = workspaceId;
    if (!this.isPrivate) {
      this.repository?.setActiveWorkspace(workspaceId);
    }

    const wsTabs = this.tabs.filter((t) => t.state.workspaceId === workspaceId);
    if (wsTabs.length > 0) {
      // Pick the most recently active tab in this workspace
      const sorted = [...wsTabs].sort((a, b) => b.state.lastActiveAt - a.state.lastActiveAt);
      const target = sorted[0];
      this.activeTabId = target.state.id;
      target.state.lastActiveAt = Date.now();
      if (target.state.isSuspended && !isInternalUrl(target.state.url)) {
        this.wakeTab(target);
      }
    } else {
      // Create a clean New Tab inside this workspace automatically
      return this.createTab({ url: INTERNAL_NEWTAB_URL, title: 'New Tab', workspaceId, activate: true });
    }

    this.syncActiveViewVisibility();
    this.emitState(true);
    return this.getSnapshot();
  }

  public moveTabToWorkspace(tabId: string, workspaceId: string): TabsSnapshot {
    const managed = this.tabs.find((t) => t.state.id === tabId);
    if (!managed) return this.getSnapshot();
    managed.state.workspaceId = workspaceId;
    // If moving the active tab out of current workspace, switch to another tab in current workspace if one exists
    if (tabId === this.activeTabId && workspaceId !== this.activeWorkspaceId) {
      const remaining = this.tabs.filter((t) => t.state.workspaceId === this.activeWorkspaceId);
      if (remaining.length > 0) {
        this.activeTabId = remaining[0].state.id;
      } else {
        this.activeWorkspaceId = workspaceId;
      }
    }
    this.syncActiveViewVisibility();
    this.emitState(true);
    return this.getSnapshot();
  }

  private emitState(persist = true): void {
    if (this.isDestroyed || this.hostWindow.isDestroyed()) return;
    if (persist) this.schedulePersist();
    this.hostWindow.webContents.send(IPC_CHANNELS.TABS.STATE_UPDATED, this.getSnapshot());
  }

  private emitHistoryVisit(tabId: string, url: string, title: string): void {
    if (this.isDestroyed || this.hostWindow.isDestroyed() || this.isPrivate) return;
    if (isInternalUrl(url)) return;
    const visitedAt = new Date().toISOString();
    const resolvedTitle = title || getHostnameTitle(url);
    this.repository?.recordVisit({ url, title: resolvedTitle, visitedAt });
    const payload: HistoryVisitEvent = {
      tabId,
      url,
      title: resolvedTitle,
      visitedAt,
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

    if (managed.state.isMuted) {
      wc.setAudioMuted(true);
    }

    wc.on('will-navigate', (event, targetUrl) => {
      if (!isSafeNavigationUrl(targetUrl)) {
        event.preventDefault();
      }
    });

    wc.setWindowOpenHandler(({ url }) => {
      if (isSafeNavigationUrl(url) && !isInternalUrl(url)) {
        this.createTab({
          url,
          activate: true,
          workspaceId: managed.state.workspaceId,
          groupId: managed.state.groupId,
        });
      }
      return { action: 'deny' };
    });

    wc.on('did-start-loading', () => {
      if (this.isDestroyed || managed.isShowingInternalOrigin) return;
      managed.state.isLoading = true;
      this.emitState(false);
    });

    wc.on('did-stop-loading', () => {
      if (this.isDestroyed) return;
      const currentUrl = wc.getURL();
      if ((!currentUrl || currentUrl === 'about:blank') && !isInternalUrl(managed.state.url) && !managed.state.error) {
        return;
      }
      managed.state.isLoading = false;
      this.syncNavCapabilities(managed);
      this.emitState(false);
    });

    wc.on('did-navigate', (_event, url) => {
      if (this.isDestroyed || !url || url === 'about:blank') return;
      managed.isShowingInternalOrigin = false;
      managed.state.isSuspended = false;
      managed.state.url = url;
      managed.state.error = null;
      if (!managed.state.title || managed.state.title === 'New Tab') {
        managed.state.title = getHostnameTitle(url);
      }
      this.syncNavCapabilities(managed);
      this.syncActiveViewVisibility();
      this.emitState(true);
      this.emitHistoryVisit(tabId, url, managed.state.title);
    });

    wc.on('did-navigate-in-page', (_event, url, isMainFrame) => {
      if (this.isDestroyed || !isMainFrame || !url || url === 'about:blank') return;
      managed.state.url = url;
      this.syncNavCapabilities(managed);
      this.emitState(true);
    });

    wc.on('page-title-updated', (_event, title) => {
      if (this.isDestroyed || managed.isShowingInternalOrigin) return;
      if (title && title.trim()) {
        managed.state.title = title.trim();
        if (!this.isPrivate) {
          this.repository?.updateLatestHistoryTitle(managed.state.url, managed.state.title);
        }
        this.emitState(true);
      }
    });

    wc.on('page-favicon-updated', (_event, favicons) => {
      if (this.isDestroyed || managed.isShowingInternalOrigin) return;
      if (favicons && favicons.length > 0) {
        managed.state.favicon = favicons[0];
        this.emitState(true);
      }
    });

    wc.on('media-started-playing', () => {
      if (this.isDestroyed) return;
      managed.state.isAudible = true;
      this.emitState(false);
    });

    wc.on('media-paused', () => {
      if (this.isDestroyed) return;
      managed.state.isAudible = false;
      this.emitState(false);
    });

    wc.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
      if (this.isDestroyed || !isMainFrame || errorCode === -3) return;
      const err: NavigationError = {
        code: errorCode,
        description: errorDescription || 'Failed to load page',
        url: validatedURL || managed.state.url,
      };
      managed.state.error = err;
      managed.state.isLoading = false;
      this.syncNavCapabilities(managed);
      this.syncActiveViewVisibility();
      this.emitState(false);
    });

    // Find-in-page match results
    wc.on('found-in-page', (_event, result) => {
      if (this.isDestroyed || this.hostWindow.isDestroyed()) return;
      const payload: FindResultEvent = {
        tabId,
        activeMatchOrdinal: result.activeMatchOrdinal,
        matches: result.matches,
        finalUpdate: result.finalUpdate,
      };
      this.hostWindow.webContents.send(IPC_CHANNELS.TABS.FIND_RESULT, payload);
    });

    // Native right-click Web Content Context Menu
    wc.on('context-menu', (_event, params) => {
      if (this.isDestroyed || this.hostWindow.isDestroyed()) return;
      const items: MenuItemConstructorOptions[] = [
        { label: 'Back', enabled: managed.state.canGoBack, click: () => this.goBack(tabId) },
        { label: 'Forward', enabled: managed.state.canGoForward, click: () => this.goForward(tabId) },
        { label: 'Reload', click: () => this.reload(tabId) },
        { type: 'separator' },
      ];

      if (params.linkURL && isSafeNavigationUrl(params.linkURL)) {
        items.push(
          {
            label: 'Open Link in New Tab',
            click: () => this.createTab({ url: params.linkURL, activate: true, workspaceId: managed.state.workspaceId }),
          },
          {
            label: 'Copy Link Address',
            click: () => clipboard.writeText(params.linkURL),
          },
          { type: 'separator' }
        );
      }

      if (params.mediaType === 'image' && params.srcURL && isSafeNavigationUrl(params.srcURL)) {
        items.push(
          {
            label: 'Save Image As...',
            click: () => wc.downloadURL(params.srcURL),
          },
          {
            label: 'Copy Image Address',
            click: () => clipboard.writeText(params.srcURL),
          },
          { type: 'separator' }
        );
      }

      if (params.selectionText) {
        items.push({ role: 'copy' });
      }
      if (params.isEditable) {
        items.push({ role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }, { type: 'separator' });
      }

      items.push(
        { label: 'Print...', click: () => this.print(tabId) },
        { label: 'Save Page as PDF...', click: () => { void this.savePdf(tabId); } },
        { label: 'View Page Source', click: () => this.viewSource(tabId) },
        { type: 'separator' },
        {
          label: 'Inspect Element',
          click: () => {
            wc.inspectElement(params.x, params.y);
          },
        }
      );

      Menu.buildFromTemplate(items).popup({ window: this.hostWindow });
    });

    return view;
  }

  private wakeTab(managed: ManagedTab): void {
    if (isInternalUrl(managed.state.url) || managed.isShowingInternalOrigin) return;
    if (managed.view && !managed.view.webContents.isDestroyed()) return;

    managed.view = this.createWebContentsView(managed);
    managed.state.isSuspended = false;
    managed.state.isLoading = true;
    managed.state.error = null;
    managed.state.lastActiveAt = Date.now();
    void managed.view.webContents.loadURL(managed.state.url).catch(() => {});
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
      if (!managed.view.webContents.isDestroyed()) {
        managed.view.webContents.removeAllListeners();
      }
      if (!this.hostWindow.isDestroyed()) {
        this.hostWindow.contentView.removeChildView(managed.view);
      }
      if (!managed.view.webContents.isDestroyed()) {
        managed.view.webContents.close();
      }
    } catch {
      // Ignore teardown races
    }
    managed.view = null;
  }

  private canRenderView(managed: ManagedTab | undefined): managed is ManagedTab {
    return Boolean(
      managed &&
        managed.view &&
        !managed.view.webContents.isDestroyed() &&
        !isInternalUrl(managed.state.url) &&
        !managed.isShowingInternalOrigin &&
        !managed.state.isSuspended &&
        !managed.state.error
    );
  }

  public syncActiveViewVisibility(): void {
    if (this.isDestroyed || this.hostWindow.isDestroyed()) return;

    const hasValidBounds = this.viewportBounds.width > 0 && this.viewportBounds.height > 0;
    const activeManaged = this.tabs.find((t) => t.state.id === this.activeTabId);
    const splitManaged =
      this.splitTabId && this.splitTabId !== this.activeTabId
        ? this.tabs.find((t) => t.state.id === this.splitTabId)
        : undefined;

    const splitActive =
      Boolean(splitManaged) &&
      this.viewportVisible &&
      hasValidBounds &&
      this.canRenderView(activeManaged) &&
      this.canRenderView(splitManaged);

    if (splitActive && activeManaged?.view && splitManaged?.view) {
      const gap = 4;
      const leftWidth = Math.max(200, Math.floor((this.viewportBounds.width - gap) * this.splitRatio));
      const rightWidth = Math.max(200, this.viewportBounds.width - leftWidth - gap);
      const leftBounds: ViewportBounds = {
        x: this.viewportBounds.x,
        y: this.viewportBounds.y,
        width: leftWidth,
        height: this.viewportBounds.height,
      };
      const rightBounds: ViewportBounds = {
        x: this.viewportBounds.x + leftWidth + gap,
        y: this.viewportBounds.y,
        width: rightWidth,
        height: this.viewportBounds.height,
      };
      this.lastLeftBounds = leftBounds;
      this.lastRightBounds = rightBounds;

      for (const managed of this.tabs) {
        if (!managed.view) continue;
        if (managed.state.id === activeManaged.state.id) {
          managed.view.setBounds(leftBounds);
          managed.view.setVisible(true);
        } else if (managed.state.id === splitManaged.state.id) {
          managed.view.setBounds(rightBounds);
          managed.view.setVisible(true);
        } else {
          managed.view.setVisible(false);
        }
      }
      return;
    }

    this.lastLeftBounds = null;
    this.lastRightBounds = null;

    for (const managed of this.tabs) {
      if (!managed.view) continue;
      const shouldShow =
        this.viewportVisible &&
        hasValidBounds &&
        managed.state.id === this.activeTabId &&
        this.canRenderView(managed);

      if (shouldShow) {
        managed.view.setBounds(this.viewportBounds);
        managed.view.setVisible(true);
        this.lastLeftBounds = { ...this.viewportBounds };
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
    groupId?: string | null;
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
    const workspaceId = options?.workspaceId || this.activeWorkspaceId;
    const groupId = options?.groupId ?? null;

    const managed: ManagedTab = {
      state: this.createDefaultTabState(
        id,
        normalized.url,
        options?.title || normalized.displayTitle,
        Boolean(options?.isPinned),
        workspaceId,
        groupId
      ),
      view: null,
      hasInternalOrigin: isInternal,
      isShowingInternalOrigin: isInternal,
    };

    if (managed.state.isPinned) {
      const firstUnpinned = this.tabs.findIndex((t) => !t.state.isPinned);
      if (firstUnpinned === -1) this.tabs.push(managed);
      else this.tabs.splice(firstUnpinned, 0, managed);
    } else {
      this.tabs.push(managed);
    }

    if (options?.activate !== false) {
      this.activeTabId = id;
    }

    if (!isInternal) {
      this.wakeTab(managed);
    }

    this.syncActiveViewVisibility();
    this.emitState(true);
    return this.getSnapshot();
  }

  private pushClosedRecord(target: ManagedTab): void {
    if (isInternalUrl(target.state.url)) return;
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

  public closeTab(tabId: string): TabsSnapshot {
    const idx = this.tabs.findIndex((t) => t.state.id === tabId);
    if (idx === -1) return this.getSnapshot();

    const target = this.tabs[idx];

    if (this.tabs.length === 1) {
      this.pushClosedRecord(target);
      this.destroyTabView(target);
      target.state = this.createDefaultTabState(
        target.state.id,
        INTERNAL_NEWTAB_URL,
        'New Tab',
        false,
        target.state.workspaceId,
        null
      );
      target.hasInternalOrigin = true;
      target.isShowingInternalOrigin = true;
      this.syncActiveViewVisibility();
      this.emitState(true);
      return this.getSnapshot();
    }

    this.pushClosedRecord(target);
    this.destroyTabView(target);
    this.tabs.splice(idx, 1);

    if (this.splitTabId === tabId) {
      this.splitTabId = null;
    }

    if (this.activeTabId === tabId) {
      const nextIdx = Math.max(0, Math.min(idx - 1, this.tabs.length - 1));
      const nextTab = this.tabs[nextIdx];
      this.activeTabId = nextTab.state.id;
      if (this.splitTabId === this.activeTabId) {
        this.splitTabId = null;
      }
      nextTab.state.lastActiveAt = Date.now();
      if (nextTab.state.isSuspended) {
        this.wakeTab(nextTab);
      }
    }

    this.pruneEmptyGroups();
    this.syncActiveViewVisibility();
    this.emitState(true);
    return this.getSnapshot();
  }

  public closeOtherTabs(keepTabId: string): TabsSnapshot {
    const keep = this.tabs.find((t) => t.state.id === keepTabId);
    if (!keep) return this.getSnapshot();

    const toClose = this.tabs.filter((t) => t.state.id !== keepTabId && !t.state.isPinned);
    for (const tab of toClose) {
      this.pushClosedRecord(tab);
      this.destroyTabView(tab);
    }

    this.tabs = this.tabs.filter((t) => t.state.id === keepTabId || t.state.isPinned);
    this.activeTabId = keep.state.id;
    keep.state.lastActiveAt = Date.now();
    if (keep.state.isSuspended) this.wakeTab(keep);

    this.pruneEmptyGroups();
    this.syncActiveViewVisibility();
    this.emitState(true);
    return this.getSnapshot();
  }

  public closeTabsToRight(tabId: string): TabsSnapshot {
    const idx = this.tabs.findIndex((t) => t.state.id === tabId);
    if (idx === -1 || idx >= this.tabs.length - 1) return this.getSnapshot();

    const rightTabs = this.tabs.slice(idx + 1).filter((t) => !t.state.isPinned);
    const rightIds = new Set(rightTabs.map((t) => t.state.id));

    for (const tab of rightTabs) {
      this.pushClosedRecord(tab);
      this.destroyTabView(tab);
    }

    this.tabs = this.tabs.filter((t) => !rightIds.has(t.state.id));
    if (!this.tabs.some((t) => t.state.id === this.activeTabId)) {
      this.activeTabId = this.tabs[Math.min(idx, this.tabs.length - 1)].state.id;
    }

    this.pruneEmptyGroups();
    this.syncActiveViewVisibility();
    this.emitState(true);
    return this.getSnapshot();
  }

  public selectTab(tabId: string): TabsSnapshot {
    const target = this.tabs.find((t) => t.state.id === tabId);
    if (!target) return this.getSnapshot();

    this.activeTabId = tabId;
    this.activeWorkspaceId = target.state.workspaceId;
    target.state.lastActiveAt = Date.now();

    // Expand group if user selects a tab inside a collapsed group
    if (target.state.groupId) {
      const grp = this.groups.find((g) => g.id === target.state.groupId);
      if (grp && grp.collapsed) grp.collapsed = false;
    }

    if (target.state.isSuspended && !isInternalUrl(target.state.url)) {
      this.wakeTab(target);
    }

    this.syncActiveViewVisibility();
    this.emitState(true);
    return this.getSnapshot();
  }

  public selectTabByPosition(oneBasedPos: number): TabsSnapshot {
    if (this.tabs.length === 0) return this.getSnapshot();
    // Cmd+9 jumps to the last tab (standard Chrome/Arc/Firefox convention)
    const targetIdx =
      oneBasedPos === 9 ? this.tabs.length - 1 : Math.min(oneBasedPos - 1, this.tabs.length - 1);
    if (targetIdx < 0) return this.getSnapshot();
    return this.selectTab(this.tabs[targetIdx].state.id);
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
      groupId: src.state.groupId,
      activate: true,
    });
  }

  public togglePinTab(tabId: string): TabsSnapshot {
    const idx = this.tabs.findIndex((t) => t.state.id === tabId);
    if (idx === -1) return this.getSnapshot();
    const [managed] = this.tabs.splice(idx, 1);
    managed.state.isPinned = !managed.state.isPinned;
    if (managed.state.isPinned) {
      managed.state.groupId = null;
      const firstUnpinned = this.tabs.findIndex((t) => !t.state.isPinned);
      if (firstUnpinned === -1) this.tabs.push(managed);
      else this.tabs.splice(firstUnpinned, 0, managed);
    } else {
      const firstUnpinned = this.tabs.findIndex((t) => !t.state.isPinned);
      if (firstUnpinned === -1) this.tabs.push(managed);
      else this.tabs.splice(firstUnpinned, 0, managed);
    }
    this.emitState(true);
    return this.getSnapshot();
  }

  public toggleMuteTab(tabId: string): TabsSnapshot {
    const managed = this.tabs.find((t) => t.state.id === tabId);
    if (!managed) return this.getSnapshot();
    managed.state.isMuted = !managed.state.isMuted;
    if (managed.view && !managed.view.webContents.isDestroyed()) {
      managed.view.webContents.setAudioMuted(managed.state.isMuted);
    }
    this.emitState(false);
    return this.getSnapshot();
  }

  public suspendTab(tabId: string): TabsSnapshot {
    const managed = this.tabs.find((t) => t.state.id === tabId);
    if (!managed) return this.getSnapshot();
    // Never suspend active tab, split tab, internal pages, or audible tabs
    if (
      managed.state.id === this.activeTabId ||
      managed.state.id === this.splitTabId ||
      isInternalUrl(managed.state.url) ||
      managed.state.isAudible ||
      managed.state.isSuspended
    ) {
      return this.getSnapshot();
    }
    this.destroyTabView(managed);
    managed.state.isSuspended = true;
    managed.state.isLoading = false;
    this.emitState(false);
    return this.getSnapshot();
  }

  public suspendIdleTabs(now = Date.now()): number {
    let suspendedCount = 0;
    for (const managed of this.tabs) {
      if (
        managed.state.id === this.activeTabId ||
        managed.state.id === this.splitTabId ||
        managed.state.isPinned ||
        managed.state.isAudible ||
        managed.state.isSuspended ||
        isInternalUrl(managed.state.url) ||
        !managed.view
      ) {
        continue;
      }
      if (now - managed.state.lastActiveAt >= this.idleSuspendMs) {
        this.destroyTabView(managed);
        managed.state.isSuspended = true;
        managed.state.isLoading = false;
        suspendedCount++;
      }
    }
    if (suspendedCount > 0) {
      this.emitState(false);
    }
    return suspendedCount;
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
    this.emitState(true);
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

  // ── Tab Groups ────────────────────────────────────────────────────────
  public createGroup(tabIds: string[], name: string, color?: string): TabsSnapshot {
    const validIds = new Set(tabIds.filter((id) => this.tabs.some((t) => t.state.id === id)));
    if (validIds.size === 0) return this.getSnapshot();

    const grp: TabGroup = {
      id: mkGroupId(),
      name: name.trim() || 'Group',
      color: color || GROUP_COLORS[this.groups.length % GROUP_COLORS.length],
      collapsed: false,
    };
    this.groups.push(grp);

    for (const managed of this.tabs) {
      if (validIds.has(managed.state.id) && !managed.state.isPinned) {
        managed.state.groupId = grp.id;
      }
    }

    this.emitState(true);
    return this.getSnapshot();
  }

  public updateGroup(groupId: string, updates: Partial<Omit<TabGroup, 'id'>>): TabsSnapshot {
    const grp = this.groups.find((g) => g.id === groupId);
    if (!grp) return this.getSnapshot();
    if (typeof updates.name === 'string' && updates.name.trim()) grp.name = updates.name.trim();
    if (typeof updates.color === 'string' && updates.color.trim()) grp.color = updates.color.trim();
    if (typeof updates.collapsed === 'boolean') grp.collapsed = updates.collapsed;
    this.emitState(true);
    return this.getSnapshot();
  }

  public deleteGroup(groupId: string): TabsSnapshot {
    this.groups = this.groups.filter((g) => g.id !== groupId);
    for (const managed of this.tabs) {
      if (managed.state.groupId === groupId) {
        managed.state.groupId = null;
      }
    }
    this.emitState(true);
    return this.getSnapshot();
  }

  public assignTabToGroup(tabId: string, groupId: string | null): TabsSnapshot {
    const managed = this.tabs.find((t) => t.state.id === tabId);
    if (!managed || managed.state.isPinned) return this.getSnapshot();
    if (groupId !== null && !this.groups.some((g) => g.id === groupId)) {
      return this.getSnapshot();
    }
    managed.state.groupId = groupId;
    this.pruneEmptyGroups();
    this.emitState(true);
    return this.getSnapshot();
  }

  private pruneEmptyGroups(): void {
    const usedIds = new Set(this.tabs.map((t) => t.state.groupId).filter(Boolean));
    this.groups = this.groups.filter((g) => usedIds.has(g.id));
  }

  // ── Navigation ────────────────────────────────────────────────────────
  public navigate(
    tabId: string,
    rawInput: string,
    searchEngineUrl: string = DEFAULT_SEARCH_ENGINE_URL
  ): TabsSnapshot {
    const managed =
      this.tabs.find((t) => t.state.id === tabId) ||
      this.tabs.find((t) => t.state.id === this.activeTabId);
    if (!managed) return this.getSnapshot();

    const normalized = normalizeAddressInput(rawInput, searchEngineUrl);
    if (!normalized) return this.getSnapshot();

    if (normalized.isSearch && !this.isPrivate) {
      this.repository?.recordSearch(rawInput.trim(), searchEngineUrl);
    }

    managed.state.lastActiveAt = Date.now();

    if (isInternalUrl(normalized.url)) {
      managed.isShowingInternalOrigin = true;
      managed.hasInternalOrigin = true;
      managed.state.isSuspended = false;
      managed.state.url = normalized.url;
      managed.state.title = normalized.displayTitle;
      managed.state.favicon = '';
      managed.state.isLoading = false;
      managed.state.error = null;
      this.syncNavCapabilities(managed);
      this.syncActiveViewVisibility();
      this.emitState(true);
      return this.getSnapshot();
    }

    if (!managed.view) {
      managed.view = this.createWebContentsView(managed);
    }

    managed.isShowingInternalOrigin = false;
    managed.state.isSuspended = false;
    managed.state.url = normalized.url;
    managed.state.title = normalized.displayTitle;
    managed.state.isLoading = true;
    managed.state.error = null;
    this.syncNavCapabilities(managed);
    this.syncActiveViewVisibility();
    this.emitState(true);

    void managed.view.webContents.loadURL(normalized.url).catch(() => {});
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
      managed.isShowingInternalOrigin = true;
      managed.state.url = INTERNAL_NEWTAB_URL;
      managed.state.title = 'New Tab';
      managed.state.favicon = '';
      managed.state.isLoading = false;
      managed.state.error = null;
      this.syncNavCapabilities(managed);
      this.syncActiveViewVisibility();
      this.emitState(true);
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
      managed.state.title =
        currentEntry?.title || managed.view.webContents.getTitle() || getHostnameTitle(managed.state.url);
      managed.state.error = null;
      this.syncNavCapabilities(managed);
      this.syncActiveViewVisibility();
      this.emitState(true);
    } else if (nav.canGoForward()) {
      managed.state.error = null;
      nav.goForward();
    }
    return this.getSnapshot();
  }

  public reload(tabId?: string): TabsSnapshot {
    const managed = this.tabs.find((t) => t.state.id === (tabId || this.activeTabId));
    if (!managed || managed.isShowingInternalOrigin || isInternalUrl(managed.state.url)) {
      return this.getSnapshot();
    }
    if (managed.state.isSuspended || !managed.view || managed.view.webContents.isDestroyed()) {
      this.wakeTab(managed);
      this.syncActiveViewVisibility();
      this.emitState(false);
      return this.getSnapshot();
    }
    managed.state.error = null;
    managed.state.isLoading = true;
    this.syncActiveViewVisibility();
    this.emitState(false);
    if (managed.view.webContents.getURL() && managed.view.webContents.getURL() !== 'about:blank') {
      managed.view.webContents.reload();
    } else {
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
    this.emitState(false);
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
    if (!this.hostWindow.isDestroyed()) {
      if (this.hostWindow.webContents.isDevToolsOpened()) {
        this.hostWindow.webContents.closeDevTools();
      } else {
        this.hostWindow.webContents.openDevTools({ mode: 'detach' });
      }
    }
  }

  // ── Phase 5 Browser Tools (Find, Zoom, Print, Save PDF, View Source, Download) ──
  public findInPage(
    text: string,
    options?: { forward?: boolean; findNext?: boolean; matchCase?: boolean }
  ): void {
    const managed = this.tabs.find((t) => t.state.id === this.activeTabId);
    if (!managed?.view || managed.view.webContents.isDestroyed() || managed.isShowingInternalOrigin) {
      return;
    }
    if (!text) {
      managed.view.webContents.stopFindInPage('clearSelection');
      return;
    }
    this.syncActiveViewVisibility();
    managed.view.webContents.findInPage(text, {
      forward: options?.forward ?? true,
      findNext: options?.findNext ?? false,
      matchCase: options?.matchCase ?? false,
    });
  }

  public stopFindInPage(): void {
    const managed = this.tabs.find((t) => t.state.id === this.activeTabId);
    if (managed?.view && !managed.view.webContents.isDestroyed()) {
      managed.view.webContents.stopFindInPage('clearSelection');
    }
  }

  public setZoom(factor: number, tabId?: string): TabsSnapshot {
    const managed = this.tabs.find((t) => t.state.id === (tabId || this.activeTabId));
    if (!managed) return this.getSnapshot();
    const clamped = Math.min(3, Math.max(0.25, Math.round(factor * 100) / 100));
    managed.state.zoomFactor = clamped;
    if (managed.view && !managed.view.webContents.isDestroyed()) {
      managed.view.webContents.setZoomFactor(clamped);
    }
    this.emitState(false);
    return this.getSnapshot();
  }

  public adjustZoom(delta: number, tabId?: string): TabsSnapshot {
    const managed = this.tabs.find((t) => t.state.id === (tabId || this.activeTabId));
    const current = managed?.state.zoomFactor ?? 1;
    return this.setZoom(current + delta, tabId);
  }

  public print(tabId?: string): void {
    const managed = this.tabs.find((t) => t.state.id === (tabId || this.activeTabId));
    if (managed?.view && !managed.view.webContents.isDestroyed() && !managed.isShowingInternalOrigin) {
      managed.view.webContents.print({ silent: false, printBackground: true });
    }
  }

  public async savePdf(tabId?: string, explicitOutputPath?: string): Promise<{ saved: boolean; filePath?: string }> {
    const managed = this.tabs.find((t) => t.state.id === (tabId || this.activeTabId));
    if (!managed?.view || managed.view.webContents.isDestroyed() || managed.isShowingInternalOrigin) {
      return { saved: false };
    }

    let filePath = explicitOutputPath;
    if (!filePath) {
      const safeTitle = (managed.state.title || 'page').replace(/[/\\?%*:|"<>]/g, '_').slice(0, 60);
      const res = await dialog.showSaveDialog(this.hostWindow, {
        title: 'Save Page as PDF',
        defaultPath: `${safeTitle}.pdf`,
        filters: [{ name: 'PDF Document', extensions: ['pdf'] }],
      });
      if (res.canceled || !res.filePath) return { saved: false };
      filePath = res.filePath;
    }

    const pdfBuffer = await managed.view.webContents.printToPDF({
      printBackground: true,
      pageSize: 'A4',
    });
    writeFileSync(filePath, pdfBuffer);
    return { saved: true, filePath };
  }

  public viewSource(tabId?: string): TabsSnapshot {
    const managed = this.tabs.find((t) => t.state.id === (tabId || this.activeTabId));
    if (!managed || isInternalUrl(managed.state.url) || managed.state.url.startsWith('view-source:')) {
      return this.getSnapshot();
    }
    return this.createTab({
      url: `view-source:${managed.state.url}`,
      title: `Source: ${managed.state.title}`,
      workspaceId: managed.state.workspaceId,
      activate: true,
    });
  }

  public downloadUrl(url: string): void {
    if (!isSafeNavigationUrl(url) || isInternalUrl(url)) return;
    const active = this.tabs.find((t) => t.state.id === this.activeTabId);
    if (active?.view && !active.view.webContents.isDestroyed()) {
      active.view.webContents.downloadURL(url);
      return;
    }
    if (!this.hostWindow.isDestroyed()) {
      this.hostWindow.webContents.session.downloadURL(url);
    }
  }

  // ── Phase 8 Distinctive Features: Split View, Smart Reader, Snapshots, Resource Monitor ──
  public setSplitView(secondaryTabId: string | null): TabsSnapshot {
    if (!secondaryTabId || secondaryTabId === this.activeTabId) {
      this.splitTabId = null;
      this.syncActiveViewVisibility();
      this.emitState(false);
      return this.getSnapshot();
    }

    const target = this.tabs.find((t) => t.state.id === secondaryTabId);
    if (!target || isInternalUrl(target.state.url)) {
      this.splitTabId = null;
      this.syncActiveViewVisibility();
      this.emitState(false);
      return this.getSnapshot();
    }

    this.splitTabId = target.state.id;
    target.state.lastActiveAt = Date.now();
    if (target.state.isSuspended || !target.view) {
      this.wakeTab(target);
    }
    this.syncActiveViewVisibility();
    this.emitState(false);
    return this.getSnapshot();
  }

  public setSplitRatio(ratio: number): TabsSnapshot {
    this.splitRatio = Math.min(0.75, Math.max(0.25, Math.round(ratio * 100) / 100));
    this.syncActiveViewVisibility();
    this.emitState(false);
    return this.getSnapshot();
  }

  public swapSplitView(): TabsSnapshot {
    if (!this.splitTabId || this.splitTabId === this.activeTabId) {
      return this.getSnapshot();
    }
    const prevActive = this.activeTabId;
    this.activeTabId = this.splitTabId;
    this.splitTabId = prevActive;
    this.syncActiveViewVisibility();
    this.emitState(false);
    return this.getSnapshot();
  }

  public async extractReaderArticle(tabId?: string): Promise<ReaderArticle | null> {
    const managed = this.tabs.find((t) => t.state.id === (tabId || this.activeTabId));
    if (!managed?.view || managed.view.webContents.isDestroyed() || managed.isShowingInternalOrigin) {
      return null;
    }

    const script = `(() => {
      const root = document.querySelector('article') || document.querySelector('main') || document.querySelector('[role="main"]') || document.body;
      if (!root) return null;
      const clone = root.cloneNode(true);
      clone.querySelectorAll('script, style, noscript, iframe, nav, footer, aside, header, form, button, svg, [aria-hidden="true"]').forEach(el => el.remove());

      const blocks = [];
      const seen = new Set();
      const nodes = clone.querySelectorAll('h1, h2, h3, p, blockquote, li');
      nodes.forEach((node) => {
        const text = (node.innerText || node.textContent || '').replace(/\\s+/g, ' ').trim();
        if (!text) return;
        const tag = node.tagName.toLowerCase();
        if ((tag === 'p' || tag === 'li') && text.length < 25) return;
        if (seen.has(text)) return;
        seen.add(text);
        if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'p' || tag === 'blockquote' || tag === 'li') {
          blocks.push({ type: tag, text });
        }
      });

      const title =
        (document.querySelector('meta[property="og:title"]')?.getAttribute('content')) ||
        (document.querySelector('article h1, main h1, h1')?.textContent || '').trim() ||
        document.title ||
        location.hostname;
      const byline =
        (document.querySelector('meta[name="author"]')?.getAttribute('content')) ||
        (document.querySelector('[rel="author"], .author, .byline')?.textContent || '').trim() ||
        '';
      const siteName =
        (document.querySelector('meta[property="og:site_name"]')?.getAttribute('content')) ||
        location.hostname.replace(/^www\\./, '');
      const excerpt =
        (document.querySelector('meta[name="description"]')?.getAttribute('content')) ||
        (blocks.find(b => b.type === 'p')?.text || '').slice(0, 220);

      const fullText = blocks.map(b => b.text).join(' ');
      const wordCount = fullText ? fullText.split(/\\s+/).filter(Boolean).length : 0;
      const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 220));

      return {
        title: title.slice(0, 240),
        byline: byline.slice(0, 120),
        siteName: siteName.slice(0, 120),
        url: location.href,
        excerpt,
        wordCount,
        readingTimeMinutes,
        blocks: blocks.slice(0, 250),
      };
    })()`;

    try {
      const result = (await managed.view.webContents.executeJavaScript(script, true)) as ReaderArticle | null;
      if (!result || !Array.isArray(result.blocks)) return null;
      return result;
    } catch {
      return null;
    }
  }

  public getResourceMetrics(): ResourceMetricsSnapshot {
    const appMetrics = app.getAppMetrics();
    const pidMap = new Map<number, { memoryMB: number; cpuPercent: number }>();

    let totalMemoryMB = 0;
    let totalCpuPercent = 0;

    const processes: ProcessMetricEntry[] = appMetrics.map((m) => {
      const memMB = Math.round(((m.memory?.workingSetSize || 0) / 1024) * 10) / 10;
      const cpu = Math.round((m.cpu?.percentCPUUsage || 0) * 10) / 10;
      totalMemoryMB += memMB;
      totalCpuPercent += cpu;
      pidMap.set(m.pid, { memoryMB: memMB, cpuPercent: cpu });
      return {
        pid: m.pid,
        type: m.type,
        name: m.name || m.type,
        memoryMB: memMB,
        cpuPercent: cpu,
      };
    });

    const tabs: TabResourceEntry[] = this.tabs.map((managed) => {
      const isInternal = isInternalUrl(managed.state.url) || managed.isShowingInternalOrigin;
      const hasLiveView = Boolean(managed.view && !managed.view.webContents.isDestroyed());
      const osPid = hasLiveView ? managed.view!.webContents.getOSProcessId() : null;
      const proc = osPid !== null ? pidMap.get(osPid) : undefined;

      let status: TabResourceEntry['status'] = 'background';
      if (isInternal) status = 'internal';
      else if (managed.state.isSuspended || !hasLiveView) status = 'suspended';
      else if (managed.state.id === this.activeTabId) status = 'active';
      else if (managed.state.id === this.splitTabId) status = 'split';

      return {
        tabId: managed.state.id,
        title: managed.state.title,
        url: managed.state.url,
        workspaceId: managed.state.workspaceId,
        status,
        osPid,
        memoryMB: proc?.memoryMB ?? 0,
        cpuPercent: proc?.cpuPercent ?? 0,
        isSuspended: managed.state.isSuspended,
        isAudible: managed.state.isAudible,
      };
    });

    return {
      capturedAt: new Date().toISOString(),
      totalMemoryMB: Math.round(totalMemoryMB * 10) / 10,
      totalCpuPercent: Math.round(totalCpuPercent * 10) / 10,
      processCount: processes.length,
      splitLayout: {
        active: Boolean(this.lastLeftBounds && this.lastRightBounds),
        leftBounds: this.lastLeftBounds ? { ...this.lastLeftBounds } : null,
        rightBounds: this.lastRightBounds ? { ...this.lastRightBounds } : null,
      },
      tabs,
      processes: processes.sort((a, b) => b.memoryMB - a.memoryMB),
    };
  }

  public listSessionSnapshots(): SessionSnapshotMeta[] {
    return this.repository?.listSessionSnapshots() ?? [];
  }

  public saveSessionSnapshot(name: string): SessionSnapshotMeta {
    if (!this.repository) {
      throw new Error('Session snapshots require a persistent profile database.');
    }
    return this.repository.saveSessionSnapshot(name, this.buildPersistedSession());
  }

  public restoreSessionSnapshot(id: string): TabsSnapshot {
    if (!this.repository) return this.getSnapshot();
    const payload = this.repository.loadSessionSnapshotPayload(id);
    if (!payload) return this.getSnapshot();

    // Tear down existing views cleanly
    this.splitTabId = null;
    for (const managed of this.tabs) {
      this.destroyTabView(managed);
    }
    this.tabs = [];
    this.groups = (payload.groups || []).map((g) => ({ ...g }));
    this.closedTabStack = [];
    this.activeTabId = payload.activeTabId;

    for (const rec of payload.tabs) {
      const internal = isInternalUrl(rec.url);
      const isActive = rec.id === payload.activeTabId;
      const shouldStartSuspended = !internal && !isActive;

      const managed: ManagedTab = {
        state: {
          ...this.createDefaultTabState(
            rec.id,
            rec.url,
            rec.title,
            rec.isPinned,
            rec.workspaceId,
            rec.groupId,
            shouldStartSuspended
          ),
          favicon: rec.favicon || '',
        },
        view: null,
        hasInternalOrigin: internal,
        isShowingInternalOrigin: internal,
      };
      this.tabs.push(managed);

      if (isActive && !internal) {
        this.wakeTab(managed);
      }
    }

    if (this.tabs.length > 0 && !this.tabs.some((t) => t.state.id === this.activeTabId)) {
      this.activeTabId = this.tabs[0].state.id;
    }
    const active = this.tabs.find((t) => t.state.id === this.activeTabId);
    if (active) this.activeWorkspaceId = active.state.workspaceId;

    this.syncActiveViewVisibility();
    this.emitState(true);
    return this.getSnapshot();
  }

  public deleteSessionSnapshot(id: string): SessionSnapshotMeta[] {
    if (!this.repository) return [];
    return this.repository.deleteSessionSnapshot(id);
  }

  public destroy(): void {
    this.persistNow();
    this.isDestroyed = true;
    if (this.persistTimer) {
      clearTimeout(this.persistTimer);
      this.persistTimer = null;
    }
    if (this.suspendInterval) {
      clearInterval(this.suspendInterval);
      this.suspendInterval = null;
    }
    for (const managed of this.tabs) {
      this.destroyTabView(managed);
    }
    this.tabs = [];
  }
}
