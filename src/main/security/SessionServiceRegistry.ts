import type { BrowserWindow } from 'electron';
import type { BrowserRepository } from '../data/BrowserRepository';
import { DownloadManager } from '../downloads/DownloadManager';
import { ExtensionManager } from '../extensions/ExtensionManager';
import { AdBlockerService } from './AdBlockerService';
import { PermissionManager } from './PermissionManager';
import { SecretStore } from './SecretStore';
import { SiteDataService } from './SiteDataService';

export interface SessionServiceBundle {
  partition: string;
  isPrivate: boolean;
  adBlocker: AdBlockerService;
  permissionManager: PermissionManager;
  downloadManager: DownloadManager;
  extensionManager: ExtensionManager;
  secretStore: SecretStore;
  siteDataService: SiteDataService;
  windows: Set<BrowserWindow>;
}

/**
 * Ensures session-level Electron hooks (webRequest.onBeforeRequest,
 * setPermissionRequestHandler, session.on('will-download'), and extension loading)
 * are attached ONCE per Electron partition rather than once per BrowserWindow.
 *
 * Opening multiple windows for the same profile shares the active bundle and
 * broadcasts live updates to all attached windows; closing one window never
 * strips ad-blocking or permission prompts from surviving windows.
 */
export class SessionServiceRegistry {
  private readonly bundles = new Map<string, SessionServiceBundle>();

  public acquire(options: {
    partition: string;
    window: BrowserWindow;
    repository: BrowserRepository;
    isPrivate: boolean;
  }): SessionServiceBundle {
    const { partition, window, repository, isPrivate } = options;
    let bundle = this.bundles.get(partition);

    if (!bundle) {
      bundle = {
        partition,
        isPrivate,
        adBlocker: new AdBlockerService({
          hostWindow: window,
          partition,
          repository,
          isPrivate,
        }),
        permissionManager: new PermissionManager({
          hostWindow: window,
          partition,
          repository,
          isPrivate,
        }),
        downloadManager: new DownloadManager({
          hostWindow: window,
          partition,
          repository,
          isPrivate,
        }),
        extensionManager: new ExtensionManager({
          hostWindow: window,
          partition,
          repository,
          isPrivate,
        }),
        secretStore: new SecretStore(repository),
        siteDataService: new SiteDataService(partition),
        windows: new Set<BrowserWindow>(),
      };
      this.bundles.set(partition, bundle);
    }

    bundle.windows.add(window);
    bundle.adBlocker.attachWindow(window);
    bundle.permissionManager.attachWindow(window);
    bundle.downloadManager.attachWindow(window);
    bundle.extensionManager.attachWindow(window);

    return bundle;
  }

  public release(partition: string, window: BrowserWindow): void {
    const bundle = this.bundles.get(partition);
    if (!bundle) return;

    bundle.windows.delete(window);
    bundle.adBlocker.detachWindow(window);
    bundle.permissionManager.detachWindow(window);
    bundle.downloadManager.detachWindow(window);
    bundle.extensionManager.detachWindow(window);

    // Purge any already-destroyed stale references
    for (const w of Array.from(bundle.windows)) {
      if (w.isDestroyed()) {
        bundle.windows.delete(w);
      }
    }

    if (bundle.windows.size === 0) {
      bundle.adBlocker.destroy();
      bundle.permissionManager.destroy();
      bundle.downloadManager.destroy();
      this.bundles.delete(partition);
    }
  }

  public getBundle(partition: string): SessionServiceBundle | undefined {
    return this.bundles.get(partition);
  }

  public destroyAll(): void {
    for (const bundle of this.bundles.values()) {
      bundle.adBlocker.destroy();
      bundle.permissionManager.destroy();
      bundle.downloadManager.destroy();
    }
    this.bundles.clear();
  }
}
