import React, { useContext, useState, useEffect, useMemo } from 'react';
import { History as HistoryIcon, X, Trash2, Search } from 'lucide-react';
import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';
import InternalPageShell from '../../components/ui/InternalPageShell';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import EmptyState from '../../components/ui/EmptyState';

const DATE_FILTERS = [
  { id: 'all', label: 'All Time' },
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'Last 7 Days' },
  { id: 'month', label: 'Last 30 Days' },
];

function getDayGroupLabel(iso) {
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return 'Today';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

export default function HistoryPage() {
  const { history, queryHistory, clearHistory, removeHistoryEntry, setActiveSidebarId } = useContext(BrowserContext);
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

  const groupedItems = useMemo(() => {
    const groups = [];
    const map = new Map();
    for (const entry of items) {
      const label = getDayGroupLabel(entry.visitedAt);
      if (!map.has(label)) {
        const grp = { label, entries: [] };
        map.set(label, grp);
        groups.push(grp);
      }
      map.get(label).entries.push(entry);
    }
    return groups;
  }, [items]);

  const formatTime = (iso) =>
    new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <InternalPageShell
      icon={HistoryIcon}
      title="Browsing History"
      subtitle={`${items.length} ${items.length === 1 ? 'entry' : 'entries'} recorded in SQLite`}
      actions={
        history.length > 0 && (
          <>
            <Button variant="secondary" size="sm" onClick={() => clearHistory('hour')}>
              Clear Last Hour
            </Button>
            <Button variant="danger" size="sm" onClick={() => clearHistory('all')}>
              <Trash2 size={13} /> Clear All
            </Button>
          </>
        )
      }
    >
      {/* Search + Date Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-2.5 mb-4 shrink-0">
        <Input
          icon={Search}
          type="text"
          aria-label="Search browsing history"
          placeholder="Search history by title or URL..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="flex-1"
        />
        <div
          role="group"
          aria-label="Filter history by date"
          className="flex items-center gap-1 bg-[var(--bg-card)] p-1 rounded-[var(--radius-md)] border border-[var(--border-color)] shrink-0"
        >
          {DATE_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setDateFilter(f.id)}
              aria-pressed={dateFilter === f.id}
              className={`px-2.5 py-1 rounded-[var(--radius-sm)] text-xs font-medium transition-colors ${
                dateFilter === f.id
                  ? 'bg-[var(--bg-active)] text-[var(--accent)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grouped History List */}
      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-5 pb-4">
        {items.length === 0 ? (
          <EmptyState
            icon={HistoryIcon}
            title={query || dateFilter !== 'all' ? 'No matching history' : 'No browsing history yet'}
            description={
              query || dateFilter !== 'all'
                ? 'Try adjusting your search query or date filter.'
                : 'Websites you visit will be logged here with timestamps and visit counts.'
            }
          />
        ) : (
          groupedItems.map((group) => (
            <section key={group.label} className="space-y-1.5">
              <h2 className="text-xs font-semibold text-[var(--text-secondary)] px-1">
                {group.label}
              </h2>
              <div className="rounded-[var(--radius-lg)] border border-[var(--border-color)] bg-[var(--bg-card)] divide-y divide-[var(--border-color)] overflow-hidden">
                {group.entries.map((hist) => (
                  <div
                    key={hist.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-[var(--bg-card-hover)] transition-colors group"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        navigateActiveTab(hist.url);
                        setActiveSidebarId(null);
                      }}
                      className="flex-1 min-w-0 text-left rounded-[var(--radius-sm)]"
                    >
                      <div className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                        {hist.title}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
                        {hist.url}
                      </div>
                    </button>
                    <div className="flex items-center gap-2.5 shrink-0">
                      {hist.visitCount > 1 && (
                        <span className="text-[11px] px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-[var(--text-secondary)] font-mono tabular-nums">
                          {hist.visitCount}×
                        </span>
                      )}
                      <span className="text-[11px] text-[var(--text-muted)] font-mono tabular-nums">
                        {formatTime(hist.visitedAt)}
                      </span>
                      <Button
                        variant="icon"
                        size="sm"
                        onClick={() => removeHistoryEntry(hist.id)}
                        aria-label={`Remove ${hist.title} from history`}
                        title="Delete entry"
                        className="opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-red-400 hover:bg-red-500/10"
                      >
                        <X size={12} />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </InternalPageShell>
  );
}
