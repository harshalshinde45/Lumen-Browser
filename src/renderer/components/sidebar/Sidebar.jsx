import React, { useContext, useState } from 'react';
import {
  Home, Download, Plus, FileText, Monitor, Package, Play, Users, X,
  Folder, Pin, Trash2, Pencil, Sparkles, Camera, Activity, Search,
  Bookmark, History, Settings, LayoutGrid, Puzzle
} from 'lucide-react';
import { isInternalUrl } from '@shared/url';
import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';
import LumenLogo from '../ui/LumenLogo';
import TabFavicon from '../ui/TabFavicon';
import SidebarFooter from './SidebarFooter';

const WORKSPACE_ICONS = {
  FileText, Monitor, Play, Package, Users, Folder,
};

export default function Sidebar({ onOpenOrganizeModal, platform = 'darwin' }) {
  const {
    activeSidebarId, setActiveSidebarId, settings, updateSettings,
    workspaces, activeWorkspaceId, addWorkspace, renameWorkspace, deleteWorkspace, switchWorkspace,
    bookmarks, addBookmark, toggleBookmarkPin,
    downloads,
  } = useContext(BrowserContext);
  const {
    activeTab, navigateActiveTab, tabs, workspaceTabs, groups,
    closeTab, selectTab, openTab, activeTabId, splitTabId, reorderTabs, setWorkspace,
  } = useTabs();

  const visibleTabs = workspaceTabs && workspaceTabs.length > 0 ? workspaceTabs : tabs;
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [isAddingWorkspace, setIsAddingWorkspace] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [dragTabIdx, setDragTabIdx] = useState(null);
  const [tabSearch, setTabSearch] = useState('');

  const filteredVisibleTabs = tabSearch.trim()
    ? visibleTabs.filter(
        (t) =>
          t.title.toLowerCase().includes(tabSearch.toLowerCase()) ||
          t.url.toLowerCase().includes(tabSearch.toLowerCase())
      )
    : visibleTabs;

  const groupColorMap = new Map((groups || []).map((g) => [g.id, g.color]));
  const isCollapsed = Boolean(settings.isSidebarCollapsed);
  const isMac = platform === 'darwin';
  const expandedWidth = Math.min(280, Math.max(220, Number(settings.sidebarWidth || 240)));
  const collapsedWidth = isMac ? 64 : 56;

  const pinnedBookmarks = bookmarks.filter((b) => b.isPinned).slice(0, 8);
  const activeDownloads = downloads.filter((d) => d.status === 'active');

  const handleSwitchWorkspace = async (wsId) => {
    switchWorkspace(wsId);
    const snap = await setWorkspace(wsId);
    if (snap) {
      const nextActive = snap.tabs.find((t) => t.id === snap.activeTabId);
      setActiveSidebarId(isInternalUrl(nextActive?.url) ? 'home' : null);
    }
  };

  const handleAddWorkspace = async () => {
    if (newWorkspaceName.trim()) {
      await addWorkspace(newWorkspaceName.trim());
      setNewWorkspaceName('');
      setIsAddingWorkspace(false);
    }
  };

  const startEdit = (ws) => {
    setEditingId(ws.id);
    setEditingName(ws.label);
  };

  const saveEdit = () => {
    if (editingName.trim()) renameWorkspace(editingId, editingName.trim());
    setEditingId(null);
  };

  const handlePinCurrentPage = () => {
    if (!activeTab || isInternalUrl(activeTab.url)) return;
    const existing = bookmarks.find((b) => b.url === activeTab.url);
    if (existing) {
      if (!existing.isPinned) toggleBookmarkPin(existing.id);
    } else {
      addBookmark({ title: activeTab.title || activeTab.url, url: activeTab.url, folder: 'Pinned', isPinned: true });
    }
  };

  const handleGoHome = () => {
    const target = settings.homepage || 'lumen://newtab';
    navigateActiveTab(target);
    setActiveSidebarId(isInternalUrl(target) ? 'home' : null);
  };

  const handleOpenPinned = (url) => {
    navigateActiveTab(url);
    setActiveSidebarId(null);
  };

  const handleSelectTab = (tab) => {
    selectTab(tab.id);
    setActiveSidebarId(isInternalUrl(tab.url) ? 'home' : null);
  };

  const handleTogglePanel = (id) => {
    if (activeSidebarId === id) {
      setActiveSidebarId(isInternalUrl(activeTab?.url) ? 'home' : null);
    } else {
      setActiveSidebarId(id);
    }
  };

  const navItemClass = (active) =>
    `w-full flex items-center ${isCollapsed ? 'justify-center px-0' : 'px-2.5'} h-8 rounded-[var(--radius-sm)] text-xs font-medium transition-all duration-150 ${
      active
        ? 'aurora-active-nav text-[var(--text-primary)]'
        : 'border border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
    }`;

  return (
    <aside
      aria-label="Browser sidebar"
      style={{ width: isCollapsed ? collapsedWidth : expandedWidth }}
      className="h-full aurora-chrome border-r border-[var(--border-color)] select-none shrink-0 flex flex-col overflow-hidden text-[var(--text-primary)] z-10 transition-[width] duration-200 ease-out"
    >
      {/* Brand Header (clears macOS traffic lights cleanly via IPC platform check) */}
      <div
        className={`px-3 pb-3 flex items-center ${isCollapsed ? 'justify-center' : 'gap-2.5'} shrink-0 app-drag ${
          isMac ? 'pt-10' : 'pt-3.5'
        }`}
      >
        <div className="w-7 h-7 rounded-[var(--radius-sm)] aurora-active-nav flex items-center justify-center shrink-0">
          <LumenLogo size={16} />
        </div>
        {!isCollapsed && (
          <div className="flex items-center justify-between flex-1 min-w-0">
            <span className="font-semibold text-[var(--text-primary)] tracking-[0.16em] text-xs whitespace-nowrap">
              LUMEN
            </span>
            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-[var(--glass-bg)] border border-[var(--border-color)] text-[var(--text-secondary)]">
              2.0
            </span>
          </div>
        )}
      </div>

      {/* Scrollable Sidebar Body */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar px-2 pb-3 space-y-4">
        {/* Primary Navigation */}
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => {
              openTab(settings.homepage || 'lumen://newtab', 'New Tab');
              setActiveSidebarId('home');
            }}
            aria-label="Open a blank tab"
            title="Open a blank tab (Cmd/Ctrl+T)"
            className={`w-full flex items-center ${isCollapsed ? 'justify-center px-0' : 'px-2.5'} h-8 rounded-[var(--radius-sm)] text-xs font-medium mb-1.5 bg-[var(--glass-bg)] hover:bg-[var(--glass-bg-hover)] border border-[var(--border-color)] hover:border-[var(--border-hover)] text-[var(--text-primary)] shadow-[var(--glass-highlight)] transition-all active:scale-[0.98]`}
          >
            <Plus size={14} aria-hidden="true" className="shrink-0 text-[var(--accent)]" />
            {!isCollapsed && <span className="ml-2 truncate">New Tab</span>}
          </button>

          <button
            type="button"
            onClick={handleGoHome}
            aria-label="Home"
            title="Home"
            className={navItemClass(activeSidebarId === 'home' && isInternalUrl(activeTab?.url))}
          >
            <Home size={15} aria-hidden="true" className="shrink-0" />
            {!isCollapsed && <span className="ml-2.5 truncate">Home</span>}
          </button>

          <button
            type="button"
            onClick={() => handleTogglePanel('bookmarks')}
            aria-label="Bookmarks"
            title="Bookmarks"
            className={navItemClass(activeSidebarId === 'bookmarks')}
          >
            <Bookmark size={15} aria-hidden="true" className="shrink-0" />
            {!isCollapsed && <span className="ml-2.5 truncate">Bookmarks</span>}
          </button>

          <button
            type="button"
            onClick={() => handleTogglePanel('history')}
            aria-label="History"
            title="History"
            className={navItemClass(activeSidebarId === 'history')}
          >
            <History size={15} aria-hidden="true" className="shrink-0" />
            {!isCollapsed && <span className="ml-2.5 truncate">History</span>}
          </button>

          <button
            type="button"
            onClick={() => handleTogglePanel('downloads')}
            aria-label="Downloads"
            title="Downloads"
            className={navItemClass(activeSidebarId === 'downloads')}
          >
            <Download size={15} aria-hidden="true" className="shrink-0" />
            {!isCollapsed && (
              <span className="ml-2.5 truncate flex-1 text-left">Downloads</span>
            )}
            {!isCollapsed && activeDownloads.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--accent)] text-[var(--text-on-accent)] tabular-nums">
                {activeDownloads.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleTogglePanel('extensions')}
            aria-label="Sidebar Extensions"
            title="Extensions"
            className={navItemClass(activeSidebarId === 'extensions')}
          >
            <Puzzle size={15} aria-hidden="true" className="shrink-0" />
            {!isCollapsed && <span className="ml-2.5 truncate">Extensions</span>}
          </button>
        </div>

        {/* Workspaces */}
        <div>
          {!isCollapsed && (
            <div className="flex items-center justify-between px-2 mb-1">
              <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                Workspaces
              </span>
              <div className="flex items-center gap-1">
                {onOpenOrganizeModal && (
                  <button
                    type="button"
                    onClick={onOpenOrganizeModal}
                    aria-label="Organize tabs into workspaces"
                    title="Organize tabs into workspaces"
                    className="p-1 rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:text-[var(--accent)] hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    <Sparkles size={12} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsAddingWorkspace(true)}
                  aria-label="Add workspace"
                  title="Add workspace"
                  className="p-1 rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                >
                  <Plus size={12} />
                </button>
              </div>
            </div>
          )}

          {isAddingWorkspace && !isCollapsed && (
            <div className="px-1 mb-1.5">
              <input
                type="text"
                autoFocus
                aria-label="New workspace name"
                value={newWorkspaceName}
                onChange={(e) => setNewWorkspaceName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleAddWorkspace();
                  if (e.key === 'Escape') setIsAddingWorkspace(false);
                }}
                onBlur={() => (newWorkspaceName.trim() ? void handleAddWorkspace() : setIsAddingWorkspace(false))}
                placeholder="Workspace name..."
                className="w-full h-8 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-input)] border border-[var(--accent)] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none"
              />
            </div>
          )}

          <div className="space-y-0.5">
            {workspaces.map((ws) => {
              const Icon = WORKSPACE_ICONS[ws.icon] || Folder;
              const isActiveWs = activeWorkspaceId === ws.id;
              if (editingId === ws.id && !isCollapsed) {
                return (
                  <div key={ws.id} className="px-1 py-0.5">
                    <input
                      autoFocus
                      aria-label="Rename workspace"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveEdit();
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      onBlur={saveEdit}
                      className="w-full h-8 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-input)] border border-[var(--accent)] text-xs text-[var(--text-primary)] focus:outline-none"
                    />
                  </div>
                );
              }
              return (
                <div
                  key={ws.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Workspace ${ws.label}`}
                  aria-pressed={isActiveWs}
                  title={ws.label}
                  onClick={() => void handleSwitchWorkspace(ws.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      void handleSwitchWorkspace(ws.id);
                    }
                  }}
                  className={`group flex items-center ${isCollapsed ? 'justify-center px-0' : 'px-2.5'} h-8 rounded-[var(--radius-sm)] text-xs font-medium transition-all duration-150 ${
                    isActiveWs
                      ? 'aurora-active-nav text-[var(--text-primary)]'
                      : 'border border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon size={14} aria-hidden="true" className="shrink-0" style={{ color: ws.color || 'var(--accent)' }} />
                  {!isCollapsed && (
                    <>
                      <span className="ml-2.5 truncate flex-1 text-left">{ws.label}</span>
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          aria-label={`Rename ${ws.label}`}
                          onClick={(e) => { e.stopPropagation(); startEdit(ws); }}
                          className="p-1 rounded hover:bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          <Pencil size={11} />
                        </button>
                        {workspaces.length > 1 && (
                          <button
                            type="button"
                            aria-label={`Delete ${ws.label}`}
                            onClick={(e) => { e.stopPropagation(); deleteWorkspace(ws.id); }}
                            className="p-1 rounded hover:bg-red-500/15 text-[var(--text-muted)] hover:text-red-400"
                          >
                            <Trash2 size={11} />
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Pinned Shortcuts */}
        {(!isCollapsed || pinnedBookmarks.length > 0) && (
          <div>
            {!isCollapsed && (
              <div className="flex items-center justify-between px-2 mb-1">
                <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                  Pinned
                </span>
                {activeTab && !isInternalUrl(activeTab.url) && (
                  <button
                    type="button"
                    onClick={handlePinCurrentPage}
                    aria-label="Pin current page"
                    title="Pin current page to sidebar"
                    className="p-1 rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:text-[var(--accent)] hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    <Pin size={12} />
                  </button>
                )}
              </div>
            )}

            <div className="space-y-0.5">
              {pinnedBookmarks.length === 0 ? (
                !isCollapsed && (
                  <p className="px-2.5 py-1 text-[11px] text-[var(--text-muted)]">
                    No pinned shortcuts yet
                  </p>
                )
              ) : (
                pinnedBookmarks.map((bm) => (
                  <div
                    key={bm.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Open pinned site ${bm.title}`}
                    title={bm.title}
                    onClick={() => handleOpenPinned(bm.url)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleOpenPinned(bm.url);
                      }
                    }}
                    className={`group flex items-center ${isCollapsed ? 'justify-center px-0' : 'px-2.5'} h-8 rounded-[var(--radius-sm)] text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors`}
                  >
                    <div className="w-5 h-5 rounded-[var(--radius-sm)] bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-center text-[11px] font-semibold text-[var(--text-primary)] shrink-0">
                      {bm.title.charAt(0).toUpperCase()}
                    </div>
                    {!isCollapsed && (
                      <>
                        <span className="ml-2.5 truncate flex-1">{bm.title}</span>
                        <button
                          type="button"
                          aria-label={`Unpin ${bm.title}`}
                          onClick={(e) => { e.stopPropagation(); toggleBookmarkPin(bm.id); }}
                          className="p-1 rounded text-[var(--text-muted)] hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                        >
                          <X size={11} />
                        </button>
                      </>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Single-Source Vertical Tabs — ONLY rendered when Vertical Tabs mode is active! */}
        {settings.verticalTabs && (
          <div>
            {!isCollapsed && (
              <div className="flex items-center justify-between px-2 mb-1.5">
                <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                  Vertical Tabs ({visibleTabs.length})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    openTab(settings.homepage || 'lumen://newtab', 'New Tab');
                    setActiveSidebarId('home');
                  }}
                  aria-label="New Tab"
                  title="New Tab (Cmd/Ctrl+T)"
                  className="p-1 rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                >
                  <Plus size={13} />
                </button>
              </div>
            )}

            {!isCollapsed && visibleTabs.length > 3 && (
              <div className="px-1 mb-1.5">
                <div className="flex items-center gap-1.5 px-2 h-7 rounded-[var(--radius-sm)] bg-[var(--bg-input)] border border-[var(--border-color)] focus-within:border-[var(--accent)]">
                  <Search size={12} aria-hidden="true" className="text-[var(--text-muted)] shrink-0" />
                  <input
                    type="text"
                    aria-label="Filter open tabs"
                    value={tabSearch}
                    onChange={(e) => setTabSearch(e.target.value)}
                    placeholder="Filter tabs..."
                    className="w-full bg-transparent text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div role="tablist" aria-label="Vertical browser tabs" className="space-y-0.5">
              {filteredVisibleTabs.map((tab) => {
                const idx = tabs.findIndex((t) => t.id === tab.id);
                const isActive = activeTabId === tab.id;
                const isSplit = splitTabId === tab.id;
                const groupColor = tab.groupId ? groupColorMap.get(tab.groupId) : null;

                return (
                  <div
                    key={tab.id}
                    role="tab"
                    tabIndex={isActive ? 0 : -1}
                    aria-selected={isActive}
                    aria-label={tab.title}
                    draggable
                    onDragStart={() => setDragTabIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (dragTabIdx !== null && dragTabIdx !== idx) reorderTabs(dragTabIdx, idx);
                      setDragTabIdx(null);
                    }}
                    onDragEnd={() => setDragTabIdx(null)}
                    onClick={() => handleSelectTab(tab)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectTab(tab);
                      }
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      window.lumen?.window?.showTabContextMenu?.(tab.id);
                    }}
                    title={tab.title}
                    className={`group flex items-center ${isCollapsed ? 'justify-center px-0' : 'px-2.5 justify-between'} h-8 rounded-[var(--radius-sm)] text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-[var(--bg-active)] text-[var(--accent)]'
                        : isSplit
                        ? 'bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-accent)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                    } ${tab.isSuspended ? 'opacity-65' : ''}`}
                    style={groupColor ? { borderLeft: `2px solid ${groupColor}` } : undefined}
                  >
                    <div className={`flex items-center min-w-0 ${isCollapsed ? '' : 'gap-2.5'}`}>
                      <TabFavicon
                        src={tab.favicon}
                        url={tab.url}
                        isLoading={tab.isLoading}
                        isSuspended={tab.isSuspended}
                        isActive={isActive}
                        size={14}
                      />
                      {!isCollapsed && <span className="truncate">{tab.title}</span>}
                    </div>
                    {!isCollapsed && visibleTabs.length > 1 && !tab.isPinned && (
                      <button
                        type="button"
                        aria-label={`Close ${tab.title}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          closeTab(tab.id);
                        }}
                        className="p-0.5 rounded opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-red-400 transition-opacity shrink-0"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Browser Utilities (Clean crisp hairline — no broken /60 alpha bug!) */}
      <div className="px-2 py-2 border-t border-[var(--border-color)] space-y-0.5 shrink-0">
        <button
          type="button"
          onClick={() => handleTogglePanel('canvas')}
          aria-label="Space Canvas"
          title="Space Canvas (lumen://canvas)"
          className={navItemClass(activeSidebarId === 'canvas')}
        >
          <LayoutGrid size={14} aria-hidden="true" className="shrink-0" />
          {!isCollapsed && <span className="ml-2.5 truncate">Space Canvas</span>}
        </button>
        <button
          type="button"
          onClick={() => handleTogglePanel('snapshots')}
          aria-label="Session Snapshots"
          title="Session Snapshots"
          className={navItemClass(activeSidebarId === 'snapshots')}
        >
          <Camera size={14} aria-hidden="true" className="shrink-0" />
          {!isCollapsed && <span className="ml-2.5 truncate">Snapshots</span>}
        </button>
        <button
          type="button"
          onClick={() => handleTogglePanel('monitor')}
          aria-label="Resource Monitor"
          title="Resource Monitor"
          className={navItemClass(activeSidebarId === 'monitor')}
        >
          <Activity size={14} aria-hidden="true" className="shrink-0" />
          {!isCollapsed && <span className="ml-2.5 truncate">Resource Monitor</span>}
        </button>
        <button
          type="button"
          onClick={() => handleTogglePanel('settings')}
          aria-label="Settings"
          title="Settings"
          className={navItemClass(activeSidebarId === 'settings')}
        >
          <Settings size={14} aria-hidden="true" className="shrink-0" />
          {!isCollapsed && <span className="ml-2.5 truncate">Settings</span>}
        </button>
      </div>

      <SidebarFooter
        isCollapsed={isCollapsed}
        onToggleCollapse={() => updateSettings({ isSidebarCollapsed: !isCollapsed })}
        verticalTabs={Boolean(settings.verticalTabs)}
        onToggleVerticalTabs={() => updateSettings({ verticalTabs: !settings.verticalTabs })}
      />
    </aside>
  );
}
