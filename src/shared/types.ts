export interface NavigationError {
  code: number;
  description: string;
  url: string;
}

export interface TabGroup {
  id: string;
  name: string;
  color: string;
  collapsed: boolean;
}

export interface TabState {
  id: string;
  title: string;
  url: string;
  favicon: string;
  isPinned: boolean;
  isLoading: boolean;
  isMuted: boolean;
  isAudible: boolean;
  isSuspended: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  zoomFactor: number;
  workspaceId: string;
  groupId: string | null;
  lastActiveAt: number;
  error: NavigationError | null;
}

export interface FindResultEvent {
  tabId: string;
  activeMatchOrdinal: number;
  matches: number;
  finalUpdate: boolean;
}

export type DownloadStatus = 'active' | 'paused' | 'completed' | 'cancelled' | 'interrupted';

export interface DownloadRecord {
  id: string;
  filename: string;
  url: string;
  savePath: string;
  totalBytes: number;
  receivedBytes: number;
  progress: number;
  speedBytesPerSec: number;
  status: DownloadStatus;
  canResume: boolean;
  startedAt: string;
  completedAt: string | null;
}

export interface BlockedRequestEntry {
  url: string;
  host: string;
  resourceType: string;
  blockedAt: string;
}

export interface PrivacyStats {
  enabled: boolean;
  totalBlocked: number;
  allowlistedHosts: string[];
  recentBlocked: BlockedRequestEntry[];
  engineName: string;
}

export interface SitePermissionRecord {
  origin: string;
  permission: string;
  decision: 'allow' | 'deny';
  updatedAt: string;
}

export interface CookieDomainSummary {
  domain: string;
  count: number;
}

export interface CredentialMeta {
  id: string;
  origin: string;
  siteName: string;
  username: string;
  createdAt: string;
  updatedAt: string;
  osEncryptionAvailable: boolean;
}

export interface InstalledExtension {
  id: string;
  electronId: string;
  name: string;
  version: string;
  description: string;
  path: string;
  permissions: string[];
  popupPath: string;
  enabled: boolean;
  isPinned: boolean;
  isLoaded: boolean;
  installedAt: string;
}

export interface TabsSnapshot {
  tabs: TabState[];
  groups: TabGroup[];
  activeTabId: string;
  splitTabId: string | null;
  splitRatio: number;
  activeWorkspaceId: string;
  canRestoreTab: boolean;
}

export interface SessionSnapshotMeta {
  id: string;
  name: string;
  tabCount: number;
  tabsPreview: Array<{ title: string; url: string }>;
  createdAt: string;
}

export interface ReaderBlock {
  type: 'h1' | 'h2' | 'h3' | 'p' | 'blockquote' | 'li';
  text: string;
}

export interface ReaderArticle {
  title: string;
  byline: string;
  siteName: string;
  url: string;
  excerpt: string;
  wordCount: number;
  readingTimeMinutes: number;
  blocks: ReaderBlock[];
}

export interface ProcessMetricEntry {
  pid: number;
  type: string;
  name: string;
  memoryMB: number;
  cpuPercent: number;
}

export interface TabResourceEntry {
  tabId: string;
  title: string;
  url: string;
  workspaceId: string;
  status: 'active' | 'split' | 'background' | 'suspended' | 'internal';
  osPid: number | null;
  memoryMB: number;
  cpuPercent: number;
  isSuspended: boolean;
  isAudible: boolean;
}

export interface ResourceMetricsSnapshot {
  capturedAt: string;
  totalMemoryMB: number;
  totalCpuPercent: number;
  processCount: number;
  splitLayout: {
    active: boolean;
    leftBounds: ViewportBounds | null;
    rightBounds: ViewportBounds | null;
  };
  tabs: TabResourceEntry[];
  processes: ProcessMetricEntry[];
}

export interface ProfileRecord {
  id: string;
  name: string;
  avatar: string;
  color: string;
  partition: string;
  isActive: boolean;
}

export interface ProfileChangedEvent {
  profile: ProfileRecord;
  isPrivate: boolean;
}

export interface ViewportBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface WindowState {
  isMaximized: boolean;
  isFullScreen: boolean;
  platform: string;
  isPrivate: boolean;
  profileId: string;
  profileName: string;
}

export type HistoryDateFilter = 'all' | 'today' | 'week' | 'month';

