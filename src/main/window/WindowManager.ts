import { app, BrowserWindow, screen } from 'electron';
import { join } from 'path';
import { IPC_CHANNELS } from '@shared/ipcChannels';
import type { WindowState } from '@shared/types';
import { LumenDatabase } from '../data/Database';
import { BrowserRepository } from '../data/BrowserRepository';
import { TabManager } from '../engine/TabManager';

export interface ManagedWindow {
  window: BrowserWindow;
  tabManager: TabManager;
  repository: BrowserRepository;
  isPrimary: boolean;
}

export class WindowManager {
  private readonly windows = new Map<number, ManagedWindow>();
  private database: LumenDatabase | null = null;
  private repository: BrowserRepository | null = null;

  public getRepository(): BrowserRepository {
    if (!this.repository) {
      const baseDir = process.env['LUMEN_SESSION_DIR'] || app.getPath('userData');
      const dbPath = join(baseDir, 'profiles', 'default', 'lumen.db');
      this.database = new LumenDatabase(dbPath);
      this.repository = new BrowserRepository(this.database.db);
    }
    return this.repository;
  }

  public createMainWindow(options?: { restoreSession?: boolean }): BrowserWindow {
    const workArea = screen.getPrimaryDisplay().workAreaSize;
    const isMac = process.platform === 'darwin';
    const isPrimary = this.windows.size === 0;
    const shouldRestore = options?.restoreSession ?? isPrimary;

    const win = new BrowserWindow({
      width: Math.min(1480, workArea.width),
      height: Math.min(940, workArea.height),
      minWidth: 900,
      minHeight: 620,
      show: false,
      backgroundColor: '#0F0F1A',
      title: 'Lumen Browser',
      ...(isMac
        ? {
            titleBarStyle: 'hiddenInset' as const,
            trafficLightPosition: { x: 16, y: 18 },
          }
        : {
            frame: false,
          }),
      webPreferences: {
        preload: join(__dirname, '../preload/index.cjs'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        webSecurity: true,
      },
    });

    const webContentsId = win.webContents.id;
    const repository = this.getRepository();
    const tabManager = new TabManager(win, {
      repository,
      persistSession: shouldRestore,
    });
    this.windows.set(webContentsId, { window: win, tabManager, repository, isPrimary });

    const emitWindowState = () => {
      if (win.isDestroyed()) return;
      const state: WindowState = {
        isMaximized: win.isMaximized(),
        isFullScreen: win.isFullScreen(),
        platform: process.platform,
      };
      win.webContents.send(IPC_CHANNELS.WINDOW.STATE_UPDATED, state);
    };

    win.on('maximize', emitWindowState);
    win.on('unmaximize', emitWindowState);
    win.on('enter-full-screen', emitWindowState);
    win.on('leave-full-screen', emitWindowState);

    win.once('ready-to-show', () => {
      win.show();
    });

    win.on('closed', () => {
      tabManager.destroy();
      this.windows.delete(webContentsId);
    });

    const devUrl = process.env['ELECTRON_RENDERER_URL'];
    if (devUrl) {
      void win.loadURL(devUrl);
    } else {
      void win.loadFile(join(__dirname, '../renderer/index.html'));
    }

    return win;
  }

  public getByWebContentsId(webContentsId: number): ManagedWindow | undefined {
    return this.windows.get(webContentsId);
  }

  public getByWindow(win: BrowserWindow | null): ManagedWindow | undefined {
    if (!win || win.isDestroyed()) return undefined;
    return this.windows.get(win.webContents.id);
  }

  public getFocusedWindow(): BrowserWindow | null {
    return BrowserWindow.getFocusedWindow() || this.getAllWindows()[0] || null;
  }

  public getAllWindows(): BrowserWindow[] {
    return Array.from(this.windows.values())
      .map((m) => m.window)
      .filter((w) => !w.isDestroyed());
  }

  public persistAllSessions(): void {
    for (const managed of this.windows.values()) {
      managed.tabManager.persistNow();
    }
  }

  public closeDatabases(): void {
    this.persistAllSessions();
    this.database?.close();
    this.database = null;
    this.repository = null;
  }
}
