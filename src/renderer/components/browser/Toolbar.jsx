import React, { useState, useEffect, useContext, useRef, useCallback } from 'react';
import {
  ArrowLeft, ArrowRight, RotateCw, X, Lock, Unlock, Search, Star,
  SlidersHorizontal, Square, Download, ChevronUp, ChevronDown, Shield, Puzzle,
  Columns2, EyeOff, Eye, BookOpen, Command, ArrowLeftRight, MoreHorizontal, PanelLeft, PanelRight
} from 'lucide-react';
import { isInternalUrl, normalizeAddressInput, resolveInternalPanelId } from '@shared/url';
import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';
import { buildSuggestions } from './OmniboxDropdown';
import TabBar from './TabBar';
import WindowControls from './WindowControls';

export default function Toolbar({
  isFocusMode = false,
  onToggleFocusMode,
  onToggleSplitView,
  onToggleReaderMode,
  isReaderOpen = false,
  onOpenCommandPalette,
  onOpenSiteInfo,
  isRightPanelOpen = false,
  onToggleRightPanel,
  platform = 'darwin',
}) {
  const {
    activeSidebarId, setActiveSidebarId,
    bookmarks, addBookmark, removeBookmark,
    profiles, activeProfile, isPrivate, changeProfile,
    settings, updateSettings, history, downloads, privacyStats,
  } = useContext(BrowserContext);

  const {
    activeTab, activeTabId, tabs,
    splitTabId, splitRatio, setSplitView, setSplitRatio, swapSplitView,
    refreshTab, stopLoading,
    navigateActiveTab,
    goBack, goForward,
    canGoBack, canGoForward,
  } = useTabs();

  const splitTab = splitTabId ? tabs.find((t) => t.id === splitTabId) : null;
  const isMac = platform === 'darwin';
  const showHorizontalTabBar = !isFocusMode && !settings.verticalTabs;

  const [inputValue, setInputValue] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showFindBar, setShowFindBar] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [findMatches, setFindMatches] = useState({ active: 0, total: 0 });
  const inputRef = useRef(null);
  const findInputRef = useRef(null);
  const selectTimerRef = useRef(null);

  const activeDownloadsCount = (downloads || []).filter((d) => d.status === 'active').length;
  const zoomPercent = Math.round((activeTab?.zoomFactor ?? 1) * 100);

  const activePanelUrl =
    activeSidebarId && activeSidebarId !== 'home' && activeSidebarId !== 'customize'
      ? `lumen://${activeSidebarId === 'monitor' ? 'resources' : activeSidebarId}`
      : null;

  useEffect(() => {
    if (!isFocused) {
      if (activePanelUrl) {
        setInputValue(activePanelUrl);
      } else {
        setInputValue(isInternalUrl(activeTab?.url) ? '' : activeTab.url);
      }
    }
  }, [activeTab?.url, activeTabId, activePanelUrl, isFocused]);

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
      }
    });
  }, [setActiveSidebarId, handleBookmarkToggle]);

  const navigate = useCallback(
    (rawValue) => {
      const val = rawValue.trim();
      if (!val) return;
      const normalized = normalizeAddressInput(val, settings.searchEngine);
      if (!normalized) return;

      const panelId = resolveInternalPanelId(normalized.url);
      if (panelId && panelId !== 'home') {
        setActiveSidebarId(panelId);
        inputRef.current?.blur();
        return;
      }

      navigateActiveTab(val, { searchEngine: settings.searchEngine });
      setActiveSidebarId(isInternalUrl(normalized.url) ? 'home' : null);
      inputRef.current?.blur();
    },
    [navigateActiveTab, settings.searchEngine, setActiveSidebarId]
  );

  const handleSelect = useCallback(
    (value) => {
      if (!value) return;
      if (selectTimerRef.current) {
        clearTimeout(selectTimerRef.current);
        selectTimerRef.current = null;
      }
      const actual = value.startsWith('__search__') ? value.slice(10) : value;
      setIsFocused(false);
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
    if (selectTimerRef.current) clearTimeout(selectTimerRef.current);
    selectTimerRef.current = setTimeout(() => {
      selectTimerRef.current = null;
      if (document.activeElement === inputRef.current) {
        inputRef.current?.select();
      }
    }, 25);
  };

  const handleBlur = () => {
    if (selectTimerRef.current) {
      clearTimeout(selectTimerRef.current);
      selectTimerRef.current = null;
    }
    setIsFocused(false);
    setShowDropdown(false);
    setActiveIndex(-1);
    setInputValue(activePanelUrl || (isInternalUrl(activeTab?.url) ? '' : activeTab?.url || ''));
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

  const handleOpenBrowserMenu = () => {
    void window.lumen?.window?.showBrowserMenu?.();
  };

  const handleTogglePanel = (viewId) => {
    if (activeSidebarId === viewId) {
      setActiveSidebarId(isInternalUrl(activeTab?.url) ? 'home' : null);
    } else {
      setActiveSidebarId(viewId);
    }
  };

  const navBtn = (disabled, onClick, icon, label) => (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`h-8 w-8 flex items-center justify-center rounded-[var(--radius-sm)] transition-colors shrink-0 app-no-drag ${
        disabled
          ? 'opacity-30 cursor-default text-[var(--text-muted)]'
          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
      }`}
    >
      {icon}
    </button>
  );

  return (
    <header className="relative flex flex-col shrink-0 aurora-chrome border-b border-[var(--border-color)]">
      {/* Layer A: Dedicated Horizontal Tab Bar (hidden in Vertical Tabs & Focus Mode) */}
      {showHorizontalTabBar && <TabBar onOpenCommandPalette={onOpenCommandPalette} />}

      {/* Layer B: Dedicated Navigation Toolbar (44px) — Address bar is always prominent */}
      <nav
        aria-label="Browser navigation"
        className={`h-[44px] flex items-center justify-between gap-1.5 lg:gap-2 px-2 lg:px-3 ${
          !showHorizontalTabBar ? 'app-drag' : ''
        } ${isFocusMode && isMac ? 'pl-20' : ''}`}
      >
        {/* Left: Sidebar Toggle + Back / Forward / Reload */}
        <div className="flex items-center gap-0.5 shrink-0 app-no-drag">
          {!isFocusMode &&
            navBtn(
              false,
              () => updateSettings({ isSidebarCollapsed: !settings.isSidebarCollapsed }),
              <PanelLeft size={15} />,
              settings.isSidebarCollapsed ? 'Expand Sidebar (Cmd/Ctrl+B)' : 'Collapse Sidebar (Cmd/Ctrl+B)'
            )}
          {navBtn(
            !canGoBack && !activePanelUrl,
            () => {
              if (activePanelUrl) {
                setActiveSidebarId(isInternalUrl(activeTab?.url) ? 'home' : null);
              } else {
                goBack(activeTabId);
              }
            },
            <ArrowLeft size={15} />,
            'Back'
          )}
          {navBtn(!canGoForward, () => goForward(activeTabId), <ArrowRight size={15} />, 'Forward')}
          {activeTab?.isLoading
            ? navBtn(false, () => stopLoading(activeTabId), <Square size={13} />, 'Stop Loading')
            : navBtn(isLumenProtocol, () => refreshTab(activeTabId), <RotateCw size={15} />, 'Reload')}
        </div>

        {/* Center: Prominent Address & Search Bar (guaranteed generous width at all window sizes) */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 min-w-[200px] max-w-[760px] mx-auto relative app-no-drag"
        >
          <div
            className={`flex items-center w-full h-[34px] rounded-[var(--radius-md)] px-2.5 transition-all duration-150 border shadow-[var(--glass-highlight)] ${
              isFocused
                ? 'bg-[var(--bg-input-focus)] border-[var(--accent)] shadow-[var(--shadow-accent)]'
                : 'bg-[var(--bg-input)] border-[var(--border-color)] hover:border-[var(--border-hover)] hover:bg-[var(--glass-bg-hover)]'
            }`}
          >
            {hasUrl && !activePanelUrl ? (
              <button
                type="button"
                onClick={() => onOpenSiteInfo && onOpenSiteInfo()}
                aria-label="Site information and security"
                title={isHttps ? 'Secure HTTPS connection — click for site settings' : isHttp ? 'Not Secure (HTTP) — click for site settings' : 'Site info'}
                className="mr-1.5 -ml-1 p-1 rounded-[var(--radius-sm)] shrink-0 flex items-center hover:bg-[var(--bg-hover)] transition-colors"
              >
                {isHttps ? (
                  <Lock size={13} aria-hidden="true" className="text-emerald-500" />
                ) : (
                  <Unlock size={13} aria-hidden="true" className="text-amber-500" />
                )}
              </button>
            ) : (
              <span
                className="mr-2 shrink-0 flex items-center text-[var(--text-muted)]"
                title="Search or Lumen internal page"
              >
                <Search size={13} aria-hidden="true" />
              </span>
            )}

            <input
              ref={inputRef}
              type="text"
              aria-label="Address and search bar"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onFocus={handleFocus}
              onBlur={handleBlur}
              onKeyDown={handleKeyDown}
              placeholder={`Search or enter address — ${settings.searchEngineName || 'Google'}`}
              className="w-full min-w-0 bg-transparent text-[13px] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none"
              spellCheck={false}
              autoComplete="off"
            />

            {zoomPercent !== 100 && hasUrl && (
              <button
                type="button"
                onClick={() => window.lumen?.tabs?.setZoom?.(1, activeTabId)}
                aria-label={`Page zoom ${zoomPercent} percent, click to reset`}
                title="Click to reset zoom to 100%"
                className="ml-1.5 px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-[11px] font-mono tabular-nums text-[var(--accent)] shrink-0"
              >
                {zoomPercent}%
              </button>
            )}

            {hasUrl && onToggleReaderMode && (
              <button
                type="button"
                onClick={onToggleReaderMode}
                aria-label="Toggle Smart Reader Mode"
                aria-pressed={isReaderOpen}
                title="Smart Reader Mode (Cmd/Ctrl+Shift+R)"
                className={`ml-1 shrink-0 p-1 rounded-[var(--radius-sm)] transition-colors ${
                  isReaderOpen
                    ? 'text-[var(--accent)] bg-[var(--bg-active)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <BookOpen size={14} />
              </button>
            )}

            {hasUrl && (
              <button
                type="button"
                onClick={handleBookmarkToggle}
                aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark this page'}
                aria-pressed={isBookmarked}
                title={isBookmarked ? 'Remove bookmark' : 'Bookmark this page (Cmd/Ctrl+D)'}
                className="ml-1 shrink-0 p-1 rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                style={isBookmarked ? { color: 'var(--accent)' } : undefined}
              >
                <Star size={14} fill={isBookmarked ? 'currentColor' : 'none'} />
              </button>
            )}
          </div>
        </form>

        {/* Right: Clean essential tools + responsive progressive folding into native Browser Menu */}
        <div className="flex items-center gap-0.5 shrink-0 app-no-drag">
          {isFocusMode ? (
            <>
              <button
                type="button"
                onClick={onToggleFocusMode}
                aria-label="Exit Focus Mode"
                title="Exit Focus Mode (Cmd/Ctrl+Shift+F)"
                className="h-7 px-2.5 rounded-[var(--radius-md)] text-xs font-medium bg-[var(--bg-active)] text-[var(--accent)] border border-[var(--border-accent)] flex items-center gap-1.5 hover:brightness-110 transition-all"
              >
                <Eye size={13} /> Exit Focus
              </button>
              <WindowControls />
            </>
          ) : (
            <>
              {/* Secondary quick actions: cleanly hidden below 1280px (always accessible via Browser Menu & shortcuts) */}
              {onOpenCommandPalette && (
                <button
                  type="button"
                  onClick={onOpenCommandPalette}
                  aria-label="Quick Commands"
                  title="Quick Commands & Unified Search (Cmd/Ctrl+K)"
                  className="hidden xl:inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                >
                  <Command size={15} />
                </button>
              )}

              {onToggleSplitView && (
                <button
                  type="button"
                  onClick={onToggleSplitView}
                  aria-label={splitTab ? 'Close Split View' : 'Toggle Split View'}
                  aria-pressed={Boolean(splitTab)}
                  title={splitTab ? 'Close Split View (Cmd/Ctrl+Shift+S)' : 'Split View (Cmd/Ctrl+Shift+S)'}
                  className={`hidden xl:inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] transition-colors ${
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
                  type="button"
                  onClick={onToggleFocusMode}
                  aria-label="Enter Focus Mode"
                  title="Focus Mode (Cmd/Ctrl+Shift+F)"
                  className="hidden xl:inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                >
                  <EyeOff size={15} />
                </button>
              )}

              {/* Primary always-accessible browser controls */}
              <button
                type="button"
                onClick={() => handleTogglePanel('privacy')}
                aria-label={`Privacy Shield (${privacyStats?.totalBlocked || 0} blocked)`}
                aria-pressed={activeSidebarId === 'privacy'}
                title={`Privacy Shield (${privacyStats?.totalBlocked || 0} blocked)`}
                className={`relative h-8 w-8 inline-flex items-center justify-center rounded-[var(--radius-sm)] transition-colors ${
                  activeSidebarId === 'privacy'
                    ? 'text-[var(--accent)] bg-[var(--bg-active)]'
                    : privacyStats?.enabled
                    ? 'text-emerald-500 hover:bg-[var(--bg-hover)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                <Shield size={15} />
                {(privacyStats?.totalBlocked || 0) > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-[14px] h-[14px] px-0.5 rounded-full bg-emerald-500 text-[9px] font-bold text-[#0B0D12] tabular-nums flex items-center justify-center">
                    {privacyStats.totalBlocked > 99 ? '99+' : privacyStats.totalBlocked}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleTogglePanel('downloads')}
                aria-label="Downloads"
                aria-pressed={activeSidebarId === 'downloads'}
                title="Downloads"
                className={`relative hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] transition-colors ${
                  activeSidebarId === 'downloads'
                    ? 'text-[var(--accent)] bg-[var(--bg-active)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                <Download size={15} />
                {activeDownloadsCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[var(--accent)]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleTogglePanel('extensions')}
                aria-label="Extensions"
                aria-pressed={activeSidebarId === 'extensions'}
                title="Extensions"
                className={`hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] transition-colors ${
                  activeSidebarId === 'extensions'
                    ? 'text-[var(--accent)] bg-[var(--bg-active)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                <Puzzle size={15} />
              </button>

              {onToggleRightPanel && (
                <button
                  type="button"
                  onClick={onToggleRightPanel}
                  aria-label="Toggle Side Panel"
                  aria-pressed={isRightPanelOpen}
                  title="Contextual Side Panel (Reading List, Notes, Activity, Page Tools)"
                  className={`hidden xl:inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] transition-all active:scale-[0.96] ${
                    isRightPanelOpen
                      ? 'aurora-active-nav text-[var(--accent)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <PanelRight size={15} />
                </button>
              )}

              <button
                type="button"
                onClick={() => handleTogglePanel('customize')}
                aria-label="Customize Appearance"
                aria-pressed={activeSidebarId === 'customize'}
                title="Customize"
                className={`hidden xl:inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] transition-colors ${
                  activeSidebarId === 'customize'
                    ? 'text-[var(--accent)] bg-[var(--bg-active)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                <SlidersHorizontal size={15} />
              </button>

              <div className="w-px h-4 bg-[var(--border-color)] mx-1" aria-hidden="true" />

              {isPrivate ? (
                <span
                  title="Private Window — No history, cookies, or site data are saved"
                  className="px-2 py-1 rounded-[var(--radius-sm)] text-[11px] font-semibold bg-[var(--bg-active)] text-[var(--accent)] border border-[var(--border-accent)] select-none"
                >
                  Private
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleOpenProfileMenu}
                  aria-label={`Profile: ${activeProfile?.name || 'Personal'}`}
                  title={`Profile: ${activeProfile?.name || 'Personal'}`}
                  className="w-7 h-7 rounded-full bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border-color)] flex items-center justify-center text-xs font-semibold text-[var(--text-primary)] transition-colors"
                >
                  {activeProfile?.avatar || 'P'}
                </button>
              )}

              {/* Unified Native Browser Menu (⋯) — never occluded by WebContentsView */}
              <button
                type="button"
                onClick={handleOpenBrowserMenu}
                aria-label="Main Browser Menu"
                title="Lumen Menu (History, Bookmarks, Settings, Tools)"
                className="h-8 w-8 inline-flex items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
              >
                <MoreHorizontal size={16} />
              </button>

              {!showHorizontalTabBar && <WindowControls />}
            </>
          )}
        </div>
      </nav>

      {/* Real Visible Loading Progress Bar (pinned to bottom of Toolbar, ALWAYS above WebContentsView) */}
      {activeTab?.isLoading && (
        <div
          role="progressbar"
          aria-label="Page loading"
          className="absolute bottom-0 left-0 right-0 h-[2px] overflow-hidden pointer-events-none z-20"
        >
          <div className="h-full aurora-accent-line animate-progress-bar" />
        </div>
      )}

      {/* Split View Control Strip */}
      {splitTab && !isFocusMode && (
        <div className="px-3 py-1.5 bg-[var(--bg-card)] border-t border-[var(--border-color)] flex items-center justify-between gap-3 text-xs app-no-drag">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Columns2 size={13} aria-hidden="true" className="text-[var(--accent)] shrink-0" />
            <span className="px-1.5 py-0.5 rounded bg-[var(--bg-active)] text-[var(--accent)] text-[11px] font-medium shrink-0">
              Active
            </span>
            <span className="font-medium text-[var(--text-primary)] truncate">
              {activeTab?.title}
            </span>
            <span className="text-[var(--text-muted)]" aria-hidden="true">|</span>
            <span className="text-[var(--text-secondary)] truncate">
              {splitTab.title}
              {splitTab.isLoading ? ' (Loading...)' : ''}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <label className="hidden sm:flex items-center gap-1.5 mr-1 text-[11px] font-mono tabular-nums text-[var(--text-secondary)]">
              <span className="sr-only">Split view pane ratio</span>
              <input
                type="range"
                aria-label="Resize split view panes"
                min={25}
                max={75}
                step={1}
                value={Math.round((splitRatio || 0.5) * 100)}
                onChange={(e) => void setSplitRatio(Number(e.target.value) / 100)}
                className="w-20 h-1 rounded-full bg-[var(--border-color)] cursor-ew-resize"
                style={{ accentColor: 'var(--accent)' }}
              />
              <span>{Math.round((splitRatio || 0.5) * 100)}/{100 - Math.round((splitRatio || 0.5) * 100)}</span>
            </label>
            {[
              { label: '40/60', value: 0.4 },
              { label: '50/50', value: 0.5 },
              { label: '60/40', value: 0.6 },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => void setSplitRatio(opt.value)}
                aria-label={`Set split ratio ${opt.label}`}
                className={`px-2 py-0.5 rounded-[var(--radius-sm)] text-[11px] font-mono tabular-nums transition-colors ${
                  Math.abs((splitRatio || 0.5) - opt.value) < 0.05
                    ? 'bg-[var(--bg-active)] text-[var(--accent)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => void swapSplitView()}
              aria-label="Swap split panes"
              title="Swap left and right panes"
              className="px-2 py-0.5 rounded-[var(--radius-sm)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] flex items-center gap-1"
            >
              <ArrowLeftRight size={11} /> Swap
            </button>
            <button
              type="button"
              onClick={() => void setSplitView(null)}
              aria-label="Close Split View"
              title="Close Split View"
              className="p-1 rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10"
            >
              <X size={13} />
            </button>
          </div>
        </div>
      )}

      {/* Inline Find-in-Page Bar */}
      {showFindBar && (
        <div className="px-3 py-1.5 bg-[var(--bg-surface)] border-t border-[var(--border-color)] flex items-center justify-end gap-1.5 app-no-drag">
          <div className="flex items-center gap-1.5 px-2.5 h-8 rounded-[var(--radius-md)] bg-[var(--bg-input)] border border-[var(--border-color)] focus-within:border-[var(--accent)]">
            <Search size={13} aria-hidden="true" className="text-[var(--text-muted)]" />
            <input
              ref={findInputRef}
              type="text"
              aria-label="Find text in page"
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
              <span className="text-[11px] font-mono tabular-nums text-[var(--text-secondary)] px-1">
                {findMatches.total > 0 ? `${findMatches.active}/${findMatches.total}` : '0/0'}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => findQuery && window.lumen?.tabs?.findInPage?.(findQuery, { forward: false, findNext: true })}
            aria-label="Previous match"
            title="Previous match"
            className="h-7 w-7 flex items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <ChevronUp size={14} />
          </button>
          <button
            type="button"
            onClick={() => findQuery && window.lumen?.tabs?.findInPage?.(findQuery, { forward: true, findNext: true })}
            aria-label="Next match"
            title="Next match"
            className="h-7 w-7 flex items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <ChevronDown size={14} />
          </button>
          <button
            type="button"
            onClick={closeFindBar}
            aria-label="Close Find bar"
            title="Close Find bar"
            className="h-7 w-7 flex items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Inline Omnibox Suggestions Drawer */}
      {showDropdown && suggestions.length > 0 && (
        <div
          className="px-3 pb-2.5 pt-1 bg-[var(--bg-surface)] border-t border-[var(--border-color)] flex justify-center app-no-drag"
          onMouseDown={(e) => e.preventDefault()}
        >
          <div className="w-full max-w-[760px] rounded-[var(--radius-md)] border border-[var(--border-color)] bg-[var(--bg-popover)] overflow-hidden shadow-[var(--shadow-popover)]">
            {suggestions.slice(0, 6).map((s, i) => (
              <button
                key={`${s.type}-${s.value}-${i}`}
                type="button"
                onMouseDown={() => handleSelect(s.value)}
                onMouseEnter={() => setActiveIndex(i)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2 text-left transition-colors ${
                  i === activeIndex ? 'bg-[var(--bg-active)]' : 'hover:bg-[var(--bg-hover)]'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-medium text-[var(--text-primary)] truncate">{s.label}</div>
                  {s.sublabel && s.sublabel !== s.label && (
                    <div className="text-[11px] text-[var(--text-secondary)] truncate">{s.sublabel}</div>
                  )}
                </div>
                <span className="text-[11px] uppercase tracking-wider text-[var(--text-muted)] shrink-0">
                  {s.type}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
