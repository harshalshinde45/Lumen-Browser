import { app, BrowserWindow, screen } from 'electron';
import { join } from 'path';
import { IPC_CHANNELS } from '@shared/ipcChannels';
import type { ProfileChangedEvent, ProfileRecord, TabsSnapshot, WindowState } from '@shared/types';
import type { BrowserRepository } from '../data/BrowserRepository';
import type { LumenDatabase } from '../data/Database';
import { TabManager } from '../engine/TabManager';
import { DownloadManager } from '../downloads/DownloadManager';
import { ProfileManager } from '../profiles/ProfileManager';
import { AdBlockerService } from '../security/AdBlockerService';
import { PermissionManager } from '../security/PermissionManager';
import { SecretStore } from '../security/SecretStore';
import { SiteDataService } from '../security/SiteDataService';
import { ExtensionManager } from '../extensions/ExtensionManager';

export interface ManagedWindow {
  window: BrowserWindow;
  tabManager: TabManager;
  downloadManager: DownloadManager;
  adBlocker: AdBlockerService;
  permissionManager: PermissionManager;
  secretStore: SecretStore;
  siteDataService: SiteDataService;
  extensionManager: ExtensionManager;
  repository: BrowserRepository;
  profile: ProfileRecord;
  isPrivate: boolean;
  privateDatabase?: LumenDatabase;
  isPrimary: boolean;
}

export class WindowManager {
  private readonly windows = new Map<number, ManagedWindow>();
  private profileManager: ProfileManager | null = null;

  public getProfileManager(): ProfileManager {
    if (!this.profileManager) {
      const baseDir = process.env['LUMEN_SESSION_DIR'] || app.getPath('userData');
      this.profileManager = new ProfileManager(baseDir);
    }
    return this.profileManager;
  }

  public getWindowState(managed: ManagedWindow): WindowState {
    return {
      isMaximized: managed.window.isMaximized(),
      isFullScreen: managed.window.isFullScreen(),
      platform: process.platform,
      isPrivate: managed.isPrivate,
      profileId: managed.profile.id,
      profileName: managed.profile.name,
    };
  }

