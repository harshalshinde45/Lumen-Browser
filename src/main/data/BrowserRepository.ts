import type { DatabaseSync } from 'node:sqlite';
import type {
  BookmarkItem,
  CanvasLayout,
  DownloadRecord,
  HistoryItem,
  HistoryDateFilter,
  InstalledExtension,
  NoteItem,
  SearchHistoryItem,
  SessionSnapshotMeta,
  ShortcutItem,
  SitePermissionRecord,
  SpaceCanvasData,
  SpatialNode,
  TaskItem,
  WorkspaceItem,
} from '@shared/types';
import { isInternalUrl, isSafeNavigationUrl } from '@shared/url';
import type { PersistedSession } from '../engine/SessionStore';
import { SecurityExtensionsRepository } from './repositories/SecurityExtensionsRepository';
import { SpacesCanvasRepository } from './repositories/SpacesCanvasRepository';

const DEFAULT_WORKSPACES: WorkspaceItem[] = [
  { id: 'w-study', label: 'Study', icon: 'FileText', color: '#EAB308' },
  { id: 'w-work', label: 'Work', icon: 'Monitor', color: '#3B82F6' },
  { id: 'w-ent', label: 'Entertainment', icon: 'Play', color: '#EC4899' },
  { id: 'w-shop', label: 'Shopping', icon: 'Package', color: '#F97316' },
  { id: 'w-social', label: 'Social', icon: 'Users', color: '#06B6D4' },
];

