import React, { useContext, useCallback, useEffect, useRef, useState } from 'react';
import { isInternalUrl } from '@shared/url';

import Toolbar from './Toolbar';
import Sidebar from '../sidebar/Sidebar';
import CustomizePanel from './CustomizePanel';
import ContextualPanel from './ContextualPanel';
import WebView from './WebView';
import ReaderView from './ReaderView';
import CommandPalette from './CommandPalette';
import WorkspaceOrganizerModal from './WorkspaceOrganizerModal';
import SiteInfoModal from './SiteInfoModal';
import ErrorBoundary from '../ui/ErrorBoundary';

import NewTabPage from '../../pages/Home/NewTabPage';
import BookmarksPage from '../../pages/Bookmarks/BookmarksPage';
import HistoryPage from '../../pages/History/HistoryPage';
import DownloadsPage from '../../pages/Downloads/DownloadsPage';
import SettingsPage from '../../pages/Settings/SettingsPage';
import PrivacyDashboardPage from '../../pages/Privacy/PrivacyDashboardPage';
import PasswordsPage from '../../pages/Passwords/PasswordsPage';
import ExtensionsPage from '../../pages/Extensions/ExtensionsPage';
import ResourceMonitorPage from '../../pages/Monitor/ResourceMonitorPage';
import SnapshotsPage from '../../pages/Snapshots/SnapshotsPage';
import SpatialCanvasPage from '../../pages/Canvas/SpatialCanvasPage';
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
    case 'settings':       return <SettingsPage />;
    case 'privacy':        return <PrivacyDashboardPage />;
    case 'passwords':      return <PasswordsPage />;
    case 'extensions':     return <ExtensionsPage />;
    case 'monitor':        return <ResourceMonitorPage />;
    case 'snapshots':      return <SnapshotsPage />;
    case 'canvas':         return <SpatialCanvasPage />;
    case 'help':           return <HelpPage />;
    case 'about':          return <AboutPage />;
    default:               return <NewTabPage />;
  }
}

const OVERLAY_PANEL_IDS = new Set([
  'history', 'bookmarks', 'settings', 'privacy', 'passwords', 'extensions',
  'monitor', 'snapshots', 'canvas', 'downloads', 'help', 'about',
]);

