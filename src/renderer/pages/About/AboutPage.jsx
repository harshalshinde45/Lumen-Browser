import React, { useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import InternalPageShell from '../../components/ui/InternalPageShell';
import LumenLogo from '../../components/ui/LumenLogo';

export default function AboutPage() {
  const [info, setInfo] = useState(null);

  useEffect(() => {
    window.lumen?.app?.getInfo?.().then(setInfo).catch(() => {});
  }, []);

  return (
    <InternalPageShell
      icon={Info}
      title="About Lumen"
      subtitle="Desktop browser runtime and version details"
    >
      <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
        <div className="w-14 h-14 rounded-[var(--radius-lg)] bg-[var(--bg-active)] text-[var(--accent)] border border-[var(--border-accent)] flex items-center justify-center mb-4">
          <LumenLogo size={28} />
        </div>
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">Lumen Browser</h2>
        <p className="text-xs text-[var(--text-secondary)] mt-1">
          Version {info?.version || '2.0.0'} · Lumen Iris
        </p>
        {info && (
          <div className="mt-5 w-full max-w-xs text-xs text-[var(--text-secondary)] font-mono space-y-1.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[var(--radius-lg)] px-5 py-4 text-left">
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Chromium</span>
              <span className="text-[var(--text-primary)]">{info.chromeVersion}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Electron</span>
              <span className="text-[var(--text-primary)]">{info.electronVersion}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Node.js</span>
              <span className="text-[var(--text-primary)]">{info.nodeVersion}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Platform</span>
              <span className="text-[var(--text-primary)]">{info.platform}</span>
            </div>
          </div>
        )}
      </div>
    </InternalPageShell>
  );
}
