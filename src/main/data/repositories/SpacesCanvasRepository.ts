import type { DatabaseSync } from 'node:sqlite';
import type { CanvasLayout, SessionSnapshotMeta, SpaceCanvasData, SpatialNode } from '@shared/types';
import type { PersistedSession } from '../../engine/SessionStore';

const mkId = (prefix: string): string =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export class SpacesCanvasRepository {
  private readonly db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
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

  // ── Spaces & Spatial Canvas (SQLite v6) ───────────────────────────────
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
}
