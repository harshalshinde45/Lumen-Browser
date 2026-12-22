import React, { useState, useEffect, useContext, useRef, useCallback } from 'react';
import {
  ArrowLeft, ArrowRight, RotateCw, Plus, X, Lock, Unlock, Search, Star,
  History as HistoryIcon, Bookmark, Settings, SlidersHorizontal,
  Loader2, Square, Volume2, VolumeX, Pin, Terminal, Moon, Download, ChevronUp, ChevronDown, Shield, Puzzle,
  Columns2, EyeOff, Eye, BookOpen, Command, ArrowLeftRight
} from 'lucide-react';
import { isInternalUrl, normalizeAddressInput } from '@shared/url';
import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';
import { buildSuggestions } from './OmniboxDropdown';
import WindowControls from './WindowControls';

export default function Toolbar({
  isFocusMode = false,
  onToggleFocusMode,
  onToggleSplitView,
  onToggleReaderMode,
  isReaderOpen = false,
  onOpenCommandPalette,
}) {
  const {
    activeSidebarId, setActiveSidebarId,
    bookmarks, addBookmark, removeBookmark,
    profiles, activeProfile, isPrivate, changeProfile,
    settings, history, downloads, privacyStats,
  } = useContext(BrowserContext);

  const {
    activeTab, activeTabId, tabs, workspaceTabs, groups,
    splitTabId, splitRatio, setSplitView, setSplitRatio, swapSplitView,
    openTab, closeTab, selectTab,
    refreshTab, stopLoading,
    navigateActiveTab,
    goBack, goForward,
    canGoBack, canGoForward,
    toggleMuteTab, openDevTools,
    reorderTabs, updateGroup,
  } = useTabs();

  const visibleTabs = workspaceTabs && workspaceTabs.length > 0 ? workspaceTabs : tabs;
  const splitTab = splitTabId ? tabs.find((t) => t.id === splitTabId) : null;
  const isMac = typeof navigator !== 'undefined' && /Mac/i.test(navigator.platform);
  const showHorizontalTabs = !isFocusMode && !settings.verticalTabs;

  const [inputValue, setInputValue] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [showDropdown, setShowDropdown] = useState(false);
  const [dragIndex, setDragIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const [showFindBar, setShowFindBar] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [findMatches, setFindMatches] = useState({ active: 0, total: 0 });
  const inputRef = useRef(null);
  const findInputRef = useRef(null);

  const activeDownloadsCount = (downloads || []).filter((d) => d.status === 'active').length;
  const zoomPercent = Math.round((activeTab?.zoomFactor ?? 1) * 100);

  useEffect(() => {
    if (!isFocused) {
      setInputValue(isInternalUrl(activeTab?.url) ? '' : activeTab.url);
    }
  }, [activeTab?.url, activeTabId, isFocused]);

  useEffect(() => {
    if (isFocused && inputValue.trim()) {
      setSuggestions(buildSuggestions(inputValue, history, bookmarks));
      setShowDropdown(true);
      setActiveIndex(-1);
    } else {
      setSuggestions([]);
      setShowDropdown(false);
    }
  }, [inputValue, isFocused, history, bookmarks]);

  const isHttps = activeTab?.url?.startsWith('https://');
  const isHttp = activeTab?.url?.startsWith('http://');
  const isLumenProtocol = isInternalUrl(activeTab?.url);
  const hasUrl = !isLumenProtocol && Boolean(activeTab?.url);
  const isBookmarked = bookmarks.some((b) => b.url === activeTab?.url);

  const handleBookmarkToggle = useCallback(() => {
    if (!hasUrl || !activeTab) return;
    const match = bookmarks.find((b) => b.url === activeTab.url);
    if (match) removeBookmark(match.id);
    else addBookmark({ title: activeTab.title || activeTab.url, url: activeTab.url, folder: 'General' });
  }, [hasUrl, activeTab, bookmarks, removeBookmark, addBookmark]);

  // Subscribe to Chromium Find-in-Page results
  useEffect(() => {
    if (!window.lumen?.tabs?.onFindResult) return;
    return window.lumen.tabs.onFindResult((res) => {
      setFindMatches({ active: res.activeMatchOrdinal || 0, total: res.matches || 0 });
    });
  }, []);

  const closeFindBar = useCallback(() => {
    setShowFindBar(false);
    setFindQuery('');
    setFindMatches({ active: 0, total: 0 });
    window.lumen?.tabs?.stopFindInPage?.();
  }, []);

  // Listen for native Electron application-level shortcuts
  useEffect(() => {
    if (!window.lumen?.window?.onShortcut) return;
    return window.lumen.window.onShortcut((action) => {
      if (action === 'focus-address-bar') {
        inputRef.current?.focus();
        inputRef.current?.select();
      } else if (action === 'new-tab') {
        setActiveSidebarId('home');
        setTimeout(() => inputRef.current?.focus(), 40);
      } else if (action === 'bookmark-active') {
        handleBookmarkToggle();
      } else if (action === 'find-in-page') {
        setShowFindBar(true);
        setTimeout(() => {
          findInputRef.current?.focus();
          findInputRef.current?.select();
        }, 30);
      } else if (action === 'open-downloads') {
        setActiveSidebarId('downloads');
      }
    });
  }, [setActiveSidebarId, handleBookmarkToggle]);

  const handleNewTab = useCallback(() => {
    openTab(settings.homepage || 'lumen://newtab', 'New Tab');
    setActiveSidebarId('home');
  }, [openTab, setActiveSidebarId, settings.homepage]);

  const navigate = useCallback(
    (rawValue) => {
      const val = rawValue.trim();
      if (!val) return;
      const normalized = normalizeAddressInput(val, settings.searchEngine);
      if (!normalized) return;

      navigateActiveTab(val, { searchEngine: settings.searchEngine });
      if (!isInternalUrl(normalized.url)) {
        setActiveSidebarId(null);
      } else {
        setActiveSidebarId('home');
      }
      inputRef.current?.blur();
    },
    [navigateActiveTab, settings.searchEngine, setActiveSidebarId]
  );

  const handleSelect = useCallback(
    (value) => {
      if (!value) return;
      const actual = value.startsWith('__search__') ? value.slice(10) : value;
      setShowDropdown(false);
      setSuggestions([]);
      setInputValue(actual);
      navigate(actual);
    },
    [navigate]
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    const val =
      activeIndex >= 0 && suggestions[activeIndex]
        ? suggestions[activeIndex].value
        : inputValue;
    handleSelect(val);
  };

  const handleFocus = () => {
    setIsFocused(true);
    setTimeout(() => inputRef.current?.select(), 30);
  };

  const handleBlur = () => {
    setIsFocused(false);
    setShowDropdown(false);
    setActiveIndex(-1);
    setInputValue(isInternalUrl(activeTab?.url) ? '' : activeTab?.url || '');
  };

  const handleKeyDown = (e) => {
    if (!showDropdown || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === 'Escape') {
      setShowDropdown(false);
      setActiveIndex(-1);
      inputRef.current?.blur();
    }
  };

  const handleOpenProfileMenu = async () => {
    if (window.lumen?.window?.showProfileMenu) {
      const selectedId = await window.lumen.window.showProfileMenu(
        profiles.map((p) => ({
          id: p.id,
          name: p.name,
          avatar: p.avatar || '',
          isActive: Boolean(p.isActive),
        }))
      );
      if (selectedId) changeProfile(selectedId);
    }
  };

  const handleTabClick = (tab) => {
    selectTab(tab.id);
    if (!isInternalUrl(tab.url)) {
      setActiveSidebarId(null);
    }
  };

  const handleTogglePanel = (viewId) => {
    if (activeSidebarId === viewId) {
      setActiveSidebarId(isInternalUrl(activeTab?.url) ? 'home' : null);
    } else {
      setActiveSidebarId(viewId);
    }
  };

  const groupMap = new Map((groups || []).map((g) => [g.id, g]));
  const renderedGroups = new Set();

  const navBtn = (disabled, onClick, icon, title) => (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`p-1.5 rounded-md transition-all duration-150 active:scale-90 app-no-drag ${
        disabled
          ? 'opacity-30 cursor-default text-[var(--text-muted)]'
          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
      }`}
    >
      {icon}
    </button>
  );

  const toolBtn = (icon, label, viewId, isActive) => (
    <button
      onClick={() => handleTogglePanel(viewId)}
      title={label}
      className={`relative p-2 rounded-lg transition-all duration-150 active:scale-90 app-no-drag ${
        isActive
          ? 'text-[var(--accent)] bg-[var(--bg-active)] font-semibold'
          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
      }`}
    >
      {icon}
    </button>
  );

  return (
    <div className="flex flex-col shrink-0 border-b border-[var(--border-color)] bg-[var(--bg-surface)]">
      {/* Main Toolbar Row */}
      <div className={`${isFocusMode ? 'h-11' : 'h-14'} flex items-center w-full justify-between gap-3 px-4 app-drag ${isFocusMode && isMac ? 'pl-20' : ''}`}>
        {/* Left: Scrollable tab strip (hidden in Vertical Tabs & Focus Mode) */}
        {showHorizontalTabs && (
        <div className="flex items-center gap-1.5 min-w-0 app-no-drag">
          <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar max-w-[380px] py-1">
            {visibleTabs.map((tab) => {
              const idx = tabs.findIndex((t) => t.id === tab.id);
              const isActive = tab.id === activeTabId;
              const group = tab.groupId ? groupMap.get(tab.groupId) : null;
              const showGroupPill = group && !renderedGroups.has(group.id);
              if (showGroupPill) renderedGroups.add(group.id);

              // Hide non-active tabs when their group is collapsed
              const hiddenByGroup = Boolean(group?.collapsed && !isActive);

              return (
                <React.Fragment key={tab.id}>
                  {showGroupPill && (
                    <button
                      onClick={() => updateGroup(group.id, { collapsed: !group.collapsed })}
                      title={`${group.name} (${group.collapsed ? 'Click to expand' : 'Click to collapse'})`}
                      className="flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold shrink-0 transition-opacity hover:opacity-90"
                      style={{
                        backgroundColor: `${group.color}22`,
                        color: group.color,
                        border: `1px solid ${group.color}55`,
                      }}
                    >
                      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: group.color }} />
                      <span className="max-w-[70px] truncate">{group.name}</span>
                    </button>
                  )}

                  {!hiddenByGroup && (
                    <div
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
                      onContextMenu={(e) => {
                        e.preventDefault();
                        window.lumen?.window?.showTabContextMenu?.(tab.id);
                      }}
                      onAuxClick={(e) => {
                        if (e.button === 1) closeTab(tab.id);
                      }}
                      title={tab.isSuspended ? `${tab.title} (Suspended to save memory)` : tab.title}
                      className={`group flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs cursor-default transition-all shrink-0 border ${
                        isActive
                          ? 'bg-[var(--bg-card)] border-[var(--border-accent)] text-[var(--text-primary)] shadow-sm'
                          : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                      } ${tab.isSuspended ? 'opacity-65' : ''} ${
                        dragOverIndex === idx && dragIndex !== idx ? 'ring-1 ring-[var(--accent)]' : ''
                      }`}
                      style={group ? { borderBottomColor: group.color, borderBottomWidth: 2 } : undefined}
                    >
                      {tab.isLoading ? (
                        <Loader2 size={11} className="animate-spin shrink-0 text-[var(--accent)]" />
                      ) : tab.isSuspended ? (
                        <Moon size={11} className="shrink-0 text-[var(--text-muted)]" />
                      ) : tab.favicon ? (
                        <img
                          src={tab.favicon}
                          alt=""
                          className="w-3.5 h-3.5 object-contain shrink-0 rounded-sm"
                          onError={(e) => { e.target.style.display = 'none'; }}
                        />
                      ) : (
                        <div className="w-2 h-2 rounded-full shrink-0 bg-[var(--accent)]" />
                      )}

                      {tab.isPinned && <Pin size={10} className="shrink-0 text-[var(--accent)]" />}
                      {!tab.isPinned && (
                        <span className="truncate max-w-[110px] font-medium">{tab.title}</span>
                      )}

                      {(tab.isAudible || tab.isMuted) && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleMuteTab(tab.id);
                          }}
                          title={tab.isMuted ? 'Unmute tab' : 'Mute tab'}
                          className="p-0.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] shrink-0"
                        >
                          {tab.isMuted ? <VolumeX size={11} /> : <Volume2 size={11} className="text-[var(--accent)]" />}
                        </button>
                      )}

                      {!tab.isPinned && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            closeTab(tab.id);
                          }}
                          className="p-0.5 rounded text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                        >
                          <X size={11} />
                        </button>
                      )}
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>

          <button
            onClick={handleNewTab}
            title="New Tab (Cmd/Ctrl+T)"
            className="p-1.5 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-all active:scale-90 shrink-0"
          >
            <Plus size={15} />
          </button>
        </div>
        )}

        {/* Center: Navigation + Omnibox */}
        <div className={`flex items-center gap-1.5 flex-1 ${isFocusMode || settings.verticalTabs ? 'max-w-[760px] mx-auto' : 'max-w-[600px]'} app-no-drag`}>
          {navBtn(!canGoBack, () => goBack(activeTabId), <ArrowLeft size={15} />, 'Back')}
          {navBtn(!canGoForward, () => goForward(activeTabId), <ArrowRight size={15} />, 'Forward')}
          {activeTab?.isLoading
            ? navBtn(false, () => stopLoading(activeTabId), <Square size={14} />, 'Stop Loading')
            : navBtn(isLumenProtocol, () => refreshTab(activeTabId), <RotateCw size={15} />, 'Reload')}

          <form onSubmit={handleSubmit} className="flex-1 relative">
            <div
              className={`flex items-center w-full h-9 rounded-full px-3.5 transition-all duration-200 border ${
                isFocused
                  ? 'bg-[var(--bg-input-focus)] border-[var(--border-accent)] shadow-md'
                  : 'bg-[var(--bg-input)] border-[var(--border-color)] hover:border-[var(--border-hover)]'
              }`}
            >
              <span className="mr-2 shrink-0 text-[var(--text-muted)]" title={isHttps ? 'Secure HTTPS connection' : isHttp ? 'Not Secure (HTTP)' : 'Search'}>
                {isLumenProtocol ? (
                  <Search size={13} />
                ) : isHttps ? (
                  <Lock size={12} className="text-emerald-500" />
                ) : (
                  <Unlock size={12} className="text-amber-400" />
                )}
              </span>
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onFocus={handleFocus}
                onBlur={handleBlur}
                onKeyDown={handleKeyDown}
                placeholder={`Search or enter address — ${settings.searchEngineName || 'Google'}`}
                className="w-full bg-transparent text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none"
                spellCheck={false}
                autoComplete="off"
              />
              {zoomPercent !== 100 && hasUrl && (
                <button
                  type="button"
                  onClick={() => window.lumen?.tabs?.setZoom?.(1, activeTabId)}
                  title="Click to reset zoom to 100%"
                  className="ml-1.5 px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-[10px] font-mono text-[var(--accent)] shrink-0"
                >
                  {zoomPercent}%
                </button>
              )}
              {hasUrl && onToggleReaderMode && (
                <button
                  type="button"
                  onClick={onToggleReaderMode}
                  title="Smart Reader Mode (Cmd/Ctrl+Shift+R)"
                  className={`ml-1.5 shrink-0 p-1 rounded transition-colors ${
                    isReaderOpen
                      ? 'text-[var(--accent)] bg-[var(--bg-active)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <BookOpen size={13} />
                </button>
              )}
              {hasUrl && (
                <button
                  type="button"
                  onClick={handleBookmarkToggle}
                  title={isBookmarked ? 'Remove bookmark' : 'Bookmark this page (Cmd/Ctrl+D)'}
                  className="ml-1.5 shrink-0 p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                  style={isBookmarked ? { color: 'var(--accent)' } : {}}
                >
                  <Star size={13} fill={isBookmarked ? 'currentColor' : 'none'} />
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Right: Tool Icons + Native Profile Menu + Window Controls */}
        <div className="flex items-center gap-0.5 shrink-0 app-no-drag">
          {isFocusMode ? (
            <>
              <button
                onClick={onToggleFocusMode}
                title="Exit Focus Mode (Cmd/Ctrl+Shift+F)"
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[var(--bg-active)] text-[var(--accent)] border border-[var(--border-accent)] flex items-center gap-1.5 hover:opacity-90 transition-opacity"
              >
                <Eye size={12} /> Exit Focus
              </button>
              <WindowControls />
            </>
          ) : (
            <>
              {onOpenCommandPalette && (
                <button
                  onClick={onOpenCommandPalette}
                  title="Quick Commands & Unified Search (Cmd/Ctrl+K)"
                  className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-all active:scale-90"
                >
                  <Command size={14} />
                </button>
              )}
              {onToggleSplitView && (
                <button
                  onClick={onToggleSplitView}
                  title={splitTab ? 'Close Split View (Cmd/Ctrl+Shift+S)' : 'Split View — side by side (Cmd/Ctrl+Shift+S)'}
                  className={`p-2 rounded-lg transition-all active:scale-90 ${
                    splitTab
                      ? 'text-[var(--accent)] bg-[var(--bg-active)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <Columns2 size={15} />
                </button>
              )}
              {onToggleFocusMode && (
                <button
                  onClick={onToggleFocusMode}
                  title="Focus Mode (Cmd/Ctrl+Shift+F)"
                  className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-all active:scale-90"
                >
                  <EyeOff size={14} />
                </button>
              )}
              <button
                onClick={() => handleTogglePanel('privacy')}
                title={`Privacy Shield (${privacyStats?.totalBlocked || 0} blocked)`}
                className={`relative p-2 rounded-lg transition-all duration-150 active:scale-90 app-no-drag ${
                  activeSidebarId === 'privacy'
                    ? 'text-[var(--accent)] bg-[var(--bg-active)] font-semibold'
                    : privacyStats?.enabled
                    ? 'text-emerald-400 hover:bg-[var(--bg-hover)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                <Shield size={15} />
                {(privacyStats?.totalBlocked || 0) > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[14px] h-[14px] px-0.5 rounded-full bg-emerald-500 text-[8px] font-bold text-black flex items-center justify-center">
                    {privacyStats.totalBlocked > 99 ? '99+' : privacyStats.totalBlocked}
                  </span>
                )}
              </button>
              {toolBtn(<HistoryIcon size={15} />, 'History', 'history', activeSidebarId === 'history')}
              {toolBtn(<Bookmark size={15} />, 'Bookmarks', 'bookmarks', activeSidebarId === 'bookmarks')}
              {toolBtn(<Puzzle size={15} />, 'Extensions', 'extensions', activeSidebarId === 'extensions')}
              <button
                onClick={() => handleTogglePanel('downloads')}
                title="Downloads"
                className={`relative p-2 rounded-lg transition-all duration-150 active:scale-90 app-no-drag ${
                  activeSidebarId === 'downloads'
                    ? 'text-[var(--accent)] bg-[var(--bg-active)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                <Download size={15} />
                {activeDownloadsCount > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[var(--accent)]" />
                )}
              </button>
              {toolBtn(<SlidersHorizontal size={15} />, 'Customize', 'customize', activeSidebarId === 'customize')}
              {toolBtn(<Settings size={15} />, 'Settings', 'settings', activeSidebarId === 'settings')}
              <button
                onClick={() => openDevTools(activeTabId)}
                title="Toggle Developer Tools"
                className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-all active:scale-90"
              >
                <Terminal size={14} />
              </button>

              <div className="w-px h-4 bg-[var(--border-color)] mx-1.5" />

              {isPrivate ? (
                <span
                  title="Private Window — No browsing history, cookies, or site data are saved"
                  className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-violet-500/20 text-violet-300 border border-violet-500/40 select-none"
                >
                  🕶️ Private
                </span>
              ) : (
                <button
                  onClick={handleOpenProfileMenu}
                  title={`Profile: ${activeProfile?.name || 'Personal'} (Click to switch or open Private Window)`}
                  className="w-7.5 h-7.5 rounded-full bg-[var(--bg-hover)] hover:bg-[var(--bg-active)] border border-[var(--border-color)] flex items-center justify-center text-xs font-semibold text-[var(--text-primary)] transition-all active:scale-90 p-1"
                >
                  {activeProfile?.avatar || '👤'}
                </button>
              )}

              <WindowControls />
            </>
          )}
        </div>
      </div>

      {/* Inline Split View Control Strip (flows above WebContentsView so it is NEVER occluded) */}
      {splitTab && !isFocusMode && (
        <div className="px-4 py-1 bg-[var(--bg-card)] border-t border-[var(--border-color)] flex items-center justify-between gap-3 text-[11px] app-no-drag">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Columns2 size={12} style={{ color: 'var(--accent)' }} className="shrink-0" />
            <span className="font-semibold text-[var(--text-primary)] truncate">
              Left: {activeTab?.title}
            </span>
            <span className="text-[var(--text-muted)]">|</span>
            <span className="text-[var(--text-secondary)] truncate">
              Right: {splitTab.title}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {[
              { label: '40/60', value: 0.4 },
              { label: '50/50', value: 0.5 },
              { label: '60/40', value: 0.6 },
            ].map((opt) => (
              <button
                key={opt.label}
                onClick={() => void setSplitRatio(opt.value)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition-colors ${
                  Math.abs((splitRatio || 0.5) - opt.value) < 0.05
                    ? 'bg-[var(--bg-active)] text-[var(--accent)] font-bold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
            <button
              onClick={() => void swapSplitView()}
              title="Swap left and right panes"
              className="px-2 py-0.5 rounded text-[10px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] flex items-center gap-1"
            >
              <ArrowLeftRight size={10} /> Swap
            </button>
            <button
              onClick={() => void setSplitView(null)}
              title="Close Split View"
              className="p-0.5 rounded text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10"
            >
              <X size={12} />
            </button>
          </div>
        </div>
      )}

      {/* Inline Find-in-Page Bar (flows above WebContentsView so it is NEVER occluded) */}
      {showFindBar && (
        <div className="px-4 py-1.5 bg-[var(--bg-surface)] border-t border-[var(--border-color)] flex items-center justify-end gap-2 app-no-drag">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)] focus-within:border-[var(--accent)]">
            <Search size={12} className="text-[var(--text-muted)]" />
            <input
              ref={findInputRef}
              type="text"
              value={findQuery}
              placeholder="Find in page..."
              onChange={(e) => {
                const q = e.target.value;
                setFindQuery(q);
                if (q) window.lumen?.tabs?.findInPage?.(q, { forward: true, findNext: false });
                else {
                  setFindMatches({ active: 0, total: 0 });
                  window.lumen?.tabs?.stopFindInPage?.();
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') closeFindBar();
                if (e.key === 'Enter' && findQuery) {
                  window.lumen?.tabs?.findInPage?.(findQuery, { forward: !e.shiftKey, findNext: true });
                }
              }}
              className="w-48 bg-transparent text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none"
            />
            {findQuery && (
              <span className="text-[10px] font-mono text-[var(--text-muted)] px-1">
                {findMatches.total > 0 ? `${findMatches.active}/${findMatches.total}` : '0/0'}
              </span>
            )}
          </div>
          <button
            onClick={() => findQuery && window.lumen?.tabs?.findInPage?.(findQuery, { forward: false, findNext: true })}
            title="Previous match"
            className="p-1 rounded text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <ChevronUp size={14} />
          </button>
          <button
            onClick={() => findQuery && window.lumen?.tabs?.findInPage?.(findQuery, { forward: true, findNext: true })}
            title="Next match"
            className="p-1 rounded text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <ChevronDown size={14} />
          </button>
          <button
            onClick={closeFindBar}
            title="Close Find bar"
            className="p-1 rounded text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* Inline Omnibox Suggestions Drawer */}
      {showDropdown && suggestions.length > 0 && (
        <div
          className="px-4 pb-2.5 pt-1 bg-[var(--bg-surface)] border-t border-[var(--border-color)] flex justify-center app-no-drag"
          onMouseDown={(e) => e.preventDefault()}
        >
          <div className="w-full max-w-[600px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-popover)] overflow-hidden shadow-sm">
            {suggestions.slice(0, 5).map((s, i) => (
              <button
                key={`${s.type}-${s.value}-${i}`}
                onMouseDown={() => handleSelect(s.value)}
                onMouseEnter={() => setActiveIndex(i)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2 text-left transition-colors ${
                  i === activeIndex ? 'bg-[var(--bg-hover)]' : 'hover:bg-[var(--bg-hover)]'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[12px] font-medium text-[var(--text-primary)] truncate">{s.label}</div>
                  {s.sublabel && s.sublabel !== s.label && (
                    <div className="text-[10px] text-[var(--text-muted)] truncate">{s.sublabel}</div>
                  )}
                </div>
                <span className="text-[9px] uppercase tracking-wider text-[var(--text-muted)] shrink-0">
                  {s.type}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
