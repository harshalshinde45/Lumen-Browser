import React, { useContext, useState, useMemo } from 'react';
import {
  X, Bookmark, StickyNote, Activity, Layers, Wrench, Plus, Trash2,
  ExternalLink, BookOpen, Columns2, Lock, Unlock, Shield, LayoutGrid,
  Camera, ZoomIn, ZoomOut, RotateCcw, Code2, Pin, Download, Clock,
} from 'lucide-react';
import { isInternalUrl } from '@shared/url';
import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';
import Button from '../ui/Button';

const PANEL_TABS = [
  { id: 'bookmarks', label: 'Reading & Bookmarks', icon: Bookmark },
  { id: 'notes', label: 'Notes', icon: StickyNote },
  { id: 'activity', label: 'Activity', icon: Activity },
  { id: 'workspace', label: 'Workspace', icon: Layers },
  { id: 'tools', label: 'Page Tools', icon: Wrench },
];

export default function ContextualPanel({
  activeTabKey = 'bookmarks',
  onSelectTabKey,
  onClose,
  onToggleSplitView,
  onToggleReaderMode,
  isReaderOpen = false,
  onOpenSiteInfo,
}) {
  const {
    bookmarks,
    addBookmark,
    updateBookmark,
    removeBookmark,
    toggleBookmarkPin,
    notes,
    addNote,
    updateNote,
    removeNote,
    history,
    downloads,
    workspaces,
    activeWorkspaceId,
    switchWorkspace,
    setActiveSidebarId,
    isPrivate,
  } = useContext(BrowserContext);

  const {
    tabs,
    workspaceTabs,
    activeTab,
    activeTabId,
    splitTabId,
    selectTab,
    navigateActiveTab,
    setWorkspace,
  } = useTabs();

  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [newNoteBody, setNewNoteBody] = useState('');

  const hasWebPage = Boolean(activeTab?.url && !isInternalUrl(activeTab.url));
  const isHttps = activeTab?.url?.startsWith('https://');
  const zoomPercent = Math.round((activeTab?.zoomFactor ?? 1) * 100);
  const activeSpace = workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0];
  const spaceTabs = workspaceTabs && workspaceTabs.length > 0 ? workspaceTabs : tabs;

  const readingList = useMemo(
    () => bookmarks.filter((b) => (b.folder || '').toLowerCase() === 'reading list'),
    [bookmarks]
  );

  const otherBookmarks = useMemo(
    () => bookmarks.filter((b) => (b.folder || '').toLowerCase() !== 'reading list').slice(0, 12),
    [bookmarks]
  );

  const isInReadingList = Boolean(
    hasWebPage && readingList.some((b) => b.url === activeTab.url)
  );

  const handleSaveToReadingList = () => {
    if (!hasWebPage || !activeTab) return;
    const existing = bookmarks.find((b) => b.url === activeTab.url);
    if (existing) {
      updateBookmark(existing.id, { folder: 'Reading List' });
    } else {
      addBookmark({
        title: activeTab.title || activeTab.url,
        url: activeTab.url,
        folder: 'Reading List',
      });
    }
  };

  const handleOpenUrl = (url) => {
    navigateActiveTab(url);
    setActiveSidebarId(null);
  };

  const handleCreateNote = (e) => {
    e.preventDefault();
    if (!newNoteBody.trim() && !newNoteTitle.trim()) return;
    addNote(
      newNoteTitle.trim() || (hasWebPage ? activeTab.title.slice(0, 48) : 'Quick Note'),
      newNoteBody.trim() || newNoteTitle.trim(),
      activeSpace?.label || 'General'
    );
    setNewNoteTitle('');
    setNewNoteBody('');
  };

  const handleSwitchSpace = async (wsId) => {
    switchWorkspace(wsId);
    const snap = await setWorkspace(wsId);
    if (snap) {
      const next = snap.tabs.find((t) => t.id === snap.activeTabId);
      setActiveSidebarId(isInternalUrl(next?.url) ? 'home' : null);
    }
  };

  const handlePinCurrentPage = () => {
    if (!hasWebPage || !activeTab) return;
    const existing = bookmarks.find((b) => b.url === activeTab.url);
    if (existing) {
      if (!existing.isPinned) toggleBookmarkPin(existing.id);
    } else {
      addBookmark({ title: activeTab.title || activeTab.url, url: activeTab.url, folder: 'Pinned', isPinned: true });
    }
  };

  const activeMeta = PANEL_TABS.find((t) => t.id === activeTabKey) || PANEL_TABS[0];

  return (
    <aside
      aria-label="Contextual Side Panel"
      className="h-full w-[312px] shrink-0 aurora-chrome border-l border-[var(--border-color)] flex flex-col z-20 text-[var(--text-primary)] overflow-hidden animate-slide-left"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3.5 h-[44px] border-b border-[var(--border-color)] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <activeMeta.icon size={14} aria-hidden="true" className="text-[var(--accent)] shrink-0" />
          <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
            {activeMeta.label}
          </span>
        </div>
        <button
          type="button"
          aria-label="Close Contextual Side Panel"
          onClick={onClose}
          className="h-7 w-7 flex items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors"
        >
          <X size={14} />
        </button>
      </div>

      {/* Tab Switcher Strip */}
      <div
        role="tablist"
        aria-label="Side panel sections"
        className="px-2 py-2 border-b border-[var(--border-color)] grid grid-cols-5 gap-1 shrink-0"
      >
        {PANEL_TABS.map(({ id, label, icon: Icon }) => {
          const selected = activeTabKey === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-label={label}
              title={label}
              onClick={() => onSelectTabKey(id)}
              className={`h-8 rounded-[var(--radius-sm)] flex items-center justify-center transition-all ${
                selected
                  ? 'aurora-active-nav text-[var(--accent)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon size={14} aria-hidden="true" />
            </button>
          );
        })}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-3.5 space-y-4">
        {/* 1. Reading List & Bookmarks */}
        {activeTabKey === 'bookmarks' && (
          <>
            {hasWebPage && (
              <Button
                variant={isInReadingList ? 'secondary' : 'aurora'}
                size="md"
                className="w-full"
                onClick={handleSaveToReadingList}
                disabled={isInReadingList}
              >
                <Plus size={13} />
                {isInReadingList ? 'Saved in Reading List' : 'Save Page to Reading List'}
              </Button>
            )}

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Reading List ({readingList.length})
                </span>
              </div>
              {readingList.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-2">
                  Save articles from any live tab to read them later here.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {readingList.map((item) => (
                    <div
                      key={item.id}
                      className="group p-2.5 rounded-[var(--radius-md)] aurora-glass flex items-start justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => handleOpenUrl(item.url)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">
                          {item.url.replace(/^https?:\/\/(www\.)?/, '')}
                        </div>
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${item.title} from reading list`}
                        onClick={() => removeBookmark(item.id)}
                        className="p-1 rounded text-[var(--text-muted)] hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-[var(--border-color)]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Bookmarks ({otherBookmarks.length})
                </span>
                <button
                  type="button"
                  onClick={() => setActiveSidebarId('bookmarks')}
                  className="text-[11px] text-[var(--accent)] hover:underline"
                >
                  Manage All
                </button>
              </div>
              {otherBookmarks.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-2">
                  No saved bookmarks yet.
                </p>
              ) : (
                <div className="space-y-1">
                  {otherBookmarks.map((bm) => (
                    <button
                      key={bm.id}
                      type="button"
                      onClick={() => handleOpenUrl(bm.url)}
                      className="w-full px-2.5 py-2 rounded-[var(--radius-sm)] hover:bg-[var(--bg-hover)] text-left flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                        {bm.title}
                      </span>
                      <ExternalLink size={11} className="text-[var(--text-muted)] shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* 2. Side-by-Side Quick Notes */}
        {activeTabKey === 'notes' && (
          <>
            <form onSubmit={handleCreateNote} className="space-y-2 p-3 rounded-[var(--radius-md)] aurora-glass">
              <input
                type="text"
                aria-label="Side panel note title"
                value={newNoteTitle}
                onChange={(e) => setNewNoteTitle(e.target.value)}
                placeholder="Note title..."
                className="w-full bg-transparent text-xs font-medium text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none"
              />
              <textarea
                aria-label="Side panel note content"
                rows={3}
                value={newNoteBody}
                onChange={(e) => setNewNoteBody(e.target.value)}
                placeholder="Capture thoughts while browsing..."
                className="w-full bg-transparent text-xs text-[var(--text-secondary)] placeholder-[var(--text-muted)] resize-none focus:outline-none leading-relaxed"
              />
              <div className="flex justify-end">
                <Button variant="primary" size="sm" type="submit">
                  <Plus size={12} /> Save Note
                </Button>
              </div>
            </form>

            <div className="space-y-2">
              {notes.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] text-center py-4">
                  No notes yet. Notes save automatically to SQLite.
                </p>
              ) : (
                notes.map((n) => (
                  <div key={n.id} className="p-3 rounded-[var(--radius-md)] aurora-glass space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        aria-label={`Edit note title ${n.title}`}
                        value={n.title}
                        onChange={(e) => updateNote(n.id, { title: e.target.value })}
                        className="flex-1 min-w-0 bg-transparent text-xs font-semibold text-[var(--text-primary)] focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={`Delete note ${n.title}`}
                        onClick={() => removeNote(n.id)}
                        className="p-1 rounded text-[var(--text-muted)] hover:text-red-400"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                    <textarea
                      aria-label={`Edit note body ${n.title}`}
                      rows={2}
                      value={n.content}
                      onChange={(e) => updateNote(n.id, { content: e.target.value })}
                      className="w-full bg-transparent text-xs text-[var(--text-secondary)] resize-none focus:outline-none leading-relaxed"
                    />
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {/* 3. Live Activity (History + Downloads) */}
        {activeTabKey === 'activity' && (
          <>
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <Clock size={11} /> Recent History
                </span>
                {!isPrivate && (
                  <button
                    type="button"
                    onClick={() => setActiveSidebarId('history')}
                    className="text-[11px] text-[var(--accent)] hover:underline"
                  >
                    View All
                  </button>
                )}
              </div>
              {isPrivate ? (
                <p className="text-xs text-[var(--text-muted)] py-2">
                  Browsing history is disabled in Private Mode.
                </p>
              ) : history.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-2">No pages visited yet.</p>
              ) : (
                <div className="space-y-1">
                  {history.slice(0, 8).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleOpenUrl(item.url)}
                      className="w-full px-2.5 py-2 rounded-[var(--radius-sm)] hover:bg-[var(--bg-hover)] text-left transition-colors"
                    >
                      <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] truncate">
                        {item.url.replace(/^https?:\/\/(www\.)?/, '')}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-[var(--border-color)]">
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <Download size={11} /> Downloads ({downloads.length})
                </span>
                <button
                  type="button"
                  onClick={() => setActiveSidebarId('downloads')}
                  className="text-[11px] text-[var(--accent)] hover:underline"
                >
                  Open Manager
                </button>
              </div>
              {downloads.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-2">No downloads recorded.</p>
              ) : (
                <div className="space-y-1.5">
                  {downloads.slice(0, 5).map((dl) => (
                    <div key={dl.id} className="p-2.5 rounded-[var(--radius-md)] aurora-glass">
                      <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                        {dl.filename}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] capitalize mt-0.5">
                        {dl.status}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* 4. Active Workspace Overview */}
        {activeTabKey === 'workspace' && (
          <>
            <div className="p-3 rounded-[var(--radius-md)] aurora-glass space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: activeSpace?.color || 'var(--accent)' }}
                  />
                  <span className="text-xs font-semibold truncate">
                    {activeSpace?.label || 'Study'}
                  </span>
                </div>
                <span className="text-[11px] font-mono tabular-nums text-[var(--text-secondary)]">
                  {spaceTabs.length} tab{spaceTabs.length === 1 ? '' : 's'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <Button variant="secondary" size="sm" onClick={() => setActiveSidebarId('canvas')}>
                  <LayoutGrid size={12} /> Space Canvas
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setActiveSidebarId('snapshots')}>
                  <Camera size={12} /> Snapshots
                </Button>
              </div>
            </div>

            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                Switch Space
              </div>
              <div className="flex flex-wrap gap-1.5">
                {workspaces.map((ws) => (
                  <button
                    key={ws.id}
                    type="button"
                    onClick={() => void handleSwitchSpace(ws.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium inline-flex items-center gap-1.5 transition-all ${
                      ws.id === activeWorkspaceId
                        ? 'aurora-active-nav text-[var(--text-primary)]'
                        : 'bg-[var(--glass-bg)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: ws.color || 'var(--accent)' }}
                    />
                    {ws.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--border-color)]">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                Tabs in {activeSpace?.label || 'Space'}
              </div>
              <div className="space-y-1">
                {spaceTabs.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      selectTab(t.id);
                      setActiveSidebarId(isInternalUrl(t.url) ? 'home' : null);
                    }}
                    className={`w-full px-2.5 py-2 rounded-[var(--radius-sm)] text-left text-xs truncate transition-colors ${
                      t.id === activeTabId
                        ? 'aurora-active-nav font-medium text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {t.title}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* 5. Live Page Tools */}
        {activeTabKey === 'tools' && (
          <>
            <div className="p-3 rounded-[var(--radius-md)] aurora-glass space-y-2">
              <div className="flex items-center gap-2">
                {hasWebPage ? (
                  isHttps ? (
                    <Lock size={13} className="text-emerald-400 shrink-0" />
                  ) : (
                    <Unlock size={13} className="text-amber-400 shrink-0" />
                  )
                ) : (
                  <Shield size={13} className="text-[var(--accent)] shrink-0" />
                )}
                <span className="text-xs font-semibold truncate">
                  {activeTab?.title || 'Lumen New Tab'}
                </span>
              </div>
              <p className="text-[11px] font-mono text-[var(--text-muted)] break-all line-clamp-2">
                {activeTab?.url || 'lumen://newtab'}
              </p>
              {hasWebPage && onOpenSiteInfo && (
                <Button variant="secondary" size="sm" className="w-full" onClick={onOpenSiteInfo}>
                  <Shield size={12} /> Site Security & Cookies
                </Button>
              )}
            </div>

            <div className="p-3 rounded-[var(--radius-md)] aurora-glass space-y-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Page Zoom
              </div>
              <div className="flex items-center justify-between gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!hasWebPage}
                  onClick={() => window.lumen?.tabs?.setZoom?.(Math.max(0.5, (activeTab?.zoomFactor ?? 1) - 0.1), activeTabId)}
                  aria-label="Zoom out page"
                >
                  <ZoomOut size={13} />
                </Button>
                <span className="text-xs font-mono tabular-nums text-[var(--text-primary)]">
                  {zoomPercent}%
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!hasWebPage}
                  onClick={() => window.lumen?.tabs?.setZoom?.(Math.min(2, (activeTab?.zoomFactor ?? 1) + 0.1), activeTabId)}
                  aria-label="Zoom in page"
                >
                  <ZoomIn size={13} />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={!hasWebPage || zoomPercent === 100}
                  onClick={() => window.lumen?.tabs?.setZoom?.(1, activeTabId)}
                  aria-label="Reset page zoom"
                >
                  <RotateCcw size={12} />
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Button
                variant={isReaderOpen ? 'aurora' : 'secondary'}
                size="md"
                className="w-full justify-start"
                disabled={!hasWebPage}
                onClick={() => onToggleReaderMode && onToggleReaderMode()}
              >
                <BookOpen size={13} /> {isReaderOpen ? 'Exit Smart Reader' : 'Smart Reader Mode'}
              </Button>

              <Button
                variant={splitTabId ? 'aurora' : 'secondary'}
                size="md"
                className="w-full justify-start"
                onClick={() => onToggleSplitView && onToggleSplitView()}
              >
                <Columns2 size={13} /> {splitTabId ? 'Close Split View' : 'Toggle Split View'}
              </Button>

              <Button
                variant="secondary"
                size="md"
                className="w-full justify-start"
                disabled={!hasWebPage}
                onClick={handlePinCurrentPage}
              >
                <Pin size={13} /> Pin Current Page to Sidebar
              </Button>

              <Button
                variant="secondary"
                size="md"
                className="w-full justify-start"
                disabled={!hasWebPage}
                onClick={() => window.lumen?.tabs?.viewSource?.(activeTabId)}
              >
                <Code2 size={13} /> View Page Source
              </Button>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
