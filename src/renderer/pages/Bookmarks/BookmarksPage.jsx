import React, { useContext, useState } from 'react';
import { Bookmark, X, Pin, Search, Plus, Pencil, Check, FolderPlus, Upload, Download } from 'lucide-react';
import { isInternalUrl, normalizeAddressInput } from '@shared/url';
import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';
import InternalPageShell from '../../components/ui/InternalPageShell';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import EmptyState from '../../components/ui/EmptyState';

export default function BookmarksPage() {
  const {
    bookmarks,
    bookmarkFolders,
    removeBookmark,
    toggleBookmarkPin,
    addBookmark,
    updateBookmark,
    createBookmarkFolder,
    exportBookmarks,
    importBookmarks,
    setActiveSidebarId,
  } = useContext(BrowserContext);
  const { navigateActiveTab, activeTab } = useTabs();

  const [query, setQuery] = useState('');
  const [selectedFolder, setSelectedFolder] = useState('All');
  const [newFolderName, setNewFolderName] = useState('');
  const [showFolderInput, setShowFolderInput] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editUrl, setEditUrl] = useState('');
  const [editFolder, setEditFolder] = useState('General');

  const filtered = bookmarks.filter((bm) => {
    const matchesFolder = selectedFolder === 'All' || bm.folder === selectedFolder;
    const matchesQuery =
      bm.title.toLowerCase().includes(query.toLowerCase()) ||
      bm.url.toLowerCase().includes(query.toLowerCase());
    return matchesFolder && matchesQuery;
  });

  const isCurrentBookmarked =
    activeTab && !isInternalUrl(activeTab.url) && bookmarks.some((b) => b.url === activeTab.url);

  const startEdit = (bm) => {
    setEditingId(bm.id);
    setEditTitle(bm.title);
    setEditUrl(bm.url);
    setEditFolder(bm.folder || 'General');
  };

  const saveEdit = () => {
    if (!editingId) return;
    const norm = normalizeAddressInput(editUrl.trim());
    if (editTitle.trim() && norm && !norm.isSearch) {
      updateBookmark(editingId, { title: editTitle.trim(), url: norm.url, folder: editFolder });
    }
    setEditingId(null);
  };

  const handleCreateFolder = async (e) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    await createBookmarkFolder(newFolderName.trim());
    setSelectedFolder(newFolderName.trim());
    setNewFolderName('');
    setShowFolderInput(false);
  };

  const handleExport = async () => {
    const res = await exportBookmarks();
    if (res?.exported) {
      setStatusMessage(`Exported ${res.count} bookmarks.`);
      setTimeout(() => setStatusMessage(''), 4000);
    }
  };

  const handleImport = async () => {
    const res = await importBookmarks();
    if (!res?.canceled) {
      setStatusMessage(`Imported ${res.imported} bookmarks (${res.skipped} skipped as duplicates).`);
      setTimeout(() => setStatusMessage(''), 4000);
    }
  };

  return (
    <InternalPageShell
      icon={Bookmark}
      title="Bookmarks"
      subtitle={`${bookmarks.length} saved${statusMessage ? ` · ${statusMessage}` : ''}`}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={handleImport} aria-label="Import bookmarks">
            <Upload size={13} /> Import
          </Button>
          <Button variant="secondary" size="sm" onClick={handleExport} aria-label="Export bookmarks">
            <Download size={13} /> Export
          </Button>
          {activeTab && !isInternalUrl(activeTab.url) && !isCurrentBookmarked && (
            <Button
              variant="primary"
              size="sm"
              onClick={() =>
                addBookmark({
                  title: activeTab.title || activeTab.url,
                  url: activeTab.url,
                  folder: selectedFolder === 'All' ? 'General' : selectedFolder,
                })
              }
            >
              <Plus size={13} /> Bookmark Current
            </Button>
          )}
        </>
      }
    >
      {/* Folder Tabs + Search */}
      <div className="space-y-3 mb-4 shrink-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          {['All', ...bookmarkFolders].map((folder) => (
            <button
              key={folder}
              type="button"
              onClick={() => setSelectedFolder(folder)}
              aria-pressed={selectedFolder === folder}
              className={`h-7 px-3 rounded-[var(--radius-sm)] text-xs font-medium border transition-colors ${
                selectedFolder === folder
                  ? 'border-[var(--border-accent)] bg-[var(--bg-active)] text-[var(--accent)]'
                  : 'border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]'
              }`}
            >
              {folder}
            </button>
          ))}
          {showFolderInput ? (
            <form onSubmit={handleCreateFolder} className="inline-flex items-center">
              <input
                autoFocus
                aria-label="New bookmark folder name"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                onBlur={() => { if (!newFolderName.trim()) setShowFolderInput(false); }}
                onKeyDown={(e) => { if (e.key === 'Escape') setShowFolderInput(false); }}
                placeholder="Folder name..."
                className="h-7 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-input)] border border-[var(--accent)] text-xs text-[var(--text-primary)] focus:outline-none w-36"
              />
            </form>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => setShowFolderInput(true)}>
              <FolderPlus size={13} /> New Folder
            </Button>
          )}
        </div>

        <Input
          icon={Search}
          type="text"
          aria-label="Search bookmarks"
          placeholder="Search bookmarks by title or URL..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {/* Bookmarks List */}
      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2 pb-4">
        {filtered.length === 0 ? (
          <EmptyState
            icon={Bookmark}
            title={query || selectedFolder !== 'All' ? 'No matching bookmarks' : 'No bookmarks saved yet'}
            description={
              query || selectedFolder !== 'All'
                ? 'Try clearing your search or switching to All folders.'
                : 'Press Cmd/Ctrl+D or click the star icon in the address bar while browsing to save pages.'
            }
          />
        ) : (
          filtered.map((bm) => (
            <div
              key={bm.id}
              className="p-3 rounded-[var(--radius-lg)] border border-[var(--border-color)] hover:border-[var(--border-hover)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] flex items-center justify-between gap-3 transition-colors group"
            >
              {editingId === bm.id ? (
                <div className="flex-1 flex flex-wrap items-center gap-2">
                  <input
                    autoFocus
                    aria-label="Bookmark title"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') setEditingId(null); }}
                    className="flex-1 min-w-[140px] h-8 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                  <input
                    aria-label="Bookmark URL"
                    value={editUrl}
                    onChange={(e) => setEditUrl(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') setEditingId(null); }}
                    className="flex-1 min-w-[180px] h-8 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                  <select
                    aria-label="Bookmark folder"
                    value={editFolder}
                    onChange={(e) => setEditFolder(e.target.value)}
                    className="h-8 px-2 rounded-[var(--radius-sm)] bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                  >
                    {bookmarkFolders.map((f) => (
                      <option key={f} value={f} className="bg-[var(--bg-popover)]">{f}</option>
                    ))}
                  </select>
                  <Button variant="primary" size="sm" onClick={saveEdit} aria-label="Save bookmark">
                    <Check size={13} /> Save
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setEditingId(null)} aria-label="Cancel editing">
                    <X size={13} />
                  </Button>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      navigateActiveTab(bm.url);
                      setActiveSidebarId(null);
                    }}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left rounded-[var(--radius-sm)]"
                  >
                    <div className="w-8 h-8 rounded-[var(--radius-sm)] bg-[var(--bg-hover)] text-[var(--accent)] flex items-center justify-center text-xs font-semibold shrink-0">
                      {bm.title.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-medium text-[var(--text-primary)] truncate">{bm.title}</div>
                      <div className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5 flex items-center gap-2">
                        <span className="truncate">{bm.url}</span>
                        {bm.folder && (
                          <span className="px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-[11px] text-[var(--text-secondary)] shrink-0">
                            {bm.folder}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="icon"
                      size="sm"
                      onClick={() => startEdit(bm)}
                      aria-label={`Edit ${bm.title}`}
                      title="Edit bookmark"
                    >
                      <Pencil size={13} />
                    </Button>
                    <Button
                      variant="icon"
                      size="sm"
                      active={bm.isPinned}
                      onClick={() => toggleBookmarkPin(bm.id)}
                      aria-label={bm.isPinned ? `Unpin ${bm.title}` : `Pin ${bm.title} to sidebar`}
                      title={bm.isPinned ? 'Unpin from Sidebar' : 'Pin to Sidebar'}
                    >
                      <Pin size={13} />
                    </Button>
                    <Button
                      variant="icon"
                      size="sm"
                      onClick={() => removeBookmark(bm.id)}
                      aria-label={`Delete ${bm.title}`}
                      title="Delete bookmark"
                      className="hover:text-red-400 hover:bg-red-500/10"
                    >
                      <X size={13} />
                    </Button>
                  </div>
                </>
              )}
            </div>
          ))
        )}
      </div>
    </InternalPageShell>
  );
}
