import React, { useContext, useState } from 'react';
import { Bookmark, X, Pin, Search, Plus, Pencil, Check } from 'lucide-react';
import { isInternalUrl, normalizeAddressInput } from '@shared/url';
import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';

export default function BookmarksPage() {
  const {
    bookmarks,
    removeBookmark,
    toggleBookmarkPin,
    addBookmark,
    updateBookmark,
    settings,
    setActiveSidebarId,
  } = useContext(BrowserContext);
  const { navigateActiveTab, activeTab } = useTabs();
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editUrl, setEditUrl] = useState('');

  const filtered = bookmarks.filter(
    (bm) =>
      bm.title.toLowerCase().includes(query.toLowerCase()) ||
      bm.url.toLowerCase().includes(query.toLowerCase())
  );

  const isCurrentBookmarked =
    activeTab && !isInternalUrl(activeTab.url) && bookmarks.some((b) => b.url === activeTab.url);

  const startEdit = (bm) => {
    setEditingId(bm.id);
    setEditTitle(bm.title);
    setEditUrl(bm.url);
  };

  const saveEdit = () => {
    if (!editingId) return;
    const norm = normalizeAddressInput(editUrl.trim());
    if (editTitle.trim() && norm && !norm.isSearch) {
      updateBookmark(editingId, { title: editTitle.trim(), url: norm.url });
    }
    setEditingId(null);
  };

  return (
    <div className="space-y-4 animate-fade-in h-full flex flex-col text-[var(--text-primary)]">
      <div className="border-b border-[var(--border-color)] pb-3 flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
            <Bookmark size={20} style={{ color: settings.accentColor }} />
            Bookmarks
          </h2>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">{bookmarks.length} saved</p>
        </div>
        {activeTab && !isInternalUrl(activeTab.url) && !isCurrentBookmarked && (
          <button
            onClick={() => addBookmark({ title: activeTab.title || activeTab.url, url: activeTab.url, folder: 'General' })}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium rounded-lg border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-all"
          >
            <Plus size={13} /> Bookmark Current
          </button>
        )}
      </div>

      <div className="relative shrink-0">
        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          type="text"
          placeholder="Search bookmarks..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full h-9 pl-9 pr-3 rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors"
        />
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="grid grid-cols-1 gap-2">
          {filtered.map((bm) => (
            <div
              key={bm.id}
              onClick={() => {
                if (editingId === bm.id) return;
                navigateActiveTab(bm.url);
                setActiveSidebarId(null);
              }}
              className="p-3 rounded-xl border border-[var(--border-color)] hover:border-[var(--border-hover)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] flex items-center justify-between transition-all cursor-default group"
            >
              {editingId === bm.id ? (
                <div className="flex-1 flex items-center gap-2 mr-3" onClick={(e) => e.stopPropagation()}>
                  <input
                    autoFocus
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') setEditingId(null); }}
                    className="flex-1 h-7 px-2 rounded bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                  <input
                    value={editUrl}
                    onChange={(e) => setEditUrl(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') setEditingId(null); }}
                    className="flex-1 h-7 px-2 rounded bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                  <button onClick={saveEdit} className="p-1.5 rounded text-emerald-400 hover:bg-emerald-500/10" title="Save">
                    <Check size={13} />
                  </button>
                  <button onClick={() => setEditingId(null)} className="p-1.5 rounded text-[var(--text-muted)] hover:bg-[var(--bg-hover)]" title="Cancel">
                    <X size={13} />
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[var(--bg-hover)] flex items-center justify-center text-sm font-bold text-[var(--text-secondary)] shrink-0">
                      {bm.title.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--text-primary)] truncate">{bm.title}</div>
                      <div className="text-[10px] text-[var(--text-muted)] truncate mt-0.5">{bm.url}</div>
                      {bm.folder && <div className="text-[9px] text-[var(--text-muted)] opacity-60 mt-0.5">{bm.folder}</div>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 ml-3 shrink-0">
                    <button
                      onClick={(e) => { e.stopPropagation(); startEdit(bm); }}
                      title="Edit bookmark"
                      className="p-1.5 rounded text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors"
                    >
                      <Pencil size={12} />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); toggleBookmarkPin(bm.id); }}
                      title={bm.isPinned ? 'Unpin' : 'Pin to Sidebar'}
                      className="p-1.5 rounded text-[var(--text-muted)] hover:bg-[var(--bg-hover)] transition-colors"
                      style={bm.isPinned ? { color: settings.accentColor } : {}}
                    >
                      <Pin size={12} />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); removeBookmark(bm.id); }}
                      title="Delete bookmark"
                      className="p-1.5 rounded text-[var(--text-muted)] hover:bg-red-500/15 hover:text-red-400 transition-colors"
                    >
                      <X size={12} />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="text-center py-16 text-xs text-[var(--text-muted)] italic">
              {query ? 'No bookmarks match your search.' : 'No bookmarks yet. Star pages while browsing to add them.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
