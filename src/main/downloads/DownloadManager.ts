import { app, BrowserWindow, dialog, session, shell, type DownloadItem } from 'electron';
import { existsSync } from 'fs';
import { join } from 'path';
import { IPC_CHANNELS } from '@shared/ipcChannels';
import type { DownloadRecord } from '@shared/types';
import type { BrowserRepository } from '../data/BrowserRepository';

interface ActiveDownloadEntry {
  record: DownloadRecord;
  item: DownloadItem | null;
  lastBytes: number;
  lastTick: number;
}

export class DownloadManager {
  private readonly windows = new Set<BrowserWindow>();
  private readonly partition: string;
  private readonly repository: BrowserRepository | null;
  private readonly isPrivate: boolean;
  private downloadDir: string;
  private readonly entries = new Map<string, ActiveDownloadEntry>();
  private boundSession: Electron.Session | null = null;
  private readonly onWillDownload: (event: Electron.Event, item: DownloadItem) => void;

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

    const savedDir = this.repository?.getAllPreferences()?.downloadDir;
    this.downloadDir =
      typeof savedDir === 'string' && savedDir && existsSync(savedDir)
        ? savedDir
        : process.env['LUMEN_DOWNLOAD_DIR'] || app.getPath('downloads');

    // Hydrate historical downloads from SQLite (skipped in Private windows)
    if (!this.isPrivate && this.repository) {
      for (const rec of this.repository.listDownloads(100)) {
        this.entries.set(rec.id, { record: rec, item: null, lastBytes: rec.receivedBytes, lastTick: Date.now() });
      }
    }

    this.onWillDownload = (_event, item) => {
      this.handleWillDownload(item);
    };

