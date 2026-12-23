import React, { useState, useContext } from 'react';
import { Plus, X, Volume2, VolumeX, Pin, Search } from 'lucide-react';
import { isInternalUrl } from '@shared/url';
import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';
import TabFavicon from '../ui/TabFavicon';
import WindowControls from './WindowControls';

/**
 * Dedicated Horizontal Tab Bar (38px height).
 * Contains ONLY tab-related controls: tabs, groups, pinned tabs, new tab, tab search, and OS window controls.
 */
export default function TabBar({ onOpenCommandPalette }) {
  const { settings, setActiveSidebarId } = useContext(BrowserContext);
  const {
    tabs,
    workspaceTabs,
    groups,
    activeTabId,
    splitTabId,
    openTab,
    closeTab,
    selectTab,
    toggleMuteTab,
    reorderTabs,
    updateGroup,
  } = useTabs();

  const [dragIndex, setDragIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);

  const visibleTabs = workspaceTabs && workspaceTabs.length > 0 ? workspaceTabs : tabs;
  const groupMap = new Map((groups || []).map((g) => [g.id, g]));
  const renderedGroups = new Set();

  const handleNewTab = () => {
    openTab(settings.homepage || 'lumen://newtab', 'New Tab');
    setActiveSidebarId('home');
  };

  const handleTabClick = (tab) => {
    selectTab(tab.id);
    setActiveSidebarId(isInternalUrl(tab.url) ? 'home' : null);
  };

  return (
    <div
      role="tablist"
      aria-label="Open browser tabs"
      className="h-[38px] px-2.5 flex items-center justify-between gap-1.5 aurora-chrome border-b border-[var(--border-color)] shrink-0 app-drag select-none"
    >
      {/* Scrollable, gracefully shrinking tab strip (no ugly visible horizontal scrollbar) */}
      <div className="flex items-center gap-1 min-w-0 flex-1 overflow-x-auto no-scrollbar app-no-drag py-1">
        {visibleTabs.map((tab) => {
          const idx = tabs.findIndex((t) => t.id === tab.id);
          const isActive = tab.id === activeTabId;
          const isSplit = tab.id === splitTabId;
          const group = tab.groupId ? groupMap.get(tab.groupId) : null;
          const showGroupPill = group && !renderedGroups.has(group.id);
          if (showGroupPill) renderedGroups.add(group.id);
          const hiddenByGroup = Boolean(group?.collapsed && !isActive);

          return (
            <React.Fragment key={tab.id}>
              {showGroupPill && (
                <button
                  type="button"
                  onClick={() => updateGroup(group.id, { collapsed: !group.collapsed })}
                  aria-expanded={!group.collapsed}
                  aria-label={`Tab group ${group.name}`}
                  title={`${group.name} (${group.collapsed ? 'Click to expand' : 'Click to collapse'})`}
                  className="flex items-center gap-1.5 h-6 px-2 rounded-[var(--radius-sm)] text-[11px] font-medium shrink-0 transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: `${group.color}20`,
                    color: group.color,
                    border: `1px solid ${group.color}50`,
                  }}
                >
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: group.color }} />
                  <span className="max-w-[80px] truncate">{group.name}</span>
                </button>
              )}

              {!hiddenByGroup && (
                <div
                  role="tab"
                  tabIndex={isActive ? 0 : -1}
                  aria-selected={isActive}
                  aria-label={tab.title}
                  draggable
                  onDragStart={(e) => {
                    setDragIndex(idx);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverIndex !== idx) setDragOverIndex(idx);
                  }}
                  onDragLeave={() => {
                    if (dragOverIndex === idx) setDragOverIndex(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragIndex !== null && dragIndex !== idx) {
                      reorderTabs(dragIndex, idx);
                    }
                    setDragIndex(null);
                    setDragOverIndex(null);
                  }}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setDragOverIndex(null);
                  }}
                  onClick={() => handleTabClick(tab)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleTabClick(tab);
                    }
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    window.lumen?.window?.showTabContextMenu?.(tab.id);
                  }}
                  onAuxClick={(e) => {
                    if (e.button === 1) closeTab(tab.id);
                  }}
                  title={tab.isSuspended ? `${tab.title} (Suspended to save memory)` : tab.title}
                  className={`group relative flex items-center gap-2 h-[30px] rounded-[var(--radius-sm)] text-xs transition-all duration-150 border ${
                    tab.isPinned
                      ? 'px-2 shrink-0'
                      : 'px-2.5 flex-1 min-w-[72px] max-w-[210px]'
                  } ${
                    isActive
                      ? 'bg-[var(--glass-bg-elevated)] border-[var(--border-hover)] text-[var(--text-primary)] shadow-[var(--shadow-sm)] font-medium'
                      : isSplit
                      ? 'bg-[var(--bg-hover)] border-[var(--border-accent)] text-[var(--text-primary)]'
                      : 'bg-transparent border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  } ${tab.isSuspended ? 'opacity-65' : ''} ${
                    dragOverIndex === idx && dragIndex !== idx ? 'ring-1 ring-[var(--accent)]' : ''
                  }`}
                  style={group ? { borderBottomColor: group.color, borderBottomWidth: 2 } : undefined}
                >
                  {/* Active Aurora gradient indicator */}
                  {isActive && !group && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-2.5 right-2.5 h-[2px] rounded-full aurora-accent-line"
                    />
                  )}

                  <TabFavicon
                    src={tab.favicon}
                    url={tab.url}
                    isLoading={tab.isLoading}
                    isSuspended={tab.isSuspended}
                    isActive={isActive}
                    size={13}
                  />

                  {tab.isPinned ? (
                    <Pin size={10} aria-hidden="true" className="shrink-0 text-[var(--accent)]" />
                  ) : (
                    <span className="truncate flex-1 text-left">{tab.title}</span>
                  )}

                  {(tab.isAudible || tab.isMuted) && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleMuteTab(tab.id);
                      }}
                      aria-label={tab.isMuted ? `Unmute ${tab.title}` : `Mute ${tab.title}`}
                      title={tab.isMuted ? 'Unmute tab' : 'Mute tab'}
                      className="p-0.5 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0"
                    >
                      {tab.isMuted ? (
                        <VolumeX size={12} />
                      ) : (
                        <Volume2 size={12} className="text-[var(--accent)]" />
                      )}
                    </button>
                  )}

                  {!tab.isPinned && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        closeTab(tab.id);
                      }}
                      aria-label={`Close ${tab.title}`}
                      title="Close Tab"
                      className={`p-0.5 rounded text-[var(--text-muted)] hover:bg-[var(--bg-active)] hover:text-[var(--text-primary)] transition-opacity shrink-0 ${
                        isActive ? 'opacity-75 hover:opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              )}
            </React.Fragment>
          );
        })}

        <button
          type="button"
          onClick={handleNewTab}
          aria-label="New Tab"
          title="New Tab (Cmd/Ctrl+T)"
          className="h-7 w-7 flex items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors shrink-0"
        >
          <Plus size={15} />
        </button>
      </div>

      {/* Right utility: Tab Search + Native Window Controls (Windows/Linux) */}
      <div className="flex items-center gap-1 shrink-0 app-no-drag">
        {onOpenCommandPalette && (
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Search Open Tabs"
            title="Search Open Tabs (Cmd/Ctrl+K)"
            className="h-7 px-2 flex items-center gap-1.5 rounded-[var(--radius-sm)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
          >
            <Search size={12} />
            <span className="hidden md:inline">Tabs</span>
          </button>
        )}
        <WindowControls />
      </div>
    </div>
  );
}
