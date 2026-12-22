import React, { useContext, useCallback, useEffect, useRef, useState } from 'react';
import { isInternalUrl } from '@shared/url';

import Toolbar from './Toolbar';
import Sidebar from '../sidebar/Sidebar';
import CustomizePanel from './CustomizePanel';
import WebView from './WebView';
import ReaderView from './ReaderView';
import CommandPalette from './CommandPalette';
import WorkspaceOrganizerModal from './WorkspaceOrganizerModal';
import ErrorBoundary from '../ui/ErrorBoundary';

import NewTabPage from '../../pages/Home/NewTabPage';
import BookmarksPage from '../../pages/Bookmarks/BookmarksPage';
import HistoryPage from '../../pages/History/HistoryPage';
import DownloadsPage from '../../pages/Downloads/DownloadsPage';
import ThemePage from '../../pages/Theme/ThemePage';
import SettingsPage from '../../pages/Settings/SettingsPage';
import PrivacyDashboardPage from '../../pages/Privacy/PrivacyDashboardPage';
import PasswordsPage from '../../pages/Passwords/PasswordsPage';
import ExtensionsPage from '../../pages/Extensions/ExtensionsPage';
import ResourceMonitorPage from '../../pages/Monitor/ResourceMonitorPage';
import SnapshotsPage from '../../pages/Snapshots/SnapshotsPage';
import HelpPage from '../../pages/Help/HelpPage';
import AboutPage from '../../pages/About/AboutPage';

import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';

function InternalPage({ id }) {
  switch (id) {
    case 'home':           return <NewTabPage />;
    case 'bookmarks':      return <BookmarksPage />;
    case 'history':        return <HistoryPage />;
    case 'downloads':      return <DownloadsPage />;
    case 'theme-selector': return <ThemePage />;
    case 'settings':       return <SettingsPage />;
    case 'privacy':        return <PrivacyDashboardPage />;
    case 'passwords':      return <PasswordsPage />;
    case 'extensions':     return <ExtensionsPage />;
    case 'monitor':        return <ResourceMonitorPage />;
    case 'snapshots':      return <SnapshotsPage />;
    case 'help':           return <HelpPage />;
    case 'about':          return <AboutPage />;
    default:               return <NewTabPage />;
  }
}

const OVERLAY_PANEL_IDS = new Set([
  'history', 'bookmarks', 'settings', 'privacy', 'passwords', 'extensions',
  'monitor', 'snapshots', 'theme-selector', 'downloads', 'help', 'about',
]);

