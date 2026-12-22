import { BrowserWindow, dialog, session } from 'electron';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import type { InstalledExtension } from '@shared/types';
import type { BrowserRepository } from '../data/BrowserRepository';

interface ManifestShape {
  manifest_version?: number;
  name?: string;
  version?: string;
  description?: string;
  permissions?: string[];
  host_permissions?: string[];
  action?: { default_popup?: string };
  browser_action?: { default_popup?: string };
}

export class ExtensionManager {
  private readonly hostWindow: BrowserWindow;
  private readonly partition: string;
  private readonly repository: BrowserRepository;
  private readonly isPrivate: boolean;

  constructor(options: {
    hostWindow: BrowserWindow;
    partition: string;
    repository: BrowserRepository;
    isPrivate: boolean;
  }) {
    this.hostWindow = options.hostWindow;
    this.partition = options.partition;
    this.repository = options.repository;
    this.isPrivate = options.isPrivate;

    if (!this.isPrivate) {
      void this.loadEnabledFromStorage();
    }
  }

  private getSession(): Electron.Session {
    return session.fromPartition(this.partition);
  }

  private async loadIntoSession(extPath: string): Promise<string> {
    const ses = this.getSession();
    const ext = await ses.extensions.loadExtension(extPath, { allowFileAccess: false });
    return ext.id;
  }

  private removeFromSession(electronId: string): void {
    if (!electronId) return;
    const ses = this.getSession();
    try {
      if (ses.extensions.getExtension(electronId)) {
        ses.extensions.removeExtension(electronId);
      }
    } catch {
      // Ignore if already unloaded
    }
  }

  private async loadEnabledFromStorage(): Promise<void> {
    const saved = this.repository.listInstalledExtensions();
    for (const ext of saved) {
      if (!ext.enabled || !existsSync(ext.path)) continue;
      try {
        const electronId = await this.loadIntoSession(ext.path);
        if (electronId !== ext.electronId) {
          this.repository.updateExtensionFlags(ext.id, { electronId });
        }
      } catch (err) {
        console.warn(`[ExtensionManager] Failed to load ${ext.name}:`, err);
      }
    }
  }

  public list(): InstalledExtension[] {
    const ses = this.getSession();
    const loadedIds = new Set(ses.extensions.getAllExtensions().map((e) => e.id));
    return this.repository.listInstalledExtensions().map((ext) => ({
      ...ext,
      isLoaded: Boolean(ext.electronId && loadedIds.has(ext.electronId)),
    }));
  }

  public async installFromPath(
    dirPath: string
  ): Promise<{ installed: boolean; extension?: InstalledExtension; error?: string }> {
    if (this.isPrivate) {
      return { installed: false, error: 'Extensions cannot be installed inside a Private window.' };
    }

    const manifestPath = join(dirPath, 'manifest.json');
    if (!existsSync(manifestPath)) {
      return { installed: false, error: 'Selected folder does not contain a manifest.json file.' };
    }

    let manifest: ManifestShape;
    try {
      manifest = JSON.parse(readFileSync(manifestPath, 'utf-8')) as ManifestShape;
    } catch {
      return { installed: false, error: 'Invalid manifest.json format.' };
    }

    if (!manifest.name || !manifest.version) {
      return { installed: false, error: 'manifest.json is missing required "name" or "version" fields.' };
    }

    try {
      const electronId = await this.loadIntoSession(dirPath);
      const permissions = [
        ...(Array.isArray(manifest.permissions) ? manifest.permissions : []),
        ...(Array.isArray(manifest.host_permissions) ? manifest.host_permissions : []),
      ];
      const popupPath = manifest.action?.default_popup || manifest.browser_action?.default_popup || '';

      const record: Omit<InstalledExtension, 'isLoaded'> = {
        id: `ext-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        electronId,
        name: manifest.name,
        version: manifest.version,
        description: manifest.description || '',
        path: dirPath,
        permissions,
        popupPath,
        enabled: true,
        isPinned: false,
        installedAt: new Date().toISOString(),
      };
      this.repository.upsertInstalledExtension(record);

      const installed = this.list().find((e) => e.path === dirPath);
      return { installed: true, extension: installed };
    } catch (err) {
      return {
        installed: false,
        error: err instanceof Error ? err.message : 'Failed to load unpacked extension into Chromium.',
      };
    }
  }

  public async installFromPicker(): Promise<{
    installed: boolean;
    extension?: InstalledExtension;
    error?: string;
    canceled?: boolean;
  }> {
    const res = await dialog.showOpenDialog(this.hostWindow, {
      title: 'Load Unpacked Chromium Extension',
      properties: ['openDirectory'],
    });
    if (res.canceled || res.filePaths.length === 0) {
      return { installed: false, canceled: true };
    }
    return this.installFromPath(res.filePaths[0]);
  }

  public async toggle(id: string): Promise<InstalledExtension[]> {
    const target = this.repository.listInstalledExtensions().find((e) => e.id === id);
    if (!target) return this.list();

    if (target.enabled) {
      this.removeFromSession(target.electronId);
      this.repository.updateExtensionFlags(id, { enabled: false });
    } else if (existsSync(target.path)) {
      const electronId = await this.loadIntoSession(target.path);
      this.repository.updateExtensionFlags(id, { enabled: true, electronId });
    }
    return this.list();
  }

  public togglePin(id: string): InstalledExtension[] {
    const target = this.repository.listInstalledExtensions().find((e) => e.id === id);
    if (target) {
      this.repository.updateExtensionFlags(id, { isPinned: !target.isPinned });
    }
    return this.list();
  }

  public remove(id: string): InstalledExtension[] {
    const target = this.repository.listInstalledExtensions().find((e) => e.id === id);
    if (target) {
      this.removeFromSession(target.electronId);
      this.repository.removeInstalledExtension(id);
    }
    return this.list();
  }

  public openPopup(id: string): void {
    const target = this.list().find((e) => e.id === id);
    if (!target || !target.isLoaded || !target.popupPath || !target.electronId) return;

    const popupUrl = `chrome-extension://${target.electronId}/${target.popupPath.replace(/^\/+/, '')}`;
    const popupWin = new BrowserWindow({
      width: 400,
      height: 540,
      parent: this.hostWindow,
      title: target.name,
      autoHideMenuBar: true,
      webPreferences: {
        partition: this.partition,
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
      },
    });
    void popupWin.loadURL(popupUrl);
  }
}
