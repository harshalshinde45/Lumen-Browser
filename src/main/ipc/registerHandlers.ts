import { app, dialog, ipcMain, type IpcMainInvokeEvent } from 'electron';
import { readFileSync, writeFileSync } from 'fs';
import { IPC_CHANNELS } from '@shared/ipcChannels';
import type {
  AppInfo,
  HistoryDateFilter,
  HydratedBrowserData,
  NoteItem,
  ShortcutItem,
  TaskItem,
  WindowState,
} from '@shared/types';
import type { ManagedWindow, WindowManager } from '../window/WindowManager';
import { showNativeBrowserMenu, showNativeProfileMenu, showNativeTabContextMenu } from '../window/MenuBuilder';
import {
  assertTrustedSender,
  validateBoolean,
  validateBounds,
  validateCreateTabOptions,
  validateGroupUpdates,
  validateIndex,
  validateNonEmptyString,
  validateNullableString,
  validateOptionalString,
  validateProfileMenuItems,
  validateStringArray,
} from './validators';

function resolveManagedWindow(
  event: IpcMainInvokeEvent,
  windowManager: WindowManager
): ManagedWindow {
  const managed = windowManager.getByWebContentsId(event.sender.id);
  if (!managed) {
    throw new Error('Unauthorized IPC sender: not a registered Lumen Chrome window.');
  }
  assertTrustedSender(event, managed.window.webContents.id);
  return managed;
}

const VALID_DATE_FILTERS = new Set<HistoryDateFilter>(['all', 'today', 'week', 'month']);
const VALID_CLEAR_RANGES = new Set(['all', 'hour', 'day', 'week']);

