import React, { useContext } from 'react';
import { Users, Check } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';

export default function ProfilesPage() {
  const { profiles, changeProfile, settings } = useContext(BrowserContext);

  return (
    <div className="space-y-4 animate-fade-in flex flex-col h-full text-[var(--text-primary)]">
      <div className="border-b border-[var(--border-color)] pb-3">
        <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
          <Users size={20} style={{ color: settings.accentColor }} />
          Browser Profiles
        </h2>
        <p className="text-[11px] text-[var(--text-muted)] mt-0.5">Switch between work and personal profiles</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {profiles.map(p => (
          <div
            key={p.id}
            onClick={() => changeProfile(p.id)}
            className={`p-4 rounded-xl border flex items-center justify-between cursor-default transition-all ${
              p.isActive
                ? 'bg-[var(--bg-card)] border-[var(--accent)] shadow-sm'
                : 'bg-[var(--bg-card)] border-[var(--border-color)] hover:border-[var(--border-hover)]'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[var(--bg-hover)] flex items-center justify-center text-lg">
                {p.avatar}
              </div>
              <div>
                <div className="text-xs font-semibold text-[var(--text-primary)]">{p.name}</div>
                <div className="text-[10px] text-[var(--text-muted)] mt-0.5">{p.email || 'Local Profile'}</div>
              </div>
            </div>
            {p.isActive && <Check size={16} style={{ color: settings.accentColor }} />}
          </div>
        ))}
      </div>
    </div>
  );
}
