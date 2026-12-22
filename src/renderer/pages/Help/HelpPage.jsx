import React, { useContext } from 'react';
import { HelpCircle, Shield, SlidersHorizontal, Settings, Camera, Activity } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';
import InternalPageShell from '../../components/ui/InternalPageShell';

const HELP_LINKS = [
  { id: 'settings', icon: Settings, title: 'Settings & Shortcuts', desc: 'Configure default search engine, profiles, keyboard shortcuts, and preferences.' },
  { id: 'privacy', icon: Shield, title: 'Privacy & Security Dashboard', desc: 'Review blocked trackers, site permissions, stored cookies, and Password Vault.' },
  { id: 'customize', icon: SlidersHorizontal, title: 'Customize Appearance', desc: 'Switch Dark/Light themes, accent color, corner radius, and Vertical Tabs.' },
  { id: 'snapshots', icon: Camera, title: 'Session Snapshots', desc: 'Save and restore complete multi-tab workspaces in SQLite.' },
  { id: 'monitor', icon: Activity, title: 'Resource Monitor', desc: 'Inspect live per-tab OS memory and suspend background tabs.' },
];

export default function HelpPage() {
  const { setActiveSidebarId } = useContext(BrowserContext);

  return (
    <InternalPageShell
      icon={HelpCircle}
      title="Help & Quick Guide"
      subtitle="Jump directly to Lumen tools, privacy controls, and settings"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pb-4">
        {HELP_LINKS.map(({ id, icon: Icon, title, desc }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveSidebarId(id)}
            className="p-4 rounded-[var(--radius-lg)] bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-card-hover)] text-left transition-colors flex items-start gap-3"
          >
            <div className="w-8 h-8 rounded-[var(--radius-sm)] bg-[var(--bg-active)] text-[var(--accent)] flex items-center justify-center shrink-0">
              <Icon size={16} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">{title}</h2>
              <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">{desc}</p>
            </div>
          </button>
        ))}
      </div>
    </InternalPageShell>
  );
}
