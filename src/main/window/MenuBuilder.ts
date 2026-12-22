import { app, BrowserWindow, Menu, type MenuItemConstructorOptions } from 'electron';
import { IPC_CHANNELS } from '@shared/ipcChannels';
import type { ProfileMenuItem, ShortcutAction } from '@shared/types';
import type { TabManager } from '../engine/TabManager';

export interface MenuCallbacks {
  getFocusedWindow: () => BrowserWindow | null;
  getTabManager: (win: BrowserWindow) => TabManager | undefined;
  createWindow: () => BrowserWindow;
}

function sendShortcut(win: BrowserWindow | null, action: ShortcutAction): void {
  if (!win || win.isDestroyed()) return;
  win.webContents.send(IPC_CHANNELS.WINDOW.SHORTCUT_TRIGGERED, action);
}

export function buildApplicationMenu(callbacks: MenuCallbacks): void {
  const isMac = process.platform === 'darwin';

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
  tabId: string
): void {
  const snap = tabManager.getSnapshot();
  const tab = snap.tabs.find((t) => t.id === tabId);
  if (!tab) return;

  const menu = Menu.buildFromTemplate([
    {
      label: 'Reload',
      enabled: !tab.url.startsWith('lumen://'),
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
      enabled: !tab.url.startsWith('lumen://'),
      click: () => tabManager.toggleMuteTab(tabId),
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
  profiles: ProfileMenuItem[]
): Promise<string | null> {
  return new Promise((resolve) => {
    let resolved = false;
    const menu = Menu.buildFromTemplate(
      profiles.map((p) => ({
        label: `${p.avatar ? `${p.avatar}  ` : ''}${p.name}`,
        type: 'radio' as const,
        checked: p.isActive,
        click: () => {
          resolved = true;
          resolve(p.id);
        },
      }))
    );

    menu.popup({
      window: win,
      callback: () => {
        if (!resolved) resolve(null);
      },
    });
  });
}
