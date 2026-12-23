import React, { useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  LayoutGrid, Plus, Trash2, ExternalLink, ZoomIn, ZoomOut, RotateCcw,
  StickyNote, Globe, GripHorizontal, Star, FolderKanban, SlidersHorizontal,
  ChevronDown, ChevronUp, FileText, Monitor, Play, Package, Users, Folder, Check, X,
} from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';
import Button from '../../components/ui/Button';

const SPACE_COLORS = [
  { name: 'Iris', hex: '#8065E8' },
  { name: 'Cobalt', hex: '#3B82F6' },
  { name: 'Emerald', hex: '#10B981' },
  { name: 'Amber', hex: '#F59E0B' },
  { name: 'Rose', hex: '#EC4899' },
  { name: 'Cyan', hex: '#06B6D4' },
];

const SPACE_ICONS = [
  { key: 'FileText', label: 'Notes', Icon: FileText },
  { key: 'Monitor', label: 'Work', Icon: Monitor },
  { key: 'Play', label: 'Media', Icon: Play },
  { key: 'Package', label: 'Projects', Icon: Package },
  { key: 'Users', label: 'Social', Icon: Users },
  { key: 'Folder', label: 'Folder', Icon: Folder },
];

export default function SpatialCanvasPage() {
  const {
    workspaces,
    activeWorkspaceId,
    setActiveSidebarId,
    updateWorkspace,
    bookmarks,
  } = useContext(BrowserContext);
  const { tabs, selectTab, addTab } = useTabs();

  const activeSpace = workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0];
  const spaceId = activeSpace?.id || 'w-study';
  const spaceTabs = tabs.filter((t) => (t.workspaceId || 'w-study') === spaceId);

  const [nodes, setNodes] = useState([]);
  const [viewport, setViewport] = useState({ x: 0, y: 0, zoom: 1 });
  const [dragging, setDragging] = useState(null);
  const [panning, setPanning] = useState(null);
  const [isCustomizingSpace, setIsCustomizingSpace] = useState(false);
  const [spaceDraft, setSpaceDraft] = useState({
    label: activeSpace?.label || 'Study',
    color: activeSpace?.color || '#8065E8',
    icon: activeSpace?.icon || 'FileText',
  });
  const [showBookmarkPicker, setShowBookmarkPicker] = useState(false);

  const boardRef = useRef(null);
  const nodesRef = useRef([]);
  const viewportRef = useRef(viewport);

  useEffect(() => {
    nodesRef.current = nodes;
  }, [nodes]);

  useEffect(() => {
    viewportRef.current = viewport;
  }, [viewport]);

  useEffect(() => {
    setSpaceDraft({
      label: activeSpace?.label || 'Study',
      color: activeSpace?.color || '#8065E8',
      icon: activeSpace?.icon || 'FileText',
    });
  }, [activeSpace?.id, activeSpace?.label, activeSpace?.color, activeSpace?.icon]);

  const loadCanvas = useCallback(async () => {
    if (!window.lumen?.spaces?.getCanvas) return;
    const data = await window.lumen.spaces.getCanvas(spaceId);
    setNodes(data.nodes || []);
    setViewport({
      x: data.layout?.viewportX || 0,
      y: data.layout?.viewportY || 0,
      zoom: data.layout?.viewportZoom || 1,
    });
  }, [spaceId]);

  useEffect(() => {
    void loadCanvas();
  }, [loadCanvas]);

  // Live sync across sibling windows in the same profile
  useEffect(() => {
    if (!window.lumen?.data?.onChanged) return;
    return window.lumen.data.onChanged((scope) => {
      if (scope === 'canvas' || scope === 'all') {
        void loadCanvas();
      }
    });
  }, [loadCanvas]);

  const persistViewport = useCallback(
    async (next) => {
      const clampedZoom = Math.min(1.5, Math.max(0.6, Math.round(next.zoom * 10) / 10));
      const clamped = {
        x: Math.round(next.x),
        y: Math.round(next.y),
        zoom: clampedZoom,
      };
      setViewport(clamped);
      await window.lumen?.spaces?.saveLayout?.({
        spaceId,
        viewportX: clamped.x,
        viewportY: clamped.y,
        viewportZoom: clamped.zoom,
        gridSnap: true,
      });
    },
    [spaceId]
  );

  const nextZIndex = (isGroup = false) => {
    if (isGroup) return 1;
    const maxZ = nodesRef.current.reduce((acc, n) => Math.max(acc, n.zIndex || 1), 10);
    return maxZ + 1;
  };

  const handleSaveSpaceCustomization = async () => {
    const trimmed = spaceDraft.label.trim();
    if (!trimmed) return;
    await updateWorkspace(spaceId, {
      label: trimmed,
      color: spaceDraft.color,
      icon: spaceDraft.icon,
    });
    setIsCustomizingSpace(false);
  };

  const handleAddNoteCard = async () => {
    const idx = nodesRef.current.length;
    const newNode = {
      id: `node-note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      spaceId,
      nodeType: 'note',
      refId: '',
      title: 'Space Note',
      url: '',
      content: 'Jot down research notes or links for this space...',
      x: 40 + (idx % 3) * 290,
      y: 40 + Math.floor(idx / 3) * 200,
      width: 264,
      height: 170,
      zIndex: nextZIndex(false),
      collapsed: false,
    };
    const data = await window.lumen?.spaces?.upsertNode?.(newNode);
    if (data?.nodes) {
      nodesRef.current = data.nodes;
      setNodes(data.nodes);
    }
  };

  const handleAddGroupFrame = async () => {
    const groupCount = nodesRef.current.filter((n) => n.nodeType === 'group').length;
    const newNode = {
      id: `node-group-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      spaceId,
      nodeType: 'group',
      refId: '',
      title: `Section ${groupCount + 1}`,
      url: '',
      content: 'Drag related tab, bookmark, or note cards here.',
      x: 30 + (groupCount % 2) * 380,
      y: 30 + Math.floor(groupCount / 2) * 260,
      width: 350,
      height: 230,
      zIndex: nextZIndex(true),
      collapsed: false,
    };
    const data = await window.lumen?.spaces?.upsertNode?.(newNode);
    if (data?.nodes) {
      nodesRef.current = data.nodes;
      setNodes(data.nodes);
    }
  };

  const handleAddBookmarkNode = async (bm) => {
    if (!bm) return;
    const current = nodesRef.current;
    if (current.some((n) => n.nodeType === 'bookmark' && n.refId === bm.id)) {
      setShowBookmarkPicker(false);
      return;
    }
    const idx = current.length;
    const newNode = {
      id: `node-bm-${bm.id}`,
      spaceId,
      nodeType: 'bookmark',
      refId: bm.id,
      title: bm.title || bm.url,
      url: bm.url,
      content: bm.folder || 'General',
      x: 40 + (idx % 3) * 290,
      y: 40 + Math.floor(idx / 3) * 195,
      width: 264,
      height: 148,
      zIndex: nextZIndex(false),
      collapsed: false,
    };
    const data = await window.lumen?.spaces?.upsertNode?.(newNode);
    if (data?.nodes) {
      nodesRef.current = data.nodes;
      setNodes(data.nodes);
    }
    setShowBookmarkPicker(false);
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
        y: 40 + Math.floor(offset / 3) * 195,
        width: 264,
        height: 148,
        zIndex: Math.max(11, offset + 11),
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
    let latest = nodesRef.current;
    const groups = latest.filter((n) => n.nodeType === 'group');
    const cards = latest.filter((n) => n.nodeType !== 'group');

    for (let i = 0; i < groups.length; i++) {
      const g = groups[i];
      const updated = {
        ...g,
        x: 40 + (i % 2) * 380,
        y: 40 + Math.floor(i / 2) * 260,
        zIndex: 1,
      };
      const data = await window.lumen?.spaces?.upsertNode?.(updated);
      if (data?.nodes) latest = data.nodes;
    }

    const cardStartY = groups.length > 0 ? 40 + Math.ceil(groups.length / 2) * 260 : 40;
    for (let i = 0; i < cards.length; i++) {
      const n = cards[i];
      const updated = {
        ...n,
        x: 40 + (i % 3) * 290,
        y: cardStartY + Math.floor(i / 3) * 195,
        zIndex: 10 + i,
      };
      const data = await window.lumen?.spaces?.upsertNode?.(updated);
      if (data?.nodes) latest = data.nodes;
    }
    nodesRef.current = latest;
    setNodes(latest);
    await persistViewport({ x: 0, y: 0, zoom: viewport.zoom });
  };

  const handleDeleteNode = async (nodeId) => {
    const data = await window.lumen?.spaces?.deleteNode?.(spaceId, nodeId);
    if (data?.nodes) {
      nodesRef.current = data.nodes;
      setNodes(data.nodes);
    }
  };

  const handleUpdateNodeField = async (node, patch) => {
    const updated = { ...node, ...patch };
    setNodes((prev) => prev.map((n) => (n.id === node.id ? updated : n)));
    await window.lumen?.spaces?.upsertNode?.(updated);
  };

  const handleToggleCollapse = async (node) => {
    await handleUpdateNodeField(node, { collapsed: !node.collapsed });
  };

  const handleOpenLinkNode = (node) => {
    if (node.nodeType === 'tab') {
      const liveTab = tabs.find((t) => t.id === node.refId);
      if (liveTab) {
        selectTab(liveTab.id);
        setActiveSidebarId(null);
        return;
      }
    }
    if (node.url) {
      addTab({ url: node.url, title: node.title, workspaceId: spaceId, activate: true });
      setActiveSidebarId(null);
    }
  };

  const handleNodePointerDown = (e, node) => {
    if (e.target.closest('button, input, textarea')) return;
    e.stopPropagation();
    const elevatedZ = node.nodeType === 'group' ? node.zIndex || 1 : nextZIndex(false);
    if (elevatedZ !== node.zIndex) {
      setNodes((prev) => prev.map((n) => (n.id === node.id ? { ...n, zIndex: elevatedZ } : n)));
    }
    setDragging({
      id: node.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: node.x,
      origY: node.y,
    });
  };

  const handleSurfacePointerDown = (e) => {
    if (e.button !== 0) return;
    if (e.target.closest('[data-canvas-node], button, input, textarea')) return;
    setShowBookmarkPicker(false);
    setPanning({
      startX: e.clientX,
      startY: e.clientY,
      origX: viewportRef.current.x,
      origY: viewportRef.current.y,
    });
  };

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e) => {
      const dx = (e.clientX - dragging.startX) / viewportRef.current.zoom;
      const dy = (e.clientY - dragging.startY) / viewportRef.current.zoom;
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
  }, [dragging]);

  useEffect(() => {
    if (!panning) return;
    const onMove = (e) => {
      const dx = e.clientX - panning.startX;
      const dy = e.clientY - panning.startY;
      setViewport((prev) => ({
        ...prev,
        x: Math.round(panning.origX + dx),
        y: Math.round(panning.origY + dy),
      }));
    };
    const onUp = () => {
      void persistViewport(viewportRef.current);
      setPanning(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [panning, persistViewport]);

  const accentHex = activeSpace?.color || '#8065E8';
  const ActiveSpaceIcon = SPACE_ICONS.find((i) => i.key === activeSpace?.icon)?.Icon || LayoutGrid;

  return (
    <div className="w-full h-full flex flex-col bg-[var(--bg-app)] text-[var(--text-primary)] overflow-hidden">
      {/* Top Canvas Header */}
      <div className="px-5 py-3 border-b border-[var(--border-color)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-7 h-7 rounded-[var(--radius-sm)] flex items-center justify-center border border-[var(--border-color)] shrink-0"
            style={{ backgroundColor: `${accentHex}1F`, color: accentHex }}
          >
            <ActiveSpaceIcon size={15} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-semibold text-[var(--text-primary)] truncate">
              Space Canvas — {activeSpace?.label || 'Study'}
            </h1>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Spatial board persisted in SQLite · {nodes.length} card{nodes.length === 1 ? '' : 's'}
              {(viewport.x !== 0 || viewport.y !== 0) && (
                <span className="ml-1.5 font-mono text-[var(--text-muted)]">
                  ({viewport.x}, {viewport.y})
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <Button
            variant={isCustomizingSpace ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => setIsCustomizingSpace((v) => !v)}
            aria-expanded={isCustomizingSpace}
          >
            <SlidersHorizontal size={13} /> Customize Space
          </Button>
          <Button variant="secondary" size="sm" onClick={handlePinWorkspaceTabs}>
            <Globe size={13} /> Sync Space Tabs ({spaceTabs.length})
          </Button>
          <div className="relative">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowBookmarkPicker((v) => !v)}
              aria-expanded={showBookmarkPicker}
            >
              <Star size={13} /> Add Bookmark
            </Button>
            {showBookmarkPicker && (
              <div
                role="menu"
                aria-label="Pick bookmark to add to canvas"
                className="absolute right-0 top-full mt-1.5 w-72 max-h-64 overflow-y-auto custom-scrollbar rounded-[var(--radius-md)] border border-[var(--border-hover)] bg-[var(--bg-popover)] shadow-[var(--shadow-popover)] p-1.5 z-40"
              >
                <div className="flex items-center justify-between px-2 py-1 border-b border-[var(--border-color)] mb-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Saved Bookmarks ({bookmarks.length})
                  </span>
                  <button
                    type="button"
                    aria-label="Close bookmark picker"
                    onClick={() => setShowBookmarkPicker(false)}
                    className="p-0.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <X size={12} />
                  </button>
                </div>
                {bookmarks.length === 0 ? (
                  <p className="px-2.5 py-4 text-center text-xs text-[var(--text-secondary)]">
                    No bookmarks yet. Star any site in the address bar to pin it here.
                  </p>
                ) : (
                  bookmarks.map((bm) => (
                    <button
                      key={bm.id}
                      type="button"
                      role="menuitem"
                      onClick={() => void handleAddBookmarkNode(bm)}
                      className="w-full px-2.5 py-1.5 rounded-[var(--radius-sm)] text-left hover:bg-[var(--bg-hover)] flex flex-col gap-0.5 transition-colors"
                    >
                      <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                        {bm.title || bm.url}
                      </span>
                      <span className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                        {bm.url}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
          <Button variant="secondary" size="sm" onClick={handleAddGroupFrame}>
            <FolderKanban size={13} /> Add Group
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
              onClick={() => void persistViewport({ ...viewport, zoom: viewport.zoom - 0.1 })}
              aria-label="Zoom out canvas"
              className="h-7 w-7 flex items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <ZoomOut size={13} />
            </button>
            <span className="text-[11px] font-mono tabular-nums w-10 text-center text-[var(--text-secondary)]">
              {Math.round(viewport.zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => void persistViewport({ ...viewport, zoom: viewport.zoom + 0.1 })}
              aria-label="Zoom in canvas"
              className="h-7 w-7 flex items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <ZoomIn size={13} />
            </button>
            <button
              type="button"
              onClick={() => void persistViewport({ x: 0, y: 0, zoom: 1 })}
              aria-label="Reset canvas view"
              title="Reset zoom and pan"
              className="h-7 w-7 flex items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <RotateCcw size={12} />
            </button>
          </div>
        </div>
      </div>

      {/* Inline Space Customization Bar */}
      {isCustomizingSpace && (
        <div
          aria-label="Customize space settings"
          className="px-5 py-3 border-b border-[var(--border-color)] bg-[var(--bg-card)] flex flex-wrap items-center gap-4 shrink-0"
        >
          <div className="flex items-center gap-2">
            <label htmlFor="space-name-input" className="text-[11px] font-medium text-[var(--text-secondary)]">
              Name
            </label>
            <input
              id="space-name-input"
              aria-label="Space name"
              type="text"
              value={spaceDraft.label}
              onChange={(e) => setSpaceDraft((d) => ({ ...d, label: e.target.value }))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleSaveSpaceCustomization();
                if (e.key === 'Escape') setIsCustomizingSpace(false);
              }}
              className="h-8 w-40 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-input)] border border-[var(--border-color)] focus:border-[var(--accent)] text-xs text-[var(--text-primary)] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-medium text-[var(--text-secondary)] mr-0.5">Color</span>
            {SPACE_COLORS.map((c) => {
              const selected = spaceDraft.color.toLowerCase() === c.hex.toLowerCase();
              return (
                <button
                  key={c.hex}
                  type="button"
                  aria-label={`Space color ${c.name}`}
                  aria-pressed={selected}
                  onClick={() => setSpaceDraft((d) => ({ ...d, color: c.hex }))}
                  className={`w-6 h-6 rounded-full flex items-center justify-center transition-transform ${
                    selected ? 'ring-2 ring-offset-2 ring-offset-[var(--bg-card)] ring-[var(--text-primary)] scale-105' : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: c.hex }}
                >
                  {selected && <Check size={11} className="text-white" />}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1">
            <span className="text-[11px] font-medium text-[var(--text-secondary)] mr-1">Icon</span>
            {SPACE_ICONS.map(({ key, label, Icon }) => {
              const selected = spaceDraft.icon === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-label={`Space icon ${label}`}
                  aria-pressed={selected}
                  onClick={() => setSpaceDraft((d) => ({ ...d, icon: key }))}
                  className={`h-7 w-7 rounded-[var(--radius-sm)] flex items-center justify-center border transition-colors ${
                    selected
                      ? 'bg-[var(--bg-active)] border-[var(--accent)] text-[var(--accent)]'
                      : 'border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon size={13} />
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 ml-auto">
            <Button variant="ghost" size="sm" onClick={() => setIsCustomizingSpace(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={() => void handleSaveSpaceCustomization()}>
              Save Space
            </Button>
          </div>
        </div>
      )}

      {/* Spatial Surface (click & drag empty grid to pan) */}
      <div
        ref={boardRef}
        onPointerDown={handleSurfacePointerDown}
        className={`flex-1 relative overflow-auto custom-scrollbar ${
          panning ? 'cursor-grabbing select-none' : nodes.length > 0 ? 'cursor-grab' : ''
        }`}
        style={{
          backgroundImage: 'radial-gradient(var(--border-color) 1px, transparent 1px)',
          backgroundSize: `${Math.round(24 * viewport.zoom)}px ${Math.round(24 * viewport.zoom)}px`,
          backgroundPosition: `${viewport.x}px ${viewport.y}px`,
        }}
      >
        {nodes.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-6">
            <div
              className="w-11 h-11 rounded-[var(--radius-md)] bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-center mb-3"
              style={{ color: accentHex }}
            >
              <LayoutGrid size={20} />
            </div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-1">
              Organize {activeSpace?.label || 'this space'} spatially
            </h2>
            <p className="text-xs text-[var(--text-secondary)] max-w-md mb-4">
              Sync open tabs, drop bookmarks, group sections, or add note cards. Drag cards or pan the board — every position persists in SQLite.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button variant="primary" size="sm" onClick={handlePinWorkspaceTabs}>
                <Globe size={13} /> Sync Space Tabs ({spaceTabs.length})
              </Button>
              <Button variant="secondary" size="sm" onClick={handleAddGroupFrame}>
                <FolderKanban size={13} /> Add Group
              </Button>
              <Button variant="secondary" size="sm" onClick={handleAddNoteCard}>
                <Plus size={13} /> Add Note Card
              </Button>
            </div>
          </div>
        ) : (
          <div
            className="relative min-w-[1400px] min-h-[900px] origin-top-left"
            style={{
              transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
            }}
          >
            {nodes.map((node) => {
              const isTab = node.nodeType === 'tab';
              const isBookmark = node.nodeType === 'bookmark';
              const isGroup = node.nodeType === 'group';
              const isCollapsed = Boolean(node.collapsed);

              return (
                <div
                  key={node.id}
                  data-canvas-node={node.nodeType}
                  onPointerDown={(e) => handleNodePointerDown(e, node)}
                  style={{
                    left: `${node.x}px`,
                    top: `${node.y}px`,
                    width: `${node.width || (isGroup ? 350 : 264)}px`,
                    minHeight: isCollapsed ? undefined : `${node.height || (isGroup ? 230 : 150)}px`,
                    zIndex: dragging?.id === node.id ? 60 : node.zIndex || (isGroup ? 1 : 10),
                    borderColor:
                      dragging?.id === node.id
                        ? 'var(--accent)'
                        : isGroup
                          ? `${accentHex}55`
                          : undefined,
                  }}
                  className={`absolute rounded-[var(--radius-lg)] flex flex-col overflow-hidden cursor-grab active:cursor-grabbing ${
                    isGroup
                      ? 'bg-[var(--bg-surface)]/75 border border-dashed shadow-sm'
                      : 'bg-[var(--bg-card)] border shadow-[var(--shadow-card)]'
                  } ${
                    dragging?.id === node.id
                      ? 'ring-2 ring-[var(--accent)]/20'
                      : isGroup
                        ? ''
                        : 'border-[var(--border-color)] hover:border-[var(--border-hover)]'
                  }`}
                >
                  <div className="px-3 py-2 border-b border-[var(--border-color)] flex items-center justify-between gap-2 bg-[var(--bg-surface)]/60">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                      <GripHorizontal size={12} aria-hidden="true" className="text-[var(--text-muted)] shrink-0" />
                      {isTab && <Globe size={12} aria-hidden="true" className="text-[var(--accent)] shrink-0" />}
                      {isBookmark && <Star size={12} aria-hidden="true" className="text-amber-400 shrink-0" />}
                      {isGroup && (
                        <FolderKanban
                          size={12}
                          aria-hidden="true"
                          className="shrink-0"
                          style={{ color: accentHex }}
                        />
                      )}
                      {node.nodeType === 'note' && (
                        <StickyNote size={12} aria-hidden="true" className="text-emerald-400 shrink-0" />
                      )}

                      {isTab || isBookmark ? (
                        <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                          {node.title}
                        </span>
                      ) : (
                        <input
                          type="text"
                          aria-label={isGroup ? 'Group frame title' : 'Note card title'}
                          value={node.title}
                          onChange={(e) => void handleUpdateNodeField(node, { title: e.target.value })}
                          className="bg-transparent text-xs font-semibold text-[var(--text-primary)] focus:outline-none w-full min-w-0"
                        />
                      )}
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleToggleCollapse(node)}
                        aria-label={isCollapsed ? `Expand ${node.title}` : `Collapse ${node.title}`}
                        className="p-1 rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                      >
                        {isCollapsed ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteNode(node.id)}
                        aria-label={`Remove ${node.title}`}
                        className="p-1 rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>

                  {!isCollapsed && (
                    <>
                      {isTab || isBookmark ? (
                        <div className="p-3 flex-1 flex flex-col justify-between gap-3">
                          <div>
                            {isBookmark && node.content && (
                              <span className="inline-block mb-1.5 px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-[10px] font-medium text-[var(--text-secondary)]">
                                {node.content}
                              </span>
                            )}
                            <p className="text-[11px] font-mono text-[var(--text-muted)] break-all line-clamp-2">
                              {node.url}
                            </p>
                          </div>
                          <Button variant="secondary" size="sm" onClick={() => handleOpenLinkNode(node)}>
                            <ExternalLink size={12} /> {isBookmark ? 'Open Bookmark' : 'Open Live Tab'}
                          </Button>
                        </div>
                      ) : (
                        <textarea
                          aria-label={isGroup ? 'Group frame notes' : 'Note card content'}
                          value={node.content}
                          onChange={(e) => void handleUpdateNodeField(node, { content: e.target.value })}
                          className={`flex-1 w-full p-3 bg-transparent text-xs leading-relaxed resize-none focus:outline-none ${
                            isGroup ? 'text-[var(--text-muted)]' : 'text-[var(--text-secondary)]'
                          }`}
                        />
                      )}
                    </>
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