  public createMainWindow(options?: {
    restoreSession?: boolean;
    profileId?: string;
    isPrivate?: boolean;
  }): BrowserWindow {
    const workArea = screen.getPrimaryDisplay().workAreaSize;
    const isMac = process.platform === 'darwin';
    const isPrivate = Boolean(options?.isPrivate);
    const isPrimary = !isPrivate && this.windows.size === 0;
    const shouldRestore = !isPrivate && (options?.restoreSession ?? isPrimary);

    const pm = this.getProfileManager();
    const ctx = isPrivate
      ? pm.createPrivateContext()
      : pm.openProfileContext(options?.profileId || pm.getActiveProfileId());

    const win = new BrowserWindow({
      width: Math.min(1480, workArea.width),
      height: Math.min(940, workArea.height),
      minWidth: 740,
      minHeight: 540,
      show: false,
      backgroundColor: '#0B0D12',
      title: isPrivate ? 'Lumen Browser — Private' : `Lumen Browser — ${ctx.profile.name}`,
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
    const tabManager = new TabManager(win, {
      partition: ctx.profile.partition,
      repository: ctx.repository,
      persistSession: shouldRestore,
      isPrivate,
    });

    const downloadManager = new DownloadManager({
      hostWindow: win,
      partition: ctx.profile.partition,
      repository: ctx.repository,
      isPrivate,
    });

    const adBlocker = new AdBlockerService({
      hostWindow: win,
      partition: ctx.profile.partition,
      repository: ctx.repository,
      isPrivate,
    });

    const permissionManager = new PermissionManager({
      hostWindow: win,
      partition: ctx.profile.partition,
      repository: ctx.repository,
      isPrivate,
    });

    const secretStore = new SecretStore(ctx.repository);
    const siteDataService = new SiteDataService(ctx.profile.partition);
    const extensionManager = new ExtensionManager({
      hostWindow: win,
      partition: ctx.profile.partition,
      repository: ctx.repository,
      isPrivate,
    });

    const managed: ManagedWindow = {
      window: win,
      tabManager,
      downloadManager,
      adBlocker,
      permissionManager,
      secretStore,
      siteDataService,
      extensionManager,
      repository: ctx.repository,
      profile: ctx.profile,
      isPrivate,
      privateDatabase: isPrivate ? ctx.database : undefined,
      isPrimary,
    };
    this.windows.set(webContentsId, managed);

    const emitWindowState = () => {
      if (win.isDestroyed()) return;
      win.webContents.send(IPC_CHANNELS.WINDOW.STATE_UPDATED, this.getWindowState(managed));
    };

    win.on('maximize', emitWindowState);
    win.on('unmaximize', emitWindowState);
    win.on('enter-full-screen', emitWindowState);
    win.on('leave-full-screen', emitWindowState);

    win.once('ready-to-show', () => {
      win.show();
    });

    win.on('closed', () => {
      managed.adBlocker.destroy();
      managed.permissionManager.destroy();
      managed.downloadManager.destroy();
      managed.tabManager.destroy();
      if (managed.privateDatabase) {
        managed.privateDatabase.close();
      }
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

  /**
   * Switches a non-private window to a genuinely different Profile:
   * - Persists and tears down the previous profile's TabManager views
   * - Opens the target profile's isolated SQLite database & Electron session partition
   * - Mounts a fresh TabManager bound to the new partition & SQLite DB
   * - Emits PROFILES.CHANGED, WINDOW.STATE_UPDATED, and TABS.STATE_UPDATED
   */
  public switchWindowProfile(
    webContentsId: number,
    profileId: string
  ): { profile: ProfileRecord; tabs: TabsSnapshot } {
    const managed = this.windows.get(webContentsId);
    if (!managed) throw new Error('Window not found');
    if (managed.isPrivate) {
      throw new Error('Cannot switch profile inside a Private window.');
    }

    const pm = this.getProfileManager();
    const targetProfile = pm.setActiveProfile(profileId);
    const nextCtx = pm.openProfileContext(targetProfile.id);

    // Tear down previous profile managers cleanly
    managed.adBlocker.destroy();
    managed.permissionManager.destroy();
    managed.downloadManager.destroy();
    managed.tabManager.destroy();

    const nextTabManager = new TabManager(managed.window, {
      partition: nextCtx.profile.partition,
      repository: nextCtx.repository,
      persistSession: true,
      isPrivate: false,
    });

    const nextDownloadManager = new DownloadManager({
      hostWindow: managed.window,
      partition: nextCtx.profile.partition,
      repository: nextCtx.repository,
      isPrivate: false,
    });

    const nextAdBlocker = new AdBlockerService({
      hostWindow: managed.window,
      partition: nextCtx.profile.partition,
      repository: nextCtx.repository,
      isPrivate: false,
    });

    const nextPermissionManager = new PermissionManager({
      hostWindow: managed.window,
      partition: nextCtx.profile.partition,
      repository: nextCtx.repository,
      isPrivate: false,
    });

    managed.profile = nextCtx.profile;
    managed.repository = nextCtx.repository;
    managed.tabManager = nextTabManager;
    managed.downloadManager = nextDownloadManager;
    managed.adBlocker = nextAdBlocker;
    managed.permissionManager = nextPermissionManager;
    managed.secretStore = new SecretStore(nextCtx.repository);
    managed.siteDataService = new SiteDataService(nextCtx.profile.partition);
    managed.extensionManager = new ExtensionManager({
      hostWindow: managed.window,
      partition: nextCtx.profile.partition,
      repository: nextCtx.repository,
      isPrivate: false,
    });

    if (!managed.window.isDestroyed()) {
      managed.window.setTitle(`Lumen Browser — ${nextCtx.profile.name}`);
      const changedPayload: ProfileChangedEvent = {
        profile: nextCtx.profile,
        isPrivate: false,
      };
      managed.window.webContents.send(IPC_CHANNELS.PROFILES.CHANGED, changedPayload);
      managed.window.webContents.send(IPC_CHANNELS.WINDOW.STATE_UPDATED, this.getWindowState(managed));
      managed.window.webContents.send(IPC_CHANNELS.TABS.STATE_UPDATED, nextTabManager.getSnapshot());
      managed.window.webContents.send(IPC_CHANNELS.DOWNLOADS.UPDATED, nextDownloadManager.list());
      managed.window.webContents.send(IPC_CHANNELS.SECURITY.STATS_UPDATED, nextAdBlocker.getStats());
    }

    return {
      profile: nextCtx.profile,
      tabs: nextTabManager.getSnapshot(),
    };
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
      if (!managed.isPrivate) {
        managed.tabManager.persistNow();
      }
    }
  }

  public closeDatabases(): void {
    this.persistAllSessions();
    for (const managed of this.windows.values()) {
      if (!managed.isPrivate) {
        const prefs = managed.repository.getAllPreferences();
        if (prefs.clearHistoryOnExit === true) {
          managed.repository.clearHistory('all');
          managed.repository.clearSearchHistory();
        }
      }
      managed.privateDatabase?.close();
    }
    this.profileManager?.closeAll();
  }
}
