import React, { useRef, useEffect } from 'react';
import { Globe, WifiOff, ShieldAlert, RefreshCw, Home } from 'lucide-react';

/**
 * WebView (Native Electron WebContentsView Viewport Host)
 *
 * Does NOT use <iframe>, deprecated BrowserView, or <webview>.
 * Measures its exact screen-space rectangle via ResizeObserver and syncs
 * bounds to the Main process TabManager, which positions the active Chromium
 * WebContentsView seamlessly inside this slot.
 */

function ErrorPage({ error, onRetry, onGoHome }) {
  const isOffline = error.code === -106 || (typeof navigator !== 'undefined' && navigator.onLine === false);
  const isCertError = error.code <= -200 && error.code >= -299;

  const icon = isOffline ? (
    <WifiOff size={44} className="text-[var(--accent)] opacity-85" />
  ) : isCertError ? (
    <ShieldAlert size={44} className="text-red-400 opacity-90" />
  ) : (
    <Globe size={44} className="text-[var(--accent)] opacity-85" />
  );

  const title = isOffline
    ? 'No Internet Connection'
    : isCertError
    ? 'Your Connection Is Not Private'
    : "This Site Can't Be Reached";

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-10 text-center bg-[var(--bg-app)] select-none animate-fade-in">
      <div className="mb-5">{icon}</div>
      <h2 className="text-xl font-bold text-[var(--text-primary)] mb-2">{title}</h2>
      <p className="text-sm text-[var(--text-secondary)] max-w-md mb-2 leading-relaxed break-all">
        Lumen could not load <span className="font-mono text-xs text-[var(--text-primary)]">{error.url}</span>
      </p>
      <p className="text-[11px] font-mono text-[var(--text-muted)] mb-7">
        {error.description} (ERR {error.code})
      </p>
      <div className="flex gap-3">
        <button
          onClick={onRetry}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-[var(--text-inverse)] bg-[var(--accent)] hover:opacity-90 transition-all shadow-md active:scale-95"
        >
          <RefreshCw size={14} /> Reload
        </button>
        <button
          onClick={onGoHome}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-[var(--text-secondary)] bg-[var(--bg-card)] border border-[var(--border-color)] hover:bg-[var(--bg-card-hover)] transition-all active:scale-95"
        >
          <Home size={14} /> New Tab
        </button>
      </div>
    </div>
  );
}

export default function WebView({
  tab,
  isVisible,
  onBoundsChange,
  onRetry,
  onGoHome,
}) {
  const hostRef = useRef(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || !onBoundsChange) return;

    const pushBounds = () => {
      const rect = el.getBoundingClientRect();
      onBoundsChange({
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
  }, [onBoundsChange, isVisible]);

  if (tab?.error) {
    return <ErrorPage error={tab.error} onRetry={onRetry} onGoHome={onGoHome} />;
  }

  return (
    <div
      ref={hostRef}
      className="flex-1 flex flex-col relative overflow-hidden bg-[var(--bg-app)]"
      style={{ minHeight: 0 }}
    >
      {/* Top indeterminate progress bar while Chromium loads */}
      {tab?.isLoading && (
        <div className="absolute top-0 left-0 right-0 z-20 h-[3px] overflow-hidden pointer-events-none">
          <div
            className="h-full rounded-full animate-progress-bar"
            style={{ backgroundColor: 'var(--accent)' }}
          />
        </div>
      )}
    </div>
  );
}