export function registerIpcHandlers(windowManager: WindowManager): void {
  // ── Tabs IPC ──────────────────────────────────────────────────────────
  ipcMain.handle(IPC_CHANNELS.TABS.GET_STATE, (event) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.getSnapshot();
  });

  ipcMain.handle(IPC_CHANNELS.TABS.CREATE, (event, options: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.createTab(validateCreateTabOptions(options));
  });

  ipcMain.handle(IPC_CHANNELS.TABS.CLOSE, (event, tabId: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.closeTab(validateNonEmptyString(tabId, 'tabId', 128));
  });

  ipcMain.handle(IPC_CHANNELS.TABS.CLOSE_OTHERS, (event, tabId: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.closeOtherTabs(validateNonEmptyString(tabId, 'tabId', 128));
  });

  ipcMain.handle(IPC_CHANNELS.TABS.CLOSE_TO_RIGHT, (event, tabId: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.closeTabsToRight(validateNonEmptyString(tabId, 'tabId', 128));
  });

  ipcMain.handle(IPC_CHANNELS.TABS.SELECT, (event, tabId: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.selectTab(validateNonEmptyString(tabId, 'tabId', 128));
  });

  ipcMain.handle(IPC_CHANNELS.TABS.DUPLICATE, (event, tabId: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.duplicateTab(validateNonEmptyString(tabId, 'tabId', 128));
  });

  ipcMain.handle(IPC_CHANNELS.TABS.PIN, (event, tabId: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.togglePinTab(validateNonEmptyString(tabId, 'tabId', 128));
  });

  ipcMain.handle(IPC_CHANNELS.TABS.MUTE, (event, tabId: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.toggleMuteTab(validateNonEmptyString(tabId, 'tabId', 128));
  });

  ipcMain.handle(IPC_CHANNELS.TABS.SUSPEND, (event, tabId: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.suspendTab(validateNonEmptyString(tabId, 'tabId', 128));
  });

  ipcMain.handle(IPC_CHANNELS.TABS.SUSPEND_INACTIVE, (event) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.suspendAllBackgroundTabs();
  });

  ipcMain.handle(IPC_CHANNELS.TABS.REORDER, (event, fromIndex: unknown, toIndex: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.reorderTabs(
      validateIndex(fromIndex, 'fromIndex'),
      validateIndex(toIndex, 'toIndex')
    );
  });

  ipcMain.handle(IPC_CHANNELS.TABS.RESTORE_CLOSED, (event) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.restoreClosedTab();
  });

  ipcMain.handle(
    IPC_CHANNELS.TABS.NAVIGATE,
    (event, tabId: unknown, rawInput: unknown, searchEngine: unknown) => {
      const { tabManager } = resolveManagedWindow(event, windowManager);
      return tabManager.navigate(
        validateNonEmptyString(tabId, 'tabId', 128),
        validateNonEmptyString(rawInput, 'rawInput', 4096),
        validateOptionalString(searchEngine, 'searchEngine', 512)
      );
    }
  );

  ipcMain.handle(IPC_CHANNELS.TABS.GO_BACK, (event, tabId: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.goBack(validateOptionalString(tabId, 'tabId', 128));
  });

  ipcMain.handle(IPC_CHANNELS.TABS.GO_FORWARD, (event, tabId: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.goForward(validateOptionalString(tabId, 'tabId', 128));
  });

  ipcMain.handle(IPC_CHANNELS.TABS.RELOAD, (event, tabId: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.reload(validateOptionalString(tabId, 'tabId', 128));
  });

  ipcMain.handle(IPC_CHANNELS.TABS.STOP, (event, tabId: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.stop(validateOptionalString(tabId, 'tabId', 128));
  });

  ipcMain.handle(
    IPC_CHANNELS.TABS.CREATE_GROUP,
    (event, tabIds: unknown, name: unknown, color: unknown) => {
      const { tabManager } = resolveManagedWindow(event, windowManager);
      return tabManager.createGroup(
        validateStringArray(tabIds, 'tabIds'),
        validateNonEmptyString(name, 'name', 64),
        validateOptionalString(color, 'color', 32)
      );
    }
  );

  ipcMain.handle(IPC_CHANNELS.TABS.UPDATE_GROUP, (event, groupId: unknown, updates: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.updateGroup(
      validateNonEmptyString(groupId, 'groupId', 128),
      validateGroupUpdates(updates)
    );
  });

  ipcMain.handle(IPC_CHANNELS.TABS.DELETE_GROUP, (event, groupId: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.deleteGroup(validateNonEmptyString(groupId, 'groupId', 128));
  });

  ipcMain.handle(IPC_CHANNELS.TABS.ASSIGN_GROUP, (event, tabId: unknown, groupId: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.assignTabToGroup(
      validateNonEmptyString(tabId, 'tabId', 128),
      validateNullableString(groupId, 'groupId', 128)
    );
  });

  ipcMain.handle(IPC_CHANNELS.TABS.SET_VIEWPORT_BOUNDS, (event, bounds: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    tabManager.setViewportBounds(validateBounds(bounds));
  });

  ipcMain.handle(IPC_CHANNELS.TABS.SET_VIEWPORT_VISIBLE, (event, visible: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    tabManager.setViewportVisible(validateBoolean(visible, 'visible'));
  });

  ipcMain.handle(IPC_CHANNELS.TABS.OPEN_DEVTOOLS, (event, tabId: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    tabManager.openDevTools(validateOptionalString(tabId, 'tabId', 128));
  });

  ipcMain.handle(IPC_CHANNELS.TABS.SET_WORKSPACE, (event, workspaceId: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.setActiveWorkspace(validateNonEmptyString(workspaceId, 'workspaceId', 128));
  });

  ipcMain.handle(IPC_CHANNELS.TABS.MOVE_TO_WORKSPACE, (event, tabId: unknown, workspaceId: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.moveTabToWorkspace(
      validateNonEmptyString(tabId, 'tabId', 128),
      validateNonEmptyString(workspaceId, 'workspaceId', 128)
    );
  });

  ipcMain.handle(IPC_CHANNELS.TABS.FIND_IN_PAGE, (event, text: unknown, options: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    const query = typeof text === 'string' ? text.slice(0, 512) : '';
    const opts = (options && typeof options === 'object' ? options : {}) as Record<string, unknown>;
    tabManager.findInPage(query, {
      forward: typeof opts.forward === 'boolean' ? opts.forward : true,
      findNext: typeof opts.findNext === 'boolean' ? opts.findNext : false,
      matchCase: typeof opts.matchCase === 'boolean' ? opts.matchCase : false,
    });
  });

  ipcMain.handle(IPC_CHANNELS.TABS.STOP_FIND_IN_PAGE, (event) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    tabManager.stopFindInPage();
  });

  ipcMain.handle(IPC_CHANNELS.TABS.SET_ZOOM, (event, factor: unknown, tabId: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    if (typeof factor !== 'number' || !Number.isFinite(factor)) {
      throw new Error('Invalid zoom factor');
    }
    return tabManager.setZoom(factor, validateOptionalString(tabId, 'tabId', 128));
  });

  ipcMain.handle(IPC_CHANNELS.TABS.PRINT, (event, tabId: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    tabManager.print(validateOptionalString(tabId, 'tabId', 128));
  });

  ipcMain.handle(IPC_CHANNELS.TABS.SAVE_PDF, (event, tabId: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.savePdf(validateOptionalString(tabId, 'tabId', 128));
  });

  ipcMain.handle(IPC_CHANNELS.TABS.VIEW_SOURCE, (event, tabId: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.viewSource(validateOptionalString(tabId, 'tabId', 128));
  });

  ipcMain.handle(IPC_CHANNELS.TABS.SET_SPLIT_VIEW, (event, secondaryTabId: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.setSplitView(validateNullableString(secondaryTabId, 'secondaryTabId', 128));
  });

  ipcMain.handle(IPC_CHANNELS.TABS.SET_SPLIT_RATIO, (event, ratio: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    if (typeof ratio !== 'number' || !Number.isFinite(ratio)) {
      throw new Error('Invalid split ratio');
    }
    return tabManager.setSplitRatio(ratio);
  });

  ipcMain.handle(IPC_CHANNELS.TABS.SWAP_SPLIT_VIEW, (event) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.swapSplitView();
  });

  ipcMain.handle(IPC_CHANNELS.TABS.EXTRACT_READER, (event, tabId: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.extractReaderArticle(validateOptionalString(tabId, 'tabId', 128));
  });

  ipcMain.handle(IPC_CHANNELS.TABS.GET_METRICS, (event) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.getResourceMetrics();
  });

  // ── Session Snapshots IPC ─────────────────────────────────────────────
  ipcMain.handle(IPC_CHANNELS.SNAPSHOTS.LIST, (event) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.listSessionSnapshots();
  });

  ipcMain.handle(IPC_CHANNELS.SNAPSHOTS.SAVE, (event, name: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.saveSessionSnapshot(validateNonEmptyString(name, 'snapshot.name', 128));
  });

  ipcMain.handle(IPC_CHANNELS.SNAPSHOTS.RESTORE, (event, id: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.restoreSessionSnapshot(validateNonEmptyString(id, 'snapshot.id', 128));
  });

  ipcMain.handle(IPC_CHANNELS.SNAPSHOTS.DELETE, (event, id: unknown) => {
    const { tabManager } = resolveManagedWindow(event, windowManager);
    return tabManager.deleteSessionSnapshot(validateNonEmptyString(id, 'snapshot.id', 128));
  });

  // ── Downloads IPC ─────────────────────────────────────────────────────
  ipcMain.handle(IPC_CHANNELS.DOWNLOADS.LIST, (event) => {
    const { downloadManager } = resolveManagedWindow(event, windowManager);
    return downloadManager.list();
  });

  ipcMain.handle(IPC_CHANNELS.DOWNLOADS.PAUSE, (event, id: unknown) => {
    const { downloadManager } = resolveManagedWindow(event, windowManager);
    return downloadManager.pause(validateNonEmptyString(id, 'download.id', 128));
  });

  ipcMain.handle(IPC_CHANNELS.DOWNLOADS.RESUME, (event, id: unknown) => {
    const { downloadManager } = resolveManagedWindow(event, windowManager);
    return downloadManager.resume(validateNonEmptyString(id, 'download.id', 128));
  });

  ipcMain.handle(IPC_CHANNELS.DOWNLOADS.CANCEL, (event, id: unknown) => {
    const { downloadManager } = resolveManagedWindow(event, windowManager);
    return downloadManager.cancel(validateNonEmptyString(id, 'download.id', 128));
  });

  ipcMain.handle(IPC_CHANNELS.DOWNLOADS.RETRY, (event, id: unknown) => {
    const { downloadManager, tabManager } = resolveManagedWindow(event, windowManager);
    return downloadManager.retry(validateNonEmptyString(id, 'download.id', 128), (url) =>
      tabManager.downloadUrl(url)
    );
  });

  ipcMain.handle(IPC_CHANNELS.DOWNLOADS.OPEN_FILE, (event, id: unknown) => {
    const { downloadManager } = resolveManagedWindow(event, windowManager);
    return downloadManager.openFile(validateNonEmptyString(id, 'download.id', 128));
  });

  ipcMain.handle(IPC_CHANNELS.DOWNLOADS.REVEAL_FILE, (event, id: unknown) => {
    const { downloadManager } = resolveManagedWindow(event, windowManager);
    downloadManager.revealFile(validateNonEmptyString(id, 'download.id', 128));
  });

  ipcMain.handle(IPC_CHANNELS.DOWNLOADS.REMOVE, (event, id: unknown) => {
    const { downloadManager } = resolveManagedWindow(event, windowManager);
    return downloadManager.remove(validateNonEmptyString(id, 'download.id', 128));
  });

  ipcMain.handle(IPC_CHANNELS.DOWNLOADS.CLEAR_COMPLETED, (event) => {
    const { downloadManager } = resolveManagedWindow(event, windowManager);
    return downloadManager.clearCompleted();
  });

  ipcMain.handle(IPC_CHANNELS.DOWNLOADS.CHOOSE_DIR, (event) => {
    const { window, downloadManager } = resolveManagedWindow(event, windowManager);
    return downloadManager.chooseDownloadDir(window);
  });

  ipcMain.handle(IPC_CHANNELS.DOWNLOADS.GET_DIR, (event) => {
    const { downloadManager } = resolveManagedWindow(event, windowManager);
    return downloadManager.getDownloadDir();
  });

  // ── Security & Privacy IPC ────────────────────────────────────────────
  ipcMain.handle(IPC_CHANNELS.SECURITY.GET_PRIVACY_STATS, (event) => {
    const { adBlocker } = resolveManagedWindow(event, windowManager);
    return adBlocker.getStats();
  });

  ipcMain.handle(IPC_CHANNELS.SECURITY.SET_TRACKER_BLOCKING, (event, enabled: unknown) => {
    const { adBlocker } = resolveManagedWindow(event, windowManager);
    return adBlocker.setEnabled(validateBoolean(enabled, 'enabled'));
  });

  ipcMain.handle(IPC_CHANNELS.SECURITY.TOGGLE_SITE_ALLOWLIST, (event, host: unknown) => {
    const { adBlocker } = resolveManagedWindow(event, windowManager);
    return adBlocker.toggleAllowlistHost(validateNonEmptyString(host, 'host', 255));
  });

  ipcMain.handle(IPC_CHANNELS.SECURITY.REFRESH_FILTERS, (event) => {
    const { adBlocker } = resolveManagedWindow(event, windowManager);
    return adBlocker.refreshFilterLists();
  });

  ipcMain.handle(IPC_CHANNELS.SECURITY.LIST_PERMISSIONS, (event) => {
    const { permissionManager } = resolveManagedWindow(event, windowManager);
    return permissionManager.list();
  });

  ipcMain.handle(IPC_CHANNELS.SECURITY.REVOKE_PERMISSION, (event, origin: unknown, permission: unknown) => {
    const { permissionManager } = resolveManagedWindow(event, windowManager);
    return permissionManager.revoke(
      validateNonEmptyString(origin, 'origin', 512),
      validateNonEmptyString(permission, 'permission', 64)
    );
  });

  ipcMain.handle(IPC_CHANNELS.SECURITY.LIST_COOKIE_DOMAINS, (event) => {
    const { siteDataService } = resolveManagedWindow(event, windowManager);
    return siteDataService.listCookieDomains();
  });

  ipcMain.handle(IPC_CHANNELS.SECURITY.CLEAR_DOMAIN_COOKIES, (event, domain: unknown) => {
    const { siteDataService } = resolveManagedWindow(event, windowManager);
    return siteDataService.clearDomainCookies(validateNonEmptyString(domain, 'domain', 255));
  });

  ipcMain.handle(IPC_CHANNELS.SECURITY.CLEAR_ALL_SITE_DATA, (event) => {
    const { siteDataService } = resolveManagedWindow(event, windowManager);
    return siteDataService.clearAllSiteData();
  });

  ipcMain.handle(IPC_CHANNELS.SECURITY.LIST_CREDENTIALS, (event) => {
    const { secretStore } = resolveManagedWindow(event, windowManager);
    return secretStore.list();
  });

  ipcMain.handle(IPC_CHANNELS.SECURITY.SAVE_CREDENTIAL, (event, input: unknown) => {
    const { secretStore } = resolveManagedWindow(event, windowManager);
    if (!input || typeof input !== 'object') throw new Error('Invalid credential payload');
    const raw = input as Record<string, unknown>;
    return secretStore.save({
      origin: validateNonEmptyString(raw.origin, 'credential.origin', 512),
      siteName: validateNonEmptyString(raw.siteName, 'credential.siteName', 128),
      username: validateNonEmptyString(raw.username, 'credential.username', 256),
      password: validateNonEmptyString(raw.password, 'credential.password', 1024),
    });
  });

  ipcMain.handle(IPC_CHANNELS.SECURITY.REVEAL_CREDENTIAL, (event, id: unknown) => {
    const { secretStore } = resolveManagedWindow(event, windowManager);
    return secretStore.reveal(validateNonEmptyString(id, 'credential.id', 128));
  });

  ipcMain.handle(IPC_CHANNELS.SECURITY.DELETE_CREDENTIAL, (event, id: unknown) => {
    const { secretStore } = resolveManagedWindow(event, windowManager);
    secretStore.remove(validateNonEmptyString(id, 'credential.id', 128));
  });

  // ── Extensions IPC ────────────────────────────────────────────────────
  ipcMain.handle(IPC_CHANNELS.EXTENSIONS.LIST, (event) => {
    const { extensionManager } = resolveManagedWindow(event, windowManager);
    return extensionManager.list();
  });

  ipcMain.handle(IPC_CHANNELS.EXTENSIONS.INSTALL_PICKER, (event) => {
    const { window, extensionManager } = resolveManagedWindow(event, windowManager);
    return extensionManager.installFromPicker(window);
  });

  ipcMain.handle(IPC_CHANNELS.EXTENSIONS.INSTALL_PATH, (event, dirPath: unknown) => {
    const { extensionManager } = resolveManagedWindow(event, windowManager);
    return extensionManager.installFromPath(validateNonEmptyString(dirPath, 'dirPath', 2048));
  });

  ipcMain.handle(IPC_CHANNELS.EXTENSIONS.TOGGLE, (event, id: unknown) => {
    const { extensionManager } = resolveManagedWindow(event, windowManager);
    return extensionManager.toggle(validateNonEmptyString(id, 'extension.id', 128));
  });

  ipcMain.handle(IPC_CHANNELS.EXTENSIONS.TOGGLE_PIN, (event, id: unknown) => {
    const { extensionManager } = resolveManagedWindow(event, windowManager);
    return extensionManager.togglePin(validateNonEmptyString(id, 'extension.id', 128));
  });

  ipcMain.handle(IPC_CHANNELS.EXTENSIONS.REMOVE, (event, id: unknown) => {
    const { extensionManager } = resolveManagedWindow(event, windowManager);
    return extensionManager.remove(validateNonEmptyString(id, 'extension.id', 128));
  });

  ipcMain.handle(IPC_CHANNELS.EXTENSIONS.OPEN_POPUP, (event, id: unknown) => {
    const { window, extensionManager } = resolveManagedWindow(event, windowManager);
    extensionManager.openPopup(validateNonEmptyString(id, 'extension.id', 128), window);
  });

  // ── Profiles & Private Browsing IPC ───────────────────────────────────
  ipcMain.handle(IPC_CHANNELS.PROFILES.LIST, (event) => {
    const managed = resolveManagedWindow(event, windowManager);
    if (managed.isPrivate) return [managed.profile];
    return windowManager.getProfileManager().listProfiles(managed.profile.id);
  });

  ipcMain.handle(IPC_CHANNELS.PROFILES.CREATE, (event, name: unknown, avatar: unknown, color: unknown) => {
    resolveManagedWindow(event, windowManager);
    return windowManager.getProfileManager().createProfile(
      validateNonEmptyString(name, 'profile.name', 64),
      validateOptionalString(avatar, 'profile.avatar', 32),
      validateOptionalString(color, 'profile.color', 32)
    );
  });

  ipcMain.handle(IPC_CHANNELS.PROFILES.SWITCH, (event, profileId: unknown) => {
    resolveManagedWindow(event, windowManager);
    return windowManager.switchWindowProfile(
      event.sender.id,
      validateNonEmptyString(profileId, 'profileId', 128)
    );
  });

  ipcMain.handle(IPC_CHANNELS.PROFILES.DELETE, (event, profileId: unknown) => {
    resolveManagedWindow(event, windowManager);
    return windowManager.getProfileManager().deleteProfile(
      validateNonEmptyString(profileId, 'profileId', 128)
    );
  });

  ipcMain.handle(IPC_CHANNELS.PROFILES.NEW_PRIVATE_WINDOW, (event) => {
    resolveManagedWindow(event, windowManager);
    windowManager.createMainWindow({ isPrivate: true });
  });

  // ── SQLite Data & Persistence IPC ─────────────────────────────────────
  ipcMain.handle(IPC_CHANNELS.DATA.HYDRATE, (event): HydratedBrowserData => {
    const { repository } = resolveManagedWindow(event, windowManager);
    const ws = repository.listWorkspaces();
    return {
      preferences: repository.getAllPreferences(),
      workspaces: ws.workspaces,
      activeWorkspaceId: ws.activeWorkspaceId,
      bookmarks: repository.listBookmarks(),
      folders: repository.listFolders(),
      history: repository.listHistory({ limit: 500 }),
      searchHistory: repository.listSearchHistory(50),
      shortcuts: repository.listShortcuts(),
      tasks: repository.listTasks(),
      notes: repository.listNotes(),
    };
  });

  ipcMain.handle(IPC_CHANNELS.DATA.HISTORY_LIST, (event, options: unknown) => {
    const { repository } = resolveManagedWindow(event, windowManager);
    const opts = (options && typeof options === 'object' ? options : {}) as Record<string, unknown>;
    const query = validateOptionalString(opts.query, 'query', 512);
    const dateFilter =
      typeof opts.dateFilter === 'string' && VALID_DATE_FILTERS.has(opts.dateFilter as HistoryDateFilter)
        ? (opts.dateFilter as HistoryDateFilter)
        : 'all';
    const limit = typeof opts.limit === 'number' && Number.isInteger(opts.limit) ? opts.limit : 500;
    return repository.listHistory({ query, dateFilter, limit });
  });

  const notifyProfileSiblings = (managed: ManagedWindow, scope: string): void => {
    if (managed.isPrivate) return;
    windowManager.broadcastToProfile(
      managed.profile.id,
      IPC_CHANNELS.DATA.CHANGED,
      scope,
      managed.window.webContents.id
    );
  };

  ipcMain.handle(IPC_CHANNELS.DATA.HISTORY_REMOVE, (event, id: unknown) => {
    const managed = resolveManagedWindow(event, windowManager);
    managed.repository.removeHistoryEntry(validateNonEmptyString(id, 'history.id', 128));
    notifyProfileSiblings(managed, 'history');
  });

  ipcMain.handle(IPC_CHANNELS.DATA.HISTORY_CLEAR, (event, range: unknown) => {
    const managed = resolveManagedWindow(event, windowManager);
    const safeRange =
      typeof range === 'string' && VALID_CLEAR_RANGES.has(range)
        ? (range as 'all' | 'hour' | 'day' | 'week')
        : 'all';
    managed.repository.clearHistory(safeRange);
    notifyProfileSiblings(managed, 'history');
  });

  ipcMain.handle(IPC_CHANNELS.DATA.SEARCH_HISTORY_LIST, (event, limit: unknown) => {
    const { repository } = resolveManagedWindow(event, windowManager);
    const safeLimit = typeof limit === 'number' && Number.isInteger(limit) ? Math.min(limit, 200) : 50;
    return repository.listSearchHistory(safeLimit);
  });

  ipcMain.handle(IPC_CHANNELS.DATA.BOOKMARKS_LIST, (event, options: unknown) => {
    const { repository } = resolveManagedWindow(event, windowManager);
    const opts = (options && typeof options === 'object' ? options : {}) as Record<string, unknown>;
    return repository.listBookmarks({
      query: validateOptionalString(opts.query, 'query', 512),
      folder: validateOptionalString(opts.folder, 'folder', 128),
    });
  });

  ipcMain.handle(IPC_CHANNELS.DATA.BOOKMARKS_ADD, (event, input: unknown) => {
    const managed = resolveManagedWindow(event, windowManager);
    if (!input || typeof input !== 'object') throw new Error('Invalid bookmark payload');
    const raw = input as Record<string, unknown>;
    const created = managed.repository.addBookmark({
      url: validateNonEmptyString(raw.url, 'bookmark.url', 4096),
      title: validateNonEmptyString(raw.title, 'bookmark.title', 512),
      folder: validateOptionalString(raw.folder, 'bookmark.folder', 128),
      favicon: validateOptionalString(raw.favicon, 'bookmark.favicon', 2048),
      isPinned: raw.isPinned === undefined ? false : validateBoolean(raw.isPinned, 'bookmark.isPinned'),
    });
    notifyProfileSiblings(managed, 'bookmarks');
    return created;
  });

  ipcMain.handle(IPC_CHANNELS.DATA.BOOKMARKS_UPDATE, (event, id: unknown, updates: unknown) => {
    const managed = resolveManagedWindow(event, windowManager);
    if (!updates || typeof updates !== 'object') throw new Error('Invalid bookmark updates');
    const raw = updates as Record<string, unknown>;
    const updated = managed.repository.updateBookmark(validateNonEmptyString(id, 'bookmark.id', 128), {
      title: validateOptionalString(raw.title, 'bookmark.title', 512),
      url: validateOptionalString(raw.url, 'bookmark.url', 4096),
      folder: validateOptionalString(raw.folder, 'bookmark.folder', 128),
      isPinned: raw.isPinned === undefined ? undefined : validateBoolean(raw.isPinned, 'bookmark.isPinned'),
    });
    notifyProfileSiblings(managed, 'bookmarks');
    return updated;
  });

  ipcMain.handle(IPC_CHANNELS.DATA.BOOKMARKS_TOGGLE_PIN, (event, id: unknown) => {
    const managed = resolveManagedWindow(event, windowManager);
    managed.repository.toggleBookmarkPin(validateNonEmptyString(id, 'bookmark.id', 128));
    notifyProfileSiblings(managed, 'bookmarks');
  });

  ipcMain.handle(IPC_CHANNELS.DATA.BOOKMARKS_REMOVE, (event, id: unknown) => {
    const managed = resolveManagedWindow(event, windowManager);
    managed.repository.removeBookmark(validateNonEmptyString(id, 'bookmark.id', 128));
    notifyProfileSiblings(managed, 'bookmarks');
  });

  ipcMain.handle(IPC_CHANNELS.DATA.BOOKMARKS_EXPORT, async (event) => {
    const { window, repository } = resolveManagedWindow(event, windowManager);
    const result = await dialog.showSaveDialog(window, {
      title: 'Export Lumen Bookmarks',
      defaultPath: 'lumen-bookmarks.html',
      filters: [
        { name: 'HTML Bookmarks (Chrome/Firefox/Safari)', extensions: ['html'] },
        { name: 'JSON Bookmarks', extensions: ['json'] },
      ],
    });
    if (result.canceled || !result.filePath) {
      return { exported: false };
    }
    const all = repository.listBookmarks();
    const content = result.filePath.endsWith('.json')
      ? JSON.stringify({ exportedAt: new Date().toISOString(), bookmarks: all }, null, 2)
      : repository.exportBookmarksHtml();
    writeFileSync(result.filePath, content, 'utf-8');
    return { exported: true, filePath: result.filePath, count: all.length };
  });

  ipcMain.handle(IPC_CHANNELS.DATA.BOOKMARKS_IMPORT, async (event) => {
    const { window, repository } = resolveManagedWindow(event, windowManager);
    const result = await dialog.showOpenDialog(window, {
      title: 'Import Bookmarks',
      properties: ['openFile'],
      filters: [
        { name: 'Bookmark Files', extensions: ['html', 'htm', 'json'] },
      ],
    });
    if (result.canceled || result.filePaths.length === 0) {
      return { imported: 0, skipped: 0, canceled: true };
    }
    const content = readFileSync(result.filePaths[0], 'utf-8');
    return repository.importBookmarksContent(content);
  });

  ipcMain.handle(IPC_CHANNELS.DATA.FOLDERS_CREATE, (event, name: unknown) => {
    const managed = resolveManagedWindow(event, windowManager);
    const folders = managed.repository.createFolder(validateNonEmptyString(name, 'folder.name', 128));
    notifyProfileSiblings(managed, 'bookmarks');
    return folders;
  });

  ipcMain.handle(IPC_CHANNELS.DATA.FOLDERS_DELETE, (event, name: unknown) => {
    const managed = resolveManagedWindow(event, windowManager);
    const folders = managed.repository.deleteFolder(validateNonEmptyString(name, 'folder.name', 128));
    notifyProfileSiblings(managed, 'bookmarks');
    return folders;
  });

  ipcMain.handle(IPC_CHANNELS.DATA.WORKSPACES_ADD, (event, label: unknown) => {
    const managed = resolveManagedWindow(event, windowManager);
    const ws = managed.repository.addWorkspace(validateNonEmptyString(label, 'workspace.label', 64));
    notifyProfileSiblings(managed, 'workspaces');
    return ws;
  });

  ipcMain.handle(IPC_CHANNELS.DATA.WORKSPACES_RENAME, (event, id: unknown, label: unknown) => {
    const managed = resolveManagedWindow(event, windowManager);
    managed.repository.renameWorkspace(
      validateNonEmptyString(id, 'workspace.id', 128),
      validateNonEmptyString(label, 'workspace.label', 64)
    );
    notifyProfileSiblings(managed, 'workspaces');
  });

  ipcMain.handle(IPC_CHANNELS.DATA.WORKSPACES_UPDATE, (event, id: unknown, updates: unknown) => {
    const managed = resolveManagedWindow(event, windowManager);
    if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
      throw new Error('Invalid workspace updates');
    }
    const raw = updates as Record<string, unknown>;
    const color = validateOptionalString(raw.color, 'workspace.color', 32);
    if (color && !/^#[0-9a-fA-F]{6}$/.test(color)) {
      throw new Error('Invalid workspace.color hex value');
    }
    const updated = managed.repository.updateWorkspace(validateNonEmptyString(id, 'workspace.id', 128), {
      label: validateOptionalString(raw.label, 'workspace.label', 64),
      icon: validateOptionalString(raw.icon, 'workspace.icon', 32),
      color,
    });
    notifyProfileSiblings(managed, 'workspaces');
    return updated;
  });

  ipcMain.handle(IPC_CHANNELS.DATA.WORKSPACES_DELETE, (event, id: unknown) => {
    const managed = resolveManagedWindow(event, windowManager);
    managed.repository.deleteWorkspace(validateNonEmptyString(id, 'workspace.id', 128));
    notifyProfileSiblings(managed, 'workspaces');
  });

  ipcMain.handle(IPC_CHANNELS.DATA.WORKSPACES_SWITCH, (event, id: unknown) => {
    const managed = resolveManagedWindow(event, windowManager);
    managed.repository.setActiveWorkspace(validateNonEmptyString(id, 'workspace.id', 128));
  });

  ipcMain.handle(IPC_CHANNELS.DATA.PREFS_UPDATE, (event, updates: unknown) => {
    const managed = resolveManagedWindow(event, windowManager);
    if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
      throw new Error('Invalid preferences payload');
    }
    const next = managed.repository.setPreferencesBulk(updates as Record<string, unknown>);
    notifyProfileSiblings(managed, 'preferences');
    return next;
  });

  ipcMain.handle(IPC_CHANNELS.DATA.PREFS_RESET, (event) => {
    const managed = resolveManagedWindow(event, windowManager);
    managed.repository.resetPreferences();
    notifyProfileSiblings(managed, 'preferences');
  });

  ipcMain.handle(IPC_CHANNELS.DATA.SHORTCUTS_SAVE, (event, items: unknown) => {
    const managed = resolveManagedWindow(event, windowManager);
    if (!Array.isArray(items) || items.length > 200) throw new Error('Invalid shortcuts list');
    const validated: ShortcutItem[] = items.map((raw, i) => {
      if (!raw || typeof raw !== 'object') throw new Error(`Invalid shortcut at index ${i}`);
      const obj = raw as Record<string, unknown>;
      return {
        id: validateNonEmptyString(obj.id, 'shortcut.id', 128),
        title: validateNonEmptyString(obj.title, 'shortcut.title', 200),
        url: validateNonEmptyString(obj.url, 'shortcut.url', 2048),
        domain: typeof obj.domain === 'string' ? obj.domain.slice(0, 256) : '',
      };
    });
    const saved = managed.repository.saveShortcuts(validated);
    notifyProfileSiblings(managed, 'shortcuts');
    return saved;
  });

  ipcMain.handle(IPC_CHANNELS.DATA.TASKS_SAVE, (event, items: unknown) => {
    const managed = resolveManagedWindow(event, windowManager);
    if (!Array.isArray(items) || items.length > 500) throw new Error('Invalid tasks list');
    const validated: TaskItem[] = items.map((raw, i) => {
      if (!raw || typeof raw !== 'object') throw new Error(`Invalid task at index ${i}`);
      const obj = raw as Record<string, unknown>;
      return {
        id: validateNonEmptyString(obj.id, 'task.id', 128),
        text: validateNonEmptyString(obj.text, 'task.text', 500),
        completed: Boolean(obj.completed),
        category: typeof obj.category === 'string' ? obj.category.slice(0, 64) : 'General',
        priority: typeof obj.priority === 'string' ? obj.priority.slice(0, 32) : 'medium',
        createdAt: typeof obj.createdAt === 'string' ? obj.createdAt.slice(0, 64) : new Date().toISOString(),
      };
    });
    const saved = managed.repository.saveTasks(validated);
    notifyProfileSiblings(managed, 'tasks');
    return saved;
  });

  ipcMain.handle(IPC_CHANNELS.DATA.NOTES_SAVE, (event, items: unknown) => {
    const managed = resolveManagedWindow(event, windowManager);
    if (!Array.isArray(items) || items.length > 500) throw new Error('Invalid notes list');
    const validated: NoteItem[] = items.map((raw, i) => {
      if (!raw || typeof raw !== 'object') throw new Error(`Invalid note at index ${i}`);
      const obj = raw as Record<string, unknown>;
      return {
        id: validateNonEmptyString(obj.id, 'note.id', 128),
        title: typeof obj.title === 'string' ? obj.title.slice(0, 200) : '',
        content: typeof obj.content === 'string' ? obj.content.slice(0, 20000) : '',
        category: typeof obj.category === 'string' ? obj.category.slice(0, 64) : 'General',
        updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt.slice(0, 64) : new Date().toISOString(),
      };
    });
    const saved = managed.repository.saveNotes(validated);
    notifyProfileSiblings(managed, 'notes');
    return saved;
  });

  ipcMain.handle(IPC_CHANNELS.DATA.CLEAR_BROWSING_DATA, (event, options: unknown) => {
    const managed = resolveManagedWindow(event, windowManager);
    const opts = (options && typeof options === 'object' ? options : {}) as Record<string, unknown>;
    managed.repository.clearBrowsingData({
      history: opts.history === undefined ? true : validateBoolean(opts.history, 'history'),
      searchHistory: opts.searchHistory === undefined ? true : validateBoolean(opts.searchHistory, 'searchHistory'),
      bookmarks: opts.bookmarks === undefined ? false : validateBoolean(opts.bookmarks, 'bookmarks'),
      range:
        typeof opts.range === 'string' && VALID_CLEAR_RANGES.has(opts.range)
          ? (opts.range as 'all' | 'hour' | 'day' | 'week')
          : 'all',
    });
    notifyProfileSiblings(managed, 'all');
  });

  // ── Window IPC ────────────────────────────────────────────────────────
  ipcMain.handle(IPC_CHANNELS.WINDOW.GET_STATE, (event): WindowState => {
    const managed = resolveManagedWindow(event, windowManager);
    return windowManager.getWindowState(managed);
  });

  ipcMain.handle(IPC_CHANNELS.WINDOW.MINIMIZE, (event) => {
    const { window } = resolveManagedWindow(event, windowManager);
    window.minimize();
  });

  ipcMain.handle(IPC_CHANNELS.WINDOW.MAXIMIZE, (event) => {
    const { window } = resolveManagedWindow(event, windowManager);
    if (window.isMaximized()) window.unmaximize();
    else window.maximize();
  });

  ipcMain.handle(IPC_CHANNELS.WINDOW.CLOSE, (event) => {
    const { window } = resolveManagedWindow(event, windowManager);
    window.close();
  });

  ipcMain.handle(IPC_CHANNELS.WINDOW.NEW_WINDOW, (event) => {
    const managed = resolveManagedWindow(event, windowManager);
    windowManager.createMainWindow({ restoreSession: false, profileId: managed.profile.id });
  });

  ipcMain.handle(IPC_CHANNELS.WINDOW.SHOW_TAB_CONTEXT_MENU, (event, tabId: unknown) => {
    const { window, tabManager, repository } = resolveManagedWindow(event, windowManager);
    showNativeTabContextMenu(
      window,
      tabManager,
      validateNonEmptyString(tabId, 'tabId', 128),
      repository.listWorkspaces().workspaces
    );
  });

  ipcMain.handle(IPC_CHANNELS.WINDOW.SHOW_PROFILE_MENU, (event, profiles: unknown) => {
    const { window } = resolveManagedWindow(event, windowManager);
    return showNativeProfileMenu(window, validateProfileMenuItems(profiles), () => {
      windowManager.createMainWindow({ isPrivate: true });
    });
  });

  ipcMain.handle(IPC_CHANNELS.WINDOW.SHOW_BROWSER_MENU, (event) => {
    const managed = resolveManagedWindow(event, windowManager);
    showNativeBrowserMenu(managed.window, managed.tabManager, {
      createWindow: () => windowManager.createMainWindow({ restoreSession: false, profileId: managed.profile.id }),
      createPrivateWindow: () => windowManager.createMainWindow({ isPrivate: true }),
    });
  });

  // ── Spaces & Spatial Canvas IPC ──────────────────────────────────────
  const VALID_NODE_TYPES = new Set(['tab', 'note', 'bookmark', 'group']);

  ipcMain.handle(IPC_CHANNELS.SPACES.GET_CANVAS, (event, spaceId: unknown) => {
    const { repository } = resolveManagedWindow(event, windowManager);
    return repository.getSpaceCanvas(validateNonEmptyString(spaceId, 'spaceId', 128));
  });

  ipcMain.handle(IPC_CHANNELS.SPACES.UPSERT_NODE, (event, raw: unknown) => {
    const managed = resolveManagedWindow(event, windowManager);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Invalid spatial node');
    const obj = raw as Record<string, unknown>;
    const nodeType =
      typeof obj.nodeType === 'string' && VALID_NODE_TYPES.has(obj.nodeType)
        ? (obj.nodeType as 'tab' | 'note' | 'bookmark' | 'group')
        : 'note';
    const next = managed.repository.upsertSpatialNode({
      id: validateNonEmptyString(obj.id, 'node.id', 128),
      spaceId: validateNonEmptyString(obj.spaceId, 'node.spaceId', 128),
      nodeType,
      refId: typeof obj.refId === 'string' ? obj.refId.slice(0, 128) : '',
      title: typeof obj.title === 'string' ? obj.title.slice(0, 240) : '',
      url: typeof obj.url === 'string' ? obj.url.slice(0, 2048) : '',
      content: typeof obj.content === 'string' ? obj.content.slice(0, 10000) : '',
      x: typeof obj.x === 'number' && Number.isFinite(obj.x) ? obj.x : 0,
      y: typeof obj.y === 'number' && Number.isFinite(obj.y) ? obj.y : 0,
      width: typeof obj.width === 'number' && Number.isFinite(obj.width) ? obj.width : 260,
      height: typeof obj.height === 'number' && Number.isFinite(obj.height) ? obj.height : 160,
      zIndex: typeof obj.zIndex === 'number' && Number.isFinite(obj.zIndex) ? obj.zIndex : 1,
      collapsed: Boolean(obj.collapsed),
    });
    notifyProfileSiblings(managed, 'canvas');
    return next;
  });

  ipcMain.handle(IPC_CHANNELS.SPACES.DELETE_NODE, (event, spaceId: unknown, nodeId: unknown) => {
    const managed = resolveManagedWindow(event, windowManager);
    const next = managed.repository.deleteSpatialNode(
      validateNonEmptyString(spaceId, 'spaceId', 128),
      validateNonEmptyString(nodeId, 'nodeId', 128)
    );
    notifyProfileSiblings(managed, 'canvas');
    return next;
  });

  ipcMain.handle(IPC_CHANNELS.SPACES.SAVE_LAYOUT, (event, raw: unknown) => {
    const managed = resolveManagedWindow(event, windowManager);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Invalid canvas layout');
    const obj = raw as Record<string, unknown>;
    const saved = managed.repository.saveCanvasLayout({
      spaceId: validateNonEmptyString(obj.spaceId, 'layout.spaceId', 128),
      viewportX: typeof obj.viewportX === 'number' && Number.isFinite(obj.viewportX) ? obj.viewportX : 0,
      viewportY: typeof obj.viewportY === 'number' && Number.isFinite(obj.viewportY) ? obj.viewportY : 0,
      viewportZoom: typeof obj.viewportZoom === 'number' && Number.isFinite(obj.viewportZoom) ? obj.viewportZoom : 1,
      gridSnap: obj.gridSnap !== false,
    });
    notifyProfileSiblings(managed, 'canvas');
    return saved;
  });

  // ── App Info IPC ──────────────────────────────────────────────────────
  ipcMain.handle(IPC_CHANNELS.APP.GET_INFO, (event): AppInfo => {
    resolveManagedWindow(event, windowManager);
    return {
      version: app.getVersion(),
      electronVersion: process.versions.electron,
      chromeVersion: process.versions.chrome,
      nodeVersion: process.versions.node,
      platform: process.platform,
    };
  });
}