const mkId = (prefix: string): string =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class BrowserRepository {
  private readonly db: DatabaseSync;
  private readonly securityExtRepo: SecurityExtensionsRepository;
  private readonly spacesRepo: SpacesCanvasRepository;

  constructor(db: DatabaseSync) {
    this.db = db;
    this.securityExtRepo = new SecurityExtensionsRepository(db);
    this.spacesRepo = new SpacesCanvasRepository(db);
    this.ensureDefaults();
  }

  private ensureDefaults(): void {
    const wsCount = (this.db.prepare('SELECT COUNT(*) as c FROM workspaces').get() as { c: number }).c;
    if (wsCount === 0) {
      const stmt = this.db.prepare(
        'INSERT INTO workspaces (id, label, icon, color, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)'
      );
      DEFAULT_WORKSPACES.forEach((w, idx) => {
        stmt.run(w.id, w.label, w.icon, w.color, idx, idx === 0 ? 1 : 0);
      });
    }

    const folderCount = (this.db.prepare('SELECT COUNT(*) as c FROM bookmark_folders').get() as { c: number }).c;
    if (folderCount === 0) {
      const now = new Date().toISOString();
      this.db.prepare('INSERT OR IGNORE INTO bookmark_folders (name, created_at) VALUES (?, ?)').run('General', now);
      this.db.prepare('INSERT OR IGNORE INTO bookmark_folders (name, created_at) VALUES (?, ?)').run('Pinned', now);
    }
  }

  // ── History ───────────────────────────────────────────────────────────
  public recordVisit(entry: { url: string; title?: string; favicon?: string; visitedAt?: string }): HistoryItem | null {
    if (!this.db.isOpen) return null;
    if (!entry.url || isInternalUrl(entry.url) || !isSafeNavigationUrl(entry.url)) return null;

    const now = entry.visitedAt || new Date().toISOString();
    const title = (entry.title || entry.url).trim();
    const favicon = entry.favicon || '';

    // Avoid duplicate rapid logging within 2 seconds for identical URL
    const recent = this.db
      .prepare('SELECT id, url, title, favicon, visit_count, visited_at FROM history ORDER BY visited_at DESC, rowid DESC LIMIT 1')
      .get() as { id: string; url: string; title: string; favicon: string; visit_count: number; visited_at: string } | undefined;

    if (recent && recent.url === entry.url) {
      const diffMs = Math.abs(new Date(now).getTime() - new Date(recent.visited_at).getTime());
      if (diffMs < 2000) {
        if (title !== recent.title && title !== entry.url) {
          this.db.prepare('UPDATE history SET title = ?, favicon = ? WHERE id = ?').run(title, favicon || recent.favicon, recent.id);
        }
        return {
          id: recent.id,
          url: recent.url,
          title: title || recent.title,
          favicon: favicon || recent.favicon,
          visitCount: recent.visit_count,
          visitedAt: recent.visited_at,
        };
      }
    }

    // Track aggregate visit count for the URL
    const prevCountRow = this.db
      .prepare('SELECT MAX(visit_count) as maxCount FROM history WHERE url = ?')
      .get(entry.url) as { maxCount: number | null } | undefined;
    const visitCount = (prevCountRow?.maxCount || 0) + 1;

    const id = mkId('hist');
    this.db
      .prepare('INSERT INTO history (id, url, title, favicon, visit_count, visited_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(id, entry.url, title, favicon, visitCount, now);

    return { id, url: entry.url, title, favicon, visitCount, visitedAt: now };
  }

  public updateLatestHistoryTitle(url: string, title: string): void {
    if (!this.db.isOpen) return;
    if (!url || !title.trim() || isInternalUrl(url)) return;
    const latest = this.db
      .prepare('SELECT id FROM history WHERE url = ? ORDER BY visited_at DESC LIMIT 1')
      .get(url) as { id: string } | undefined;
    if (latest) {
      this.db.prepare('UPDATE history SET title = ? WHERE id = ?').run(title.trim(), latest.id);
    }
  }

  public listHistory(options?: {
    query?: string;
    dateFilter?: HistoryDateFilter;
    limit?: number;
  }): HistoryItem[] {
    const query = options?.query?.trim().toLowerCase() || '';
    const dateFilter = options?.dateFilter || 'all';
    const limit = Math.min(Math.max(options?.limit ?? 300, 1), 2000);

    const clauses: string[] = [];
    const params: Array<string | number> = [];

    if (query) {
      clauses.push('(LOWER(title) LIKE ? OR LOWER(url) LIKE ?)');
      const like = `%${query}%`;
      params.push(like, like);
    }

    if (dateFilter !== 'all') {
      const now = new Date();
      let cutoff: Date;
      if (dateFilter === 'today') {
        cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      } else if (dateFilter === 'week') {
        cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      } else {
        cutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      }
      clauses.push('visited_at >= ?');
      params.push(cutoff.toISOString());
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = this.db
      .prepare(
        `SELECT id, url, title, favicon, visit_count, visited_at FROM history ${where} ORDER BY visited_at DESC, rowid DESC LIMIT ?`
      )
      .all(...params, limit) as Array<{
      id: string;
      url: string;
      title: string;
      favicon: string;
      visit_count: number;
      visited_at: string;
    }>;

    return rows.map((r) => ({
      id: r.id,
      url: r.url,
      title: r.title,
      favicon: r.favicon,
      visitCount: r.visit_count,
      visitedAt: r.visited_at,
    }));
  }

  public removeHistoryEntry(id: string): void {
    this.db.prepare('DELETE FROM history WHERE id = ?').run(id);
  }

  public clearHistory(range: 'all' | 'hour' | 'day' | 'week' = 'all'): void {
    if (range === 'all') {
      this.db.prepare('DELETE FROM history').run();
      return;
    }
    const ms =
      range === 'hour'
        ? 60 * 60 * 1000
        : range === 'day'
        ? 24 * 60 * 60 * 1000
        : 7 * 24 * 60 * 60 * 1000;
    const cutoff = new Date(Date.now() - ms).toISOString();
    this.db.prepare('DELETE FROM history WHERE visited_at >= ?').run(cutoff);
  }

  // ── Search History ────────────────────────────────────────────────────
  public recordSearch(query: string, engine: string): SearchHistoryItem | null {
    if (!this.db.isOpen) return null;
    const trimmed = query.trim();
    if (!trimmed) return null;
    const id = mkId('sq');
    const searchedAt = new Date().toISOString();
    this.db
      .prepare('INSERT INTO search_history (id, query, engine, searched_at) VALUES (?, ?, ?, ?)')
      .run(id, trimmed, engine, searchedAt);
    return { id, query: trimmed, engine, searchedAt };
  }

  public listSearchHistory(limit = 50): SearchHistoryItem[] {
    const rows = this.db
      .prepare('SELECT id, query, engine, searched_at FROM search_history ORDER BY searched_at DESC LIMIT ?')
      .all(limit) as Array<{ id: string; query: string; engine: string; searched_at: string }>;
    return rows.map((r) => ({ id: r.id, query: r.query, engine: r.engine, searchedAt: r.searched_at }));
  }

  public clearSearchHistory(): void {
    this.db.prepare('DELETE FROM search_history').run();
  }

  // ── Bookmarks & Folders ───────────────────────────────────────────────
  public listFolders(): string[] {
    const rows = this.db
      .prepare('SELECT name FROM bookmark_folders ORDER BY name ASC')
      .all() as Array<{ name: string }>;
    return rows.map((r) => r.name);
  }

  public createFolder(name: string): string[] {
    const clean = name.trim();
    if (clean) {
      this.db
        .prepare('INSERT OR IGNORE INTO bookmark_folders (name, created_at) VALUES (?, ?)')
        .run(clean, new Date().toISOString());
    }
    return this.listFolders();
  }

  public deleteFolder(name: string): string[] {
    if (name === 'General' || name === 'Pinned') return this.listFolders();
    this.db.prepare("UPDATE bookmarks SET folder = 'General' WHERE folder = ?").run(name);
    this.db.prepare('DELETE FROM bookmark_folders WHERE name = ?').run(name);
    return this.listFolders();
  }

  public listBookmarks(options?: { query?: string; folder?: string }): BookmarkItem[] {
    const query = options?.query?.trim().toLowerCase() || '';
    const folder = options?.folder?.trim() || '';
    const clauses: string[] = [];
    const params: string[] = [];

    if (query) {
      clauses.push('(LOWER(title) LIKE ? OR LOWER(url) LIKE ?)');
      const like = `%${query}%`;
      params.push(like, like);
    }
    if (folder && folder !== 'All') {
      clauses.push('folder = ?');
      params.push(folder);
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = this.db
      .prepare(
        `SELECT id, url, title, folder, favicon, is_pinned, created_at, updated_at FROM bookmarks ${where} ORDER BY created_at DESC`
      )
      .all(...params) as Array<{
      id: string;
      url: string;
      title: string;
      folder: string;
      favicon: string;
      is_pinned: number;
      created_at: string;
      updated_at: string;
    }>;

    return rows.map((r) => ({
      id: r.id,
      url: r.url,
      title: r.title,
      folder: r.folder,
      favicon: r.favicon,
      isPinned: Boolean(r.is_pinned),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }

  public addBookmark(input: {
    url: string;
    title: string;
    folder?: string;
    favicon?: string;
    isPinned?: boolean;
  }): BookmarkItem | null {
    if (!input.url || !isSafeNavigationUrl(input.url) || isInternalUrl(input.url)) return null;

    // Deduplicate by exact URL
    const existing = this.db
      .prepare('SELECT id, url, title, folder, favicon, is_pinned, created_at, updated_at FROM bookmarks WHERE url = ?')
      .get(input.url) as {
      id: string;
      url: string;
      title: string;
      folder: string;
      favicon: string;
      is_pinned: number;
      created_at: string;
      updated_at: string;
    } | undefined;

    if (existing) {
      return {
        id: existing.id,
        url: existing.url,
        title: existing.title,
        folder: existing.folder,
        favicon: existing.favicon,
        isPinned: Boolean(existing.is_pinned),
        createdAt: existing.created_at,
        updatedAt: existing.updated_at,
      };
    }

    const folder = input.folder?.trim() || 'General';
    this.createFolder(folder);

    const now = new Date().toISOString();
    const id = mkId('bm');
    const title = (input.title || input.url).trim();
    const favicon = input.favicon || '';
    const isPinned = input.isPinned ? 1 : 0;

    this.db
      .prepare(
        'INSERT INTO bookmarks (id, url, title, folder, favicon, is_pinned, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .run(id, input.url, title, folder, favicon, isPinned, now, now);

    return { id, url: input.url, title, folder, favicon, isPinned: Boolean(isPinned), createdAt: now, updatedAt: now };
  }

  public updateBookmark(
    id: string,
    updates: Partial<Pick<BookmarkItem, 'title' | 'url' | 'folder' | 'isPinned'>>
  ): BookmarkItem | null {
    const existing = this.db
      .prepare('SELECT id, url, title, folder, favicon, is_pinned, created_at FROM bookmarks WHERE id = ?')
      .get(id) as {
      id: string;
      url: string;
      title: string;
      folder: string;
      favicon: string;
      is_pinned: number;
      created_at: string;
    } | undefined;
    if (!existing) return null;

    const nextTitle = updates.title?.trim() || existing.title;
    const nextUrl = updates.url && isSafeNavigationUrl(updates.url) ? updates.url : existing.url;
    const nextFolder = updates.folder?.trim() || existing.folder;
    const nextPinned = updates.isPinned !== undefined ? (updates.isPinned ? 1 : 0) : existing.is_pinned;
    const updatedAt = new Date().toISOString();

    this.createFolder(nextFolder);
    this.db
      .prepare('UPDATE bookmarks SET title = ?, url = ?, folder = ?, is_pinned = ?, updated_at = ? WHERE id = ?')
      .run(nextTitle, nextUrl, nextFolder, nextPinned, updatedAt, id);

    return {
      id,
      url: nextUrl,
      title: nextTitle,
      folder: nextFolder,
      favicon: existing.favicon,
      isPinned: Boolean(nextPinned),
      createdAt: existing.created_at,
      updatedAt,
    };
  }

  public toggleBookmarkPin(id: string): void {
    const existing = this.db.prepare('SELECT is_pinned FROM bookmarks WHERE id = ?').get(id) as
      | { is_pinned: number }
      | undefined;
    if (!existing) return;
    this.db
      .prepare('UPDATE bookmarks SET is_pinned = ?, updated_at = ? WHERE id = ?')
      .run(existing.is_pinned ? 0 : 1, new Date().toISOString(), id);
  }

  public removeBookmark(id: string): void {
    this.db.prepare('DELETE FROM bookmarks WHERE id = ?').run(id);
  }

  public exportBookmarksHtml(): string {
    const all = this.listBookmarks();
    const byFolder = new Map<string, BookmarkItem[]>();
    for (const bm of all) {
      const list = byFolder.get(bm.folder) || [];
      list.push(bm);
      byFolder.set(bm.folder, list);
    }

    const lines = [
      '<!DOCTYPE NETSCAPE-Bookmark-file-1>',
      '<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">',
      '<TITLE>Lumen Browser Bookmarks</TITLE>',
      '<H1>Bookmarks</H1>',
      '<DL><p>',
    ];

    for (const [folder, items] of byFolder.entries()) {
      lines.push(`  <DT><H3>${escapeHtml(folder)}</H3>`);
      lines.push('  <DL><p>');
      for (const bm of items) {
        const ts = Math.floor(new Date(bm.createdAt).getTime() / 1000);
        lines.push(`    <DT><A HREF="${escapeHtml(bm.url)}" ADD_DATE="${ts}">${escapeHtml(bm.title)}</A>`);
      }
      lines.push('  </DL><p>');
    }
    lines.push('</DL><p>');
    return lines.join('\n');
  }

  public importBookmarksContent(content: string): { imported: number; skipped: number } {
    let imported = 0;
    let skipped = 0;
    const trimmed = content.trim();

    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        const items = Array.isArray(parsed) ? parsed : Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [];
        for (const item of items) {
          if (!item || typeof item.url !== 'string') continue;
          const before = this.db.prepare('SELECT id FROM bookmarks WHERE url = ?').get(item.url);
          if (before) {
            skipped++;
            continue;
          }
          const created = this.addBookmark({
            url: item.url,
            title: typeof item.title === 'string' ? item.title : item.url,
            folder: typeof item.folder === 'string' ? item.folder : 'Imported',
            isPinned: Boolean(item.isPinned),
          });
          if (created) imported++;
          else skipped++;
        }
        return { imported, skipped };
      } catch {
        return { imported: 0, skipped: 0 };
      }
    }

    // Netscape HTML bookmark parser
    let currentFolder = 'Imported';
    const tokenRegex = /<H3[^>]*>([^<]+)<\/H3>|<A[^>]*HREF="([^"]+)"[^>]*>([^<]*)<\/A>/gi;
    let match: RegExpExecArray | null;
    while ((match = tokenRegex.exec(content)) !== null) {
      if (match[1]) {
        currentFolder = match[1].trim() || 'Imported';
      } else if (match[2]) {
        const url = match[2].trim();
        const title = (match[3] || url).trim();
        const before = this.db.prepare('SELECT id FROM bookmarks WHERE url = ?').get(url);
        if (before) {
          skipped++;
          continue;
        }
        const created = this.addBookmark({ url, title, folder: currentFolder });
        if (created) imported++;
        else skipped++;
      }
    }
    return { imported, skipped };
  }

  // ── Workspaces ────────────────────────────────────────────────────────
  public listWorkspaces(): { workspaces: WorkspaceItem[]; activeWorkspaceId: string } {
    const rows = this.db
      .prepare('SELECT id, label, icon, color, is_active FROM workspaces ORDER BY sort_order ASC')
      .all() as Array<{ id: string; label: string; icon: string; color: string; is_active: number }>;

    const active = rows.find((r) => r.is_active === 1) || rows[0];
    return {
      workspaces: rows.map((r) => ({ id: r.id, label: r.label, icon: r.icon, color: r.color })),
      activeWorkspaceId: active?.id || 'w-study',
    };
  }

  public addWorkspace(label: string, icon = 'Folder', color = '#8B5CF6'): WorkspaceItem {
    const id = mkId('w');
    const maxOrder = (
      this.db.prepare('SELECT MAX(sort_order) as m FROM workspaces').get() as { m: number | null }
    ).m ?? -1;
    this.db.prepare('UPDATE workspaces SET is_active = 0').run();
    this.db
      .prepare('INSERT INTO workspaces (id, label, icon, color, sort_order, is_active) VALUES (?, ?, ?, ?, ?, 1)')
      .run(id, label.trim(), icon, color, maxOrder + 1);
    return { id, label: label.trim(), icon, color };
  }

  public renameWorkspace(id: string, label: string): void {
    this.db.prepare('UPDATE workspaces SET label = ? WHERE id = ?').run(label.trim(), id);
  }

  public updateWorkspace(
    id: string,
    updates: { label?: string; icon?: string; color?: string }
  ): WorkspaceItem | null {
    const existing = this.db
      .prepare('SELECT id, label, icon, color FROM workspaces WHERE id = ?')
      .get(id) as WorkspaceItem | undefined;
    if (!existing) return null;

    const nextLabel = updates.label?.trim() || existing.label;
    const nextIcon = updates.icon?.trim() || existing.icon;
    const nextColor = updates.color?.trim() || existing.color;
    this.db
      .prepare('UPDATE workspaces SET label = ?, icon = ?, color = ? WHERE id = ?')
      .run(nextLabel, nextIcon, nextColor, id);
    return { id, label: nextLabel, icon: nextIcon, color: nextColor };
  }

  public deleteWorkspace(id: string): void {
    const count = (this.db.prepare('SELECT COUNT(*) as c FROM workspaces').get() as { c: number }).c;
    if (count <= 1) return;
    this.db.prepare('DELETE FROM workspaces WHERE id = ?').run(id);
    const hasActive = this.db.prepare('SELECT id FROM workspaces WHERE is_active = 1').get();
    if (!hasActive) {
      const first = this.db.prepare('SELECT id FROM workspaces ORDER BY sort_order ASC LIMIT 1').get() as
        | { id: string }
        | undefined;
      if (first) this.db.prepare('UPDATE workspaces SET is_active = 1 WHERE id = ?').run(first.id);
    }
  }

  public setActiveWorkspace(id: string): void {
    const exists = this.db.prepare('SELECT id FROM workspaces WHERE id = ?').get(id);
    if (!exists) return;
    this.db.prepare('UPDATE workspaces SET is_active = 0').run();
    this.db.prepare('UPDATE workspaces SET is_active = 1 WHERE id = ?').run(id);
  }

  // ── Preferences ───────────────────────────────────────────────────────
  public getAllPreferences(): Record<string, unknown> {
    const rows = this.db.prepare('SELECT key, value_json FROM preferences').all() as Array<{
      key: string;
      value_json: string;
    }>;
    const result: Record<string, unknown> = {};
    for (const r of rows) {
      try {
        result[r.key] = JSON.parse(r.value_json);
      } catch {
        // Skip corrupt value
      }
    }
    return result;
  }

  public setPreferencesBulk(updates: Record<string, unknown>): Record<string, unknown> {
    const now = new Date().toISOString();
    const stmt = this.db.prepare(
      'INSERT INTO preferences (key, value_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at'
    );
    this.db.exec('BEGIN TRANSACTION;');
    try {
      for (const [key, val] of Object.entries(updates)) {
        stmt.run(key, JSON.stringify(val), now);
      }
      this.db.exec('COMMIT;');
    } catch (err) {
      this.db.exec('ROLLBACK;');
      throw err;
    }
    return this.getAllPreferences();
  }

  public resetPreferences(): void {
    this.db.prepare('DELETE FROM preferences').run();
  }

  // ── Session Persistence in SQLite ─────────────────────────────────────
  public loadSession(key = 'primary'): PersistedSession | null {
    const row = this.db.prepare('SELECT value_json FROM sessions WHERE key = ?').get(key) as
      | { value_json: string }
      | undefined;
    if (row) {
      try {
        const parsed = JSON.parse(row.value_json) as PersistedSession;
        if (parsed && Array.isArray(parsed.tabs) && parsed.tabs.length > 0) {
          const safeTabs = parsed.tabs.filter((t) => t && isSafeNavigationUrl(t.url));
          if (safeTabs.length > 0) {
            return {
              ...parsed,
              tabs: safeTabs,
              activeTabId: safeTabs.some((t) => t.id === parsed.activeTabId) ? parsed.activeTabId : safeTabs[0].id,
            };
          }
        }
      } catch {
        // Fall through to normalized session_tabs recovery
      }
    }

    // Normalized SQLite v6 session_tabs fallback when legacy JSON blob is missing or corrupted
    const tabRows = this.db
      .prepare(
        `SELECT id, url, title, favicon, workspace_id, group_id, is_pinned, updated_at
         FROM session_tabs WHERE session_key = ? ORDER BY sort_order ASC`
      )
      .all(key) as Array<{
      id: string;
      url: string;
      title: string;
      favicon: string;
      workspace_id: string;
      group_id: string | null;
      is_pinned: number;
      updated_at: string;
    }>;

    const prefix = `${key}:`;
    const recoveredTabs = tabRows
      .filter((r) => isSafeNavigationUrl(r.url))
      .map((r) => ({
        id: r.id.startsWith(prefix) ? r.id.slice(prefix.length) : r.id,
        url: r.url,
        title: r.title,
        favicon: r.favicon || '',
        isPinned: Boolean(r.is_pinned),
        workspaceId: r.workspace_id || 'w-study',
        groupId: r.group_id ?? null,
      }));

    if (recoveredTabs.length === 0) return null;
    return {
      version: 1,
      activeTabId: recoveredTabs[0].id,
      tabs: recoveredTabs,
      groups: [],
      closedTabStack: [],
      savedAt: tabRows[0]?.updated_at || new Date().toISOString(),
    };
  }

  public saveSession(session: PersistedSession, key = 'primary'): void {
    if (!this.db.isOpen) return;
    const now = new Date().toISOString();
    this.db.exec('BEGIN TRANSACTION;');
    try {
      this.db
        .prepare(
          'INSERT INTO sessions (key, value_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at'
        )
        .run(key, JSON.stringify(session), now);

      this.db.prepare('DELETE FROM session_tabs WHERE session_key = ?').run(key);
      const insertTab = this.db.prepare(
        `INSERT INTO session_tabs (id, session_key, url, title, favicon, workspace_id, group_id, is_pinned, is_muted, is_suspended, sort_order, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      session.tabs.forEach((tab, idx) => {
        insertTab.run(
          `${key}:${tab.id}`,
          key,
          tab.url,
          tab.title || tab.url,
          tab.favicon || '',
          tab.workspaceId || 'w-study',
          tab.groupId ?? null,
          tab.isPinned ? 1 : 0,
          0,
          0,
          idx,
          now
        );
      });
      this.db.exec('COMMIT;');
    } catch (err) {
      this.db.exec('ROLLBACK;');
      throw err;
    }
  }

  // ── Shortcuts, Tasks, Notes ───────────────────────────────────────────
  public listShortcuts(): ShortcutItem[] {
    const rows = this.db
      .prepare('SELECT id, title, url, domain FROM shortcuts ORDER BY sort_order ASC')
      .all() as Array<{ id: string; title: string; url: string; domain: string }>;
    return rows;
  }

  public saveShortcuts(items: ShortcutItem[]): ShortcutItem[] {
    this.db.exec('BEGIN TRANSACTION;');
    try {
      this.db.prepare('DELETE FROM shortcuts').run();
      const stmt = this.db.prepare(
        'INSERT INTO shortcuts (id, title, url, domain, sort_order) VALUES (?, ?, ?, ?, ?)'
      );
      items.forEach((s, idx) => {
        stmt.run(s.id || mkId('ql'), s.title, s.url, s.domain || '', idx);
      });
      this.db.exec('COMMIT;');
    } catch (err) {
      this.db.exec('ROLLBACK;');
      throw err;
    }
    return this.listShortcuts();
  }

  public listTasks(): TaskItem[] {
    const rows = this.db
      .prepare('SELECT id, text, completed, category, priority FROM tasks ORDER BY created_at ASC')
      .all() as Array<{ id: string; text: string; completed: number; category: string; priority: string }>;
    return rows.map((r) => ({
      id: r.id,
      text: r.text,
      completed: Boolean(r.completed),
      category: r.category,
      priority: r.priority,
    }));
  }

  public saveTasks(items: TaskItem[]): TaskItem[] {
    const now = new Date().toISOString();
    this.db.exec('BEGIN TRANSACTION;');
    try {
      this.db.prepare('DELETE FROM tasks').run();
      const stmt = this.db.prepare(
        'INSERT INTO tasks (id, text, completed, category, priority, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      );
      for (const t of items) {
        stmt.run(t.id || mkId('task'), t.text, t.completed ? 1 : 0, t.category || 'General', t.priority || 'medium', now);
      }
      this.db.exec('COMMIT;');
    } catch (err) {
      this.db.exec('ROLLBACK;');
      throw err;
    }
    return this.listTasks();
  }

  public listNotes(): NoteItem[] {
    const rows = this.db
      .prepare('SELECT id, title, content, category, updated_at FROM notes ORDER BY updated_at DESC')
      .all() as Array<{ id: string; title: string; content: string; category: string; updated_at: string }>;
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      content: r.content,
      category: r.category,
      updatedAt: r.updated_at,
    }));
  }

  public saveNotes(items: NoteItem[]): NoteItem[] {
    this.db.exec('BEGIN TRANSACTION;');
    try {
      this.db.prepare('DELETE FROM notes').run();
      const stmt = this.db.prepare(
        'INSERT INTO notes (id, title, content, category, updated_at) VALUES (?, ?, ?, ?, ?)'
      );
      for (const n of items) {
        stmt.run(
          n.id || mkId('note'),
          n.title || 'Quick Note',
          n.content,
          n.category || 'General',
          n.updatedAt || new Date().toISOString()
        );
      }
      this.db.exec('COMMIT;');
    } catch (err) {
      this.db.exec('ROLLBACK;');
      throw err;
    }
    return this.listNotes();
  }

  // ── Downloads, Permissions, Credentials & Extensions (Delegated DAO) ─
  public upsertDownload(record: DownloadRecord): void {
    this.securityExtRepo.upsertDownload(record);
  }
  public listDownloads(limit = 100): DownloadRecord[] {
    return this.securityExtRepo.listDownloads(limit);
  }
  public removeDownload(id: string): void {
    this.securityExtRepo.removeDownload(id);
  }
  public clearCompletedDownloads(): void {
    this.securityExtRepo.clearCompletedDownloads();
  }
  public getSitePermission(origin: string, permission: string): 'allow' | 'deny' | null {
    return this.securityExtRepo.getSitePermission(origin, permission);
  }
  public setSitePermission(origin: string, permission: string, decision: 'allow' | 'deny'): void {
    this.securityExtRepo.setSitePermission(origin, permission, decision);
  }
  public listSitePermissions(): SitePermissionRecord[] {
    return this.securityExtRepo.listSitePermissions();
  }
  public revokeSitePermission(origin: string, permission: string): SitePermissionRecord[] {
    return this.securityExtRepo.revokeSitePermission(origin, permission);
  }
  public listEncryptedCredentials() {
    return this.securityExtRepo.listEncryptedCredentials();
  }
  public getEncryptedCredential(id: string): string | null {
    return this.securityExtRepo.getEncryptedCredential(id);
  }
  public saveEncryptedCredential(input: {
    origin: string;
    siteName: string;
    username: string;
    passwordEncrypted: string;
  }): { id: string; createdAt: string; updatedAt: string } {
    return this.securityExtRepo.saveEncryptedCredential(input);
  }
  public deleteEncryptedCredential(id: string): void {
    this.securityExtRepo.deleteEncryptedCredential(id);
  }
  public listInstalledExtensions(): Omit<InstalledExtension, 'isLoaded'>[] {
    return this.securityExtRepo.listInstalledExtensions();
  }
  public upsertInstalledExtension(ext: Omit<InstalledExtension, 'isLoaded'>): void {
    this.securityExtRepo.upsertInstalledExtension(ext);
  }
  public updateExtensionFlags(
    id: string,
    updates: { enabled?: boolean; isPinned?: boolean; electronId?: string }
  ): void {
    this.securityExtRepo.updateExtensionFlags(id, updates);
  }
  public removeInstalledExtension(id: string): void {
    this.securityExtRepo.removeInstalledExtension(id);
  }

  // ── Session Snapshots & Spatial Canvas (Delegated DAO) ───────────────
  public listSessionSnapshots(): SessionSnapshotMeta[] {
    return this.spacesRepo.listSessionSnapshots();
  }
  public saveSessionSnapshot(name: string, session: PersistedSession): SessionSnapshotMeta {
    return this.spacesRepo.saveSessionSnapshot(name, session);
  }
  public loadSessionSnapshotPayload(id: string): PersistedSession | null {
    return this.spacesRepo.loadSessionSnapshotPayload(id);
  }
  public deleteSessionSnapshot(id: string): SessionSnapshotMeta[] {
    return this.spacesRepo.deleteSessionSnapshot(id);
  }
  public getSpaceCanvas(spaceId: string): SpaceCanvasData {
    return this.spacesRepo.getSpaceCanvas(spaceId);
  }
  public upsertSpatialNode(node: Omit<SpatialNode, 'updatedAt'>): SpaceCanvasData {
    return this.spacesRepo.upsertSpatialNode(node);
  }
  public deleteSpatialNode(spaceId: string, nodeId: string): SpaceCanvasData {
    return this.spacesRepo.deleteSpatialNode(spaceId, nodeId);
  }
  public saveCanvasLayout(layout: Omit<CanvasLayout, 'updatedAt'>): CanvasLayout {
    return this.spacesRepo.saveCanvasLayout(layout);
  }

  // ── Clear Browsing Data ───────────────────────────────────────────────
  public clearBrowsingData(options: {
    history?: boolean;
    searchHistory?: boolean;
    bookmarks?: boolean;
    range?: 'all' | 'hour' | 'day' | 'week';
  }): void {
    if (options.history !== false) this.clearHistory(options.range || 'all');
    if (options.searchHistory !== false) this.clearSearchHistory();
    if (options.bookmarks) this.db.prepare('DELETE FROM bookmarks').run();
  }
}
