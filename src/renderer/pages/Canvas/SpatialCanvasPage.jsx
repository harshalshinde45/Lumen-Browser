import React, { useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  LayoutGrid, Plus, Trash2, ExternalLink, ZoomIn, ZoomOut, RotateCcw,
  StickyNote, Globe, GripHorizontal,
} from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';
import Button from '../../components/ui/Button';

export default function SpatialCanvasPage() {
  const { workspaces, activeWorkspaceId, setActiveSidebarId } = useContext(BrowserContext);
  const { tabs, selectTab, addTab } = useTabs();

  const activeSpace = workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0];
  const spaceId = activeSpace?.id || 'w-study';
  const spaceTabs = tabs.filter((t) => (t.workspaceId || 'w-study') === spaceId);

  const [nodes, setNodes] = useState([]);
  const [zoom, setZoom] = useState(1);
  const [dragging, setDragging] = useState(null);
  const boardRef = useRef(null);
  const nodesRef = useRef([]);

  useEffect(() => {
    nodesRef.current = nodes;
  }, [nodes]);

  const loadCanvas = useCallback(async () => {
    if (!window.lumen?.spaces?.getCanvas) return;
    const data = await window.lumen.spaces.getCanvas(spaceId);
    setNodes(data.nodes || []);
    setZoom(data.layout?.viewportZoom || 1);
  }, [spaceId]);

  useEffect(() => {
    void loadCanvas();
  }, [loadCanvas]);

  const persistZoom = async (nextZoom) => {
    const clamped = Math.min(1.5, Math.max(0.6, Math.round(nextZoom * 10) / 10));
    setZoom(clamped);
    await window.lumen?.spaces?.saveLayout?.({
      spaceId,
      viewportX: 0,
      viewportY: 0,
      viewportZoom: clamped,
      gridSnap: true,
    });
  };

  const handleAddNoteCard = async () => {
    const idx = nodesRef.current.length;
    const newNode = {
      id: `node-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      spaceId,
      nodeType: 'note',
      refId: '',
      title: 'Space Note',
      url: '',
      content: 'Jot down research notes or links for this space...',
      x: 40 + (idx % 3) * 290,
      y: 40 + Math.floor(idx / 3) * 200,
      width: 260,
      height: 170,
      zIndex: idx + 1,
      collapsed: false,
    };
    const data = await window.lumen?.spaces?.upsertNode?.(newNode);
    if (data?.nodes) {
      nodesRef.current = data.nodes;
      setNodes(data.nodes);
    }
  };

  const handlePinWorkspaceTabs = async () => {
    const current = (await window.lumen?.spaces?.getCanvas?.(spaceId))?.nodes || nodesRef.current;
    let latest = current;
    let offset = latest.length;
    for (const tab of spaceTabs) {
      if (latest.some((n) => n.nodeType === 'tab' && n.refId === tab.id)) continue;
      const node = {
        id: `node-tab-${tab.id}`,
        spaceId,
        nodeType: 'tab',
        refId: tab.id,
        title: tab.title || tab.url,
        url: tab.url,
        content: '',
        x: 40 + (offset % 3) * 290,
        y: 40 + Math.floor(offset / 3) * 190,
        width: 264,
        height: 148,
        zIndex: offset + 1,
        collapsed: false,
      };
      const data = await window.lumen?.spaces?.upsertNode?.(node);
      if (data?.nodes) latest = data.nodes;
      offset++;
    }
    nodesRef.current = latest;
    setNodes(latest);
  };

  const handleAutoArrange = async () => {
    let latest = nodes;
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const updated = {
        ...n,
        x: 40 + (i % 3) * 290,
        y: 40 + Math.floor(i / 3) * 195,
        zIndex: i + 1,
      };
      const data = await window.lumen?.spaces?.upsertNode?.(updated);
      if (data?.nodes) latest = data.nodes;
    }
    setNodes(latest);
  };

  const handleDeleteNode = async (nodeId) => {
    const data = await window.lumen?.spaces?.deleteNode?.(spaceId, nodeId);
    if (data?.nodes) setNodes(data.nodes);
  };

  const handleUpdateNoteField = async (node, patch) => {
    const updated = { ...node, ...patch };
    setNodes((prev) => prev.map((n) => (n.id === node.id ? updated : n)));
    await window.lumen?.spaces?.upsertNode?.(updated);
  };

  const handleOpenTabNode = (node) => {
    const liveTab = tabs.find((t) => t.id === node.refId);
    if (liveTab) {
      selectTab(liveTab.id);
      setActiveSidebarId(null);
    } else if (node.url) {
      addTab({ url: node.url, title: node.title, workspaceId: spaceId, activate: true });
      setActiveSidebarId(null);
    }
  };

  const handlePointerDown = (e, node) => {
    if (e.target.closest('button, input, textarea')) return;
    setDragging({
      id: node.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: node.x,
      origY: node.y,
    });
  };

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e) => {
      const dx = (e.clientX - dragging.startX) / zoom;
      const dy = (e.clientY - dragging.startY) / zoom;
      const nextX = Math.max(12, Math.round((dragging.origX + dx) / 10) * 10);
      const nextY = Math.max(12, Math.round((dragging.origY + dy) / 10) * 10);
      setNodes((prev) =>
        prev.map((n) => (n.id === dragging.id ? { ...n, x: nextX, y: nextY } : n))
      );
    };
    const onUp = () => {
      setNodes((current) => {
        const moved = current.find((n) => n.id === dragging.id);
        if (moved) void window.lumen?.spaces?.upsertNode?.(moved);
        return current;
      });
      setDragging(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [dragging, zoom]);

  return (
    <div className="w-full h-full flex flex-col bg-[var(--bg-app)] text-[var(--text-primary)] overflow-hidden">
      {/* Top Canvas Header */}
      <div className="px-6 py-3.5 border-b border-[var(--border-color)] bg-[var(--bg-surface)] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <LayoutGrid size={17} aria-hidden="true" className="text-[var(--accent)] shrink-0" />
          <div className="min-w-0">
            <h1 className="text-sm font-semibold text-[var(--text-primary)] truncate">
              Space Canvas — {activeSpace?.label || 'Study'}
            </h1>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Spatial board persisted in SQLite · {nodes.length} card{nodes.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button variant="secondary" size="sm" onClick={handlePinWorkspaceTabs}>
            <Globe size={13} /> Sync Space Tabs ({spaceTabs.length})
          </Button>
          <Button variant="primary" size="sm" onClick={handleAddNoteCard}>
            <Plus size={13} /> Add Note Card
          </Button>
          {nodes.length > 0 && (
            <Button variant="ghost" size="sm" onClick={handleAutoArrange}>
              Arrange Grid
            </Button>
          )}
          <div className="flex items-center gap-1 pl-2 border-l border-[var(--border-color)]">
            <button
              type="button"
              onClick={() => void persistZoom(zoom - 0.1)}
              aria-label="Zoom out canvas"
              className="h-7 w-7 flex items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <ZoomOut size={13} />
            </button>
            <span className="text-[11px] font-mono tabular-nums w-10 text-center text-[var(--text-secondary)]">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => void persistZoom(zoom + 0.1)}
              aria-label="Zoom in canvas"
              className="h-7 w-7 flex items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <ZoomIn size={13} />
            </button>
            <button
              type="button"
              onClick={() => void persistZoom(1)}
              aria-label="Reset canvas zoom"
              className="h-7 w-7 flex items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <RotateCcw size={12} />
            </button>
          </div>
        </div>
      </div>

      {/* Spatial Surface */}
      <div
        ref={boardRef}
        className="flex-1 relative overflow-auto custom-scrollbar"
        style={{
          backgroundImage: 'radial-gradient(var(--border-color) 1px, transparent 1px)',
          backgroundSize: `${Math.round(24 * zoom)}px ${Math.round(24 * zoom)}px`,
        }}
      >
        {nodes.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-6">
            <div className="w-11 h-11 rounded-[var(--radius-md)] bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-center text-[var(--accent)] mb-3">
              <LayoutGrid size={20} />
            </div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-1">
              Organize {activeSpace?.label || 'this space'} spatially
            </h2>
            <p className="text-xs text-[var(--text-secondary)] max-w-md mb-4">
              Sync your open tabs onto the board or drop note cards to map research visually. Positions save automatically to SQLite.
            </p>
            <div className="flex items-center gap-2">
              <Button variant="primary" size="sm" onClick={handlePinWorkspaceTabs}>
                <Globe size={13} /> Sync Space Tabs ({spaceTabs.length})
              </Button>
              <Button variant="secondary" size="sm" onClick={handleAddNoteCard}>
                <Plus size={13} /> Add Note Card
              </Button>
            </div>
          </div>
        ) : (
          <div
            className="relative min-w-[1200px] min-h-[820px] origin-top-left"
            style={{ transform: `scale(${zoom})` }}
          >
            {nodes.map((node) => {
              const isTab = node.nodeType === 'tab';
              return (
                <div
                  key={node.id}
                  onPointerDown={(e) => handlePointerDown(e, node)}
                  style={{
                    left: `${node.x}px`,
                    top: `${node.y}px`,
                    width: `${node.width || 260}px`,
                    minHeight: `${node.height || 150}px`,
                    zIndex: dragging?.id === node.id ? 50 : node.zIndex || 1,
                  }}
                  className={`absolute rounded-[var(--radius-lg)] bg-[var(--bg-card)] border shadow-[var(--shadow-card)] flex flex-col overflow-hidden cursor-grab active:cursor-grabbing ${
                    dragging?.id === node.id
                      ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/20'
                      : 'border-[var(--border-color)] hover:border-[var(--border-hover)]'
                  }`}
                >
                  <div className="px-3 py-2 border-b border-[var(--border-color)] flex items-center justify-between gap-2 bg-[var(--bg-surface)]/50">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <GripHorizontal size={12} aria-hidden="true" className="text-[var(--text-muted)] shrink-0" />
                      {isTab ? (
                        <Globe size={12} aria-hidden="true" className="text-[var(--accent)] shrink-0" />
                      ) : (
                        <StickyNote size={12} aria-hidden="true" className="text-amber-400 shrink-0" />
                      )}
                      {isTab ? (
                        <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                          {node.title}
                        </span>
                      ) : (
                        <input
                          type="text"
                          aria-label="Note card title"
                          value={node.title}
                          onChange={(e) => void handleUpdateNoteField(node, { title: e.target.value })}
                          className="bg-transparent text-xs font-medium text-[var(--text-primary)] focus:outline-none w-full min-w-0"
                        />
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteNode(node.id)}
                      aria-label={`Remove ${node.title}`}
                      className="p-1 rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10 shrink-0"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>

                  {isTab ? (
                    <div className="p-3 flex-1 flex flex-col justify-between gap-3">
                      <p className="text-[11px] font-mono text-[var(--text-muted)] break-all line-clamp-2">
                        {node.url}
                      </p>
                      <Button variant="secondary" size="sm" onClick={() => handleOpenTabNode(node)}>
                        <ExternalLink size={12} /> Open Live Tab
                      </Button>
                    </div>
                  ) : (
                    <textarea
                      aria-label="Note card content"
                      value={node.content}
                      onChange={(e) => void handleUpdateNoteField(node, { content: e.target.value })}
                      className="flex-1 w-full p-3 bg-transparent text-xs text-[var(--text-secondary)] leading-relaxed resize-none focus:outline-none"
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
