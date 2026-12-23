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

  constructor(db: DatabaseSync) {
    this.db = db;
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
    if (!row) return null;
    try {
      const parsed = JSON.parse(row.value_json) as PersistedSession;
      if (!parsed || !Array.isArray(parsed.tabs) || parsed.tabs.length === 0) return null;
      const safeTabs = parsed.tabs.filter((t) => t && isSafeNavigationUrl(t.url));
      if (safeTabs.length === 0) return null;
      return {
        ...parsed,
        tabs: safeTabs,
        activeTabId: safeTabs.some((t) => t.id === parsed.activeTabId) ? parsed.activeTabId : safeTabs[0].id,
      };
    } catch {
      return null;
    }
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
      progress: r.total_bytes > 0 ? Math.min(100, Math.round((r.received_bytes / r.total_bytes) * 100)) : r.status === 'completed' ? 100 : 0,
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

  // ── Encrypted Credentials (ciphertext stored, decrypted via Electron safeStorage) ──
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

  public updateExtensionFlags(id: string, updates: { enabled?: boolean; isPinned?: boolean; electronId?: string }): void {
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

  // ── Session Snapshots ─────────────────────────────────────────────────
  public listSessionSnapshots(): SessionSnapshotMeta[] {
    if (!this.db.isOpen) return [];
    const rows = this.db
      .prepare('SELECT id, name, tab_count, payload_json, created_at FROM session_snapshots ORDER BY created_at DESC')
      .all() as Array<{
      id: string;
      name: string;
      tab_count: number;
      payload_json: string;
      created_at: string;
    }>;

    return rows.map((r) => {
      let tabsPreview: Array<{ title: string; url: string }> = [];
      try {
        const parsed = JSON.parse(r.payload_json) as PersistedSession;
        if (Array.isArray(parsed.tabs)) {
          tabsPreview = parsed.tabs.slice(0, 6).map((t) => ({
            title: t.title || t.url,
            url: t.url,
          }));
        }
      } catch {
        tabsPreview = [];
      }
      return {
        id: r.id,
        name: r.name,
        tabCount: r.tab_count,
        tabsPreview,
        createdAt: r.created_at,
      };
    });
  }

  public saveSessionSnapshot(name: string, session: PersistedSession): SessionSnapshotMeta {
    const id = mkId('snap');
    const createdAt = new Date().toISOString();
    const cleanName = name.trim() || `Snapshot ${new Date().toLocaleString()}`;
    this.db
      .prepare(
        'INSERT INTO session_snapshots (id, name, tab_count, payload_json, created_at) VALUES (?, ?, ?, ?, ?)'
      )
      .run(id, cleanName, session.tabs.length, JSON.stringify(session), createdAt);

    return {
      id,
      name: cleanName,
      tabCount: session.tabs.length,
      tabsPreview: session.tabs.slice(0, 6).map((t) => ({ title: t.title || t.url, url: t.url })),
      createdAt,
    };
  }

  public loadSessionSnapshotPayload(id: string): PersistedSession | null {
    if (!this.db.isOpen) return null;
    const row = this.db
      .prepare('SELECT payload_json FROM session_snapshots WHERE id = ?')
      .get(id) as { payload_json: string } | undefined;
    if (!row) return null;
    try {
      const parsed = JSON.parse(row.payload_json) as PersistedSession;
      if (!parsed || !Array.isArray(parsed.tabs) || parsed.tabs.length === 0) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  public deleteSessionSnapshot(id: string): SessionSnapshotMeta[] {
    if (!this.db.isOpen) return [];
    this.db.prepare('DELETE FROM session_snapshots WHERE id = ?').run(id);
    return this.listSessionSnapshots();
  }

  // ── Spaces & Spatial Canvas (SQLite v6) ──────────────────────────────
  public getSpaceCanvas(spaceId: string): SpaceCanvasData {
    const layoutRow = this.db
      .prepare(
        'SELECT space_id, viewport_x, viewport_y, viewport_zoom, grid_snap, updated_at FROM canvas_layouts WHERE space_id = ?'
      )
      .get(spaceId) as
      | {
          space_id: string;
          viewport_x: number;
          viewport_y: number;
          viewport_zoom: number;
          grid_snap: number;
          updated_at: string;
        }
      | undefined;

    const layout: CanvasLayout = layoutRow
      ? {
          spaceId: layoutRow.space_id,
          viewportX: layoutRow.viewport_x,
          viewportY: layoutRow.viewport_y,
          viewportZoom: layoutRow.viewport_zoom,
          gridSnap: Boolean(layoutRow.grid_snap),
          updatedAt: layoutRow.updated_at,
        }
      : {
          spaceId,
          viewportX: 0,
          viewportY: 0,
          viewportZoom: 1,
          gridSnap: true,
          updatedAt: new Date().toISOString(),
        };

    const rows = this.db
      .prepare(
        `SELECT id, space_id, node_type, ref_id, title, url, content, x, y, width, height, z_index, collapsed, updated_at
         FROM spatial_nodes WHERE space_id = ? ORDER BY z_index ASC, updated_at ASC`
      )
      .all(spaceId) as Array<{
      id: string;
      space_id: string;
      node_type: SpatialNode['nodeType'];
      ref_id: string;
      title: string;
      url: string;
      content: string;
      x: number;
      y: number;
      width: number;
      height: number;
      z_index: number;
      collapsed: number;
      updated_at: string;
    }>;

    const nodes: SpatialNode[] = rows.map((r) => ({
      id: r.id,
      spaceId: r.space_id,
      nodeType: r.node_type,
      refId: r.ref_id,
      title: r.title,
      url: r.url,
      content: r.content,
      x: r.x,
      y: r.y,
      width: r.width,
      height: r.height,
      zIndex: r.z_index,
      collapsed: Boolean(r.collapsed),
      updatedAt: r.updated_at,
    }));

    return { layout, nodes };
  }

  public upsertSpatialNode(node: Omit<SpatialNode, 'updatedAt'>): SpaceCanvasData {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO spatial_nodes (id, space_id, node_type, ref_id, title, url, content, x, y, width, height, z_index, collapsed, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           space_id = excluded.space_id,
           node_type = excluded.node_type,
           ref_id = excluded.ref_id,
           title = excluded.title,
           url = excluded.url,
           content = excluded.content,
           x = excluded.x,
           y = excluded.y,
           width = excluded.width,
           height = excluded.height,
           z_index = excluded.z_index,
           collapsed = excluded.collapsed,
           updated_at = excluded.updated_at`
      )
      .run(
        node.id,
        node.spaceId,
        node.nodeType,
        node.refId || '',
        node.title || '',
        node.url || '',
        node.content || '',
        Math.round(node.x),
        Math.round(node.y),
        Math.max(160, Math.round(node.width || 260)),
        Math.max(100, Math.round(node.height || 160)),
        Math.max(1, Math.round(node.zIndex || 1)),
        node.collapsed ? 1 : 0,
        now
      );
    return this.getSpaceCanvas(node.spaceId);
  }

  public deleteSpatialNode(spaceId: string, nodeId: string): SpaceCanvasData {
    this.db.prepare('DELETE FROM spatial_nodes WHERE id = ? AND space_id = ?').run(nodeId, spaceId);
    return this.getSpaceCanvas(spaceId);
  }

  public saveCanvasLayout(layout: Omit<CanvasLayout, 'updatedAt'>): CanvasLayout {
    const now = new Date().toISOString();
    const zoom = Math.min(2, Math.max(0.5, Number(layout.viewportZoom) || 1));
    this.db
      .prepare(
        `INSERT INTO canvas_layouts (space_id, viewport_x, viewport_y, viewport_zoom, grid_snap, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(space_id) DO UPDATE SET
           viewport_x = excluded.viewport_x,
           viewport_y = excluded.viewport_y,
           viewport_zoom = excluded.viewport_zoom,
           grid_snap = excluded.grid_snap,
           updated_at = excluded.updated_at`
      )
      .run(
        layout.spaceId,
        Math.round(layout.viewportX || 0),
        Math.round(layout.viewportY || 0),
        zoom,
        layout.gridSnap ? 1 : 0,
        now
      );
    return { ...layout, viewportZoom: zoom, updatedAt: now };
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
