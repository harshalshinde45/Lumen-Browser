import React, { useContext, useState, useRef, useCallback } from 'react';
import { Search, Mic, Plus, X, Pencil } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { isInternalUrl, normalizeAddressInput } from '@shared/url';

import WeatherWidget from '../../components/widgets/WeatherWidget';
import NotesWidget from '../../components/widgets/NotesWidget';
import TasksWidget from '../../components/widgets/TasksWidget';
import PomodoroWidget from '../../components/widgets/PomodoroWidget';
import ErrorBoundary from '../../components/ui/ErrorBoundary';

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
  const [hover, setHover] = useState(false);
  const favicon = getFavicon(shortcut.url);

  return (
    <motion.div
      layout
      whileHover={{ scale: 1.04 }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className="relative flex flex-col items-center justify-center p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:bg-[var(--bg-card-hover)] hover:border-[var(--border-hover)] transition-colors cursor-default group select-none shadow-[var(--shadow-card)] text-[var(--text-primary)]"
      onClick={onOpen}
      style={{ minWidth: 100 }}
    >
      <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-2.5 bg-[var(--bg-hover)] overflow-hidden">
        {favicon
          ? <img src={favicon} alt="" className="w-8 h-8 object-contain" onError={(e) => { e.target.style.display = 'none'; }} />
          : <span className="text-xl font-bold text-[var(--text-secondary)]">{shortcut.title.charAt(0)}</span>
        }
      </div>
      <span className="text-[11px] font-medium text-[var(--text-primary)] truncate max-w-[84px] text-center">{shortcut.title}</span>
      {hover && (
        <div className="absolute top-1.5 right-1.5 flex gap-0.5">
          <button
            onClick={(e) => { e.stopPropagation(); onEdit(); }}
            className="p-1 rounded bg-[var(--bg-popover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] shadow-sm"
          >
            <Pencil size={10} />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onRemove(); }}
            className="p-1 rounded bg-[var(--bg-popover)] text-[var(--text-muted)] hover:text-red-400 shadow-sm"
          >
            <X size={10} />
          </button>
        </div>
      )}
    </motion.div>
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
    <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="relative bg-[var(--bg-modal)] border border-[var(--border-color)] rounded-2xl p-6 w-[340px] shadow-[var(--shadow-popover)] z-10 text-[var(--text-primary)]"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-sm font-bold text-[var(--text-primary)] mb-1">{initialData ? 'Edit Shortcut' : 'Add Shortcut'}</h3>
        <p className="text-[11px] text-[var(--text-muted)] mb-4">{initialData ? 'Update shortcut details.' : 'Add a website to your dashboard shortcuts.'}</p>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            autoFocus
            type="text"
            placeholder="Name (e.g. YouTube)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full h-9 px-3 rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
          />
          <input
            type="text"
            placeholder="URL (e.g. youtube.com)"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="w-full h-9 px-3 rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
          />
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="px-4 py-1.5 rounded-lg text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">Cancel</button>
            <button type="submit" className="px-4 py-1.5 rounded-lg text-xs font-semibold text-[var(--text-inverse)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] transition-colors shadow-sm">{initialData ? 'Save' : 'Add'}</button>
          </div>
        </form>
      </motion.div>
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
  const { settings, shortcuts, addShortcut, removeShortcut, updateShortcut, setActiveSidebarId, activeProfile, isPrivate } = useContext(BrowserContext);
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

  return (
    <div className="flex flex-col h-full items-center w-full">
      <AnimatePresence>
        {showAddModal && <AddShortcutModal onClose={() => setShowAddModal(false)} onAdd={addShortcut} />}
        {editingShortcut && (
          <AddShortcutModal
            initialData={editingShortcut}
            onClose={() => setEditingShortcut(null)}
            onAdd={(data) => { updateShortcut(editingShortcut.id, data); setEditingShortcut(null); }}
          />
        )}
      </AnimatePresence>

      {/* Greeting or Private Browsing Banner */}
      {isPrivate ? (
        <div className="w-full text-center mt-4 mb-6 shrink-0">
          <h1 className="text-[28px] font-bold text-violet-300 tracking-tight">
            🕶️ Private Browsing
          </h1>
          <p className="text-[12px] text-[var(--text-secondary)] mt-1.5 max-w-md mx-auto">
            Uses an isolated in-memory Electron session. History, search queries, cookies, and site storage are cleared when this window closes.
          </p>
        </div>
      ) : (
        settings.showGreeting && (
          <div className="w-full text-center mt-4 mb-6 shrink-0">
            <h1 className="text-[30px] font-bold text-[var(--text-primary)] tracking-tight">
              {getGreeting()}
            </h1>
            <p className="text-[13px] text-[var(--text-secondary)] mt-1.5">
              {activeProfile?.name ? `${activeProfile.name} · ` : ''}Let's make today productive.
            </p>
          </div>
        )
      )}

      {/* Search Bar */}
      <form onSubmit={handleSearch} className="w-full max-w-xl relative mb-8 shrink-0">
        <button
          type="submit"
          title="Search"
          className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
        >
          <Search size={16} />
        </button>
        <input
          ref={searchRef}
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={`Search the web with ${settings.searchEngineName || 'Google'} or enter a URL...`}
          className="w-full h-12 pl-11 pr-12 rounded-full bg-[var(--bg-card)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--border-accent)] focus:bg-[var(--bg-input-focus)] shadow-[var(--shadow-card)] transition-all"
        />
        <button
          type="button"
          onClick={handleVoiceSearch}
          title="Voice search"
          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
        >
          <Mic size={15} />
        </button>
      </form>

      {/* Shortcuts Grid */}
      <div className="w-full mb-6 shrink-0">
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
          <motion.div
            whileHover={{ scale: 1.04 }}
            onClick={() => setShowAddModal(true)}
            className="flex flex-col items-center justify-center p-4 rounded-2xl border border-dashed border-[var(--border-color)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-card-hover)] transition-all cursor-default text-[var(--text-muted)] hover:text-[var(--text-primary)] select-none"
            style={{ minWidth: 100 }}
          >
            <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-2.5">
              <Plus size={22} />
            </div>
            <span className="text-[11px] font-medium">Add Shortcut</span>
          </motion.div>
        </div>
      </div>

      {/* Widget Grid */}
      <div className="w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6 shrink-0">
        {settings.showWeather && <ErrorBoundary name="Weather"><WeatherWidget /></ErrorBoundary>}
        {settings.showTasks && <ErrorBoundary name="Tasks"><TasksWidget /></ErrorBoundary>}
        {settings.showNotes && <ErrorBoundary name="Notes"><NotesWidget /></ErrorBoundary>}
        {settings.showPomodoro && <ErrorBoundary name="Pomodoro"><PomodoroWidget /></ErrorBoundary>}
      </div>
    </div>
  );
}
