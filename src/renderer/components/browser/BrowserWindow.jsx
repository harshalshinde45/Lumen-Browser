import React, { useContext, useCallback, useEffect, useRef } from 'react';
import { isInternalUrl } from '@shared/url';

import Toolbar from './Toolbar';
import Sidebar from '../sidebar/Sidebar';
import CustomizePanel from './CustomizePanel';
import WebView from './WebView';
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
    case 'help':           return <HelpPage />;
    case 'about':          return <AboutPage />;
    default:               return <NewTabPage />;
  }
}

const OVERLAY_PANEL_IDS = new Set([
  'history', 'bookmarks', 'settings', 'privacy', 'passwords', 'extensions', 'theme-selector', 'downloads', 'help', 'about',
]);

export default function BrowserWindow() {
  const { settings, activeSidebarId, setActiveSidebarId } = useContext(BrowserContext);
  const {
    activeTab,
    activeTabId,
    navigateActiveTab,
    refreshTab,
    setViewportBounds,
    setViewportVisible,
  } = useTabs();

  const handleGoHome = useCallback(() => {
    navigateActiveTab(settings.homepage || 'lumen://newtab');
    setActiveSidebarId('home');
  }, [navigateActiveTab, setActiveSidebarId, settings.homepage]);

  const viewportContainerRef = useRef(null);

  const activeTabIsInternal = isInternalUrl(activeTab?.url);
  const panelOpen = Boolean(activeSidebarId && OVERLAY_PANEL_IDS.has(activeSidebarId));
  const showNativeWebView = !activeTabIsInternal && !panelOpen && !activeTab?.error;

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

      {/* Left Sidebar */}
      <Sidebar />

      {/* Center Column: Top Toolbar + Main Content Area */}
      <div className="flex-1 flex flex-col relative z-10 overflow-hidden min-w-0">
        {/* Toolbar & Tab Strip (also handles omnibox suggestion strip cleanly above WebContentsView) */}
        <Toolbar />

        {/* Main Viewport Slot */}
        <div ref={viewportContainerRef} className="flex-1 flex overflow-hidden relative bg-[var(--bg-app)] min-h-0">
          {/* Native Chromium WebContentsView Host (renders when browsing real websites) */}
          {!activeTabIsInternal && !panelOpen && (
            <WebView
              tab={activeTab}
              isVisible={showNativeWebView}
              onBoundsChange={setViewportBounds}
              onRetry={() => refreshTab(activeTabId)}
              onGoHome={handleGoHome}
            />
          )}

          {/* New Tab Page */}
          {activeTabIsInternal && !panelOpen && (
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

          {/* Full-Area Internal Panels (History, Bookmarks, Settings, Downloads, etc.) */}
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
      {activeSidebarId === 'customize' && (
        <ErrorBoundary name="Customize Panel">
          <CustomizePanel />
        </ErrorBoundary>
      )}
    </div>
  );
}
