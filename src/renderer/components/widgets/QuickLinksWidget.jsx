import React, { useContext } from 'react';
import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';
import GlassCard from '../ui/GlassCard';

export default function QuickLinksWidget() {
  const { shortcuts, setActiveSidebarId } = useContext(BrowserContext);
  const { navigateActiveTab } = useTabs();

  // Pick top shortcuts for quick links
  const topLinks = shortcuts?.slice(0, 6) || [];

  return (
    <GlassCard className="p-4 h-full flex flex-col">
      <h4 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest mb-4">Quick Links</h4>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2 flex-1">
        {topLinks.map(link => (
          <button
            key={link.id}
            onClick={() => {
              navigateActiveTab(link.url);
              setActiveSidebarId(null);
            }}
            className="flex flex-col items-center justify-center p-3 rounded-lg bg-[var(--bg-hover)] border border-[var(--border-color)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-card-hover)] transition-all duration-150 group"
          >
            <div className="w-8 h-8 rounded bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-center text-xs font-bold text-[var(--text-secondary)] group-hover:text-[var(--accent)] transition-colors mb-2">
              {link.title.charAt(0).toUpperCase()}
            </div>
            <div className="text-[10px] font-medium text-[var(--text-secondary)] truncate w-full text-center">
              {link.title}
            </div>
          </button>
        ))}
      </div>
    </GlassCard>
  );
}