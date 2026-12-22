import React, { useContext, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home, Download, Plus, FileText, Monitor, Package, Play, Users, X, Grip,
  Folder, Pin, Trash2, Pencil, Moon, Sparkles, Camera, Activity, Search
} from 'lucide-react';
import { isInternalUrl } from '@shared/url';
import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';
import SidebarFooter from './SidebarFooter';

const WORKSPACE_ICONS = {
  FileText, Monitor, Play, Package, Users, Folder,
};

export default function Sidebar({ onOpenOrganizeModal }) {
  const {
    activeSidebarId, setActiveSidebarId, settings, updateSettings,
    workspaces, activeWorkspaceId, addWorkspace, renameWorkspace, deleteWorkspace, switchWorkspace,
    bookmarks, addBookmark, toggleBookmarkPin,
    downloads,
  } = useContext(BrowserContext);
  const {
    activeTab, navigateActiveTab, tabs, workspaceTabs, groups,
    closeTab, selectTab, openTab, activeTabId, reorderTabs, setWorkspace,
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
  const isCollapsed = settings.isSidebarCollapsed;
  const sidebarWidth = settings.sidebarWidth || 240;
  const isMac = typeof navigator !== 'undefined' && /Mac/i.test(navigator.platform);

  const pinnedBookmarks = bookmarks.filter((b) => b.isPinned).slice(0, 6);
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

  const renderSectionHeader = (title, showPlus = false, onPlus) => (
    <div className="flex items-center justify-between px-3 py-1.5 mt-3 mb-0.5 shrink-0">
      {!isCollapsed && <span className="text-[9px] text-[var(--text-muted)] font-bold uppercase tracking-wider">{title}</span>}
      {showPlus && !isCollapsed && (
        <button onClick={onPlus} className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
          <Plus size={12} />
        </button>
      )}
    </div>
  );

  const inactiveItemClass = 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]';

  const getActiveStyle = () => ({
    background: `linear-gradient(to right, ${settings.accentColor}20, transparent)`,
    borderLeft: `2px solid ${settings.accentColor}`,
    color: settings.accentColor,
  });

  return (
    <motion.div
      animate={{ width: isCollapsed ? 64 : sidebarWidth }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="h-full bg-[var(--bg-surface)] border-r border-[var(--border-color)] select-none shrink-0 flex flex-col overflow-hidden text-[var(--text-primary)] z-10"
    >
      {/* Header (with macOS traffic light safe clearance & drag region) */}
      <div
        className={`px-4 pb-3 flex items-center gap-3 shrink-0 app-drag ${isMac ? 'pt-10' : 'pt-4'}`}
        style={{ paddingLeft: isCollapsed ? 16 : undefined }}
      >
        <div className="w-8 h-8 rounded-xl bg-[var(--bg-card)] flex items-center justify-center border border-[var(--border-color)] shrink-0">
          <Grip size={16} style={{ color: settings.accentColor }} />
        </div>
        <AnimatePresence>
          {!isCollapsed && (
            <motion.span
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -6 }}
              transition={{ duration: 0.15 }}
              className="font-bold text-[var(--text-primary)] tracking-widest text-sm whitespace-nowrap overflow-hidden"
            >
              LUMEN
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <div className="flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar px-2 pb-2">
        {/* Home */}
        <button
          onClick={handleGoHome}
          className="w-full flex items-center px-3 py-2 rounded-lg text-xs font-semibold transition-all duration-150"
          style={activeSidebarId === 'home' && isInternalUrl(activeTab?.url) ? getActiveStyle() : { borderLeft: '2px solid transparent' }}
          title={isCollapsed ? 'Home' : undefined}
        >
          <Home size={15} style={activeSidebarId === 'home' && isInternalUrl(activeTab?.url) ? { color: settings.accentColor } : {}} className="shrink-0 text-[var(--text-secondary)]" />
          <AnimatePresence>
            {!isCollapsed && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.1 }}
                className="ml-3 leading-none whitespace-nowrap"
              >
                Home
              </motion.span>
            )}
          </AnimatePresence>
        </button>

        {/* Workspaces */}
        <div className="flex items-center justify-between px-3 py-1.5 mt-3 mb-0.5 shrink-0">
          {!isCollapsed && <span className="text-[9px] text-[var(--text-muted)] font-bold uppercase tracking-wider">Workspaces</span>}
          {!isCollapsed && (
            <div className="flex items-center gap-1.5">
              {onOpenOrganizeModal && (
                <button
                  onClick={onOpenOrganizeModal}
                  title="Organize tabs into workspaces"
                  className="text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors"
                >
                  <Sparkles size={11} />
                </button>
              )}
              <button
                onClick={() => setIsAddingWorkspace(true)}
                title="Add workspace"
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
              >
                <Plus size={12} />
              </button>
            </div>
          )}
        </div>

        <AnimatePresence>
          {isAddingWorkspace && !isCollapsed && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="px-1 overflow-hidden mb-1"
            >
              <input
                type="text"
                autoFocus
                value={newWorkspaceName}
                onChange={(e) => setNewWorkspaceName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddWorkspace();
                  if (e.key === 'Escape') setIsAddingWorkspace(false);
                }}
                onBlur={() => (newWorkspaceName.trim() ? handleAddWorkspace() : setIsAddingWorkspace(false))}
                placeholder="Workspace name..."
                className="w-full h-7 px-2 rounded-md bg-[var(--bg-input)] border text-[11px] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none"
                style={{ borderColor: `${settings.accentColor}40` }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        <div className="space-y-0.5">
          {workspaces.map((ws) => {
            const Icon = WORKSPACE_ICONS[ws.icon] || Folder;
            const isActiveWs = activeWorkspaceId === ws.id;
            if (editingId === ws.id && !isCollapsed) {
              return (
                <div key={ws.id} className="flex items-center px-1 py-1 gap-1">
                  <input
                    autoFocus
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') setEditingId(null); }}
                    onBlur={saveEdit}
                    className="w-full h-7 px-2 rounded-md bg-[var(--bg-input)] border text-[11px] text-[var(--text-primary)] focus:outline-none"
                    style={{ borderColor: `${settings.accentColor}40` }}
                  />
                </div>
              );
            }
            return (
              <div
                key={ws.id}
                onClick={() => handleSwitchWorkspace(ws.id)}
                className={`w-full flex items-center px-3 py-2 rounded-lg text-[11px] font-medium transition-colors cursor-default group ${inactiveItemClass}`}
                style={isActiveWs ? getActiveStyle() : { borderLeft: '2px solid transparent' }}
                title={isCollapsed ? ws.label : undefined}
              >
                <Icon size={14} className="shrink-0" style={{ color: ws.color }} />
                {!isCollapsed && (
                  <>
                    <span className="ml-3 truncate flex-1 text-left leading-none" style={isActiveWs ? { color: settings.accentColor } : {}}>{ws.label}</span>
                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={(e) => { e.stopPropagation(); startEdit(ws); }} className="p-1 rounded hover:bg-[var(--bg-active)]"><Pencil size={10} /></button>
                      <button onClick={(e) => { e.stopPropagation(); deleteWorkspace(ws.id); }} className="p-1 rounded hover:bg-red-500/20 hover:text-red-400"><Trash2 size={10} /></button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* Pinned */}
        {renderSectionHeader('Pinned')}
        <div className="space-y-0.5">
          {pinnedBookmarks.length === 0
            ? (!isCollapsed && <p className="px-3 text-[10px] text-[var(--text-muted)] italic py-1">No pinned sites</p>)
            : pinnedBookmarks.map((bm) => (
              <div
                key={bm.id}
                onClick={() => handleOpenPinned(bm.url)}
                className={`w-full flex items-center px-3 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-default group ${inactiveItemClass}`}
                style={{ borderLeft: '2px solid transparent' }}
                title={isCollapsed ? bm.title : undefined}
              >
                <div className="w-5 h-5 rounded bg-[var(--bg-hover)] flex items-center justify-center text-[9px] font-bold text-[var(--text-secondary)] group-hover:bg-[var(--bg-active)] transition-colors shrink-0">
                  {bm.title.charAt(0).toUpperCase()}
                </div>
                {!isCollapsed && <span className="ml-2.5 truncate flex-1 leading-none">{bm.title}</span>}
                {!isCollapsed && (
                  <button
                    onClick={(e) => { e.stopPropagation(); toggleBookmarkPin(bm.id); }}
                    className="p-0.5 rounded text-[var(--text-muted)] hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                  >
                    <X size={11} />
                  </button>
                )}
              </div>
            ))
          }
          {!isCollapsed && activeTab && !isInternalUrl(activeTab.url) && (
            <button
              onClick={handlePinCurrentPage}
              className="w-full flex items-center px-3 py-1.5 rounded-lg text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
            >
              <Pin size={11} className="shrink-0 rotate-45" />
              <span className="ml-2.5 leading-none">Pin current page</span>
            </button>
          )}
        </div>

        {/* Tabs */}
        {renderSectionHeader(
          settings.verticalTabs ? `Vertical Tabs (${visibleTabs.length})` : 'Tabs',
          !isCollapsed,
          () => { openTab(settings.homepage || 'lumen://newtab', 'New Tab'); setActiveSidebarId('home'); }
        )}
        {!isCollapsed && (settings.verticalTabs || visibleTabs.length > 4) && (
          <div className="px-1.5 mb-1.5">
            <div className="flex items-center gap-1.5 px-2 h-7 rounded-md bg-[var(--bg-input)] border border-[var(--border-color)]">
              <Search size={11} className="text-[var(--text-muted)] shrink-0" />
              <input
                type="text"
                value={tabSearch}
                onChange={(e) => setTabSearch(e.target.value)}
                placeholder="Search tabs..."
                className="w-full bg-transparent text-[11px] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none"
              />
            </div>
          </div>
        )}
        <div className="space-y-0.5">
          {filteredVisibleTabs.map((tab) => {
            const idx = tabs.findIndex((t) => t.id === tab.id);
            return (
            <div
              key={tab.id}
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
              onContextMenu={(e) => {
                e.preventDefault();
                window.lumen?.window?.showTabContextMenu?.(tab.id);
              }}
              className={`w-full flex items-center px-3 py-2 rounded-lg text-[11px] font-medium transition-colors cursor-default group justify-between ${tab.isSuspended ? 'opacity-65' : ''}`}
              style={activeTabId === tab.id ? getActiveStyle() : { borderLeft: tab.groupId && groupColorMap.get(tab.groupId) ? `2px solid ${groupColorMap.get(tab.groupId)}` : '2px solid transparent' }}
              title={isCollapsed ? tab.title : undefined}
            >
              <div className="flex items-center min-w-0">
                {tab.isSuspended ? (
                  <Moon size={12} className="shrink-0 text-[var(--text-muted)]" />
                ) : tab.favicon ? (
                  <img
                    src={tab.favicon}
                    alt=""
                    className="w-3.5 h-3.5 object-contain shrink-0 rounded-sm"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                ) : (
                  <div
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: activeTabId === tab.id ? settings.accentColor : 'var(--text-muted)' }}
                  />
                )}
                {!isCollapsed && (
                  <span
                    className="ml-3 truncate leading-none"
                    style={activeTabId === tab.id ? { color: settings.accentColor } : { color: 'var(--text-secondary)' }}
                  >
                    {tab.title}
                  </span>
                )}
              </div>
              {!isCollapsed && visibleTabs.length > 1 && (
                <button
                  onClick={(e) => { e.stopPropagation(); closeTab(tab.id); }}
                  className="opacity-0 group-hover:opacity-100 hover:text-red-400 transition-opacity shrink-0 p-0.5"
                >
                  <X size={11} />
                </button>
              )}
            </div>
            );
          })}
        </div>
      </div>

      {/* Downloads Mini Widget — only shows when there are active downloads */}
      {activeDownloads.length > 0 && !isCollapsed && (
        <div
          onClick={() => setActiveSidebarId('downloads')}
          className="mx-2 mb-2 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl p-3 shadow-lg cursor-default hover:bg-[var(--bg-card-hover)] transition-colors shrink-0"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
              <Download size={11} style={{ color: settings.accentColor }} /> Downloads
            </span>
            <span className="text-[9px] text-[var(--text-muted)]">{activeDownloads.length}</span>
          </div>
          {activeDownloads.slice(0, 1).map((dl) => (
            <div key={dl.id}>
              <div className="text-[10px] text-[var(--text-primary)] truncate mb-1.5">{dl.filename}</div>
              <div className="h-1.5 bg-[var(--border-color)] rounded-full overflow-hidden w-full">
                <div className="h-full transition-all duration-300" style={{ width: `${dl.progress}%`, backgroundColor: settings.accentColor }} />
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-[9px] text-[var(--text-muted)]">{dl.progress}%</span>
                <span className="text-[9px] text-[var(--text-muted)]">{dl.speed}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Quick Tools: Session Snapshots & Resource Monitor */}
      <div className="px-2 pb-1.5 pt-1 border-t border-[var(--border-color)]/60 space-y-0.5 shrink-0">
        <button
          onClick={() => setActiveSidebarId(activeSidebarId === 'snapshots' ? null : 'snapshots')}
          title={isCollapsed ? 'Session Snapshots' : undefined}
          className={`w-full flex items-center px-3 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${inactiveItemClass}`}
          style={activeSidebarId === 'snapshots' ? getActiveStyle() : { borderLeft: '2px solid transparent' }}
        >
          <Camera size={13} className="shrink-0" />
          {!isCollapsed && <span className="ml-3 truncate leading-none">Snapshots</span>}
        </button>
        <button
          onClick={() => setActiveSidebarId(activeSidebarId === 'monitor' ? null : 'monitor')}
          title={isCollapsed ? 'Resource Monitor' : undefined}
          className={`w-full flex items-center px-3 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${inactiveItemClass}`}
          style={activeSidebarId === 'monitor' ? getActiveStyle() : { borderLeft: '2px solid transparent' }}
        >
          <Activity size={13} className="shrink-0" />
          {!isCollapsed && <span className="ml-3 truncate leading-none">Resource Monitor</span>}
        </button>
      </div>

      {/* Collapse toggle */}
      <SidebarFooter
        isCollapsed={isCollapsed}
        onToggleCollapse={() => updateSettings({ isSidebarCollapsed: !isCollapsed })}
      />
    </motion.div>
  );
}