export interface HistoryItem {
  id: string;
  url: string;
  title: string;
  favicon: string;
  visitCount: number;
  visitedAt: string;
}

export interface SearchHistoryItem {
  id: string;
  query: string;
  engine: string;
  searchedAt: string;
}

export interface BookmarkItem {
  id: string;
  url: string;
  title: string;
  folder: string;
  favicon: string;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceItem {
  id: string;
  label: string;
  icon: string;
  color: string;
}

export interface ShortcutItem {
  id: string;
  title: string;
  url: string;
  domain: string;
}

export interface TaskItem {
  id: string;
  text: string;
  completed: boolean;
  category: string;
  priority: string;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  category: string;
  updatedAt: string;
}

export interface HydratedBrowserData {
  preferences: Record<string, unknown>;
  workspaces: WorkspaceItem[];
  activeWorkspaceId: string;
  bookmarks: BookmarkItem[];
  folders: string[];
  history: HistoryItem[];
  searchHistory: SearchHistoryItem[];
  shortcuts: ShortcutItem[];
  tasks: TaskItem[];
  notes: NoteItem[];
}

export interface HistoryVisitEvent {
  tabId: string;
  url: string;
  title: string;
  visitedAt: string;
}

export interface AppInfo {
  version: string;
  electronVersion: string;
  chromeVersion: string;
  nodeVersion: string;
  platform: string;
}

export interface SpatialNode {
  id: string;
  spaceId: string;
  nodeType: 'tab' | 'note' | 'bookmark' | 'group';
  refId: string;
  title: string;
  url: string;
  content: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  collapsed: boolean;
  updatedAt: string;
}

export interface CanvasLayout {
  spaceId: string;
  viewportX: number;
  viewportY: number;
  viewportZoom: number;
  gridSnap: boolean;
  updatedAt: string;
}

export interface SpaceCanvasData {
  layout: CanvasLayout;
  nodes: SpatialNode[];
}

export interface ProfileMenuItem {
  id: string;
  name: string;
  avatar: string;
  isActive: boolean;
}

export type ShortcutAction =
  | 'focus-address-bar'
  | 'new-tab'
  | 'close-tab'
  | 'restore-closed-tab'
  | 'bookmark-active'
  | 'find-in-page'
  | 'open-downloads'
  | 'open-history'
  | 'open-bookmarks'
  | 'open-extensions'
  | 'open-snapshots'
  | 'open-monitor'
  | 'open-privacy'
  | 'open-passwords'
  | 'open-customize'
  | 'open-settings'
  | 'open-help'
  | 'open-about'
  | 'open-quick-commands'
  | 'toggle-sidebar'
  | 'toggle-vertical-tabs'
  | 'toggle-focus-mode'
  | 'toggle-split-view'
  | 'toggle-reader-mode'
  | 'reload'
  | 'stop'
  | 'go-back'
  | 'go-forward'
  | 'toggle-devtools'
  | 'switch-tab-next'
  | 'switch-tab-prev';

export interface LumenAPI {
  tabs: {
    getState: () => Promise<TabsSnapshot>;
    create: (options?: {
      url?: string;
      title?: string;
      isPinned?: boolean;
      workspaceId?: string;
      groupId?: string | null;
      activate?: boolean;
    }) => Promise<TabsSnapshot>;
    close: (tabId: string) => Promise<TabsSnapshot>;
    closeOthers: (tabId: string) => Promise<TabsSnapshot>;
    closeToRight: (tabId: string) => Promise<TabsSnapshot>;
    select: (tabId: string) => Promise<TabsSnapshot>;
    duplicate: (tabId: string) => Promise<TabsSnapshot>;
    pin: (tabId: string) => Promise<TabsSnapshot>;
    mute: (tabId: string) => Promise<TabsSnapshot>;
    suspend: (tabId: string) => Promise<TabsSnapshot>;
    suspendInactive: () => Promise<TabsSnapshot>;
    reorder: (fromIndex: number, toIndex: number) => Promise<TabsSnapshot>;
    restoreClosed: () => Promise<TabsSnapshot>;
    navigate: (tabId: string, rawInput: string, searchEngine?: string) => Promise<TabsSnapshot>;
    goBack: (tabId?: string) => Promise<TabsSnapshot>;
    goForward: (tabId?: string) => Promise<TabsSnapshot>;
    reload: (tabId?: string) => Promise<TabsSnapshot>;
    stop: (tabId?: string) => Promise<TabsSnapshot>;
    createGroup: (tabIds: string[], name: string, color?: string) => Promise<TabsSnapshot>;
    updateGroup: (groupId: string, updates: Partial<Omit<TabGroup, 'id'>>) => Promise<TabsSnapshot>;
    deleteGroup: (groupId: string) => Promise<TabsSnapshot>;
    assignGroup: (tabId: string, groupId: string | null) => Promise<TabsSnapshot>;
    setViewportBounds: (bounds: ViewportBounds) => Promise<void>;
    setViewportVisible: (visible: boolean) => Promise<void>;
    openDevTools: (tabId?: string) => Promise<void>;
    setWorkspace: (workspaceId: string) => Promise<TabsSnapshot>;
    moveToWorkspace: (tabId: string, workspaceId: string) => Promise<TabsSnapshot>;
    findInPage: (text: string, options?: { forward?: boolean; findNext?: boolean; matchCase?: boolean }) => Promise<void>;
    stopFindInPage: () => Promise<void>;
    setZoom: (factor: number, tabId?: string) => Promise<TabsSnapshot>;
    print: (tabId?: string) => Promise<void>;
    savePdf: (tabId?: string) => Promise<{ saved: boolean; filePath?: string }>;
    viewSource: (tabId?: string) => Promise<TabsSnapshot>;
    setSplitView: (secondaryTabId: string | null) => Promise<TabsSnapshot>;
    setSplitRatio: (ratio: number) => Promise<TabsSnapshot>;
    swapSplitView: () => Promise<TabsSnapshot>;
    extractReader: (tabId?: string) => Promise<ReaderArticle | null>;
    getMetrics: () => Promise<ResourceMetricsSnapshot>;
    onStateUpdated: (callback: (snapshot: TabsSnapshot) => void) => () => void;
    onHistoryVisit: (callback: (visit: HistoryVisitEvent) => void) => () => void;
    onFindResult: (callback: (result: FindResultEvent) => void) => () => void;
  };
  snapshots: {
    list: () => Promise<SessionSnapshotMeta[]>;
    save: (name: string) => Promise<SessionSnapshotMeta>;
    restore: (id: string) => Promise<TabsSnapshot>;
    delete: (id: string) => Promise<SessionSnapshotMeta[]>;
  };
  downloads: {
    list: () => Promise<DownloadRecord[]>;
    pause: (id: string) => Promise<DownloadRecord[]>;
    resume: (id: string) => Promise<DownloadRecord[]>;
    cancel: (id: string) => Promise<DownloadRecord[]>;
    retry: (id: string) => Promise<DownloadRecord[]>;
    openFile: (id: string) => Promise<void>;
    revealFile: (id: string) => Promise<void>;
    remove: (id: string) => Promise<DownloadRecord[]>;
    clearCompleted: () => Promise<DownloadRecord[]>;
    chooseDir: () => Promise<string | null>;
    getDir: () => Promise<string>;
    onUpdated: (callback: (downloads: DownloadRecord[]) => void) => () => void;
  };
  security: {
    getPrivacyStats: () => Promise<PrivacyStats>;
    setTrackerBlocking: (enabled: boolean) => Promise<PrivacyStats>;
    toggleSiteAllowlist: (host: string) => Promise<PrivacyStats>;
    refreshFilters: () => Promise<PrivacyStats>;
    listPermissions: () => Promise<SitePermissionRecord[]>;
    revokePermission: (origin: string, permission: string) => Promise<SitePermissionRecord[]>;
    listCookieDomains: () => Promise<CookieDomainSummary[]>;
    clearDomainCookies: (domain: string) => Promise<CookieDomainSummary[]>;
    clearAllSiteData: () => Promise<void>;
    listCredentials: () => Promise<{ available: boolean; items: CredentialMeta[] }>;
    saveCredential: (input: { origin: string; siteName: string; username: string; password: string }) => Promise<CredentialMeta>;
    revealCredential: (id: string) => Promise<string | null>;
    deleteCredential: (id: string) => Promise<void>;
    onStatsUpdated: (callback: (stats: PrivacyStats) => void) => () => void;
  };
  extensions: {
    list: () => Promise<InstalledExtension[]>;
    installFromPicker: () => Promise<{ installed: boolean; extension?: InstalledExtension; error?: string; canceled?: boolean }>;
    installFromPath: (dirPath: string) => Promise<{ installed: boolean; extension?: InstalledExtension; error?: string }>;
    toggle: (id: string) => Promise<InstalledExtension[]>;
    togglePin: (id: string) => Promise<InstalledExtension[]>;
    remove: (id: string) => Promise<InstalledExtension[]>;
    openPopup: (id: string) => Promise<void>;
  };
  profiles: {
    list: () => Promise<ProfileRecord[]>;
    create: (name: string, avatar?: string, color?: string) => Promise<ProfileRecord>;
    switch: (profileId: string) => Promise<{ profile: ProfileRecord; tabs: TabsSnapshot }>;
    delete: (profileId: string) => Promise<ProfileRecord[]>;
    openPrivateWindow: () => Promise<void>;
    onChanged: (callback: (event: ProfileChangedEvent) => void) => () => void;
  };
  window: {
    getState: () => Promise<WindowState>;
    minimize: () => Promise<void>;
    maximize: () => Promise<void>;
    close: () => Promise<void>;
    newWindow: () => Promise<void>;
    showTabContextMenu: (tabId: string) => Promise<void>;
    showProfileMenu: (profiles: ProfileMenuItem[]) => Promise<string | null>;
    showBrowserMenu: () => Promise<void>;
    onStateUpdated: (callback: (state: WindowState) => void) => () => void;
    onShortcut: (callback: (action: ShortcutAction) => void) => () => void;
  };
  data: {
    hydrate: () => Promise<HydratedBrowserData>;
    listHistory: (options?: { query?: string; dateFilter?: HistoryDateFilter; limit?: number }) => Promise<HistoryItem[]>;
    removeHistory: (id: string) => Promise<void>;
    clearHistory: (range?: 'all' | 'hour' | 'day' | 'week') => Promise<void>;
    listSearchHistory: (limit?: number) => Promise<SearchHistoryItem[]>;
    listBookmarks: (options?: { query?: string; folder?: string }) => Promise<BookmarkItem[]>;
    addBookmark: (input: { url: string; title: string; folder?: string; favicon?: string; isPinned?: boolean }) => Promise<BookmarkItem | null>;
    updateBookmark: (id: string, updates: Partial<Pick<BookmarkItem, 'title' | 'url' | 'folder' | 'isPinned'>>) => Promise<BookmarkItem | null>;
    toggleBookmarkPin: (id: string) => Promise<void>;
    removeBookmark: (id: string) => Promise<void>;
    exportBookmarks: () => Promise<{ exported: boolean; filePath?: string; count?: number }>;
    importBookmarks: () => Promise<{ imported: number; skipped: number; canceled?: boolean }>;
    createFolder: (name: string) => Promise<string[]>;
    deleteFolder: (name: string) => Promise<string[]>;
    addWorkspace: (label: string) => Promise<WorkspaceItem>;
    renameWorkspace: (id: string, label: string) => Promise<void>;
    updateWorkspace: (id: string, updates: { label?: string; icon?: string; color?: string }) => Promise<WorkspaceItem | null>;
    deleteWorkspace: (id: string) => Promise<void>;
    switchWorkspace: (id: string) => Promise<void>;
    updatePreferences: (updates: Record<string, unknown>) => Promise<Record<string, unknown>>;
    resetPreferences: () => Promise<void>;
    saveShortcuts: (items: ShortcutItem[]) => Promise<ShortcutItem[]>;
    saveTasks: (items: TaskItem[]) => Promise<TaskItem[]>;
    saveNotes: (items: NoteItem[]) => Promise<NoteItem[]>;
    clearBrowsingData: (options: { history?: boolean; searchHistory?: boolean; bookmarks?: boolean; range?: 'all' | 'hour' | 'day' | 'week' }) => Promise<void>;
    onChanged: (callback: (scope: string) => void) => () => void;
  };
  spaces: {
    getCanvas: (spaceId: string) => Promise<SpaceCanvasData>;
    upsertNode: (node: Omit<SpatialNode, 'updatedAt'>) => Promise<SpaceCanvasData>;
    deleteNode: (spaceId: string, nodeId: string) => Promise<SpaceCanvasData>;
    saveLayout: (layout: Omit<CanvasLayout, 'updatedAt'>) => Promise<CanvasLayout>;
  };
  app: {
    getInfo: () => Promise<AppInfo>;
  };
}
