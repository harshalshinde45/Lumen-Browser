import React, { useContext } from 'react';
import { Palette } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';

export default function ThemePage() {
  const { themes, currentTheme, setTheme } = useContext(BrowserContext);

  return (
    <div className="space-y-4 animate-fade-in text-[var(--text-primary)]">
      <div className="border-b border-[var(--border-color)] pb-3">
        <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
          <Palette size={20} style={{ color: 'var(--accent)' }} />
          Theme Customization
        </h2>
        <p className="text-[11px] text-[var(--text-muted)] mt-0.5">Select visual styles and overlay parameters</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {themes.map(t => (
          <div 
            key={t.id}
            onClick={() => setTheme(t.id)}
            className={`p-4 rounded-xl border cursor-default transition-all duration-200 bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] ${
              currentTheme?.id === t.id 
                ? 'border-[var(--accent)] shadow-[var(--shadow-card)]' 
                : 'border-[var(--border-color)] hover:border-[var(--border-hover)]'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm font-bold text-[var(--text-primary)]">{t.name}</div>
              {currentTheme?.id === t.id && (
                <span className="text-[9px] bg-[var(--accent)] text-[var(--text-inverse)] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">Active</span>
              )}
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">{t.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
