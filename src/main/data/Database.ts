import { DatabaseSync } from 'node:sqlite';
import { copyFileSync, existsSync, mkdirSync } from 'fs';
import { dirname } from 'path';

interface Migration {
  version: number;
  name: string;
  sql: string;
}

const MIGRATIONS: Migration[] = [
  {
    version: 1,
    name: 'initial_browser_schema',
    sql: `
      CREATE TABLE IF NOT EXISTS history (
        id TEXT PRIMARY KEY,
        url TEXT NOT NULL,
        title TEXT NOT NULL,
        favicon TEXT NOT NULL DEFAULT '',
        visit_count INTEGER NOT NULL DEFAULT 1,
        visited_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_history_visited_at ON history(visited_at DESC);
      CREATE INDEX IF NOT EXISTS idx_history_url ON history(url);

      CREATE TABLE IF NOT EXISTS search_history (
        id TEXT PRIMARY KEY,
        query TEXT NOT NULL,
        engine TEXT NOT NULL,
        searched_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_search_history_at ON search_history(searched_at DESC);

      CREATE TABLE IF NOT EXISTS bookmark_folders (
        name TEXT PRIMARY KEY,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS bookmarks (
        id TEXT PRIMARY KEY,
        url TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        folder TEXT NOT NULL DEFAULT 'General',
        favicon TEXT NOT NULL DEFAULT '',
        is_pinned INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_bookmarks_folder ON bookmarks(folder);

      CREATE TABLE IF NOT EXISTS workspaces (
        id TEXT PRIMARY KEY,
        label TEXT NOT NULL,
        icon TEXT NOT NULL DEFAULT 'Folder',
        color TEXT NOT NULL DEFAULT '#7C5CFF',
        sort_order INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS preferences (
        key TEXT PRIMARY KEY,
        value_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS sessions (
        key TEXT PRIMARY KEY,
        value_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS shortcuts (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        url TEXT NOT NULL,
        domain TEXT NOT NULL DEFAULT '',
        sort_order INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        text TEXT NOT NULL,
        completed INTEGER NOT NULL DEFAULT 0,
        category TEXT NOT NULL DEFAULT 'General',
        priority TEXT NOT NULL DEFAULT 'medium',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS notes (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'General',
        updated_at TEXT NOT NULL
      );
    `,
  },
  {
    version: 2,
    name: 'downloads_history',
    sql: `
      CREATE TABLE IF NOT EXISTS downloads (
        id TEXT PRIMARY KEY,
        filename TEXT NOT NULL,
        url TEXT NOT NULL,
        save_path TEXT NOT NULL DEFAULT '',
        total_bytes INTEGER NOT NULL DEFAULT 0,
        received_bytes INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'completed',
        started_at TEXT NOT NULL,
        completed_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_downloads_started ON downloads(started_at DESC);
    `,
  },
  {
    version: 3,
    name: 'security_permissions_and_credentials',
    sql: `
      CREATE TABLE IF NOT EXISTS site_permissions (
        origin TEXT NOT NULL,
        permission TEXT NOT NULL,
        decision TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (origin, permission)
      );

      CREATE TABLE IF NOT EXISTS saved_credentials (
        id TEXT PRIMARY KEY,
        origin TEXT NOT NULL,
        site_name TEXT NOT NULL,
        username TEXT NOT NULL,
        password_encrypted TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_credentials_origin ON saved_credentials(origin);
    `,
  },
  {
    version: 4,
    name: 'installed_extensions',
    sql: `
      CREATE TABLE IF NOT EXISTS installed_extensions (
        id TEXT PRIMARY KEY,
        electron_id TEXT NOT NULL DEFAULT '',
        name TEXT NOT NULL,
        version TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        path TEXT NOT NULL UNIQUE,
        permissions_json TEXT NOT NULL DEFAULT '[]',
        popup_path TEXT NOT NULL DEFAULT '',
        enabled INTEGER NOT NULL DEFAULT 1,
        is_pinned INTEGER NOT NULL DEFAULT 0,
        installed_at TEXT NOT NULL
      );
    `,
  },
  {
    version: 5,
    name: 'session_snapshots',
    sql: `
      CREATE TABLE IF NOT EXISTS session_snapshots (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        tab_count INTEGER NOT NULL DEFAULT 0,
        payload_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_snapshots_created ON session_snapshots(created_at DESC);
    `,
  },
  {
    version: 6,
    name: 'spatial_canvas_and_normalized_sessions',
    sql: `
      CREATE TABLE IF NOT EXISTS canvas_layouts (
        space_id TEXT PRIMARY KEY,
        viewport_x REAL NOT NULL DEFAULT 0,
        viewport_y REAL NOT NULL DEFAULT 0,
        viewport_zoom REAL NOT NULL DEFAULT 1,
        grid_snap INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS spatial_nodes (
        id TEXT PRIMARY KEY,
        space_id TEXT NOT NULL,
        node_type TEXT NOT NULL,
        ref_id TEXT NOT NULL DEFAULT '',
        title TEXT NOT NULL DEFAULT '',
        url TEXT NOT NULL DEFAULT '',
        content TEXT NOT NULL DEFAULT '',
        x REAL NOT NULL DEFAULT 0,
        y REAL NOT NULL DEFAULT 0,
        width REAL NOT NULL DEFAULT 260,
        height REAL NOT NULL DEFAULT 160,
        z_index INTEGER NOT NULL DEFAULT 1,
        collapsed INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_spatial_nodes_space ON spatial_nodes(space_id);

      CREATE TABLE IF NOT EXISTS session_tabs (
        id TEXT PRIMARY KEY,
        session_key TEXT NOT NULL DEFAULT 'primary',
        url TEXT NOT NULL,
        title TEXT NOT NULL,
        favicon TEXT NOT NULL DEFAULT '',
        workspace_id TEXT NOT NULL DEFAULT 'w-study',
        group_id TEXT,
        is_pinned INTEGER NOT NULL DEFAULT 0,
        is_muted INTEGER NOT NULL DEFAULT 0,
        is_suspended INTEGER NOT NULL DEFAULT 0,
        sort_order INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_session_tabs_key ON session_tabs(session_key, sort_order);
    `,
  },
];

