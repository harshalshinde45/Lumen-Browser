import React, { useContext, useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';

export default function AboutPage() {
  const { settings } = useContext(BrowserContext);
  const [info, setInfo] = useState(null);

  useEffect(() => {
    window.lumen?.app?.getInfo?.().then(setInfo).catch(() => {});
  }, []);

  return (
    <div className="space-y-4 animate-fade-in flex flex-col h-full text-[var(--text-primary)]">
      <div className="border-b border-[var(--border-color)] pb-3">
        <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
          <Info size={20} style={{ color: settings.accentColor }} />
          About Lumen
        </h2>
        <p className="text-[11px] text-[var(--text-muted)] mt-0.5">Version and engine information</p>
      </div>
      <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
        <div className="w-12 h-12 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-center mb-3 shadow-md">
          <Info size={24} style={{ color: settings.accentColor }} />
        </div>
        <h3 className="text-base font-bold text-[var(--text-primary)]">Lumen Browser</h3>
        <p className="text-xs text-[var(--text-muted)] mt-1">
          Version {info?.version || '2.0.0-alpha.1'}
        </p>
        {info && (
          <div className="mt-4 text-[11px] text-[var(--text-secondary)] font-mono space-y-1 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl px-5 py-3">
            <div>Chromium {info.chromeVersion}</div>
            <div>Electron {info.electronVersion}</div>
            <div>Node.js {info.nodeVersion} · {info.platform}</div>
          </div>
        )}
      </div>
    </div>
  );
}
