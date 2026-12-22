import React, { useContext, useState, useRef, useCallback, useMemo } from 'react';
import { Search, Mic, Plus, X, Pencil, Shield, Clock } from 'lucide-react';
import { isInternalUrl, normalizeAddressInput } from '@shared/url';

import WeatherWidget from '../../components/widgets/WeatherWidget';
import NotesWidget from '../../components/widgets/NotesWidget';
import TasksWidget from '../../components/widgets/TasksWidget';
import PomodoroWidget from '../../components/widgets/PomodoroWidget';
import ErrorBoundary from '../../components/ui/ErrorBoundary';
import Button from '../../components/ui/Button';
import LumenLogo from '../../components/ui/LumenLogo';

import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';

function getFavicon(url) {
  try {
    const hostname = new URL(url).hostname;
    return `https://www.google.com/s2/favicons?sz=64&domain=${hostname}`;
  } catch {
    return null;
  }
}

function ShortcutCard({ shortcut, onRemove, onEdit, onOpen }) {
  const [imgFailed, setImgFailed] = useState(false);
  const favicon = getFavicon(shortcut.url);

  return (
    <div className="relative group">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open shortcut ${shortcut.title}`}
        className="w-[104px] flex flex-col items-center justify-center p-3.5 rounded-[var(--radius-lg)] bg-[var(--bg-card)] border border-[var(--border-color)] hover:bg-[var(--bg-card-hover)] hover:border-[var(--border-hover)] transition-colors shadow-[var(--shadow-sm)] text-[var(--text-primary)]"
      >
        <div className="w-10 h-10 rounded-[var(--radius-md)] flex items-center justify-center mb-2 bg-[var(--bg-hover)] overflow-hidden">
          {favicon && !imgFailed ? (
            <img
              src={favicon}
              alt=""
              className="w-6 h-6 object-contain"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <span className="text-sm font-semibold text-[var(--accent)]">
              {shortcut.title.charAt(0).toUpperCase()}
            </span>
          )}
        </div>
        <span className="text-xs font-medium text-[var(--text-primary)] truncate w-full text-center">
          {shortcut.title}
        </span>
      </button>

      <div className="absolute top-1.5 right-1.5 flex gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
        <button
          type="button"
          aria-label={`Edit ${shortcut.title}`}
          onClick={(e) => { e.stopPropagation(); onEdit(); }}
          className="p-1 rounded-[var(--radius-sm)] bg-[var(--bg-popover)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] shadow-sm"
        >
          <Pencil size={11} />
        </button>
        <button
          type="button"
          aria-label={`Remove ${shortcut.title}`}
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          className="p-1 rounded-[var(--radius-sm)] bg-[var(--bg-popover)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-red-400 shadow-sm"
        >
          <X size={11} />
        </button>
      </div>
    </div>
  );
}

function AddShortcutModal({ onClose, onAdd, initialData }) {
  const [title, setTitle] = useState(initialData ? initialData.title : '');
  const [url, setUrl] = useState(initialData ? initialData.url : '');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (title.trim() && url.trim()) {
      const normalized = normalizeAddressInput(url.trim());
      if (normalized && !normalized.isSearch) {
        onAdd({ title: title.trim(), url: normalized.url, domain: normalized.displayTitle });
        onClose();
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={initialData ? 'Edit Shortcut' : 'Add Shortcut'}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[360px] rounded-[var(--radius-lg)] bg-[var(--bg-modal)] border border-[var(--border-hover)] p-5 shadow-[var(--shadow-popover)] text-[var(--text-primary)]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          {initialData ? 'Edit Shortcut' : 'Add Shortcut'}
        </h2>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5 mb-4">
          {initialData ? 'Update shortcut name or destination URL.' : 'Add a website to your New Tab shortcuts.'}
        </p>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            autoFocus
            type="text"
            aria-label="Shortcut name"
            placeholder="Name (e.g. GitHub)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full h-9 px-3 rounded-[var(--radius-md)] bg-[var(--bg-input)] border border-[var(--border-color)] text-[13px] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
          />
          <input
            type="text"
            aria-label="Shortcut URL"
            placeholder="URL (e.g. github.com)"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="w-full h-9 px-3 rounded-[var(--radius-md)] bg-[var(--bg-input)] border border-[var(--border-color)] text-[13px] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
          />
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="ghost" size="md" onClick={onClose}>Cancel</Button>
            <Button variant="primary" size="md" type="submit">
              {initialData ? 'Save' : 'Add Shortcut'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export default function NewTabPage() {
  const {
    settings,
    shortcuts,
    history,
    addShortcut,
    removeShortcut,
    updateShortcut,
    setActiveSidebarId,
    activeProfile,
    isPrivate,
  } = useContext(BrowserContext);
  const { navigateActiveTab } = useTabs();
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingShortcut, setEditingShortcut] = useState(null);
  const searchRef = useRef(null);

  const navigate = useCallback(
    (rawValue) => {
      const val = rawValue.trim();
      if (!val) return;
      const normalized = normalizeAddressInput(val, settings.searchEngine);
      if (!normalized) return;

      navigateActiveTab(val, { searchEngine: settings.searchEngine });
      if (!isInternalUrl(normalized.url)) {
        setActiveSidebarId(null);
      }
      searchRef.current?.blur();
    },
    [navigateActiveTab, settings.searchEngine, setActiveSidebarId]
  );

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(searchQuery);
    setSearchQuery('');
  };

  const openShortcut = (shortcut) => {
    navigateActiveTab(shortcut.url, { searchEngine: settings.searchEngine });
    setActiveSidebarId(null);
  };

  const handleVoiceSearch = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      searchRef.current?.focus();
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript;
      if (transcript) {
        setSearchQuery(transcript);
        navigate(transcript);
      }
    };
    recognition.onerror = () => searchRef.current?.focus();
    recognition.start();
  };

  const recentSites = useMemo(() => {
    if (isPrivate || !Array.isArray(history)) return [];
    const seen = new Set(shortcuts.map((s) => s.url));
    const list = [];
    for (const h of history) {
      if (!h.url || isInternalUrl(h.url) || seen.has(h.url)) continue;
      seen.add(h.url);
      list.push(h);
      if (list.length >= 4) break;
    }
    return list;
  }, [history, shortcuts, isPrivate]);

  const hasWidgets =
    settings.showWeather || settings.showTasks || settings.showNotes || settings.showPomodoro;

  return (
    <div className="flex flex-col items-center w-full max-w-4xl mx-auto py-6">
      {showAddModal && (
        <AddShortcutModal onClose={() => setShowAddModal(false)} onAdd={addShortcut} />
      )}
      {editingShortcut && (
        <AddShortcutModal
          initialData={editingShortcut}
          onClose={() => setEditingShortcut(null)}
          onAdd={(data) => {
            updateShortcut(editingShortcut.id, data);
            setEditingShortcut(null);
          }}
        />
      )}

      {/* Calm Header */}
      {isPrivate ? (
        <div className="w-full text-center mt-2 mb-7 shrink-0">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-[var(--radius-md)] bg-[var(--bg-active)] text-[var(--accent)] border border-[var(--border-accent)] mb-3">
            <Shield size={20} aria-hidden="true" />
          </div>
          <h1 className="text-[26px] font-semibold text-[var(--text-primary)] tracking-tight">
            Private Browsing
          </h1>
          <p className="text-[13px] text-[var(--text-secondary)] mt-1.5 max-w-md mx-auto leading-relaxed">
            Isolated in-memory Electron session. History, search queries, cookies, and site data are discarded when this window closes.
          </p>
        </div>
      ) : (
        settings.showGreeting && (
          <div className="w-full text-center mt-2 mb-7 shrink-0">
            <div className="inline-flex items-center gap-2 text-[var(--accent)] mb-2">
              <LumenLogo size={20} />
            </div>
            <h1 className="text-[28px] font-semibold text-[var(--text-primary)] tracking-tight">
              {getGreeting()}
            </h1>
            <p className="text-[13px] text-[var(--text-secondary)] mt-1">
              {activeProfile?.name ? `${activeProfile.name} · ` : ''}Where to next?
            </p>
          </div>
        )
      )}

      {/* Prominent Search / Address Input */}
      <form onSubmit={handleSearch} className="w-full max-w-2xl relative mb-7 shrink-0">
        <div className="flex items-center w-full h-12 rounded-[var(--radius-lg)] bg-[var(--bg-card)] border border-[var(--border-color)] focus-within:border-[var(--accent)] focus-within:ring-2 focus-within:ring-[var(--accent)]/15 shadow-[var(--shadow-card)] px-3.5 transition-all">
          <button
            type="submit"
            aria-label="Search the web"
            title="Search"
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors mr-2.5 shrink-0"
          >
            <Search size={16} />
          </button>
          <input
            ref={searchRef}
            type="text"
            aria-label="Search the web or enter a URL"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search the web with ${settings.searchEngineName || 'Google'} or enter a URL...`}
            className="flex-1 min-w-0 bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none"
          />
          <span className="hidden sm:inline-flex px-2 py-0.5 mr-2 rounded-[var(--radius-sm)] bg-[var(--bg-hover)] text-[11px] font-medium text-[var(--text-secondary)] shrink-0">
            {settings.searchEngineName || 'Google'}
          </span>
          <button
            type="button"
            onClick={handleVoiceSearch}
            aria-label="Voice search"
            title="Voice search"
            className="p-1.5 rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors shrink-0"
          >
            <Mic size={15} />
          </button>
        </div>
      </form>

      {/* Customizable Shortcuts Row */}
      <section aria-label="Shortcuts" className="w-full mb-7 shrink-0">
        <div className="flex flex-wrap gap-3 justify-center">
          {shortcuts.map((sc) => (
            <ShortcutCard
              key={sc.id}
              shortcut={sc}
              onOpen={() => openShortcut(sc)}
              onRemove={() => removeShortcut(sc.id)}
              onEdit={() => setEditingShortcut(sc)}
            />
          ))}
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            aria-label="Add Shortcut"
            className="w-[104px] flex flex-col items-center justify-center p-3.5 rounded-[var(--radius-lg)] border border-dashed border-[var(--border-hover)] hover:border-[var(--accent)] hover:bg-[var(--bg-card)] transition-colors text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <div className="w-10 h-10 rounded-[var(--radius-md)] flex items-center justify-center mb-2">
              <Plus size={18} />
            </div>
            <span className="text-xs font-medium">Add Shortcut</span>
          </button>
        </div>
      </section>

      {/* Recently Visited Strip (only appears once user has browsing history) */}
      {recentSites.length > 0 && (
        <section aria-label="Recently visited" className="w-full mb-7 shrink-0">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] mb-2 px-0.5">
            <Clock size={12} aria-hidden="true" />
            <span>Jump Back In</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {recentSites.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  navigateActiveTab(item.url);
                  setActiveSidebarId(null);
                }}
                className="p-2.5 rounded-[var(--radius-md)] bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-card-hover)] text-left transition-colors min-w-0"
              >
                <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                  {item.title}
                </div>
                <div className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">
                  {item.url.replace(/^https?:\/\/(www\.)?/, '')}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Auto-Balancing Optional Widgets Grid */}
      {hasWidgets && (
        <section
          aria-label="Optional productivity widgets"
          className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-3.5 mb-6 shrink-0"
        >
          {settings.showWeather && <ErrorBoundary name="Weather"><WeatherWidget /></ErrorBoundary>}
          {settings.showTasks && <ErrorBoundary name="Tasks"><TasksWidget /></ErrorBoundary>}
          {settings.showNotes && <ErrorBoundary name="Notes"><NotesWidget /></ErrorBoundary>}
          {settings.showPomodoro && <ErrorBoundary name="Pomodoro"><PomodoroWidget /></ErrorBoundary>}
        </section>
      )}
    </div>
  );
}
