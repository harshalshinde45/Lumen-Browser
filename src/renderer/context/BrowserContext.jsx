import React, { createContext, useState, useEffect, useCallback } from 'react';
import { SEARCH_ENGINES as SHARED_SEARCH_ENGINES, DEFAULT_SEARCH_ENGINE_URL, INTERNAL_NEWTAB_URL } from '@shared/url';
import { profilesData } from '../data/mockData';
import { themes } from '../data/themes';

export const BrowserContext = createContext(null);
export const SEARCH_ENGINES = SHARED_SEARCH_ENGINES;

const DEFAULT_SETTINGS = {
  theme: 'obsidian-glass',
  themeMode: 'dark', // 'dark' | 'light' | 'system'
  darkMode: true,
  accentColor: '#7C5CFF',
  blurAmount: 20,
  transparency: 0.04,
  borderRadius: 16,
  layoutDensity: 'comfortable', // 'comfortable' | 'compact'
  sidebarWidth: 240,
  isSidebarCollapsed: false,
  homepage: INTERNAL_NEWTAB_URL,
  searchEngine: DEFAULT_SEARCH_ENGINE_URL,
  searchEngineName: 'Google',
  wallpaper: '',
  animationsEnabled: true,
  showGreeting: true,
  showWeather: true,
  showTasks: true,
  showNotes: true,
  showPomodoro: true,
};

const DEFAULT_WORKSPACES = [
  { id: 'w-study', label: 'Study', icon: 'FileText', color: '#EAB308' },
  { id: 'w-work', label: 'Work', icon: 'Monitor', color: '#3B82F6' },
  { id: 'w-ent', label: 'Entertainment', icon: 'Play', color: '#EC4899' },
  { id: 'w-shop', label: 'Shopping', icon: 'Package', color: '#F97316' },
  { id: 'w-social', label: 'Social', icon: 'Users', color: '#06B6D4' },
];

const loadState = (key, defaultData) => {
  try {
    const item = window.localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultData;
  } catch {
    return defaultData;
  }
};

const saveState = (key, value) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`[BrowserContext] Failed to persist ${key}:`, err);
  }
};

// Map theme variables from themes.js cleanly onto Lumen's active CSS tokens
const THEME_TOKEN_MAP = {
  '--bg-primary': '--bg-app',
  '--bg-secondary': '--bg-surface',
  '--bg-card': '--bg-card',
  '--bg-card-hover': '--bg-card-hover',
  '--text-primary': '--text-primary',
  '--text-secondary': '--text-secondary',
  '--text-muted': '--text-muted',
  '--border-color': '--border-color',
  '--border-hover': '--border-hover',
  '--border-accent': '--border-accent',
  '--shadow-accent': '--shadow-accent',
  '--accent-hover': '--accent-hover',
};