export default function BrowserWindow() {
  const { settings, activeSidebarId, setActiveSidebarId } = useContext(BrowserContext);
  const {
    tabs,
    workspaceTabs,
    activeTab,
    activeTabId,
    splitTabId,
    setSplitView,
    extractReader,
    navigateActiveTab,
    refreshTab,
    setViewportBounds,
    setViewportVisible,
  } = useTabs();

  const [isFocusMode, setIsFocusMode] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [organizeModalOpen, setOrganizeModalOpen] = useState(false);
  const [readerArticle, setReaderArticle] = useState(null);

  const handleGoHome = useCallback(() => {
    setReaderArticle(null);
    navigateActiveTab(settings.homepage || 'lumen://newtab');
    setActiveSidebarId('home');
  }, [navigateActiveTab, setActiveSidebarId, settings.homepage]);

  const handleToggleSplitView = useCallback(async () => {
    if (splitTabId) {
      await setSplitView(null);
      return;
    }
    const pool = (workspaceTabs && workspaceTabs.length > 0 ? workspaceTabs : tabs).filter(
      (t) => t.id !== activeTabId && !isInternalUrl(t.url)
    );
    const fallbackPool = tabs.filter((t) => t.id !== activeTabId && !isInternalUrl(t.url));
    const secondary = pool[0] || fallbackPool[0];
    if (secondary) {
      setReaderArticle(null);
      setActiveSidebarId(null);
      await setSplitView(secondary.id);
    }
  }, [splitTabId, setSplitView, workspaceTabs, tabs, activeTabId, setActiveSidebarId]);

  const handleToggleReaderMode = useCallback(async () => {
    if (readerArticle) {
      setReaderArticle(null);
      return;
    }
    if (!activeTab || isInternalUrl(activeTab.url)) return;
    const extracted = await extractReader(activeTabId);
    if (extracted) {
      setActiveSidebarId(null);
      setReaderArticle(extracted);
    }
  }, [readerArticle, activeTab, extractReader, activeTabId, setActiveSidebarId]);

  // Exit reader mode automatically if user switches tab or navigates away
  useEffect(() => {
    setReaderArticle(null);
  }, [activeTabId, activeTab?.url]);

  // Subscribe to Phase 8 global shortcuts from Electron MenuBuilder
  useEffect(() => {
    if (!window.lumen?.window?.onShortcut) return;
    return window.lumen.window.onShortcut((action) => {
      if (action === 'open-quick-commands') {
        setCommandPaletteOpen((open) => !open);
      } else if (action === 'toggle-focus-mode') {
        setIsFocusMode((prev) => !prev);
      } else if (action === 'toggle-split-view') {
        void handleToggleSplitView();
      } else if (action === 'toggle-reader-mode') {
        void handleToggleReaderMode();
      }
    });
  }, [handleToggleSplitView, handleToggleReaderMode]);

  // Also support Escape to exit Focus Mode or Reader Mode when chrome is focused
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const viewportContainerRef = useRef(null);

  const activeTabIsInternal = isInternalUrl(activeTab?.url);
  const panelOpen = Boolean(activeSidebarId && OVERLAY_PANEL_IDS.has(activeSidebarId));
  const modalBlockingView = commandPaletteOpen || organizeModalOpen || Boolean(readerArticle);
  const showNativeWebView = !activeTabIsInternal && !panelOpen && !activeTab?.error && !modalBlockingView;

  // Always track the exact pixel rectangle of the main content viewport so
  // Electron Main has valid WebContentsView bounds before the first navigation even starts.
  useEffect(() => {
    const el = viewportContainerRef.current;
    if (!el) return;

    const pushBounds = () => {
      const rect = el.getBoundingClientRect();
      setViewportBounds({
        x: Math.round(rect.left),
        y: Math.round(rect.top),
        width: Math.max(0, Math.round(rect.width)),
        height: Math.max(0, Math.round(rect.height)),
      });
    };

    pushBounds();
    const observer = new ResizeObserver(pushBounds);
    observer.observe(el);
    window.addEventListener('resize', pushBounds);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', pushBounds);
    };
  }, [setViewportBounds]);

  // Keep Electron Main Process WebContentsView visibility strictly synchronized
  useEffect(() => {
    setViewportVisible(showNativeWebView);
  }, [showNativeWebView, setViewportVisible]);

  return (
    <div
      className="relative w-screen h-screen overflow-hidden bg-[var(--bg-app)] flex select-none text-[var(--text-primary)] font-sans transition-colors"
      style={{
        backgroundImage: settings.wallpaper && settings.wallpaper.startsWith('linear-gradient')
          ? settings.wallpaper
          : settings.wallpaper ? `url(${settings.wallpaper})` : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Subtle Ambient Accent Glow (visible on internal pages) */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-[-10%] right-[-5%] w-[50%] h-[50%] rounded-full blur-[120px] opacity-15" style={{ backgroundColor: 'var(--accent)' }} />
        <div className="absolute bottom-[-10%] left-[-10%] w-[45%] h-[45%] rounded-full blur-[100px] opacity-10" style={{ backgroundColor: 'var(--accent)' }} />
      </div>

      {/* Left Sidebar (hidden in Focus Mode) */}
      {!isFocusMode && (
        <Sidebar onOpenOrganizeModal={() => setOrganizeModalOpen(true)} />
      )}

      {/* Center Column: Top Toolbar + Main Content Area */}
      <div className="flex-1 flex flex-col relative z-10 overflow-hidden min-w-0">
        {/* Toolbar & Tab Strip (also handles omnibox suggestion strip cleanly above WebContentsView) */}
        <Toolbar
          isFocusMode={isFocusMode}
          onToggleFocusMode={() => setIsFocusMode((prev) => !prev)}
          onToggleSplitView={() => void handleToggleSplitView()}
          onToggleReaderMode={() => void handleToggleReaderMode()}
          isReaderOpen={Boolean(readerArticle)}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        />

        {/* Main Viewport Slot */}
        <div ref={viewportContainerRef} className="flex-1 flex overflow-hidden relative bg-[var(--bg-app)] min-h-0">
          {/* Smart Reader View */}
          {readerArticle && !panelOpen && (
            <ErrorBoundary name="Smart Reader">
              <ReaderView article={readerArticle} onClose={() => setReaderArticle(null)} />
            </ErrorBoundary>
          )}

          {/* Native Chromium WebContentsView Host (renders when browsing real websites) */}
          {!activeTabIsInternal && !panelOpen && !readerArticle && (
            <WebView
              tab={activeTab}
              isVisible={showNativeWebView}
              onBoundsChange={setViewportBounds}
              onRetry={() => refreshTab(activeTabId)}
              onGoHome={handleGoHome}
            />
          )}

          {/* New Tab Page */}
          {activeTabIsInternal && !panelOpen && !readerArticle && (
            <div className="flex-1 flex overflow-hidden">
              <div className="flex-1 overflow-y-auto custom-scrollbar p-6 flex flex-col relative">
                <div className="flex-grow flex flex-col h-full animate-fade-in w-full max-w-5xl mx-auto">
                  <ErrorBoundary name="New Tab">
                    <NewTabPage />
                  </ErrorBoundary>
                </div>
              </div>
            </div>
          )}

          {/* Full-Area Internal Panels (History, Bookmarks, Settings, Downloads, Monitor, Snapshots, etc.) */}
          {panelOpen && (
            <div className="flex-1 flex overflow-hidden animate-fade-in bg-[var(--bg-app)]">
              <div className="flex-1 overflow-y-auto custom-scrollbar p-6 flex flex-col relative">
                <div className="flex-grow flex flex-col h-full w-full max-w-5xl mx-auto">
                  <ErrorBoundary name={activeSidebarId}>
                    <InternalPage id={activeSidebarId} />
                  </ErrorBoundary>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Docked Customize Panel (flex sibling so WebContentsView resizes cleanly alongside it) */}
      {!isFocusMode && activeSidebarId === 'customize' && (
        <ErrorBoundary name="Customize Panel">
          <CustomizePanel />
        </ErrorBoundary>
      )}

      {/* Quick Commands & Unified Search Palette (Cmd/Ctrl+K) */}
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        isFocusMode={isFocusMode}
        onToggleFocusMode={() => setIsFocusMode((prev) => !prev)}
        onToggleSplitView={() => void handleToggleSplitView()}
        onToggleReaderMode={() => void handleToggleReaderMode()}
        onOpenOrganizeModal={() => setOrganizeModalOpen(true)}
      />

      {/* User-Approved Intelligent Workspace Organizer */}
      <WorkspaceOrganizerModal
        isOpen={organizeModalOpen}
        onClose={() => setOrganizeModalOpen(false)}
      />
    </div>
  );
}
