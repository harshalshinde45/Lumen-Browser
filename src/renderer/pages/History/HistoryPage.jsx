import React, { useContext, useState } from 'react';
import { History as HistoryIcon, X, Trash2, Search } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';

export default function HistoryPage() {
  const { history, clearHistory, removeHistoryEntry, settings, setActiveSidebarId } = useContext(BrowserContext);
  const { navigateActiveTab } = useTabs();
  const [query, setQuery] = useState('');

  const filtered = history.filter(h =>
    h.title?.toLowerCase().includes(query.toLowerCase()) ||
    h.url?.toLowerCase().includes(query.toLowerCase())
  );

  const formatDate = (iso) => {
    const d = new Date(iso);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    if (isToday) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' · ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="space-y-4 animate-fade-in h-full flex flex-col text-[var(--text-primary)]">
      <div className="border-b border-[var(--border-color)] pb-3 flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
            <HistoryIcon size={20} style={{ color: settings.accentColor }} />
            Browsing History
          </h2>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">{history.length} entries</p>
        </div>
        {history.length > 0 && (
          <button
            onClick={clearHistory}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium rounded-lg text-red-400 hover:bg-red-500/10 border border-red-500/20 hover:border-red-500/40 transition-all"
          >
            <Trash2 size={13} /> Clear All
          </button>
        )}
      </div>

      <div className="relative shrink-0">
        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          type="text"
          placeholder="Search history..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full h-9 pl-9 pr-3 rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors"
        />
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="space-y-1">
          {filtered.map(hist => (
            <div
              key={hist.id}
              onClick={() => {
                navigateActiveTab(hist.url);
                setActiveSidebarId(null);
              }}
              className="flex items-center justify-between p-2.5 rounded-lg bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] border border-[var(--border-color)] hover:border-[var(--border-hover)] transition-all cursor-default group"
            >
              <div className="flex-1 min-w-0">
                <span className="text-xs font-medium text-[var(--text-primary)] truncate block">{hist.title}</span>
                <span className="text-[9px] text-[var(--text-muted)] truncate block mt-0.5">{hist.url}</span>
              </div>
              <div className="flex items-center gap-2 ml-3 shrink-0">
                <span className="text-[9px] text-[var(--text-muted)] font-mono">{formatDate(hist.visitedAt)}</span>
                <button
                  onClick={(e) => { e.stopPropagation(); removeHistoryEntry(hist.id); }}
                  className="p-1 rounded text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-all"
                >
                  <X size={11} />
                </button>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="text-center py-16 text-xs text-[var(--text-muted)] italic">
              {query ? 'No history matches your search.' : 'No browsing history yet.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