export default function BrowserWindow() {
  const { settings, updateSettings, activeSidebarId, setActiveSidebarId } = useContext(BrowserContext);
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
  const [siteInfoOpen, setSiteInfoOpen] = useState(false);
  const [readerArticle, setReaderArticle] = useState(null);
  const [platform, setPlatform] = useState('darwin');

  useEffect(() => {
    if (!window.lumen?.window?.getState) return;
    window.lumen.window
      .getState()
      .then((s) => {
        if (s?.platform) setPlatform(s.platform);
      })
      .catch(() => {});
  }, []);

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

  // Subscribe to all Application Menu & Native Browser Menu actions
  useEffect(() => {
    if (!window.lumen?.window?.onShortcut) return;
    return window.lumen.window.onShortcut((action) => {
      switch (action) {
        case 'open-quick-commands':
          setCommandPaletteOpen((open) => !open);
          break;
        case 'toggle-focus-mode':
          setIsFocusMode((prev) => !prev);
          break;
        case 'toggle-split-view':
          void handleToggleSplitView();
          break;
        case 'toggle-reader-mode':
          void handleToggleReaderMode();
          break;
        case 'toggle-sidebar':
          updateSettings({ isSidebarCollapsed: !settings.isSidebarCollapsed });
          break;
        case 'toggle-vertical-tabs':
          updateSettings({ verticalTabs: !settings.verticalTabs });
          break;
        case 'open-downloads':
          setActiveSidebarId('downloads');
          break;
        case 'open-history':
          setActiveSidebarId('history');
          break;
        case 'open-bookmarks':
          setActiveSidebarId('bookmarks');
          break;
        case 'open-extensions':
          setActiveSidebarId('extensions');
          break;
        case 'open-snapshots':
          setActiveSidebarId('snapshots');
          break;
        case 'open-monitor':
          setActiveSidebarId('monitor');
          break;
        case 'open-privacy':
          setActiveSidebarId('privacy');
          break;
        case 'open-passwords':
          setActiveSidebarId('passwords');
          break;
        case 'open-customize':
          setActiveSidebarId('customize');
          break;
        case 'open-settings':
          setActiveSidebarId('settings');
          break;
        case 'open-help':
          setActiveSidebarId('help');
          break;
        case 'open-about':
          setActiveSidebarId('about');
          break;
        default:
          break;
      }
    });
  }, [
    handleToggleSplitView,
    handleToggleReaderMode,
    updateSettings,
    settings.isSidebarCollapsed,
    settings.verticalTabs,
    setActiveSidebarId,
  ]);

  // Also support Escape/shortcuts when chrome is focused
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((open) => !open);
      } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        const nextOpen = !settings.rightPanelOpen;
        updateSettings({ rightPanelOpen: nextOpen });
        if (nextOpen && activeSidebarId === 'customize') {
          setActiveSidebarId(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settings.rightPanelOpen, updateSettings, activeSidebarId, setActiveSidebarId]);

  const isRightPanelOpen = Boolean(settings.rightPanelOpen) && activeSidebarId !== 'customize';

  const handleToggleRightPanel = useCallback(() => {
    const nextOpen = !isRightPanelOpen;
    updateSettings({ rightPanelOpen: nextOpen });
    if (nextOpen && activeSidebarId === 'customize') {
      setActiveSidebarId(null);
    }
  }, [isRightPanelOpen, updateSettings, activeSidebarId, setActiveSidebarId]);

  const viewportContainerRef = useRef(null);

  const activeTabIsInternal = isInternalUrl(activeTab?.url);
  const panelOpen = Boolean(activeSidebarId && OVERLAY_PANEL_IDS.has(activeSidebarId));
  const modalBlockingView =
    commandPaletteOpen || organizeModalOpen || siteInfoOpen || Boolean(readerArticle);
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

  const safeWallpaperStyle = (() => {
    const raw = typeof settings.wallpaper === 'string' ? settings.wallpaper.trim() : '';
    if (!raw) return undefined;
    if (/^linear-gradient\([a-zA-Z0-9#%,.\s-]+\)$/.test(raw)) return raw;
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        const encoded = encodeURI(parsed.href).replace(/[()'"]/g, '');
        return `url("${encoded}")`;
      }
    } catch {
      return undefined;
    }
    return undefined;
  })();

  return (
    <div
      className="relative w-screen h-screen overflow-hidden bg-[var(--bg-app)] flex select-none text-[var(--text-primary)] font-sans transition-colors"
      style={{
        backgroundImage: safeWallpaperStyle,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Left Sidebar (hidden in Focus Mode) */}
      {!isFocusMode && (
        <Sidebar onOpenOrganizeModal={() => setOrganizeModalOpen(true)} platform={platform} />
      )}

      {/* Center Column: Top Toolbar + Main Content Area */}
      <div className="flex-1 flex flex-col relative z-10 overflow-hidden min-w-0">
        {/* Dedicated Tab Bar + Navigation Toolbar */}
        <Toolbar
          isFocusMode={isFocusMode}
          onToggleFocusMode={() => setIsFocusMode((prev) => !prev)}
          onToggleSplitView={() => void handleToggleSplitView()}
          onToggleReaderMode={() => void handleToggleReaderMode()}
          isReaderOpen={Boolean(readerArticle)}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          onOpenSiteInfo={() => setSiteInfoOpen(true)}
          isRightPanelOpen={isRightPanelOpen}
          onToggleRightPanel={handleToggleRightPanel}
          platform={platform}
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

          {/* New Tab Page (with subtle Aurora ambient atmosphere) */}
          {activeTabIsInternal && !panelOpen && !readerArticle && (
            <div className="flex-1 flex overflow-hidden aurora-ambient-bg">
              <div className="flex-1 overflow-y-auto custom-scrollbar p-6 flex flex-col relative z-10">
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
            <div className="flex-1 flex overflow-hidden animate-fade-in bg-[var(--bg-app)] aurora-ambient-bg">
              <div className="flex-1 overflow-y-auto custom-scrollbar p-6 flex flex-col relative z-10">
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

      {/* Region 4: Collapsible Contextual Right Panel (flex sibling so WebContentsView resizes cleanly) */}
      {!isFocusMode && isRightPanelOpen && (
        <ErrorBoundary name="Contextual Panel">
          <ContextualPanel
            activeTabKey={settings.rightPanelTab || 'bookmarks'}
            onSelectTabKey={(key) => updateSettings({ rightPanelTab: key })}
            onClose={() => updateSettings({ rightPanelOpen: false })}
            onToggleSplitView={() => void handleToggleSplitView()}
            onToggleReaderMode={() => void handleToggleReaderMode()}
            isReaderOpen={Boolean(readerArticle)}
            onOpenSiteInfo={() => setSiteInfoOpen(true)}
          />
        </ErrorBoundary>
      )}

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

      {/* Site Security, Per-Site Shield & Cookie Inspector */}
      <SiteInfoModal
        isOpen={siteInfoOpen}
        onClose={() => setSiteInfoOpen(false)}
        url={activeTab?.url || ''}
      />
    </div>
  );
}
