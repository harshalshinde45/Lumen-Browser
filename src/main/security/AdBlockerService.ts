import { app, BrowserWindow, session } from 'electron';
import { existsSync, mkdirSync } from 'fs';
import { readFile, writeFile } from 'fs/promises';
import { dirname, join } from 'path';
import { ElectronBlocker, Request } from '@ghostery/adblocker-electron';
import { IPC_CHANNELS } from '@shared/ipcChannels';
import type { BlockedRequestEntry, PrivacyStats } from '@shared/types';
import type { BrowserRepository } from '../data/BrowserRepository';

/**
 * Curated EasyList/EasyPrivacy baseline rules loaded synchronously on startup
 * so tracker & ad blocking works immediately even offline, backed by the
 * @ghostery/adblocker-electron matching engine.
 */
const BASELINE_FILTER_RULES = `
||doubleclick.net^
||googlesyndication.com^
||googleadservices.com^
||adservice.google.com^
||google-analytics.com^
||analytics.google.com^
||googletagmanager.com^
||connect.facebook.net/signals/
||facebook.com/tr^
||scorecardresearch.com^
||quantserve.com^
||criteo.com^
||criteo.net^
||taboola.com^
||outbrain.com^
||hotjar.com^
||static.hotjar.com^
||api.mixpanel.com^
||api.segment.io^
||cdn.segment.com^
||analytics.tiktok.com^
||ads.twitter.com^
||ads-api.twitter.com^
||bat.bing.com^
||amazon-adsystem.com^
||adnxs.com^
||pubmatic.com^
||rubiconproject.com^
||openx.net^
||clarity.ms^
||sentry.io/api/
||omtrdc.net^
||demdex.net^
||krxd.net^
||bluekai.com^
||rlcdn.com^
||chartbeat.com^
||newrelic.com^
||nr-data.net^
||ads.linkedin.com^
||px.ads.linkedin.com^
||pixel.advertising.com^
/ads/banner.js
/tracking-pixel.gif
/tracker.js
`.trim();

export class AdBlockerService {
  private readonly windows = new Set<BrowserWindow>();
  private readonly partition: string;
  private readonly repository: BrowserRepository | null;
  private readonly isPrivate: boolean;
  private blocker: ElectronBlocker;
  private engineName = 'Ghostery Adblocker (Offline Baseline — 46 core rules)';
  private enabled: boolean;
  private totalBlocked = 0;
  private allowlistedHosts = new Set<string>();
  private recentBlocked: BlockedRequestEntry[] = [];
  private boundSession: Electron.Session | null = null;
  private isDestroyed = false;
  private filterAbortController: AbortController | null = null;
  private filterFetchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(options: {
    hostWindow: BrowserWindow;
    partition: string;
    repository: BrowserRepository | null;
    isPrivate: boolean;
  }) {
    this.windows.add(options.hostWindow);
    this.partition = options.partition;
    this.repository = options.repository;
    this.isPrivate = options.isPrivate;

    const prefs = this.repository?.getAllPreferences() || {};
    this.enabled = prefs.blockTrackers !== false;
    if (Array.isArray(prefs.shieldAllowlist)) {
      for (const h of prefs.shieldAllowlist) {
        if (typeof h === 'string') this.allowlistedHosts.add(h);
      }
    }

    this.blocker = ElectronBlocker.parse(BASELINE_FILTER_RULES);
    this.attachToSession();
    this.scheduleFullFilterLists();
  }

  private scheduleFullFilterLists(): void {
    if (this.isDestroyed || process.env['LUMEN_OFFLINE_ADBLOCK'] === '1') return;
    const cachePath = join(app.getPath('userData'), 'adblocker-cache', 'ads-and-tracking.bin');
    if (existsSync(cachePath)) {
      void this.loadFullFilterLists(cachePath);
      return;
    }
    // Defer initial network download slightly so cold startup & first navigation stay instantaneous
    this.filterFetchTimer = setTimeout(() => {
      this.filterFetchTimer = null;
      void this.loadFullFilterLists(cachePath);
    }, 2500);
  }

  private async loadFullFilterLists(cachePath: string): Promise<void> {
    if (this.isDestroyed || process.env['LUMEN_OFFLINE_ADBLOCK'] === '1') return;
    const controller = new AbortController();
    this.filterAbortController = controller;
    try {
      const cacheDir = dirname(cachePath);
      if (!existsSync(cacheDir)) {
        mkdirSync(cacheDir, { recursive: true });
      }
      const abortAwareFetch: typeof fetch = (input, init) =>
        fetch(input, { ...init, signal: controller.signal });
      const prebuilt = await ElectronBlocker.fromPrebuiltAdsAndTracking(abortAwareFetch, {
        path: cachePath,
        read: readFile,
        write: writeFile,
      });
      if (this.isDestroyed) return;
      this.blocker = prebuilt;
      this.engineName = 'Ghostery Adblocker (EasyList + EasyPrivacy — cached)';
      this.emitStats();
    } catch {
      // Remain cleanly on the synchronous 46-rule offline baseline when network is unavailable or aborted
    } finally {
      if (this.filterAbortController === controller) {
        this.filterAbortController = null;
      }
    }
  }