    const ses = session.fromPartition(this.partition);
    this.boundSession = ses;
    ses.on('will-download', this.onWillDownload);
  }

  private getUniqueSavePath(filename: string): string {
    const safeName = filename.replace(/[/\\?%*:|"<>]/g, '_') || 'download';
    let candidate = join(this.downloadDir, safeName);
    if (!existsSync(candidate)) return candidate;

    const dotIdx = safeName.lastIndexOf('.');
    const base = dotIdx > 0 ? safeName.slice(0, dotIdx) : safeName;
    const ext = dotIdx > 0 ? safeName.slice(dotIdx) : '';
    let counter = 1;
    while (existsSync(candidate) && counter < 999) {
      candidate = join(this.downloadDir, `${base} (${counter})${ext}`);
      counter++;
    }
    return candidate;
  }

  private handleWillDownload(item: DownloadItem): void {
    const id = `dl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const filename = item.getFilename() || 'download';
    const savePath = this.getUniqueSavePath(filename);
    item.setSavePath(savePath);

    const record: DownloadRecord = {
      id,
      filename,
      url: item.getURL(),
      savePath,
      totalBytes: item.getTotalBytes(),
      receivedBytes: item.getReceivedBytes(),
      progress: 0,
      speedBytesPerSec: 0,
      status: 'active',
      canResume: false,
      startedAt: new Date().toISOString(),
      completedAt: null,
    };

    const entry: ActiveDownloadEntry = {
      record,
      item,
      lastBytes: 0,
      lastTick: Date.now(),
    };
    this.entries.set(id, entry);
    this.persistRecord(record);
    this.emitUpdated();

    item.on('updated', (_ev, state) => {
      const now = Date.now();
      const received = item.getReceivedBytes();
      const total = item.getTotalBytes();
      const elapsedSec = Math.max((now - entry.lastTick) / 1000, 0.1);
      const speed = Math.max(0, Math.round((received - entry.lastBytes) / elapsedSec));

      entry.lastBytes = received;
      entry.lastTick = now;

      record.receivedBytes = received;
      record.totalBytes = total;
      record.progress = total > 0 ? Math.min(100, Math.round((received / total) * 100)) : 0;
      record.speedBytesPerSec = state === 'progressing' && !item.isPaused() ? speed : 0;
      record.status = item.isPaused() ? 'paused' : state === 'interrupted' ? 'interrupted' : 'active';
      record.canResume = item.canResume();
      this.emitUpdated();
    });

    item.once('done', (_ev, state) => {
      record.receivedBytes = item.getReceivedBytes();
      record.totalBytes = item.getTotalBytes() || record.receivedBytes;
      record.speedBytesPerSec = 0;
      record.canResume = false;
      record.completedAt = new Date().toISOString();

      if (state === 'completed') {
        record.status = 'completed';
        record.progress = 100;
      } else if (state === 'cancelled') {
        record.status = 'cancelled';
      } else {
        record.status = 'interrupted';
      }

      entry.item = null;
      this.persistRecord(record);
      this.emitUpdated();
    });
  }

  private persistRecord(record: DownloadRecord): void {
    if (this.isPrivate || !this.repository) return;
    this.repository.upsertDownload(record);
  }

  public attachWindow(win: BrowserWindow): void {
    this.windows.add(win);
  }

  public detachWindow(win: BrowserWindow): void {
    this.windows.delete(win);
  }

  private resolveActiveWindow(preferred?: BrowserWindow): BrowserWindow | undefined {
    if (preferred && !preferred.isDestroyed()) return preferred;
    const focused = BrowserWindow.getFocusedWindow();
    if (focused && !focused.isDestroyed() && this.windows.has(focused)) return focused;
    for (const w of Array.from(this.windows)) {
      if (!w.isDestroyed()) return w;
      this.windows.delete(w);
    }
    return undefined;
  }

  private emitUpdated(): void {
    const items = this.list();
    for (const win of Array.from(this.windows)) {
      if (win.isDestroyed()) {
        this.windows.delete(win);
        continue;
      }
      win.webContents.send(IPC_CHANNELS.DOWNLOADS.UPDATED, items);
    }
  }

  public list(): DownloadRecord[] {
    return Array.from(this.entries.values())
      .map((e) => ({ ...e.record }))
      .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
  }

  public pause(id: string): DownloadRecord[] {
    const entry = this.entries.get(id);
    if (entry?.item && !entry.item.isPaused()) {
      entry.item.pause();
      entry.record.status = 'paused';
      entry.record.speedBytesPerSec = 0;
      this.emitUpdated();
    }
    return this.list();
  }

  public resume(id: string): DownloadRecord[] {
    const entry = this.entries.get(id);
    if (entry?.item && entry.item.canResume()) {
      entry.item.resume();
      entry.record.status = 'active';
      this.emitUpdated();
    }
    return this.list();
  }

  public cancel(id: string): DownloadRecord[] {
    const entry = this.entries.get(id);
    if (entry?.item) {
      entry.item.cancel();
    }
    return this.list();
  }

  public retry(id: string, triggerUrl: (url: string) => void): DownloadRecord[] {
    const entry = this.entries.get(id);
    if (entry?.record.url) {
      triggerUrl(entry.record.url);
    }
    return this.list();
  }

  public async openFile(id: string): Promise<void> {
    const entry = this.entries.get(id);
    if (entry?.record.savePath && existsSync(entry.record.savePath)) {
      await shell.openPath(entry.record.savePath);
    }
  }

  public revealFile(id: string): void {
    const entry = this.entries.get(id);
    if (entry?.record.savePath && existsSync(entry.record.savePath)) {
      shell.showItemInFolder(entry.record.savePath);
    }
  }

  public remove(id: string): DownloadRecord[] {
    const entry = this.entries.get(id);
    if (entry?.item) entry.item.cancel();
    this.entries.delete(id);
    if (!this.isPrivate) this.repository?.removeDownload(id);
    this.emitUpdated();
    return this.list();
  }

  public clearCompleted(): DownloadRecord[] {
    for (const [id, entry] of this.entries.entries()) {
      if (entry.record.status !== 'active' && entry.record.status !== 'paused') {
        this.entries.delete(id);
      }
    }
    if (!this.isPrivate) this.repository?.clearCompletedDownloads();
    this.emitUpdated();
    return this.list();
  }

  public getDownloadDir(): string {
    return this.downloadDir;
  }

  public async chooseDownloadDir(preferredWindow?: BrowserWindow): Promise<string | null> {
    const parentWin = this.resolveActiveWindow(preferredWindow);
    const res = parentWin
      ? await dialog.showOpenDialog(parentWin, {
          title: 'Choose Default Download Folder',
          defaultPath: this.downloadDir,
          properties: ['openDirectory', 'createDirectory'],
        })
      : await dialog.showOpenDialog({
          title: 'Choose Default Download Folder',
          defaultPath: this.downloadDir,
          properties: ['openDirectory', 'createDirectory'],
        });
    if (res.canceled || res.filePaths.length === 0) return null;
    this.downloadDir = res.filePaths[0];
    if (!this.isPrivate && this.repository) {
      this.repository.setPreferencesBulk({ downloadDir: this.downloadDir });
    }
    return this.downloadDir;
  }

  public destroy(): void {
    if (this.boundSession) {
      this.boundSession.removeListener('will-download', this.onWillDownload);
      this.boundSession = null;
    }
  }
}
