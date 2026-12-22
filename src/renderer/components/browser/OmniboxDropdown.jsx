import React from 'react';
import { Bookmark, Globe, Search, Clock, TrendingUp } from 'lucide-react';
import { isLikelyUrl, normalizeAddressInput } from '@shared/url';

function SuggestionIcon({ type }) {
  switch (type) {
    case 'history':  return <Clock size={13} className="text-[var(--text-muted)]" />;
    case 'bookmark': return <Bookmark size={13} className="text-[var(--accent)]" />;
    case 'search':   return <Search size={13} className="text-[var(--text-muted)]" />;
    case 'url':      return <Globe size={13} className="text-emerald-500" />;
    default:         return <TrendingUp size={13} className="text-[var(--text-muted)]" />;
  }
}

export function buildSuggestions(query, history, bookmarks) {
  if (!query || query.trim().length === 0) return [];
  const q = query.toLowerCase().trim();
  const seen = new Set();
  const results = [];

  // History matches
  const histMatches = (history || [])
    .filter((h) => h.title?.toLowerCase().includes(q) || h.url?.toLowerCase().includes(q))
    .slice(0, 4);

  histMatches.forEach((h) => {
    if (!seen.has(h.url)) {
      seen.add(h.url);
      results.push({ type: 'history', label: h.title || h.url, sublabel: h.url, value: h.url });
    }
  });

  // Bookmark matches
  const bmMatches = (bookmarks || [])
    .filter((b) => b.title?.toLowerCase().includes(q) || b.url?.toLowerCase().includes(q))
    .slice(0, 3);

  bmMatches.forEach((b) => {
    if (!seen.has(b.url)) {
      seen.add(b.url);
      results.push({ type: 'bookmark', label: b.title || b.url, sublabel: b.url, value: b.url });
    }
  });

  // URL shorthand via unified @shared/url
  if (isLikelyUrl(q)) {
    const normalized = normalizeAddressInput(q);
    if (normalized && !seen.has(normalized.url)) {
      results.push({ type: 'url', label: normalized.url, sublabel: 'Go to website', value: normalized.url });
    }
  }

  // Search suggestion always last
  results.push({ type: 'search', label: query, sublabel: 'Search the web', value: `__search__${query}` });

  return results;
}

export default function OmniboxDropdown({ suggestions, activeIndex, onSelect, onMouseOver }) {
  if (!suggestions || suggestions.length === 0) return null;

  return (
    <div
      className="absolute top-full left-0 right-0 mt-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-popover)] shadow-[var(--shadow-popover)] z-50 overflow-hidden animate-fade-in"
      onMouseDown={(e) => e.preventDefault()}
    >
      {suggestions.map((s, i) => (
        <button
          key={`${s.type}-${s.value}-${i}`}
          onMouseDown={() => onSelect(s.value)}
          onMouseEnter={() => onMouseOver?.(i)}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-left transition-colors group ${
            i === activeIndex ? 'bg-[var(--bg-hover)]' : 'hover:bg-[var(--bg-hover)]'
          }`}
        >
          <span className="shrink-0 w-5 flex items-center justify-center">
            <SuggestionIcon type={s.type} />
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-[12px] font-medium text-[var(--text-primary)] truncate">{s.label}</div>
            {s.sublabel && s.sublabel !== s.label && (
              <div className="text-[10px] text-[var(--text-muted)] truncate mt-0.5">{s.sublabel}</div>
            )}
          </div>
          {s.type === 'bookmark' && (
            <span className="text-[9px] font-semibold uppercase tracking-wider text-[var(--accent)] shrink-0 bg-[var(--accent)]/10 px-1.5 py-0.5 rounded">
              Bookmark
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