export class LumenDatabase {
  public readonly db: DatabaseSync;
  public readonly dbPath: string;
  private closed = false;

  constructor(dbPath: string) {
    this.dbPath = dbPath;
    if (dbPath !== ':memory:') {
      const dir = dirname(dbPath);
      if (!existsSync(dir)) {
        mkdirSync(dir, { recursive: true });
      }
    }

    this.db = new DatabaseSync(dbPath);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA busy_timeout = 5000;');
    this.db.exec('PRAGMA synchronous = NORMAL;');
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.runMigrations();
  }

  private runMigrations(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at TEXT NOT NULL
      );
    `);

    const appliedRows = this.db
      .prepare('SELECT version FROM schema_migrations')
      .all() as Array<{ version: number }>;
    const applied = new Set(appliedRows.map((r) => r.version));

    const pending = MIGRATIONS.filter((m) => !applied.has(m.version));
    if (pending.length > 0 && applied.size > 0 && this.dbPath !== ':memory:' && existsSync(this.dbPath)) {
      const bakPath = `${this.dbPath}.pre-v${pending[0].version}.bak`;
      if (!existsSync(bakPath)) {
        try {
          copyFileSync(this.dbPath, bakPath);
        } catch {
          // Best-effort backup; never block migration
        }
      }
    }

    for (const migration of pending) {
      this.db.exec('BEGIN TRANSACTION;');
      try {
        this.db.exec(migration.sql);
        this.db
          .prepare('INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)')
          .run(migration.version, migration.name, new Date().toISOString());
        this.db.exec('COMMIT;');
      } catch (err) {
        this.db.exec('ROLLBACK;');
        throw err;
      }
    }
  }

  public close(): void {
    if (this.closed) return;
    this.closed = true;
    try {
      if (this.dbPath !== ':memory:') {
        this.db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
      }
      this.db.close();
    } catch {
      // Ignore close errors during shutdown
    }
  }
}