export function BrowserProvider({ children }) {
  const [activeSidebarId, setActiveSidebarId] = useState('home');
  const [settings, setSettings] = useState(() => ({
    ...DEFAULT_SETTINGS,
    ...loadState('lumen_settings', DEFAULT_SETTINGS),
  }));
  const [workspaces, setWorkspaces] = useState(() => loadState('lumen_workspaces', DEFAULT_WORKSPACES));
  const [activeWorkspaceId, setActiveWorkspaceId] = useState(() => loadState('lumen_activeWorkspace', 'w-study'));
  const [profiles, setProfiles] = useState(() => loadState('lumen_profiles', profilesData));
  const [downloads, setDownloads] = useState(() => loadState('lumen_downloads', []));
  const [history, setHistory] = useState(() => loadState('lumen_history', []));
  const [bookmarks, setBookmarks] = useState(() => loadState('lumen_bookmarks', []));
  const [tasks, setTasks] = useState(() => loadState('lumen_tasks', []));
  const [notes, setNotes] = useState(() => loadState('lumen_notes', []));
  const [shortcuts, setShortcuts] = useState(() => loadState('lumen_shortcuts', []));

  const activeProfile = profiles.find((p) => p.isActive) || profiles[0];
  const currentTheme = themes.find((t) => t.id === settings.theme) || themes[0];

  // Apply theme mode, preset palette variables, and custom overrides
  useEffect(() => {
    const applyTheme = () => {
      const mode = settings.themeMode || (settings.darkMode ? 'dark' : 'light');
      let resolved = mode;
      if (mode === 'system') {
        resolved = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
      const root = document.documentElement;
      root.setAttribute('data-theme', resolved);

      // Clear any previous preset inline overrides first so light/dark base tokens work cleanly
      Object.values(THEME_TOKEN_MAP).forEach((cssVar) => root.style.removeProperty(cssVar));

      // Apply active preset theme tokens when preset polarity matches resolved mode
      const preset = themes.find((t) => t.id === settings.theme);
      if (preset && ((resolved === 'dark' && preset.isDark) || (resolved === 'light' && !preset.isDark))) {
        Object.entries(THEME_TOKEN_MAP).forEach(([srcKey, destVar]) => {
          if (preset.variables?.[srcKey]) {
            root.style.setProperty(destVar, preset.variables[srcKey]);
          }
        });
      }

      root.style.setProperty('--glass-blur', `${settings.blurAmount ?? 20}px`);
      root.style.setProperty('--glass-opacity', String(settings.transparency ?? 0.04));
      root.style.setProperty('--radius-lg', `${settings.borderRadius ?? 16}px`);

      if (settings.accentColor) {
        root.style.setProperty('--accent', settings.accentColor);
        const hex = settings.accentColor.replace('#', '');
        if (hex.length === 6) {
          const r = parseInt(hex.substring(0, 2), 16);
          const g = parseInt(hex.substring(2, 4), 16);
          const b = parseInt(hex.substring(4, 6), 16);
          root.style.setProperty('--accent-rgb', `${r}, ${g}, ${b}`);
        }
      }
    };

    applyTheme();

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      if (settings.themeMode === 'system') applyTheme();
    };

    mediaQuery.addEventListener?.('change', handleChange);
    return () => mediaQuery.removeEventListener?.('change', handleChange);
  }, [settings]);

  // Persistence hooks (Phase 3 will migrate history/bookmarks/settings to SQLite)
  useEffect(() => { saveState('lumen_settings', settings); }, [settings]);
  useEffect(() => { saveState('lumen_workspaces', workspaces); }, [workspaces]);
  useEffect(() => { saveState('lumen_activeWorkspace', activeWorkspaceId); }, [activeWorkspaceId]);
  useEffect(() => { saveState('lumen_profiles', profiles); }, [profiles]);
  useEffect(() => { saveState('lumen_downloads', downloads); }, [downloads]);
  useEffect(() => { saveState('lumen_history', history); }, [history]);
  useEffect(() => { saveState('lumen_bookmarks', bookmarks); }, [bookmarks]);
  useEffect(() => { saveState('lumen_tasks', tasks); }, [tasks]);
  useEffect(() => { saveState('lumen_notes', notes); }, [notes]);
  useEffect(() => { saveState('lumen_shortcuts', shortcuts); }, [shortcuts]);

  const updateSettings = useCallback((updates) => {
    setSettings((prev) => {
      const next = { ...prev, ...updates };
      if (updates.themeMode) {
        next.darkMode = updates.themeMode === 'dark';
      } else if (updates.darkMode !== undefined) {
        next.themeMode = updates.darkMode ? 'dark' : 'light';
      }
      return next;
    });
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const setTheme = useCallback(
    (themeId) => {
      const theme = themes.find((t) => t.id === themeId);
      if (!theme) return;
      const isDark = theme.isDark;
      updateSettings({
        theme: themeId,
        themeMode: isDark ? 'dark' : 'light',
        darkMode: isDark,
        accentColor: theme.variables?.['--accent'] || '#7C5CFF',
      });
    },
    [updateSettings]
  );

  // Workspaces
  const addWorkspace = useCallback((label) => {
    const id = `w-${Date.now()}`;
    setWorkspaces((prev) => [...prev, { id, label, icon: 'Folder', color: '#8B5CF6' }]);
    setActiveWorkspaceId(id);
  }, []);
  const renameWorkspace = useCallback((id, label) => {
    setWorkspaces((prev) => prev.map((w) => (w.id === id ? { ...w, label } : w)));
  }, []);
  const deleteWorkspace = useCallback(
    (id) => {
      setWorkspaces((prev) => {
        const filtered = prev.filter((w) => w.id !== id);
        if (activeWorkspaceId === id && filtered.length > 0) {
          setActiveWorkspaceId(filtered[0].id);
        }
        return filtered;
      });
    },
    [activeWorkspaceId]
  );
  const switchWorkspace = useCallback(
    (id) => {
      if (workspaces.some((w) => w.id === id)) setActiveWorkspaceId(id);
    },
    [workspaces]
  );

  // Bookmarks (with URL deduplication)
  const addBookmark = useCallback((bookmark) => {
    setBookmarks((prev) => {
      if (prev.some((bm) => bm.url === bookmark.url)) return prev;
      return [{ id: `bm-${Date.now()}`, isPinned: false, ...bookmark }, ...prev];
    });
  }, []);
  const updateBookmark = useCallback((id, updates) => {
    setBookmarks((prev) => prev.map((bm) => (bm.id === id ? { ...bm, ...updates } : bm)));
  }, []);
  const removeBookmark = useCallback((id) => setBookmarks((prev) => prev.filter((bm) => bm.id !== id)), []);
  const toggleBookmarkPin = useCallback((id) => {
    setBookmarks((prev) => prev.map((bm) => (bm.id === id ? { ...bm, isPinned: !bm.isPinned } : bm)));
  }, []);

  // History (recorded strictly once from Main Process did-navigate)
  const addHistoryEntry = useCallback((entry) => {
    if (!entry?.url || entry.url.startsWith('lumen://')) return;
    setHistory((prev) => {
      // Avoid duplicate consecutive entries within 2 seconds for identical URL
      const latest = prev[0];
      if (
        latest &&
        latest.url === entry.url &&
        Math.abs(Date.now() - new Date(latest.visitedAt).getTime()) < 2000
      ) {
        return prev;
      }
      return [
        {
          id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          visitedAt: entry.visitedAt || new Date().toISOString(),
          title: entry.title || entry.url,
          url: entry.url,
        },
        ...prev,
      ].slice(0, 500);
    });
  }, []);
  const removeHistoryEntry = useCallback((id) => setHistory((prev) => prev.filter((h) => h.id !== id)), []);
  const clearHistory = useCallback(() => setHistory([]), []);

  // Downloads (real Electron download integration lands in Phase 5)
  const removeDownload = useCallback((id) => setDownloads((prev) => prev.filter((dl) => dl.id !== id)), []);

  // Profiles (real Electron session isolation lands in Phase 4)
  const changeProfile = useCallback((profileId) => {
    setProfiles((prev) => prev.map((p) => ({ ...p, isActive: p.id === profileId })));
  }, []);

  // Tasks
  const addTask = useCallback((text, category = 'General', priority = 'medium') => {
    setTasks((prev) => [...prev, { id: `task-${Date.now()}`, text, completed: false, category, priority }]);
  }, []);
  const toggleTask = useCallback((id) => setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))), []);
  const editTask = useCallback((id, text) => setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, text } : t))), []);
  const removeTask = useCallback((id) => setTasks((prev) => prev.filter((t) => t.id !== id)), []);

  // Notes
  const addNote = useCallback((title, content, category = 'General') => {
    setNotes((prev) => [{ id: `note-${Date.now()}`, title, content, category, updatedAt: new Date().toISOString() }, ...prev]);
  }, []);
  const updateNote = useCallback((id, updates) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, ...updates, updatedAt: new Date().toISOString() } : n)));
  }, []);
  const removeNote = useCallback((id) => setNotes((prev) => prev.filter((n) => n.id !== id)), []);

  // Shortcuts
  const addShortcut = useCallback((shortcut) => {
    setShortcuts((prev) => [...prev, { id: `ql-${Date.now()}`, ...shortcut }]);
  }, []);
  const updateShortcut = useCallback((id, updates) => {
    setShortcuts((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)));
  }, []);
  const removeShortcut = useCallback((id) => setShortcuts((prev) => prev.filter((s) => s.id !== id)), []);
  const reorderShortcuts = useCallback((newOrder) => setShortcuts(newOrder), []);

  // Clear browsing data
  const clearBrowsingData = useCallback(
    ({ history: clearHist = true, bookmarks: clearBm = false } = {}) => {
      if (clearHist) clearHistory();
      if (clearBm) setBookmarks([]);
    },
    [clearHistory]
  );

  return (
    <BrowserContext.Provider
      value={{
        activeSidebarId,
        setActiveSidebarId,
        settings,
        updateSettings,
        resetSettings,
        themes,
        currentTheme,
        setTheme,
        workspaces,
        activeWorkspaceId,
        addWorkspace,
        renameWorkspace,
        deleteWorkspace,
        switchWorkspace,
        profiles,
        activeProfile,
        changeProfile,
        downloads,
        removeDownload,
        history,
        addHistoryEntry,
        removeHistoryEntry,
        clearHistory,
        bookmarks,
        addBookmark,
        updateBookmark,
        removeBookmark,
        toggleBookmarkPin,
        tasks,
        addTask,
        toggleTask,
        editTask,
        removeTask,
        notes,
        addNote,
        updateNote,
        removeNote,
        shortcuts,
        addShortcut,
        updateShortcut,
        removeShortcut,
        reorderShortcuts,
        clearBrowsingData,
        SEARCH_ENGINES,
      }}
    >
      {children}
    </BrowserContext.Provider>
  );
}
