import { app, BrowserWindow, Menu, type MenuItemConstructorOptions } from 'electron';
import { IPC_CHANNELS } from '@shared/ipcChannels';
import type { ProfileMenuItem, ShortcutAction, WorkspaceItem } from '@shared/types';
import type { TabManager } from '../engine/TabManager';

export interface MenuCallbacks {
  getFocusedWindow: () => BrowserWindow | null;
  getTabManager: (win: BrowserWindow) => TabManager | undefined;
  createWindow: () => BrowserWindow;
  createPrivateWindow: () => BrowserWindow;
}

function sendShortcut(win: BrowserWindow | null, action: ShortcutAction): void {
  if (!win || win.isDestroyed()) return;
  win.webContents.send(IPC_CHANNELS.WINDOW.SHORTCUT_TRIGGERED, action);
}

export function buildApplicationMenu(callbacks: MenuCallbacks): void {
  const isMac = process.platform === 'darwin';

  const tabJumpItems: MenuItemConstructorOptions[] = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => ({
    label: num === 9 ? 'Select Last Tab' : `Select Tab ${num}`,
    accelerator: `CmdOrCtrl+${num}`,
    click: () => {
      const win = callbacks.getFocusedWindow();
      if (!win) return;
      callbacks.getTabManager(win)?.selectTabByPosition(num);
    },
  }));

  const template: MenuItemConstructorOptions[] = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about' as const },
              { type: 'separator' as const },
              { role: 'services' as const },
              { type: 'separator' as const },
              { role: 'hide' as const },
              { role: 'hideOthers' as const },
              { role: 'unhide' as const },
              { type: 'separator' as const },
              { role: 'quit' as const },
            ],
          },
        ]
      : []),
    {
      label: 'File',
      submenu: [
        {
          label: 'New Tab',
          accelerator: 'CmdOrCtrl+T',
          click: () => {
            const win = callbacks.getFocusedWindow();
            if (!win) return;
            callbacks.getTabManager(win)?.createTab();
            sendShortcut(win, 'new-tab');
          },
        },
        {
          label: 'New Window',
          accelerator: 'CmdOrCtrl+N',
          click: () => {
            callbacks.createWindow();
          },
        },
        {
          label: 'New Private Window',
          accelerator: 'CmdOrCtrl+Shift+N',
          click: () => {
            callbacks.createPrivateWindow();
          },
        },
        {
          label: 'Reopen Closed Tab',
          accelerator: 'CmdOrCtrl+Shift+T',
          click: () => {
            const win = callbacks.getFocusedWindow();
            if (!win) return;
            callbacks.getTabManager(win)?.restoreClosedTab();
          },
        },
        { type: 'separator' },
        {
          label: 'Bookmark Current Page',
          accelerator: 'CmdOrCtrl+D',
          click: () => {
            const win = callbacks.getFocusedWindow();
            sendShortcut(win, 'bookmark-active');
          },
        },
        {
          label: 'Print...',
          accelerator: 'CmdOrCtrl+P',
          click: () => {
            const win = callbacks.getFocusedWindow();
            if (!win) return;
            callbacks.getTabManager(win)?.print();
          },
        },
        {
          label: 'Save Page as PDF...',
          click: () => {
            const win = callbacks.getFocusedWindow();
            if (!win) return;
            void callbacks.getTabManager(win)?.savePdf();
          },
        },
        { type: 'separator' },
        {
          label: 'Close Tab',
          accelerator: 'CmdOrCtrl+W',
          click: () => {
            const win = callbacks.getFocusedWindow();
            if (!win) return;
            const tm = callbacks.getTabManager(win);
            if (!tm) return;
            const snap = tm.getSnapshot();
            tm.closeTab(snap.activeTabId);
          },
        },
        {
          label: 'Close Window',
          accelerator: 'CmdOrCtrl+Shift+W',
          role: 'close',
        },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
        { type: 'separator' },
        {
          label: 'Find in Page...',
          accelerator: 'CmdOrCtrl+F',
          click: () => {
            const win = callbacks.getFocusedWindow();
            if (!win) return;
            win.webContents.focus();
            sendShortcut(win, 'find-in-page');
          },
        },
      ],
    },
    {
      label: 'Navigation',
      submenu: [
        {
          label: 'Focus Address Bar',
          accelerator: 'CmdOrCtrl+L',
          click: () => {
            const win = callbacks.getFocusedWindow();
            if (!win) return;
            win.webContents.focus();
            sendShortcut(win, 'focus-address-bar');
          },
        },
        {
          label: 'Quick Commands & Unified Search',
          accelerator: 'CmdOrCtrl+K',
          click: () => {
            const win = callbacks.getFocusedWindow();
            if (!win) return;
            win.webContents.focus();
            sendShortcut(win, 'open-quick-commands');
          },
        },
        {
          label: 'Back',
          accelerator: isMac ? 'Cmd+[' : 'Alt+Left',
          click: () => {
            const win = callbacks.getFocusedWindow();
            if (!win) return;
            callbacks.getTabManager(win)?.goBack();
          },
        },
        {
          label: 'Forward',
          accelerator: isMac ? 'Cmd+]' : 'Alt+Right',
          click: () => {
            const win = callbacks.getFocusedWindow();
            if (!win) return;
            callbacks.getTabManager(win)?.goForward();
          },
        },
        {
          label: 'Reload',
          accelerator: 'CmdOrCtrl+R',
          click: () => {
            const win = callbacks.getFocusedWindow();
            if (!win) return;
            callbacks.getTabManager(win)?.reload();
          },
        },
        {
          label: 'Stop Loading',
          accelerator: 'Escape',
          click: () => {
            const win = callbacks.getFocusedWindow();
            if (!win) return;
            callbacks.getTabManager(win)?.stop();
          },
        },
      ],
    },
    {
      label: 'View',
      submenu: [
        {
          label: 'Next Tab',
          accelerator: 'Ctrl+Tab',
          click: () => {
            const win = callbacks.getFocusedWindow();
            if (!win) return;
            callbacks.getTabManager(win)?.switchRelativeTab(1);
          },
        },
        {
          label: 'Previous Tab',
          accelerator: 'Ctrl+Shift+Tab',
          click: () => {
            const win = callbacks.getFocusedWindow();
            if (!win) return;
            callbacks.getTabManager(win)?.switchRelativeTab(-1);
          },
        },
        { type: 'separator' },
        ...tabJumpItems,
        { type: 'separator' },
        {
          label: 'Zoom In',
          accelerator: 'CmdOrCtrl+=',
          click: () => {
            const win = callbacks.getFocusedWindow();
            if (!win) return;
            callbacks.getTabManager(win)?.adjustZoom(0.1);
          },
        },
        {
          label: 'Zoom Out',
          accelerator: 'CmdOrCtrl+-',
          click: () => {
            const win = callbacks.getFocusedWindow();
            if (!win) return;
            callbacks.getTabManager(win)?.adjustZoom(-0.1);
          },
        },
        {
          label: 'Actual Size',
          accelerator: 'CmdOrCtrl+0',
          click: () => {
            const win = callbacks.getFocusedWindow();
            if (!win) return;
            callbacks.getTabManager(win)?.setZoom(1);
          },
        },
        { type: 'separator' },
        {
          label: 'Toggle Focus Mode',
          accelerator: 'CmdOrCtrl+Shift+F',
          click: () => {
            const win = callbacks.getFocusedWindow();
            sendShortcut(win, 'toggle-focus-mode');
          },
        },
        {
          label: 'Toggle Split View',
          accelerator: 'CmdOrCtrl+Shift+S',
          click: () => {
            const win = callbacks.getFocusedWindow();
            sendShortcut(win, 'toggle-split-view');
          },
        },
        {
          label: 'Toggle Smart Reader',
          accelerator: 'CmdOrCtrl+Shift+R',
          click: () => {
            const win = callbacks.getFocusedWindow();
            sendShortcut(win, 'toggle-reader-mode');
          },
        },
        { type: 'separator' },
        {
          label: 'Downloads',
          accelerator: isMac ? 'Alt+Cmd+L' : 'Ctrl+J',
          click: () => {
            const win = callbacks.getFocusedWindow();
            sendShortcut(win, 'open-downloads');
          },
        },
        {
          label: 'View Page Source',
          accelerator: isMac ? 'Alt+Cmd+U' : 'Ctrl+U',
          click: () => {
            const win = callbacks.getFocusedWindow();
            if (!win) return;
            callbacks.getTabManager(win)?.viewSource();
          },
        },
        {
          label: 'Toggle Developer Tools',
          accelerator: isMac ? 'Alt+Cmd+I' : 'Ctrl+Shift+I',
          click: () => {
            const win = callbacks.getFocusedWindow();
            if (!win) return;
            callbacks.getTabManager(win)?.openDevTools();
          },
        },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Window',
      submenu: [{ role: 'minimize' }, { role: 'zoom' }],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

export function showNativeTabContextMenu(
  win: BrowserWindow,
  tabManager: TabManager,
  tabId: string,
  workspaces: WorkspaceItem[] = []
): void {
  const snap = tabManager.getSnapshot();
  const tab = snap.tabs.find((t) => t.id === tabId);
  if (!tab) return;

  const isWeb = !tab.url.startsWith('lumen://');
  const isActive = snap.activeTabId === tabId;

  const groupSubmenu: MenuItemConstructorOptions[] = [
    {
      label: 'New Group',
      click: () => tabManager.createGroup([tabId], `Group ${snap.groups.length + 1}`),
    },
    ...(snap.groups.length > 0
      ? [
          { type: 'separator' as const },
          ...snap.groups.map((g) => ({
            label: g.name,
            type: 'radio' as const,
            checked: tab.groupId === g.id,
            click: () => tabManager.assignTabToGroup(tabId, g.id),
          })),
        ]
      : []),
    ...(tab.groupId
      ? [
          { type: 'separator' as const },
          {
            label: 'Remove from Group',
            click: () => tabManager.assignTabToGroup(tabId, null),
          },
        ]
      : []),
  ];

  const workspaceSubmenu: MenuItemConstructorOptions[] = workspaces.map((ws) => ({
    label: ws.label,
    type: 'radio' as const,
    checked: tab.workspaceId === ws.id,
    click: () => tabManager.moveTabToWorkspace(tabId, ws.id),
  }));

  const menu = Menu.buildFromTemplate([
    {
      label: 'Reload',
      enabled: isWeb,
      click: () => tabManager.reload(tabId),
    },
    {
      label: 'Duplicate Tab',
      click: () => tabManager.duplicateTab(tabId),
    },
    {
      label: tab.isPinned ? 'Unpin Tab' : 'Pin Tab',
      click: () => tabManager.togglePinTab(tabId),
    },
    {
      label: tab.isMuted ? 'Unmute Site' : 'Mute Site',
      enabled: isWeb,
      click: () => tabManager.toggleMuteTab(tabId),
    },
    {
      label: snap.splitTabId === tabId ? 'Close Split View' : 'Open in Split View',
      enabled: isWeb && !isActive,
      click: () => tabManager.setSplitView(snap.splitTabId === tabId ? null : tabId),
    },
    {
      label: 'Suspend Tab (Save Memory)',
      enabled: isWeb && !isActive && !tab.isSuspended,
      click: () => tabManager.suspendTab(tabId),
    },
    { type: 'separator' },
    {
      label: 'Tab Group',
      enabled: !tab.isPinned,
      submenu: groupSubmenu,
    },
    ...(workspaceSubmenu.length > 0
      ? [
          {
            label: 'Move to Workspace',
            submenu: workspaceSubmenu,
          },
        ]
      : []),
    { type: 'separator' },
    {
      label: 'Close Other Tabs',
      enabled: snap.tabs.length > 1,
      click: () => tabManager.closeOtherTabs(tabId),
    },
    {
      label: 'Close Tabs to the Right',
      enabled: snap.tabs.findIndex((t) => t.id === tabId) < snap.tabs.length - 1,
      click: () => tabManager.closeTabsToRight(tabId),
    },
    { type: 'separator' },
    {
      label: 'Inspect Element (DevTools)',
      click: () => tabManager.openDevTools(tabId),
    },
    { type: 'separator' },
    {
      label: 'Close Tab',
      click: () => tabManager.closeTab(tabId),
    },
  ]);

  menu.popup({ window: win });
}

export function showNativeProfileMenu(
  win: BrowserWindow,
  profiles: ProfileMenuItem[],
  onNewPrivateWindow?: () => void
): Promise<string | null> {
  return new Promise((resolve) => {
    let resolved = false;
    const menu = Menu.buildFromTemplate([
      ...profiles.map((p) => ({
        label: `${p.avatar ? `${p.avatar}  ` : ''}${p.name}`,
        type: 'radio' as const,
        checked: p.isActive,
        click: () => {
          resolved = true;
          resolve(p.id);
        },
      })),
      { type: 'separator' },
      {
        label: '🕶️  New Private Window',
        click: () => {
          resolved = true;
          onNewPrivateWindow?.();
          resolve(null);
        },
      },
    ]);

    menu.popup({
      window: win,
      callback: () => {
        if (!resolved) resolve(null);
      },
    });
  });
}
