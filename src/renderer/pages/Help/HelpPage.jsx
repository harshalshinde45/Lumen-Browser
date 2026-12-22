import React, { useContext } from 'react';
import { HelpCircle } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';

export default function HelpPage() {
  const { settings } = useContext(BrowserContext);
  return (
    <div className="space-y-4 animate-fade-in flex flex-col h-full text-[var(--text-primary)]">
      <div className="border-b border-[var(--border-color)] pb-3">
        <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
          <HelpCircle size={20} style={{ color: settings.accentColor }} />
          Help Center
        </h2>
        <p className="text-[11px] text-[var(--text-muted)] mt-0.5">Documentation, shortcuts, and support</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {[
          { title: 'Keyboard Shortcuts', desc: 'Learn shortcuts to navigate, manage tabs, and browse faster.' },
          { title: 'Privacy & Security', desc: 'Understand tracking protection, cookies, and local data.' },
          { title: 'Workspaces & Tabs', desc: 'Organize tabs into dedicated focus spaces.' },
          { title: 'Customization', desc: 'Personalize themes, accent colors, and dashboard widgets.' }
        ].map((item, i) => (
          <div key={i} className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--border-hover)] transition-all cursor-default">
            <h4 className="text-xs font-semibold text-[var(--text-primary)] mb-1">{item.title}</h4>
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
