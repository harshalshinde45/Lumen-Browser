import React, { useState, useEffect, useContext, useRef, useCallback } from 'react';
import {
  ArrowLeft, ArrowRight, RotateCw, Plus, X, Lock, Unlock, Search, Star,
  History as HistoryIcon, Bookmark, Settings, SlidersHorizontal,
  Loader2, Square, Volume2, VolumeX, Pin, Terminal
} from 'lucide-react';
import { isInternalUrl, normalizeAddressInput } from '@shared/url';
import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';
import { buildSuggestions } from './OmniboxDropdown';
import WindowControls from './WindowControls';

export default function Toolbar() {
  const {
    activeSidebarId, setActiveSidebarId,
    bookmarks, addBookmark, removeBookmark,
    profiles, activeProfile, changeProfile,
    settings, history,
  } = useContext(BrowserContext);

  const {
    activeTab, activeTabId, tabs,
    openTab, closeTab, selectTab,
    refreshTab, stopLoading,
    navigateActiveTab,
    goBack, goForward,
    canGoBack, canGoForward,
    toggleMuteTab, openDevTools,
  } = useTabs();

  const [inputValue, setInputValue] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [showDropdown, setShowDropdown] = useState(false);
  const inputRef = useRef(null);

  // Sync address bar with active tab URL
  useEffect(() => {
    if (!isFocused) {
      setInputValue(isInternalUrl(activeTab?.url) ? '' : activeTab.url);
    }
  }, [activeTab?.url, activeTabId, isFocused]);

  // Build suggestions while typing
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

  // Listen for native Electron application-level shortcuts (Cmd/Ctrl+L, Cmd/Ctrl+T, etc.)
  useEffect(() => {
    if (!window.lumen?.window?.onShortcut) return;
    return window.lumen.window.onShortcut((action) => {
      if (action === 'focus-address-bar') {
        inputRef.current?.focus();
        inputRef.current?.select();
      } else if (action === 'new-tab') {
        setActiveSidebarId('home');
        setTimeout(() => inputRef.current?.focus(), 40);
      }
    });
  }, [setActiveSidebarId]);

  const handleNewTab = useCallback(() => {
    openTab(settings.homepage || 'lumen://newtab', 'New Tab');
    setActiveSidebarId('home');
  }, [openTab, setActiveSidebarId, settings.homepage]);

  const isHttps = activeTab?.url?.startsWith('https://');
  const isHttp = activeTab?.url?.startsWith('http://');
  const isLumenProtocol = isInternalUrl(activeTab?.url);
  const hasUrl = !isLumenProtocol && Boolean(activeTab?.url);
  const isBookmarked = bookmarks.some((b) => b.url === activeTab?.url);

  const handleBookmarkToggle = () => {
    if (!hasUrl) return;
    const match = bookmarks.find((b) => b.url === activeTab.url);
    if (match) removeBookmark(match.id);
    else addBookmark({ title: activeTab.title || activeTab.url, url: activeTab.url, folder: 'General' });
  };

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
      <div className="h-14 flex items-center w-full justify-between gap-3 px-4 app-drag">
        {/* Left: Scrollable tab strip */}
        <div className="flex items-center gap-1.5 min-w-0 app-no-drag">
          <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar max-w-[340px] py-1">
            {tabs.map((tab) => {
              const isActive = tab.id === activeTabId;
              return (
                <div
                  key={tab.id}
                  onClick={() => handleTabClick(tab)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    window.lumen?.window?.showTabContextMenu?.(tab.id);
                  }}
                  onAuxClick={(e) => {
                    if (e.button === 1) closeTab(tab.id);
                  }}
                  title={tab.title}
                  className={`group flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs cursor-default transition-all shrink-0 border ${
                    isActive
                      ? 'bg-[var(--bg-card)] border-[var(--border-accent)] text-[var(--text-primary)] shadow-sm'
                      : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.isLoading ? (
                    <Loader2 size={11} className="animate-spin shrink-0 text-[var(--accent)]" />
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

        {/* Center: Navigation + Omnibox */}
        <div className="flex items-center gap-1.5 flex-1 max-w-[600px] app-no-drag">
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
              {hasUrl && (
                <button
                  type="button"
                  onClick={handleBookmarkToggle}
                  title={isBookmarked ? 'Remove bookmark' : 'Bookmark this page'}
                  className="ml-2 shrink-0 p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                  style={isBookmarked ? { color: 'var(--accent)' } : {}}
                >
                  <Star size={13} fill={isBookmarked ? 'currentColor' : 'none'} />
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Right: Real Functional Tool Icons + Native Profile Menu + Window Controls */}
        <div className="flex items-center gap-0.5 shrink-0 app-no-drag">
          {toolBtn(<HistoryIcon size={15} />, 'History', 'history', activeSidebarId === 'history')}
          {toolBtn(<Bookmark size={15} />, 'Bookmarks', 'bookmarks', activeSidebarId === 'bookmarks')}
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

          <button
            onClick={handleOpenProfileMenu}
            title={`Profile: ${activeProfile?.name || 'Default'}`}
            className="w-7.5 h-7.5 rounded-full bg-[var(--bg-hover)] hover:bg-[var(--bg-active)] border border-[var(--border-color)] flex items-center justify-center text-xs font-semibold text-[var(--text-primary)] transition-all active:scale-90 p-1"
          >
            {activeProfile?.avatar || '👤'}
          </button>

          <WindowControls />
        </div>
      </div>

      {/* Inline Omnibox Suggestions Drawer (flows cleanly above WebContentsView so it is NEVER occluded) */}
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
