import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';
import { IPC_CHANNELS } from '@shared/ipcChannels';
import type {
  DownloadRecord,
  FindResultEvent,
  HistoryVisitEvent,
  LumenAPI,
  PrivacyStats,
  ProfileChangedEvent,
  ProfileMenuItem,
  ShortcutAction,
  TabsSnapshot,
  ViewportBounds,
  WindowState,
} from '@shared/types';

function subscribe<T>(channel: string, callback: (payload: T) => void): () => void {
  const listener = (_event: IpcRendererEvent, payload: T) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => {
    ipcRenderer.removeListener(channel, listener);
  };
}

const lumenAPI: LumenAPI = {
  tabs: {
    getState: () => ipcRenderer.invoke(IPC_CHANNELS.TABS.GET_STATE),
    create: (options) => ipcRenderer.invoke(IPC_CHANNELS.TABS.CREATE, options),
    close: (tabId) => ipcRenderer.invoke(IPC_CHANNELS.TABS.CLOSE, tabId),
    closeOthers: (tabId) => ipcRenderer.invoke(IPC_CHANNELS.TABS.CLOSE_OTHERS, tabId),
    closeToRight: (tabId) => ipcRenderer.invoke(IPC_CHANNELS.TABS.CLOSE_TO_RIGHT, tabId),
    select: (tabId) => ipcRenderer.invoke(IPC_CHANNELS.TABS.SELECT, tabId),
    duplicate: (tabId) => ipcRenderer.invoke(IPC_CHANNELS.TABS.DUPLICATE, tabId),
    pin: (tabId) => ipcRenderer.invoke(IPC_CHANNELS.TABS.PIN, tabId),
    mute: (tabId) => ipcRenderer.invoke(IPC_CHANNELS.TABS.MUTE, tabId),
    suspend: (tabId) => ipcRenderer.invoke(IPC_CHANNELS.TABS.SUSPEND, tabId),
    reorder: (fromIndex, toIndex) => ipcRenderer.invoke(IPC_CHANNELS.TABS.REORDER, fromIndex, toIndex),
    restoreClosed: () => ipcRenderer.invoke(IPC_CHANNELS.TABS.RESTORE_CLOSED),
    navigate: (tabId, rawInput, searchEngine) =>
      ipcRenderer.invoke(IPC_CHANNELS.TABS.NAVIGATE, tabId, rawInput, searchEngine),
    goBack: (tabId) => ipcRenderer.invoke(IPC_CHANNELS.TABS.GO_BACK, tabId),
    goForward: (tabId) => ipcRenderer.invoke(IPC_CHANNELS.TABS.GO_FORWARD, tabId),
    reload: (tabId) => ipcRenderer.invoke(IPC_CHANNELS.TABS.RELOAD, tabId),
    stop: (tabId) => ipcRenderer.invoke(IPC_CHANNELS.TABS.STOP, tabId),
    createGroup: (tabIds, name, color) =>
      ipcRenderer.invoke(IPC_CHANNELS.TABS.CREATE_GROUP, tabIds, name, color),
    updateGroup: (groupId, updates) =>
      ipcRenderer.invoke(IPC_CHANNELS.TABS.UPDATE_GROUP, groupId, updates),
    deleteGroup: (groupId) => ipcRenderer.invoke(IPC_CHANNELS.TABS.DELETE_GROUP, groupId),
    assignGroup: (tabId, groupId) => ipcRenderer.invoke(IPC_CHANNELS.TABS.ASSIGN_GROUP, tabId, groupId),
    setViewportBounds: (bounds: ViewportBounds) =>
      ipcRenderer.invoke(IPC_CHANNELS.TABS.SET_VIEWPORT_BOUNDS, bounds),
    setViewportVisible: (visible: boolean) =>
      ipcRenderer.invoke(IPC_CHANNELS.TABS.SET_VIEWPORT_VISIBLE, visible),
    openDevTools: (tabId) => ipcRenderer.invoke(IPC_CHANNELS.TABS.OPEN_DEVTOOLS, tabId),
    setWorkspace: (workspaceId) => ipcRenderer.invoke(IPC_CHANNELS.TABS.SET_WORKSPACE, workspaceId),
    moveToWorkspace: (tabId, workspaceId) =>
      ipcRenderer.invoke(IPC_CHANNELS.TABS.MOVE_TO_WORKSPACE, tabId, workspaceId),
    findInPage: (text, options) => ipcRenderer.invoke(IPC_CHANNELS.TABS.FIND_IN_PAGE, text, options),
    stopFindInPage: () => ipcRenderer.invoke(IPC_CHANNELS.TABS.STOP_FIND_IN_PAGE),
    setZoom: (factor, tabId) => ipcRenderer.invoke(IPC_CHANNELS.TABS.SET_ZOOM, factor, tabId),
    print: (tabId) => ipcRenderer.invoke(IPC_CHANNELS.TABS.PRINT, tabId),
    savePdf: (tabId) => ipcRenderer.invoke(IPC_CHANNELS.TABS.SAVE_PDF, tabId),
    viewSource: (tabId) => ipcRenderer.invoke(IPC_CHANNELS.TABS.VIEW_SOURCE, tabId),
    setSplitView: (secondaryTabId) => ipcRenderer.invoke(IPC_CHANNELS.TABS.SET_SPLIT_VIEW, secondaryTabId),
    setSplitRatio: (ratio) => ipcRenderer.invoke(IPC_CHANNELS.TABS.SET_SPLIT_RATIO, ratio),
    swapSplitView: () => ipcRenderer.invoke(IPC_CHANNELS.TABS.SWAP_SPLIT_VIEW),
    extractReader: (tabId) => ipcRenderer.invoke(IPC_CHANNELS.TABS.EXTRACT_READER, tabId),
    getMetrics: () => ipcRenderer.invoke(IPC_CHANNELS.TABS.GET_METRICS),
    onStateUpdated: (cb) => subscribe<TabsSnapshot>(IPC_CHANNELS.TABS.STATE_UPDATED, cb),
    onHistoryVisit: (cb) => subscribe<HistoryVisitEvent>(IPC_CHANNELS.TABS.HISTORY_VISIT, cb),
    onFindResult: (cb) => subscribe<FindResultEvent>(IPC_CHANNELS.TABS.FIND_RESULT, cb),
  },
  snapshots: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.SNAPSHOTS.LIST),
    save: (name) => ipcRenderer.invoke(IPC_CHANNELS.SNAPSHOTS.SAVE, name),
    restore: (id) => ipcRenderer.invoke(IPC_CHANNELS.SNAPSHOTS.RESTORE, id),
    delete: (id) => ipcRenderer.invoke(IPC_CHANNELS.SNAPSHOTS.DELETE, id),
  },
  downloads: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.DOWNLOADS.LIST),
    pause: (id) => ipcRenderer.invoke(IPC_CHANNELS.DOWNLOADS.PAUSE, id),
    resume: (id) => ipcRenderer.invoke(IPC_CHANNELS.DOWNLOADS.RESUME, id),
    cancel: (id) => ipcRenderer.invoke(IPC_CHANNELS.DOWNLOADS.CANCEL, id),
    retry: (id) => ipcRenderer.invoke(IPC_CHANNELS.DOWNLOADS.RETRY, id),
    openFile: (id) => ipcRenderer.invoke(IPC_CHANNELS.DOWNLOADS.OPEN_FILE, id),
    revealFile: (id) => ipcRenderer.invoke(IPC_CHANNELS.DOWNLOADS.REVEAL_FILE, id),
    remove: (id) => ipcRenderer.invoke(IPC_CHANNELS.DOWNLOADS.REMOVE, id),
    clearCompleted: () => ipcRenderer.invoke(IPC_CHANNELS.DOWNLOADS.CLEAR_COMPLETED),
    chooseDir: () => ipcRenderer.invoke(IPC_CHANNELS.DOWNLOADS.CHOOSE_DIR),
    getDir: () => ipcRenderer.invoke(IPC_CHANNELS.DOWNLOADS.GET_DIR),
    onUpdated: (cb) => subscribe<DownloadRecord[]>(IPC_CHANNELS.DOWNLOADS.UPDATED, cb),
  },
  security: {
    getPrivacyStats: () => ipcRenderer.invoke(IPC_CHANNELS.SECURITY.GET_PRIVACY_STATS),
    setTrackerBlocking: (enabled) => ipcRenderer.invoke(IPC_CHANNELS.SECURITY.SET_TRACKER_BLOCKING, enabled),
    toggleSiteAllowlist: (host) => ipcRenderer.invoke(IPC_CHANNELS.SECURITY.TOGGLE_SITE_ALLOWLIST, host),
    listPermissions: () => ipcRenderer.invoke(IPC_CHANNELS.SECURITY.LIST_PERMISSIONS),
    revokePermission: (origin, permission) =>
      ipcRenderer.invoke(IPC_CHANNELS.SECURITY.REVOKE_PERMISSION, origin, permission),
    listCookieDomains: () => ipcRenderer.invoke(IPC_CHANNELS.SECURITY.LIST_COOKIE_DOMAINS),
    clearDomainCookies: (domain) => ipcRenderer.invoke(IPC_CHANNELS.SECURITY.CLEAR_DOMAIN_COOKIES, domain),
    clearAllSiteData: () => ipcRenderer.invoke(IPC_CHANNELS.SECURITY.CLEAR_ALL_SITE_DATA),
    listCredentials: () => ipcRenderer.invoke(IPC_CHANNELS.SECURITY.LIST_CREDENTIALS),
    saveCredential: (input) => ipcRenderer.invoke(IPC_CHANNELS.SECURITY.SAVE_CREDENTIAL, input),
    revealCredential: (id) => ipcRenderer.invoke(IPC_CHANNELS.SECURITY.REVEAL_CREDENTIAL, id),
    deleteCredential: (id) => ipcRenderer.invoke(IPC_CHANNELS.SECURITY.DELETE_CREDENTIAL, id),
    onStatsUpdated: (cb) => subscribe<PrivacyStats>(IPC_CHANNELS.SECURITY.STATS_UPDATED, cb),
  },
  extensions: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.EXTENSIONS.LIST),
    installFromPicker: () => ipcRenderer.invoke(IPC_CHANNELS.EXTENSIONS.INSTALL_PICKER),
    installFromPath: (dirPath) => ipcRenderer.invoke(IPC_CHANNELS.EXTENSIONS.INSTALL_PATH, dirPath),
    toggle: (id) => ipcRenderer.invoke(IPC_CHANNELS.EXTENSIONS.TOGGLE, id),
    togglePin: (id) => ipcRenderer.invoke(IPC_CHANNELS.EXTENSIONS.TOGGLE_PIN, id),
    remove: (id) => ipcRenderer.invoke(IPC_CHANNELS.EXTENSIONS.REMOVE, id),
    openPopup: (id) => ipcRenderer.invoke(IPC_CHANNELS.EXTENSIONS.OPEN_POPUP, id),
  },
  profiles: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.PROFILES.LIST),
    create: (name, avatar, color) => ipcRenderer.invoke(IPC_CHANNELS.PROFILES.CREATE, name, avatar, color),
    switch: (profileId) => ipcRenderer.invoke(IPC_CHANNELS.PROFILES.SWITCH, profileId),
    delete: (profileId) => ipcRenderer.invoke(IPC_CHANNELS.PROFILES.DELETE, profileId),
    openPrivateWindow: () => ipcRenderer.invoke(IPC_CHANNELS.PROFILES.NEW_PRIVATE_WINDOW),
    onChanged: (cb) => subscribe<ProfileChangedEvent>(IPC_CHANNELS.PROFILES.CHANGED, cb),
  },
  window: {
    getState: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW.GET_STATE),
    minimize: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW.MINIMIZE),
    maximize: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW.MAXIMIZE),
    close: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW.CLOSE),
    newWindow: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW.NEW_WINDOW),
    showTabContextMenu: (tabId) => ipcRenderer.invoke(IPC_CHANNELS.WINDOW.SHOW_TAB_CONTEXT_MENU, tabId),
    showProfileMenu: (profiles: ProfileMenuItem[]) =>
      ipcRenderer.invoke(IPC_CHANNELS.WINDOW.SHOW_PROFILE_MENU, profiles),
    showBrowserMenu: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW.SHOW_BROWSER_MENU),
    onStateUpdated: (cb) => subscribe<WindowState>(IPC_CHANNELS.WINDOW.STATE_UPDATED, cb),
    onShortcut: (cb) => subscribe<ShortcutAction>(IPC_CHANNELS.WINDOW.SHORTCUT_TRIGGERED, cb),
  },
  data: {
    hydrate: () => ipcRenderer.invoke(IPC_CHANNELS.DATA.HYDRATE),
    listHistory: (options) => ipcRenderer.invoke(IPC_CHANNELS.DATA.HISTORY_LIST, options),
    removeHistory: (id) => ipcRenderer.invoke(IPC_CHANNELS.DATA.HISTORY_REMOVE, id),
    clearHistory: (range) => ipcRenderer.invoke(IPC_CHANNELS.DATA.HISTORY_CLEAR, range),
    listSearchHistory: (limit) => ipcRenderer.invoke(IPC_CHANNELS.DATA.SEARCH_HISTORY_LIST, limit),
    listBookmarks: (options) => ipcRenderer.invoke(IPC_CHANNELS.DATA.BOOKMARKS_LIST, options),
    addBookmark: (input) => ipcRenderer.invoke(IPC_CHANNELS.DATA.BOOKMARKS_ADD, input),
    updateBookmark: (id, updates) => ipcRenderer.invoke(IPC_CHANNELS.DATA.BOOKMARKS_UPDATE, id, updates),
    toggleBookmarkPin: (id) => ipcRenderer.invoke(IPC_CHANNELS.DATA.BOOKMARKS_TOGGLE_PIN, id),
    removeBookmark: (id) => ipcRenderer.invoke(IPC_CHANNELS.DATA.BOOKMARKS_REMOVE, id),
    exportBookmarks: () => ipcRenderer.invoke(IPC_CHANNELS.DATA.BOOKMARKS_EXPORT),
    importBookmarks: () => ipcRenderer.invoke(IPC_CHANNELS.DATA.BOOKMARKS_IMPORT),
    createFolder: (name) => ipcRenderer.invoke(IPC_CHANNELS.DATA.FOLDERS_CREATE, name),
    deleteFolder: (name) => ipcRenderer.invoke(IPC_CHANNELS.DATA.FOLDERS_DELETE, name),
    addWorkspace: (label) => ipcRenderer.invoke(IPC_CHANNELS.DATA.WORKSPACES_ADD, label),
    renameWorkspace: (id, label) => ipcRenderer.invoke(IPC_CHANNELS.DATA.WORKSPACES_RENAME, id, label),
    deleteWorkspace: (id) => ipcRenderer.invoke(IPC_CHANNELS.DATA.WORKSPACES_DELETE, id),
    switchWorkspace: (id) => ipcRenderer.invoke(IPC_CHANNELS.DATA.WORKSPACES_SWITCH, id),
    updatePreferences: (updates) => ipcRenderer.invoke(IPC_CHANNELS.DATA.PREFS_UPDATE, updates),
    resetPreferences: () => ipcRenderer.invoke(IPC_CHANNELS.DATA.PREFS_RESET),
    saveShortcuts: (items) => ipcRenderer.invoke(IPC_CHANNELS.DATA.SHORTCUTS_SAVE, items),
    saveTasks: (items) => ipcRenderer.invoke(IPC_CHANNELS.DATA.TASKS_SAVE, items),
    saveNotes: (items) => ipcRenderer.invoke(IPC_CHANNELS.DATA.NOTES_SAVE, items),
    clearBrowsingData: (options) => ipcRenderer.invoke(IPC_CHANNELS.DATA.CLEAR_BROWSING_DATA, options),
    onChanged: (cb) => subscribe<string>(IPC_CHANNELS.DATA.CHANGED, cb),
  },
  spaces: {
    getCanvas: (spaceId) => ipcRenderer.invoke(IPC_CHANNELS.SPACES.GET_CANVAS, spaceId),
    upsertNode: (node) => ipcRenderer.invoke(IPC_CHANNELS.SPACES.UPSERT_NODE, node),
    deleteNode: (spaceId, nodeId) => ipcRenderer.invoke(IPC_CHANNELS.SPACES.DELETE_NODE, spaceId, nodeId),
    saveLayout: (layout) => ipcRenderer.invoke(IPC_CHANNELS.SPACES.SAVE_LAYOUT, layout),
  },
  app: {
    getInfo: () => ipcRenderer.invoke(IPC_CHANNELS.APP.GET_INFO),
  },
};

contextBridge.exposeInMainWorld('lumen', lumenAPI);
