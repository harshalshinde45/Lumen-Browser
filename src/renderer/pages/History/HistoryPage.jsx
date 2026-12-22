import React, { useContext, useState, useEffect } from 'react';
import { History as HistoryIcon, X, Trash2, Search } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';

const DATE_FILTERS = [
  { id: 'all', label: 'All Time' },
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'Last 7 Days' },
  { id: 'month', label: 'Last 30 Days' },
];

export default function HistoryPage() {
  const { history, queryHistory, clearHistory, removeHistoryEntry, settings, setActiveSidebarId } = useContext(BrowserContext);
  const { navigateActiveTab } = useTabs();
  const [query, setQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('all');
  const [items, setItems] = useState(history);

  useEffect(() => {
    let active = true;
    queryHistory({ query, dateFilter, limit: 500 })
      .then((res) => {
        if (active) setItems(res);
      })
      .catch(() => {
        if (active) setItems(history);
      });
    return () => {
      active = false;
    };
  }, [query, dateFilter, history, queryHistory]);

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
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">{items.length} entries</p>
        </div>
        {history.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => clearHistory('hour')}
              className="px-2.5 py-1.5 text-[11px] font-medium rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] border border-[var(--border-color)] transition-all"
            >
              Clear Last Hour
            </button>
            <button
              onClick={() => clearHistory('all')}
              className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium rounded-lg text-red-400 hover:bg-red-500/10 border border-red-500/20 hover:border-red-500/40 transition-all"
            >
              <Trash2 size={13} /> Clear All
            </button>
          </div>
        )}
      </div>

      {/* Search + Date Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-2 shrink-0">
        <div className="relative flex-1">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            placeholder="Search history..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full h-9 pl-9 pr-3 rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors"
          />
        </div>
        <div className="flex items-center gap-1 bg-[var(--bg-input)] p-1 rounded-lg border border-[var(--border-color)] shrink-0">
          {DATE_FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setDateFilter(f.id)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                dateFilter === f.id
                  ? 'bg-[var(--bg-card)] text-[var(--accent)] shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="space-y-1">
          {items.map((hist) => (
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
                {hist.visitCount > 1 && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-[var(--text-muted)] font-mono">
                    {hist.visitCount}×
                  </span>
                )}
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
          {items.length === 0 && (
            <div className="text-center py-16 text-xs text-[var(--text-muted)] italic">
              {query || dateFilter !== 'all' ? 'No history matches your filter.' : 'No browsing history yet.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
