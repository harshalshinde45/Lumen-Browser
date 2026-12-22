import { app, ipcMain, type IpcMainInvokeEvent } from 'electron';
import { IPC_CHANNELS } from '@shared/ipcChannels';
import type { AppInfo, WindowState } from '@shared/types';
import type { ManagedWindow, WindowManager } from '../window/WindowManager';
import { showNativeProfileMenu, showNativeTabContextMenu } from '../window/MenuBuilder';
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

  // ── Window IPC ────────────────────────────────────────────────────────
  ipcMain.handle(IPC_CHANNELS.WINDOW.GET_STATE, (event): WindowState => {
    const { window } = resolveManagedWindow(event, windowManager);
    return {
      isMaximized: window.isMaximized(),
      isFullScreen: window.isFullScreen(),
      platform: process.platform,
    };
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
    resolveManagedWindow(event, windowManager);
    windowManager.createMainWindow({ restoreSession: false });
  });

  ipcMain.handle(IPC_CHANNELS.WINDOW.SHOW_TAB_CONTEXT_MENU, (event, tabId: unknown) => {
    const { window, tabManager } = resolveManagedWindow(event, windowManager);
    showNativeTabContextMenu(window, tabManager, validateNonEmptyString(tabId, 'tabId', 128));
  });

  ipcMain.handle(IPC_CHANNELS.WINDOW.SHOW_PROFILE_MENU, (event, profiles: unknown) => {
    const { window } = resolveManagedWindow(event, windowManager);
    return showNativeProfileMenu(window, validateProfileMenuItems(profiles));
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
