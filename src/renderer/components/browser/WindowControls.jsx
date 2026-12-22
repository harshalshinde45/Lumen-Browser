import React, { useEffect, useState } from 'react';
import { Minus, Square, Copy, X } from 'lucide-react';

export default function WindowControls() {
  const [winState, setWinState] = useState({
    isMaximized: false,
    isFullScreen: false,
    platform: typeof navigator !== 'undefined' && /Mac/i.test(navigator.platform) ? 'darwin' : 'other',
  });

  useEffect(() => {
    if (!window.lumen?.window) return;
    let mounted = true;
    window.lumen.window.getState().then((s) => {
      if (mounted && s) setWinState(s);
    }).catch(() => {});

    const unsub = window.lumen.window.onStateUpdated((s) => {
      if (mounted && s) setWinState(s);
    });
    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  // macOS renders native traffic lights via titleBarStyle: 'hiddenInset'
  if (winState.platform === 'darwin' || !window.lumen?.window) {
    return null;
  }

  return (
    <div className="flex items-center gap-0.5 ml-2 shrink-0 app-no-drag">
      <button
        onClick={() => window.lumen.window.minimize()}
        title="Minimize"
        className="w-8 h-8 flex items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors"
      >
        <Minus size={13} />
      </button>
      <button
        onClick={() => window.lumen.window.maximize()}
        title={winState.isMaximized ? 'Restore' : 'Maximize'}
        className="w-8 h-8 flex items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors"
      >
        {winState.isMaximized ? <Copy size={12} /> : <Square size={12} />}
      </button>
      <button
        onClick={() => window.lumen.window.close()}
        title="Close"
        className="w-8 h-8 flex items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-red-500/80 hover:text-white transition-colors"
      >
        <X size={13} />
      </button>
    </div>
  );
}
