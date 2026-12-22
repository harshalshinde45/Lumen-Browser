import React, { useContext, useState } from 'react';
import { Puzzle, Search, ToggleLeft, ToggleRight, Pin } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';

export default function ExtensionsPage() {
  const { extensions, toggleExtension, toggleExtensionPin, settings } = useContext(BrowserContext);
  const [query, setQuery] = useState('');

  const filtered = extensions.filter(ext =>
    ext.name.toLowerCase().includes(query.toLowerCase()) ||
    ext.description.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-4 animate-fade-in h-full flex flex-col text-[var(--text-primary)]">
      <div className="border-b border-[var(--border-color)] pb-3 shrink-0">
        <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
          <Puzzle size={20} style={{ color: settings.accentColor }} />
          Extensions
        </h2>
        <p className="text-[11px] text-[var(--text-muted)] mt-0.5">{extensions.filter(e => e.enabled).length} of {extensions.length} enabled</p>
      </div>

      <div className="relative shrink-0">
        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          type="text"
          placeholder="Search extensions..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full h-9 pl-9 pr-3 rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors"
        />
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="space-y-2.5">
          {filtered.map(ext => (
            <div
              key={ext.id}
              className={`p-4 rounded-xl border transition-all ${ext.enabled ? 'border-[var(--border-color)] bg-[var(--bg-card)]' : 'border-[var(--border-color)] bg-[var(--bg-card)] opacity-60'}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">{ext.name}</span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-[var(--text-muted)] font-mono">v{ext.version}</span>
                    {ext.isPinned && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded border text-[var(--accent)] border-[var(--border-accent)] font-medium">Pinned</span>
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">{ext.description}</p>
                  <p className="text-[9px] text-[var(--text-muted)] mt-1">by {ext.author} · ★ {ext.rating}</p>
                </div>
                <div className="flex flex-col items-end gap-2 shrink-0">
                  <button
                    onClick={() => toggleExtension(ext.id)}
                    className="transition-colors"
                    title={ext.enabled ? 'Disable' : 'Enable'}
                  >
                    {ext.enabled
                      ? <ToggleRight size={24} style={{ color: settings.accentColor }} />
                      : <ToggleLeft size={24} className="text-[var(--text-muted)]" />
                    }
                  </button>
                  <button
                    onClick={() => toggleExtensionPin(ext.id)}
                    title={ext.isPinned ? 'Unpin' : 'Pin to toolbar'}
                    className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                    style={ext.isPinned ? { color: settings.accentColor } : {}}
                  >
                    <Pin size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="text-center py-16 text-xs text-[var(--text-muted)] italic">No extensions found.</div>
          )}
        </div>
      </div>
    </div>
  );
}
