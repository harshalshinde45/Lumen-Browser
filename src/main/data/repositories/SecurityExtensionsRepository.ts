import type { DatabaseSync } from 'node:sqlite';
import type { DownloadRecord, InstalledExtension, SitePermissionRecord } from '@shared/types';

const mkId = (prefix: string): string =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export class SecurityExtensionsRepository {
  private readonly db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  // ── Downloads History ─────────────────────────────────────────────────
  public upsertDownload(record: DownloadRecord): void {
    if (!this.db.isOpen) return;
    this.db
      .prepare(
        `INSERT INTO downloads (id, filename, url, save_path, total_bytes, received_bytes, status, started_at, completed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           filename = excluded.filename,
           save_path = excluded.save_path,
           total_bytes = excluded.total_bytes,
           received_bytes = excluded.received_bytes,
           status = excluded.status,
           completed_at = excluded.completed_at`
      )
      .run(
        record.id,
        record.filename,
        record.url,
        record.savePath,
        record.totalBytes,
        record.receivedBytes,
        record.status,
        record.startedAt,
        record.completedAt
      );
  }

  public listDownloads(limit = 100): DownloadRecord[] {
    if (!this.db.isOpen) return [];
    const rows = this.db
      .prepare(
        'SELECT id, filename, url, save_path, total_bytes, received_bytes, status, started_at, completed_at FROM downloads ORDER BY started_at DESC LIMIT ?'
      )
      .all(limit) as Array<{
      id: string;
      filename: string;
      url: string;
      save_path: string;
      total_bytes: number;
      received_bytes: number;
      status: DownloadRecord['status'];
      started_at: string;
      completed_at: string | null;
    }>;

    return rows.map((r) => ({
      id: r.id,
      filename: r.filename,
      url: r.url,
      savePath: r.save_path,
      totalBytes: r.total_bytes,
      receivedBytes: r.received_bytes,
      progress:
        r.total_bytes > 0
          ? Math.min(100, Math.round((r.received_bytes / r.total_bytes) * 100))
          : r.status === 'completed'
          ? 100
          : 0,
      speedBytesPerSec: 0,
      status: r.status === 'active' ? 'interrupted' : r.status,
      canResume: false,
      startedAt: r.started_at,
      completedAt: r.completed_at,
    }));
  }

  public removeDownload(id: string): void {
    if (!this.db.isOpen) return;
    this.db.prepare('DELETE FROM downloads WHERE id = ?').run(id);
  }

  public clearCompletedDownloads(): void {
    if (!this.db.isOpen) return;
    this.db.prepare("DELETE FROM downloads WHERE status IN ('completed', 'cancelled', 'interrupted')").run();
  }

  // ── Site Permissions ──────────────────────────────────────────────────
  public getSitePermission(origin: string, permission: string): 'allow' | 'deny' | null {
    if (!this.db.isOpen) return null;
    const row = this.db
      .prepare('SELECT decision FROM site_permissions WHERE origin = ? AND permission = ?')
      .get(origin, permission) as { decision: 'allow' | 'deny' } | undefined;
    return row ? row.decision : null;
  }

  public setSitePermission(origin: string, permission: string, decision: 'allow' | 'deny'): void {
    if (!this.db.isOpen) return;
    this.db
      .prepare(
        `INSERT INTO site_permissions (origin, permission, decision, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(origin, permission) DO UPDATE SET decision = excluded.decision, updated_at = excluded.updated_at`
      )
      .run(origin, permission, decision, new Date().toISOString());
  }

  public listSitePermissions(): SitePermissionRecord[] {
    if (!this.db.isOpen) return [];
    const rows = this.db
      .prepare('SELECT origin, permission, decision, updated_at FROM site_permissions ORDER BY updated_at DESC')
      .all() as Array<{ origin: string; permission: string; decision: 'allow' | 'deny'; updated_at: string }>;
    return rows.map((r) => ({
      origin: r.origin,
      permission: r.permission,
      decision: r.decision,
      updatedAt: r.updated_at,
    }));
  }

  public revokeSitePermission(origin: string, permission: string): SitePermissionRecord[] {
    if (!this.db.isOpen) return [];
    this.db.prepare('DELETE FROM site_permissions WHERE origin = ? AND permission = ?').run(origin, permission);
    return this.listSitePermissions();
  }

  // ── Encrypted Credentials ─────────────────────────────────────────────
  public listEncryptedCredentials(): Array<{
    id: string;
    origin: string;
    siteName: string;
    username: string;
    passwordEncrypted: string;
    createdAt: string;
    updatedAt: string;
  }> {
    if (!this.db.isOpen) return [];
    const rows = this.db
      .prepare(
        'SELECT id, origin, site_name, username, password_encrypted, created_at, updated_at FROM saved_credentials ORDER BY updated_at DESC'
      )
      .all() as Array<{
      id: string;
      origin: string;
      site_name: string;
      username: string;
      password_encrypted: string;
      created_at: string;
      updated_at: string;
    }>;
    return rows.map((r) => ({
      id: r.id,
      origin: r.origin,
      siteName: r.site_name,
      username: r.username,
      passwordEncrypted: r.password_encrypted,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }

  public getEncryptedCredential(id: string): string | null {
    if (!this.db.isOpen) return null;
    const row = this.db
      .prepare('SELECT password_encrypted FROM saved_credentials WHERE id = ?')
      .get(id) as { password_encrypted: string } | undefined;
    return row ? row.password_encrypted : null;
  }

  public saveEncryptedCredential(input: {
    origin: string;
    siteName: string;
    username: string;
    passwordEncrypted: string;
  }): { id: string; createdAt: string; updatedAt: string } {
    const id = mkId('cred');
    const now = new Date().toISOString();
    this.db
      .prepare(
        'INSERT INTO saved_credentials (id, origin, site_name, username, password_encrypted, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
      .run(id, input.origin, input.siteName, input.username, input.passwordEncrypted, now, now);
    return { id, createdAt: now, updatedAt: now };
  }

  public deleteEncryptedCredential(id: string): void {
    if (!this.db.isOpen) return;
    this.db.prepare('DELETE FROM saved_credentials WHERE id = ?').run(id);
  }

  // ── Installed Extensions ──────────────────────────────────────────────
  public listInstalledExtensions(): Omit<InstalledExtension, 'isLoaded'>[] {
    if (!this.db.isOpen) return [];
    const rows = this.db
      .prepare(
        'SELECT id, electron_id, name, version, description, path, permissions_json, popup_path, enabled, is_pinned, installed_at FROM installed_extensions ORDER BY installed_at DESC'
      )
      .all() as Array<{
      id: string;
      electron_id: string;
      name: string;
      version: string;
      description: string;
      path: string;
      permissions_json: string;
      popup_path: string;
      enabled: number;
      is_pinned: number;
      installed_at: string;
    }>;

    return rows.map((r) => {
      let permissions: string[] = [];
      try {
        const parsed = JSON.parse(r.permissions_json);
        if (Array.isArray(parsed)) permissions = parsed;
      } catch {
        permissions = [];
      }
      return {
        id: r.id,
        electronId: r.electron_id,
        name: r.name,
        version: r.version,
        description: r.description,
        path: r.path,
        permissions,
        popupPath: r.popup_path,
        enabled: Boolean(r.enabled),
        isPinned: Boolean(r.is_pinned),
        installedAt: r.installed_at,
      };
    });
  }

  public upsertInstalledExtension(ext: Omit<InstalledExtension, 'isLoaded'>): void {
    if (!this.db.isOpen) return;
    this.db
      .prepare(
        `INSERT INTO installed_extensions (id, electron_id, name, version, description, path, permissions_json, popup_path, enabled, is_pinned, installed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(path) DO UPDATE SET
           electron_id = excluded.electron_id,
           name = excluded.name,
           version = excluded.version,
           description = excluded.description,
           permissions_json = excluded.permissions_json,
           popup_path = excluded.popup_path,
           enabled = excluded.enabled,
           is_pinned = excluded.is_pinned`
      )
      .run(
        ext.id,
        ext.electronId,
        ext.name,
        ext.version,
        ext.description,
        ext.path,
        JSON.stringify(ext.permissions),
        ext.popupPath,
        ext.enabled ? 1 : 0,
        ext.isPinned ? 1 : 0,
        ext.installedAt
      );
  }

  public updateExtensionFlags(
    id: string,
    updates: { enabled?: boolean; isPinned?: boolean; electronId?: string }
  ): void {
    if (!this.db.isOpen) return;
    if (updates.enabled !== undefined) {
      this.db.prepare('UPDATE installed_extensions SET enabled = ? WHERE id = ?').run(updates.enabled ? 1 : 0, id);
    }
    if (updates.isPinned !== undefined) {
      this.db.prepare('UPDATE installed_extensions SET is_pinned = ? WHERE id = ?').run(updates.isPinned ? 1 : 0, id);
    }
    if (updates.electronId !== undefined) {
      this.db.prepare('UPDATE installed_extensions SET electron_id = ? WHERE id = ?').run(updates.electronId, id);
    }
  }

  public removeInstalledExtension(id: string): void {
    if (!this.db.isOpen) return;
    this.db.prepare('DELETE FROM installed_extensions WHERE id = ?').run(id);
  }
}
