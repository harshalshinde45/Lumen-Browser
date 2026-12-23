import React, { useContext, useState, useRef, useCallback, useMemo } from 'react';
import {
  Search, Plus, X, Pencil, Shield, Clock, Star, LayoutGrid, Layers,
  Activity, ArrowUpRight, SlidersHorizontal, Flame,
} from 'lucide-react';
import { isInternalUrl, normalizeAddressInput, resolveInternalPanelId } from '@shared/url';

import WeatherWidget from '../../components/widgets/WeatherWidget';
import NotesWidget from '../../components/widgets/NotesWidget';
import TasksWidget from '../../components/widgets/TasksWidget';
import PomodoroWidget from '../../components/widgets/PomodoroWidget';
import ErrorBoundary from '../../components/ui/ErrorBoundary';
import Button from '../../components/ui/Button';
import GlassCard from '../../components/ui/GlassCard';
import LumenLogo from '../../components/ui/LumenLogo';

import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';

function getFavicon(url) {
  try {
    const hostname = new URL(url).hostname;
    return `https://www.google.com/s2/favicons?sz=64&domain=${hostname}`;
  } catch {
    return null;
  }
}

function formatHost(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return String(url || '').replace(/^https?:\/\/(www\.)?/, '');
  }
}

function ShortcutCard({ shortcut, onRemove, onEdit, onOpen }) {
  const [imgFailed, setImgFailed] = useState(false);
  const favicon = getFavicon(shortcut.url);

  return (
    <div className="relative group">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open shortcut ${shortcut.title}`}
        className="w-[104px] flex flex-col items-center justify-center p-3 rounded-[var(--radius-lg)] aurora-glass glass-panel-hover text-[var(--text-primary)] active:scale-[0.98]"
      >
        <div className="w-9 h-9 rounded-[var(--radius-md)] flex items-center justify-center mb-2 bg-[var(--glass-bg-hover)] border border-[var(--border-color)] overflow-hidden">
          {favicon && !imgFailed ? (
            <img
              src={favicon}
              alt=""
              className="w-5 h-5 object-contain"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <span className="text-sm font-semibold text-[var(--accent)]">
              {shortcut.title.charAt(0).toUpperCase()}
            </span>
          )}
        </div>
        <span className="text-xs font-medium text-[var(--text-primary)] truncate w-full text-center">
          {shortcut.title}
        </span>
      </button>

      <div className="absolute top-1.5 right-1.5 flex gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
        <button
          type="button"
          aria-label={`Edit ${shortcut.title}`}
          onClick={(e) => { e.stopPropagation(); onEdit(); }}
          className="p-1 rounded-[var(--radius-sm)] bg-[var(--bg-popover)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] shadow-sm"
        >
          <Pencil size={11} />
        </button>
        <button
          type="button"
          aria-label={`Remove ${shortcut.title}`}
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          className="p-1 rounded-[var(--radius-sm)] bg-[var(--bg-popover)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-red-400 shadow-sm"
        >
          <X size={11} />
        </button>
      </div>
    </div>
  );
}

function AddShortcutModal({ onClose, onAdd, initialData }) {
  const [title, setTitle] = useState(initialData ? initialData.title : '');
  const [url, setUrl] = useState(initialData ? initialData.url : '');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (title.trim() && url.trim()) {
      const normalized = normalizeAddressInput(url.trim());
      if (normalized && !normalized.isSearch) {
        onAdd({ title: title.trim(), url: normalized.url, domain: normalized.displayTitle });
        onClose();
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={initialData ? 'Edit Shortcut' : 'Add Shortcut'}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[360px] glass-modal p-5 animate-scale-in text-[var(--text-primary)]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          {initialData ? 'Edit Shortcut' : 'Add Shortcut'}
        </h2>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5 mb-4">
          {initialData ? 'Update shortcut name or destination URL.' : 'Add a website to your New Tab shortcuts.'}
        </p>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            autoFocus
            type="text"
            aria-label="Shortcut name"
            placeholder="Name (e.g. GitHub)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full h-9 px-3 glass-input text-[13px]"
          />
          <input
            type="text"
            aria-label="Shortcut URL"
            placeholder="URL (e.g. github.com)"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="w-full h-9 px-3 glass-input text-[13px]"
          />
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="ghost" size="md" onClick={onClose}>Cancel</Button>
            <Button variant="aurora" size="md" type="submit">
              {initialData ? 'Save' : 'Add Shortcut'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export default function NewTabPage() {
  const {
    settings,
    shortcuts,
    history,
    bookmarks,
    workspaces,
    activeWorkspaceId,
    switchWorkspace,
    privacyStats,
    addShortcut,
    removeShortcut,
    updateShortcut,
    setActiveSidebarId,
    activeProfile,
    isPrivate,
  } = useContext(BrowserContext);
  const { tabs, workspaceTabs, navigateActiveTab, setWorkspace } = useTabs();

  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingShortcut, setEditingShortcut] = useState(null);
  const searchRef = useRef(null);

  const activeSpace = workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0];
  const activeSpaceTabs = workspaceTabs && workspaceTabs.length > 0 ? workspaceTabs : tabs;
  const suspendedCount = tabs.filter((t) => t.isSuspended).length;

  const navigate = useCallback(
    (rawValue) => {
      const val = rawValue.trim();
      if (!val) return;
      const normalized = normalizeAddressInput(val, settings.searchEngine);
      if (!normalized) return;

      const panelId = resolveInternalPanelId(normalized.url);
      if (panelId && panelId !== 'home') {
        setActiveSidebarId(panelId);
        searchRef.current?.blur();
        return;
      }

      navigateActiveTab(val, { searchEngine: settings.searchEngine });
      if (!isInternalUrl(normalized.url)) {
        setActiveSidebarId(null);
      }
      searchRef.current?.blur();
    },
    [navigateActiveTab, settings.searchEngine, setActiveSidebarId]
  );

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(searchQuery);
    setSearchQuery('');
  };

  const openUrl = (url) => {
    navigateActiveTab(url, { searchEngine: settings.searchEngine });
    setActiveSidebarId(null);
  };

  const handleSwitchSpace = async (wsId) => {
    switchWorkspace(wsId);
    const snap = await setWorkspace(wsId);
    if (snap) {
      const nextActive = snap.tabs.find((t) => t.id === snap.activeTabId);
      setActiveSidebarId(isInternalUrl(nextActive?.url) ? 'home' : null);
    }
  };

  // Real Frequently Visited & Recently Visited from SQLite history
  const frequentSites = useMemo(() => {
    if (isPrivate || !Array.isArray(history) || history.length === 0) return [];
    const byUrl = new Map();
    for (const h of history) {
      if (!h.url || isInternalUrl(h.url)) continue;
      const existing = byUrl.get(h.url);
      const count = Number(h.visitCount || 1);
      if (!existing || count > existing.visitCount) {
        byUrl.set(h.url, { ...h, visitCount: count });
      }
    }
    return [...byUrl.values()]
      .sort((a, b) => (b.visitCount || 1) - (a.visitCount || 1))
      .slice(0, 4);
  }, [history, isPrivate]);

  const recentSites = useMemo(() => {
    if (isPrivate || !Array.isArray(history)) return [];
    const seen = new Set([
      ...shortcuts.map((s) => s.url),
      ...frequentSites.map((f) => f.url),
    ]);
    const list = [];
    for (const h of history) {
      if (!h.url || isInternalUrl(h.url) || seen.has(h.url)) continue;
      seen.add(h.url);
      list.push(h);
      if (list.length >= 4) break;
    }
    return list;
  }, [history, shortcuts, frequentSites, isPrivate]);

  // Real Quick-Access Bookmarks (pinned first)
  const quickBookmarks = useMemo(() => {
    if (!Array.isArray(bookmarks) || bookmarks.length === 0) return [];
    return [...bookmarks]
      .sort((a, b) => Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)))
      .slice(0, 4);
  }, [bookmarks]);

  const hasWidgets =
    settings.showWeather || settings.showTasks || settings.showNotes || settings.showPomodoro;

  return (
    <div className="relative z-10 flex flex-col items-center w-full max-w-5xl mx-auto py-4">
      {showAddModal && (
        <AddShortcutModal onClose={() => setShowAddModal(false)} onAdd={addShortcut} />
      )}
      {editingShortcut && (
        <AddShortcutModal
          initialData={editingShortcut}
          onClose={() => setEditingShortcut(null)}
          onAdd={(data) => {
            updateShortcut(editingShortcut.id, data);
            setEditingShortcut(null);
          }}
        />
      )}

      {/* Region 3 Hero Header */}
      {isPrivate ? (
        <div className="w-full text-center mt-1 mb-6 shrink-0">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-[var(--radius-md)] aurora-active-nav mb-3">
            <Shield size={20} aria-hidden="true" className="text-[var(--accent)]" />
          </div>
          <h1 className="text-[26px] font-semibold text-[var(--text-primary)] tracking-tight">
            Private Browsing
          </h1>
          <p className="text-[13px] text-[var(--text-secondary)] mt-1.5 max-w-md mx-auto leading-relaxed">
            Isolated in-memory Electron session. History, search queries, cookies, and site data are discarded when this window closes.
          </p>
        </div>
      ) : (
        settings.showGreeting && (
          <div className="w-full text-center mt-1 mb-6 shrink-0">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full aurora-glass text-[11px] font-medium text-[var(--text-secondary)] mb-3">
              <LumenLogo size={14} />
              <span>{activeProfile?.name || 'Personal'}</span>
              {activeSpace && (
                <>
                  <span className="opacity-40" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5 text-[var(--text-primary)]">
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: activeSpace.color || 'var(--accent)' }}
                    />
                    {activeSpace.label} Space
                  </span>
                </>
              )}
            </div>
            <h1 className="text-[30px] font-semibold text-[var(--text-primary)] tracking-tight leading-tight">
              {getGreeting()}
            </h1>
          </div>
        )
      )}

      {/* Central Frosted Glass Search / Address Input */}
      <form onSubmit={handleSearch} className="w-full max-w-2xl relative mb-6 shrink-0">
        <div className="glass-input flex items-center w-full h-12 rounded-[var(--radius-lg)] px-3.5 shadow-[var(--shadow-card)]">
          <button
            type="submit"
            aria-label="Search the web"
            title="Search"
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors mr-2.5 shrink-0"
          >
            <Search size={16} />
          </button>
          <input
            ref={searchRef}
            type="text"
            aria-label="Search the web or enter a URL"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search the web with ${settings.searchEngineName || 'Google'} or enter a URL...`}
            className="flex-1 min-w-0 bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none"
          />
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--glass-bg-hover)] border border-[var(--border-color)] text-[11px] font-medium text-[var(--text-secondary)] shrink-0">
            {settings.searchEngineName || 'Google'}
          </span>
        </div>
      </form>

      {/* Customizable Shortcuts Row */}
      <section aria-label="Shortcuts" className="w-full mb-6 shrink-0">
        <div className="flex flex-wrap gap-2.5 justify-center">
          {shortcuts.map((sc) => (
            <ShortcutCard
              key={sc.id}
              shortcut={sc}
              onOpen={() => openUrl(sc.url)}
              onRemove={() => removeShortcut(sc.id)}
              onEdit={() => setEditingShortcut(sc)}
            />
          ))}
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            aria-label="Add Shortcut"
            className="w-[104px] flex flex-col items-center justify-center p-3 rounded-[var(--radius-lg)] border border-dashed border-[var(--border-hover)] hover:border-[var(--accent)] hover:bg-[var(--glass-bg)] transition-all text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:scale-[0.98]"
          >
            <div className="w-9 h-9 rounded-[var(--radius-md)] flex items-center justify-center mb-2">
              <Plus size={17} />
            </div>
            <span className="text-xs font-medium">Add Shortcut</span>
          </button>
        </div>
      </section>

      {/* Asymmetric 2x2 Aurora Bento Grid */}
      <section aria-label="Lumen Bento Overview" className="w-full grid grid-cols-1 lg:grid-cols-12 gap-4 mb-4">
        {/* Bento 1 (Wide — 7 cols): Frequently & Recently Visited */}
        <GlassCard className="lg:col-span-7 p-4 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock size={14} aria-hidden="true" className="text-[var(--aurora-purple)]" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Jump Back In
              </h2>
            </div>
            {!isPrivate && (
              <button
                type="button"
                onClick={() => setActiveSidebarId('history')}
                className="text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 transition-colors"
              >
                Full History <ArrowUpRight size={11} />
              </button>
            )}
          </div>

          {recentSites.length === 0 && frequentSites.length === 0 ? (
            <div className="py-5 px-3 rounded-[var(--radius-md)] border border-dashed border-[var(--border-color)] text-center">
              <p className="text-xs text-[var(--text-secondary)]">
                {isPrivate
                  ? 'History is paused in Private Mode.'
                  : 'Your frequently and recently visited sites will appear here automatically.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {frequentSites.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] mb-1.5">
                    <Flame size={11} aria-hidden="true" className="text-[var(--aurora-pink)]" />
                    <span>Frequently Visited</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {frequentSites.map((item) => (
                      <button
                        key={`freq-${item.id}`}
                        type="button"
                        onClick={() => openUrl(item.url)}
                        className="p-2.5 rounded-[var(--radius-md)] bg-[var(--glass-bg)] border border-[var(--border-color)] hover:border-[var(--border-hover)] hover:bg-[var(--glass-bg-hover)] text-left transition-all min-w-0 group"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                            {item.title}
                          </span>
                          <span className="text-[10px] font-mono tabular-nums text-[var(--text-muted)] shrink-0">
                            {item.visitCount || 1}×
                          </span>
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">
                          {formatHost(item.url)}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {recentSites.length > 0 && (
                <div>
                  <div className="text-[11px] text-[var(--text-muted)] mb-1.5">Recently Visited</div>
                  <div className="grid grid-cols-2 gap-2">
                    {recentSites.map((item) => (
                      <button
                        key={`rec-${item.id}`}
                        type="button"
                        onClick={() => openUrl(item.url)}
                        className="px-2.5 py-2 rounded-[var(--radius-md)] bg-[var(--glass-bg)] border border-[var(--border-color)] hover:border-[var(--border-hover)] hover:bg-[var(--glass-bg-hover)] text-left transition-all min-w-0"
                      >
                        <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">
                          {formatHost(item.url)}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </GlassCard>

        {/* Bento 2 (Compact — 5 cols): Active Workspace & Quick Bookmarks */}
        <GlassCard className="lg:col-span-5 p-4 flex flex-col justify-between gap-3.5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers size={14} aria-hidden="true" className="text-[var(--aurora-blue)]" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Space & Bookmarks
                </h2>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setActiveSidebarId('canvas')}>
                <LayoutGrid size={12} /> Canvas
              </Button>
            </div>

            {/* Workspace pills */}
            <div className="flex flex-wrap gap-1.5">
              {workspaces.slice(0, 6).map((ws) => {
                const isActive = ws.id === activeWorkspaceId;
                return (
                  <button
                    key={ws.id}
                    type="button"
                    onClick={() => void handleSwitchSpace(ws.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium inline-flex items-center gap-1.5 transition-all ${
                      isActive
                        ? 'aurora-active-nav text-[var(--text-primary)]'
                        : 'bg-[var(--glass-bg)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-hover)]'
                    }`}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: ws.color || 'var(--accent)' }}
                    />
                    {ws.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick-Access Bookmarks */}
          <div className="pt-2.5 border-t border-[var(--border-color)]">
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                <Star size={11} aria-hidden="true" className="text-[var(--aurora-teal)]" />
                Quick Bookmarks
              </span>
              <button
                type="button"
                onClick={() => setActiveSidebarId('bookmarks')}
                className="text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-0.5"
              >
                All ({bookmarks.length}) <ArrowUpRight size={11} />
              </button>
            </div>
            {quickBookmarks.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-2">
                Star any page in the address bar to pin quick bookmarks here.
              </p>
            ) : (
              <div className="space-y-1">
                {quickBookmarks.map((bm) => (
                  <button
                    key={bm.id}
                    type="button"
                    onClick={() => openUrl(bm.url)}
                    className="w-full px-2.5 py-1.5 rounded-[var(--radius-sm)] hover:bg-[var(--bg-hover)] flex items-center justify-between gap-2 text-left transition-colors"
                  >
                    <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                      {bm.title}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)] truncate max-w-[110px] shrink-0">
                      {formatHost(bm.url)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </GlassCard>

        {/* Bento 3 (Compact — 5 cols): Live Browsing Insights (zero fabricated numbers) */}
        <GlassCard className="lg:col-span-5 p-4 flex flex-col gap-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity size={14} aria-hidden="true" className="text-[var(--aurora-teal)]" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Browsing Insights
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveSidebarId('privacy')}
              className="text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-0.5"
            >
              Shield <ArrowUpRight size={11} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setActiveSidebarId('privacy')}
              className="p-3 rounded-[var(--radius-md)] bg-[var(--glass-bg)] border border-[var(--border-color)] hover:border-[var(--border-hover)] text-left transition-all"
            >
              <div className="text-[11px] text-[var(--text-muted)]">Trackers Blocked</div>
              <div className="text-xl font-semibold tabular-nums text-[var(--text-primary)] mt-0.5">
                {privacyStats?.totalBlocked || 0}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveSidebarId('monitor')}
              className="p-3 rounded-[var(--radius-md)] bg-[var(--glass-bg)] border border-[var(--border-color)] hover:border-[var(--border-hover)] text-left transition-all"
            >
              <div className="text-[11px] text-[var(--text-muted)]">Open Tabs</div>
              <div className="text-xl font-semibold tabular-nums text-[var(--text-primary)] mt-0.5">
                {tabs.length}
                {suspendedCount > 0 && (
                  <span className="text-[11px] font-normal text-[var(--text-muted)] ml-1.5">
                    ({suspendedCount} sleeping)
                  </span>
                )}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveSidebarId('canvas')}
              className="p-3 rounded-[var(--radius-md)] bg-[var(--glass-bg)] border border-[var(--border-color)] hover:border-[var(--border-hover)] text-left transition-all"
            >
              <div className="text-[11px] text-[var(--text-muted)]">Active Space</div>
              <div className="text-sm font-semibold text-[var(--text-primary)] truncate mt-1">
                {activeSpace?.label || 'Study'} · {activeSpaceTabs.length} tab{activeSpaceTabs.length === 1 ? '' : 's'}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveSidebarId('bookmarks')}
              className="p-3 rounded-[var(--radius-md)] bg-[var(--glass-bg)] border border-[var(--border-color)] hover:border-[var(--border-hover)] text-left transition-all"
            >
              <div className="text-[11px] text-[var(--text-muted)]">Saved Bookmarks</div>
              <div className="text-xl font-semibold tabular-nums text-[var(--text-primary)] mt-0.5">
                {bookmarks.length}
              </div>
            </button>
          </div>

          <div className="pt-2 mt-auto border-t border-[var(--border-color)]">
            <div className="flex items-center justify-between text-[11px] mb-1.5">
              <span className="text-[var(--text-secondary)]">Lumen Shield Engine</span>
              <span className={privacyStats?.enabled ? 'text-[var(--aurora-teal)] font-medium' : 'text-amber-400 font-medium'}>
                {privacyStats?.enabled ? 'Protected' : 'Paused'}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[var(--glass-bg-hover)] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  privacyStats?.enabled ? 'aurora-accent-line w-full' : 'bg-amber-500/60 w-1/4'
                }`}
              />
            </div>
          </div>
        </GlassCard>

        {/* Bento 4 (Wide — 7 cols): Productivity Deck (Existing Real Widgets) */}
        <GlassCard className="lg:col-span-7 p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Workspace Deck
            </h2>
            <button
              type="button"
              onClick={() => setActiveSidebarId('customize')}
              className="text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 transition-colors"
            >
              <SlidersHorizontal size={11} /> Customize Widgets
            </button>
          </div>

          {hasWidgets ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {settings.showWeather && <ErrorBoundary name="Weather"><WeatherWidget /></ErrorBoundary>}
              {settings.showTasks && <ErrorBoundary name="Tasks"><TasksWidget /></ErrorBoundary>}
              {settings.showNotes && <ErrorBoundary name="Notes"><NotesWidget /></ErrorBoundary>}
              {settings.showPomodoro && <ErrorBoundary name="Pomodoro"><PomodoroWidget /></ErrorBoundary>}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
              <p className="text-xs text-[var(--text-secondary)] mb-2.5">
                All productivity widgets are hidden for a minimal start page.
              </p>
              <Button variant="secondary" size="sm" onClick={() => setActiveSidebarId('customize')}>
                <SlidersHorizontal size={12} /> Enable Widgets
              </Button>
            </div>
          )}
        </GlassCard>
      </section>
    </div>
  );
}