  private attachToSession(): void {
    const ses = session.fromPartition(this.partition);
    this.boundSession = ses;

    ses.webRequest.onBeforeRequest((details, callback) => {
      if (!this.enabled || this.isDestroyed) {
        callback({ cancel: false });
        return;
      }

      // Never block top-level document navigations or internal/devtools traffic
      if (
        details.resourceType === 'mainFrame' ||
        details.url.startsWith('lumen://') ||
        details.url.startsWith('devtools://') ||
        details.url.startsWith('chrome-extension://')
      ) {
        callback({ cancel: false });
        return;
      }

      // Respect per-site allowlist based on initiating page host
      const sourceUrl = details.referrer || details.url;
      try {
        const sourceHost = new URL(sourceUrl).hostname;
        if (this.allowlistedHosts.has(sourceHost)) {
          callback({ cancel: false });
          return;
        }
      } catch {
        // Ignore invalid referrer
      }

      try {
        const request = Request.fromRawDetails({
          url: details.url,
          sourceUrl,
          type: details.resourceType as Parameters<typeof Request.fromRawDetails>[0]['type'],
        });
        const { match } = this.blocker.match(request);
        if (match) {
          this.recordBlocked(details.url, details.resourceType);
          callback({ cancel: true });
          return;
        }
      } catch {
        // Fail open on parser error
      }

      callback({ cancel: false });
    });
  }

  private recordBlocked(url: string, resourceType: string): void {
    this.totalBlocked++;
    let host = url;
    try {
      host = new URL(url).hostname;
    } catch {
      // keep raw
    }
    this.recentBlocked = [
      { url, host, resourceType, blockedAt: new Date().toISOString() },
      ...this.recentBlocked,
    ].slice(0, 50);
    this.emitStats();
  }

  public attachWindow(win: BrowserWindow): void {
    this.windows.add(win);
  }

  public detachWindow(win: BrowserWindow): void {
    this.windows.delete(win);
  }

  private emitStats(): void {
    if (this.isDestroyed) return;
    const stats = this.getStats();
    for (const win of Array.from(this.windows)) {
      if (win.isDestroyed()) {
        this.windows.delete(win);
        continue;
      }
      win.webContents.send(IPC_CHANNELS.SECURITY.STATS_UPDATED, stats);
    }
  }

  public getStats(): PrivacyStats {
    return {
      enabled: this.enabled,
      totalBlocked: this.totalBlocked,
      allowlistedHosts: Array.from(this.allowlistedHosts),
      recentBlocked: this.recentBlocked.slice(0, 30),
      engineName: this.engineName,
    };
  }

  public setEnabled(enabled: boolean): PrivacyStats {
    this.enabled = enabled;
    if (!this.isPrivate && this.repository) {
      this.repository.setPreferencesBulk({ blockTrackers: enabled });
    }
    this.emitStats();
    return this.getStats();
  }

  public async refreshFilterLists(): Promise<PrivacyStats> {
    if (this.isDestroyed) return this.getStats();
    if (this.filterFetchTimer) {
      clearTimeout(this.filterFetchTimer);
      this.filterFetchTimer = null;
    }
    const cachePath = join(app.getPath('userData'), 'adblocker-cache', 'ads-and-tracking.bin');
    await this.loadFullFilterLists(cachePath);
    return this.getStats();
  }

  public toggleAllowlistHost(host: string): PrivacyStats {
    const clean = host.trim().toLowerCase();
    if (!clean) return this.getStats();
    if (this.allowlistedHosts.has(clean)) this.allowlistedHosts.delete(clean);
    else this.allowlistedHosts.add(clean);

    if (!this.isPrivate && this.repository) {
      this.repository.setPreferencesBulk({ shieldAllowlist: Array.from(this.allowlistedHosts) });
    }
    this.emitStats();
    return this.getStats();
  }

  public destroy(): void {
    this.isDestroyed = true;
    if (this.filterFetchTimer) {
      clearTimeout(this.filterFetchTimer);
      this.filterFetchTimer = null;
    }
    this.filterAbortController?.abort();
    this.filterAbortController = null;
    if (this.boundSession) {
      this.boundSession.webRequest.onBeforeRequest(null);
      this.boundSession = null;
    }
  }
}
