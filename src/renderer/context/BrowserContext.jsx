import React, { createContext, useState, useEffect, useCallback, useRef } from 'react';
import { SEARCH_ENGINES as SHARED_SEARCH_ENGINES, DEFAULT_SEARCH_ENGINE_URL, INTERNAL_NEWTAB_URL } from '@shared/url';
import { themes } from '../data/themes';

const DEFAULT_PROFILES_FALLBACK = [
  { id: 'default', name: 'Personal', avatar: '🏠', color: '#8065E8', isActive: true },
];

export const BrowserContext = createContext(null);
export const SEARCH_ENGINES = SHARED_SEARCH_ENGINES;

const DARK_IRIS_ACCENT = '#8065E8';
const LIGHT_IRIS_ACCENT = '#5B43D6';

function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '').trim();
  if (clean.length !== 6) return null;
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
  return { r, g, b };
}

/**
 * Computes WCAG 2.1 relative luminance and returns a guaranteed high-contrast foreground (#0B0D12 or #FFFFFF).
 */
function computeTextOnAccent(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return '#FFFFFF';
  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const lum = 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
  return lum > 0.36 ? '#0B0D12' : '#FFFFFF';
}

const DEFAULT_SETTINGS = {
  theme: 'lumen-iris',
  themeMode: 'dark',
  darkMode: true,
  accentColor: DARK_IRIS_ACCENT,
  blurAmount: 0,
  transparency: 1,
  borderRadius: 14,
  layoutDensity: 'comfortable',
  sidebarWidth: 240,
  isSidebarCollapsed: false,
  verticalTabs: false,
  autoSuspendMinutes: 30,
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
  const isElectronData = typeof window !== 'undefined' && Boolean(window.lumen?.data);
  const hydratedRef = useRef(false);

  const [activeSidebarId, setActiveSidebarId] = useState('home');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [workspaces, setWorkspaces] = useState(DEFAULT_WORKSPACES);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState('w-study');
  const [profiles, setProfiles] = useState(DEFAULT_PROFILES_FALLBACK);
  const [isPrivate, setIsPrivate] = useState(false);
  const [downloads, setDownloads] = useState([]);
  const [downloadDir, setDownloadDir] = useState('');
  const [privacyStats, setPrivacyStats] = useState({
    enabled: true,
    totalBlocked: 0,
    allowlistedHosts: [],
    recentBlocked: [],
    engineName: 'Ghostery Adblocker Engine',
  });
  const [history, setHistory] = useState([]);
  const [searchHistory, setSearchHistory] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [bookmarkFolders, setBookmarkFolders] = useState(['General', 'Pinned']);
  const [tasks, setTasks] = useState([]);
  const [notes, setNotes] = useState([]);
  const [shortcuts, setShortcuts] = useState([]);

  const activeProfile = profiles.find((p) => p.isActive) || profiles[0];
  const currentTheme = themes.find((t) => t.id === settings.theme) || themes[0];

  // Hydrate all browser data from SQLite & ProfileManager on startup
  const refreshFromDb = useCallback(async () => {
    if (!isElectronData) return;
    try {
      const [data, profileList, winState, dlList, dlDir, secStats] = await Promise.all([
        window.lumen.data.hydrate(),
        window.lumen.profiles?.list ? window.lumen.profiles.list() : Promise.resolve(null),
        window.lumen.window?.getState ? window.lumen.window.getState() : Promise.resolve(null),
        window.lumen.downloads?.list ? window.lumen.downloads.list() : Promise.resolve([]),
        window.lumen.downloads?.getDir ? window.lumen.downloads.getDir() : Promise.resolve(''),
        window.lumen.security?.getPrivacyStats ? window.lumen.security.getPrivacyStats() : Promise.resolve(null),
      ]);
      setSettings({ ...DEFAULT_SETTINGS, ...(data.preferences || {}) });
      if (Array.isArray(data.workspaces) && data.workspaces.length > 0) {
        setWorkspaces(data.workspaces);
        setActiveWorkspaceId(data.activeWorkspaceId || data.workspaces[0].id);
      }
      if (Array.isArray(profileList) && profileList.length > 0) {
        setProfiles(profileList);
      }
      if (winState) {
        setIsPrivate(Boolean(winState.isPrivate));
      }
      if (Array.isArray(dlList)) setDownloads(dlList);
      if (typeof dlDir === 'string') setDownloadDir(dlDir);
      if (secStats) setPrivacyStats(secStats);
      setBookmarks(data.bookmarks || []);
      setBookmarkFolders(data.folders || ['General', 'Pinned']);
      setHistory(data.history || []);
      setSearchHistory(data.searchHistory || []);
      setShortcuts(data.shortcuts || []);
      setTasks(data.tasks || []);
      setNotes(data.notes || []);
      hydratedRef.current = true;
    } catch (err) {
      console.error('[BrowserContext] SQLite hydration failed:', err);
    }
  }, [isElectronData]);

  useEffect(() => {
    void refreshFromDb();
  }, [refreshFromDb]);

  // Re-hydrate automatically whenever the active profile switches in Main Process
  useEffect(() => {
    if (!window.lumen?.profiles?.onChanged) return;
    return window.lumen.profiles.onChanged(() => {
      void refreshFromDb();
    });
  }, [refreshFromDb]);

  // Subscribe to real-time Electron download updates
  useEffect(() => {
    if (!window.lumen?.downloads?.onUpdated) return;
    return window.lumen.downloads.onUpdated((list) => {
      if (Array.isArray(list)) setDownloads(list);
    });
  }, []);

  // Subscribe to live tracker/ad blocker stats
  useEffect(() => {
    if (!window.lumen?.security?.onStatsUpdated) return;
    return window.lumen.security.onStatsUpdated((stats) => {
      if (stats) setPrivacyStats(stats);
    });
  }, []);

  // Apply Lumen Iris semantic CSS tokens dynamically
  useEffect(() => {
    const applyTheme = () => {
      const mode = settings.themeMode || (settings.darkMode ? 'dark' : 'light');
      let resolved = mode;
      if (mode === 'system') {
        resolved = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
      const root = document.documentElement;
      root.setAttribute('data-theme', resolved);
      root.setAttribute('data-reduced-motion', settings.animationsEnabled === false ? 'true' : 'false');

      Object.values(THEME_TOKEN_MAP).forEach((cssVar) => root.style.removeProperty(cssVar));

      const preset = themes.find((t) => t.id === settings.theme);
      if (preset && ((resolved === 'dark' && preset.isDark) || (resolved === 'light' && !preset.isDark))) {
        Object.entries(THEME_TOKEN_MAP).forEach(([srcKey, destVar]) => {
          if (preset.variables?.[srcKey]) {
            root.style.setProperty(destVar, preset.variables[srcKey]);
          }
        });
      }

      // Wire optional blur, radius, and surface opacity directly to real CSS tokens
      const blurPx = Math.max(0, Math.min(24, Number(settings.blurAmount ?? 0)));
      root.style.setProperty('--surface-blur', `${blurPx}px`);
      root.style.setProperty('--glass-blur', `${blurPx}px`);

      const radiusLg = Math.max(4, Math.min(22, Number(settings.borderRadius ?? 14)));
      root.style.setProperty('--radius-lg', `${radiusLg}px`);
      root.style.setProperty('--radius-md', `${Math.max(4, Math.round(radiusLg * 0.72))}px`);
      root.style.setProperty('--radius-sm', `${Math.max(3, Math.round(radiusLg * 0.45))}px`);

      // Legacy saved transparency (0..0.3) gracefully normalized to solid 1.0 unless in 0.6..1.0 range
      const rawOpacity = Number(settings.transparency ?? 1);
      const cardAlpha = rawOpacity >= 0.6 && rawOpacity <= 1 ? rawOpacity : 1;
      root.style.setProperty('--surface-card-alpha', String(cardAlpha));
      if (cardAlpha < 0.99) {
        const baseCardHex =
          (preset && ((resolved === 'dark' && preset.isDark) || (resolved === 'light' && !preset.isDark))
            ? preset.variables?.['--bg-card']
            : null) || (resolved === 'dark' ? '#171B26' : '#FFFFFF');
        const cardRgb = hexToRgb(baseCardHex);
        if (cardRgb) {
          root.style.setProperty('--bg-card', `rgba(${cardRgb.r}, ${cardRgb.g}, ${cardRgb.b}, ${cardAlpha})`);
        }
      }

      // Accent resolution: auto-adapt official Iris accent between Dark (#8065E8) & Light (#5B43D6)
      let activeAccent = settings.accentColor || (resolved === 'dark' ? DARK_IRIS_ACCENT : LIGHT_IRIS_ACCENT);
      if (resolved === 'light' && activeAccent.toUpperCase() === DARK_IRIS_ACCENT) {
        activeAccent = LIGHT_IRIS_ACCENT;
      } else if (resolved === 'dark' && activeAccent.toUpperCase() === LIGHT_IRIS_ACCENT) {
        activeAccent = DARK_IRIS_ACCENT;
      }

      root.style.setProperty('--accent', activeAccent);
      root.style.setProperty('--text-on-accent', computeTextOnAccent(activeAccent));
      const rgb = hexToRgb(activeAccent);
      if (rgb) {
        root.style.setProperty('--accent-rgb', `${rgb.r}, ${rgb.g}, ${rgb.b}`);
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

  // Preferences
  const updateSettings = useCallback(
    (updates) => {
      setSettings((prev) => {
        const next = { ...prev, ...updates };
        if (updates.themeMode) {
          next.darkMode = updates.themeMode === 'dark';
        } else if (updates.darkMode !== undefined) {
          next.themeMode = updates.darkMode ? 'dark' : 'light';
        }
        if (isElectronData) {
          void window.lumen.data.updatePreferences(next);
        }
        return next;
      });
    },
    [isElectronData]
  );

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    if (isElectronData) {
      void window.lumen.data.resetPreferences();
    }
  }, [isElectronData]);

  const setTheme = useCallback(
    (themeId) => {
      const theme = themes.find((t) => t.id === themeId);
      if (!theme) return;
      const isDark = theme.isDark;
      updateSettings({
        theme: themeId,
        themeMode: isDark ? 'dark' : 'light',
        darkMode: isDark,
        accentColor: theme.variables?.['--accent'] || (isDark ? DARK_IRIS_ACCENT : LIGHT_IRIS_ACCENT),
      });
    },
    [updateSettings]
  );

  // Workspaces
  const addWorkspace = useCallback(
    async (label) => {
      if (isElectronData) {
        const created = await window.lumen.data.addWorkspace(label);
        setWorkspaces((prev) => [...prev, created]);
        setActiveWorkspaceId(created.id);
        return;
      }
      const id = `w-${Date.now()}`;
      setWorkspaces((prev) => [...prev, { id, label, icon: 'Folder', color: '#8B5CF6' }]);
      setActiveWorkspaceId(id);
    },
    [isElectronData]
  );

  const renameWorkspace = useCallback(
    async (id, label) => {
      setWorkspaces((prev) => prev.map((w) => (w.id === id ? { ...w, label } : w)));
      if (isElectronData) await window.lumen.data.renameWorkspace(id, label);
    },
    [isElectronData]
  );

  const deleteWorkspace = useCallback(
    async (id) => {
      if (isElectronData) await window.lumen.data.deleteWorkspace(id);
      setWorkspaces((prev) => {
        if (prev.length <= 1) return prev;
        const filtered = prev.filter((w) => w.id !== id);
        if (activeWorkspaceId === id && filtered.length > 0) {
          setActiveWorkspaceId(filtered[0].id);
        }
        return filtered;
      });
    },
    [isElectronData, activeWorkspaceId]
  );

  const switchWorkspace = useCallback(
    async (id) => {
      if (!workspaces.some((w) => w.id === id)) return;
      setActiveWorkspaceId(id);
      if (isElectronData) await window.lumen.data.switchWorkspace(id);
    },
    [isElectronData, workspaces]
  );

  // Bookmarks & Folders
  const addBookmark = useCallback(
    async (bookmark) => {
      if (isElectronData) {
        await window.lumen.data.addBookmark(bookmark);
        const [all, folders] = await Promise.all([
          window.lumen.data.listBookmarks(),
          window.lumen.data.hydrate().then((d) => d.folders),
        ]);
        setBookmarks(all);
        setBookmarkFolders(folders);
        return;
      }
      setBookmarks((prev) => {
        if (prev.some((bm) => bm.url === bookmark.url)) return prev;
        return [{ id: `bm-${Date.now()}`, isPinned: false, folder: 'General', ...bookmark }, ...prev];
      });
    },
    [isElectronData]
  );

  const updateBookmark = useCallback(
    async (id, updates) => {
      if (isElectronData) {
        await window.lumen.data.updateBookmark(id, updates);
        setBookmarks(await window.lumen.data.listBookmarks());
        return;
      }
      setBookmarks((prev) => prev.map((bm) => (bm.id === id ? { ...bm, ...updates } : bm)));
    },
    [isElectronData]
  );

  const removeBookmark = useCallback(
    async (id) => {
      setBookmarks((prev) => prev.filter((bm) => bm.id !== id));
      if (isElectronData) await window.lumen.data.removeBookmark(id);
    },
    [isElectronData]
  );

  const toggleBookmarkPin = useCallback(
    async (id) => {
      setBookmarks((prev) => prev.map((bm) => (bm.id === id ? { ...bm, isPinned: !bm.isPinned } : bm)));
      if (isElectronData) await window.lumen.data.toggleBookmarkPin(id);
    },
    [isElectronData]
  );

  const createBookmarkFolder = useCallback(
    async (name) => {
      if (!isElectronData) return;
      const folders = await window.lumen.data.createFolder(name);
      setBookmarkFolders(folders);
    },
    [isElectronData]
  );

  const deleteBookmarkFolder = useCallback(
    async (name) => {
      if (!isElectronData) return;
      const folders = await window.lumen.data.deleteFolder(name);
      setBookmarkFolders(folders);
      setBookmarks(await window.lumen.data.listBookmarks());
    },
    [isElectronData]
  );

  const exportBookmarks = useCallback(async () => {
    if (!isElectronData) return { exported: false };
    return window.lumen.data.exportBookmarks();
  }, [isElectronData]);

  const importBookmarks = useCallback(async () => {
    if (!isElectronData) return { imported: 0, skipped: 0, canceled: true };
    const result = await window.lumen.data.importBookmarks();
    if (result.imported > 0) {
      await refreshFromDb();
    }
    return result;
  }, [isElectronData, refreshFromDb]);

  // History (recorded by Main Process SQLite on did-navigate; renderer refreshes from SQLite)
  const addHistoryEntry = useCallback(async () => {
    if (!isElectronData) return;
    const [latestHistory, latestSearches] = await Promise.all([
      window.lumen.data.listHistory({ limit: 500 }),
      window.lumen.data.listSearchHistory(50),
    ]);
    setHistory(latestHistory);
    setSearchHistory(latestSearches);
  }, [isElectronData]);

  const queryHistory = useCallback(
    async (options) => {
      if (!isElectronData) return history;
      return window.lumen.data.listHistory(options);
    },
    [isElectronData, history]
  );

  const removeHistoryEntry = useCallback(
    async (id) => {
      setHistory((prev) => prev.filter((h) => h.id !== id));
      if (isElectronData) await window.lumen.data.removeHistory(id);
    },
    [isElectronData]
  );

  const clearHistory = useCallback(
    async (range = 'all') => {
      if (isElectronData) {
        await window.lumen.data.clearHistory(range);
        setHistory(await window.lumen.data.listHistory({ limit: 500 }));
      } else {
        setHistory([]);
      }
    },
    [isElectronData]
  );

  // Real Electron Downloads
  const pauseDownload = useCallback(async (id) => {
    if (window.lumen?.downloads?.pause) setDownloads(await window.lumen.downloads.pause(id));
  }, []);
  const resumeDownload = useCallback(async (id) => {
    if (window.lumen?.downloads?.resume) setDownloads(await window.lumen.downloads.resume(id));
  }, []);
  const cancelDownload = useCallback(async (id) => {
    if (window.lumen?.downloads?.cancel) setDownloads(await window.lumen.downloads.cancel(id));
  }, []);
  const retryDownload = useCallback(async (id) => {
    if (window.lumen?.downloads?.retry) setDownloads(await window.lumen.downloads.retry(id));
  }, []);
  const openDownloadFile = useCallback(async (id) => {
    if (window.lumen?.downloads?.openFile) await window.lumen.downloads.openFile(id);
  }, []);
  const revealDownloadFile = useCallback(async (id) => {
    if (window.lumen?.downloads?.revealFile) await window.lumen.downloads.revealFile(id);
  }, []);
  const removeDownload = useCallback(async (id) => {
    if (window.lumen?.downloads?.remove) {
      setDownloads(await window.lumen.downloads.remove(id));
      return;
    }
    setDownloads((prev) => prev.filter((dl) => dl.id !== id));
  }, []);
  const clearCompletedDownloads = useCallback(async () => {
    if (window.lumen?.downloads?.clearCompleted) {
      setDownloads(await window.lumen.downloads.clearCompleted());
    }
  }, []);
  const chooseDownloadDir = useCallback(async () => {
    if (!window.lumen?.downloads?.chooseDir) return null;
    const chosen = await window.lumen.downloads.chooseDir();
    if (chosen) setDownloadDir(chosen);
    return chosen;
  }, []);

  // Security & Privacy actions
  const setTrackerBlocking = useCallback(async (enabled) => {
    if (!window.lumen?.security?.setTrackerBlocking) return;
    setPrivacyStats(await window.lumen.security.setTrackerBlocking(enabled));
  }, []);

  const toggleSiteAllowlist = useCallback(async (host) => {
    if (!window.lumen?.security?.toggleSiteAllowlist) return;
    setPrivacyStats(await window.lumen.security.toggleSiteAllowlist(host));
  }, []);

  const changeProfile = useCallback(
    async (profileId) => {
      if (isPrivate) return;
      if (window.lumen?.profiles?.switch) {
        await window.lumen.profiles.switch(profileId);
        await refreshFromDb();
        return;
      }
      setProfiles((prev) => prev.map((p) => ({ ...p, isActive: p.id === profileId })));
    },
    [isPrivate, refreshFromDb]
  );

  const createProfile = useCallback(
    async (name, avatar, color) => {
      if (!window.lumen?.profiles?.create) return null;
      const created = await window.lumen.profiles.create(name, avatar, color);
      setProfiles(await window.lumen.profiles.list());
      return created;
    },
    []
  );

  const deleteProfile = useCallback(async (profileId) => {
    if (!window.lumen?.profiles?.delete) return;
    setProfiles(await window.lumen.profiles.delete(profileId));
  }, []);

  const openPrivateWindow = useCallback(async () => {
    if (!window.lumen?.profiles?.openPrivateWindow) return;
    await window.lumen.profiles.openPrivateWindow();
  }, []);

  // Tasks (persisted to SQLite)
  const syncTasks = useCallback(
    (updater) => {
      setTasks((prev) => {
        const next = updater(prev);
        if (isElectronData) void window.lumen.data.saveTasks(next);
        return next;
      });
    },
    [isElectronData]
  );
  const addTask = useCallback((text, category = 'General', priority = 'medium') => {
    syncTasks((prev) => [...prev, { id: `task-${Date.now()}`, text, completed: false, category, priority }]);
  }, [syncTasks]);
  const toggleTask = useCallback((id) => {
    syncTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  }, [syncTasks]);
  const editTask = useCallback((id, text) => {
    syncTasks((prev) => prev.map((t) => (t.id === id ? { ...t, text } : t)));
  }, [syncTasks]);
  const removeTask = useCallback((id) => {
    syncTasks((prev) => prev.filter((t) => t.id !== id));
  }, [syncTasks]);

  // Notes (persisted to SQLite)
  const syncNotes = useCallback(
    (updater) => {
      setNotes((prev) => {
        const next = updater(prev);
        if (isElectronData) void window.lumen.data.saveNotes(next);
        return next;
      });
    },
    [isElectronData]
  );
  const addNote = useCallback((title, content, category = 'General') => {
    syncNotes((prev) => [{ id: `note-${Date.now()}`, title, content, category, updatedAt: new Date().toISOString() }, ...prev]);
  }, [syncNotes]);
  const updateNote = useCallback((id, updates) => {
    syncNotes((prev) => prev.map((n) => (n.id === id ? { ...n, ...updates, updatedAt: new Date().toISOString() } : n)));
  }, [syncNotes]);
  const removeNote = useCallback((id) => {
    syncNotes((prev) => prev.filter((n) => n.id !== id));
  }, [syncNotes]);

  // Shortcuts (persisted to SQLite)
  const syncShortcuts = useCallback(
    (updater) => {
      setShortcuts((prev) => {
        const next = updater(prev);
        if (isElectronData) void window.lumen.data.saveShortcuts(next);
        return next;
      });
    },
    [isElectronData]
  );
  const addShortcut = useCallback((shortcut) => {
    syncShortcuts((prev) => [...prev, { id: `ql-${Date.now()}`, ...shortcut }]);
  }, [syncShortcuts]);
  const updateShortcut = useCallback((id, updates) => {
    syncShortcuts((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)));
  }, [syncShortcuts]);
  const removeShortcut = useCallback((id) => {
    syncShortcuts((prev) => prev.filter((s) => s.id !== id));
  }, [syncShortcuts]);
  const reorderShortcuts = useCallback((newOrder) => {
    syncShortcuts(() => newOrder);
  }, [syncShortcuts]);

  const clearBrowsingData = useCallback(
    async ({ history: clearHist = true, searchHistory: clearSearch = true, bookmarks: clearBm = false, range = 'all' } = {}) => {
      if (isElectronData) {
        await window.lumen.data.clearBrowsingData({
          history: clearHist,
          searchHistory: clearSearch,
          bookmarks: clearBm,
          range,
        });
        await refreshFromDb();
        return;
      }
      if (clearHist) setHistory([]);
      if (clearBm) setBookmarks([]);
    },
    [isElectronData, refreshFromDb]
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
        isPrivate,
        changeProfile,
        createProfile,
        deleteProfile,
        openPrivateWindow,
        downloads,
        downloadDir,
        privacyStats,
        setTrackerBlocking,
        toggleSiteAllowlist,
        pauseDownload,
        resumeDownload,
        cancelDownload,
        retryDownload,
        openDownloadFile,
        revealDownloadFile,
        removeDownload,
        clearCompletedDownloads,
        chooseDownloadDir,
        history,
        searchHistory,
        addHistoryEntry,
        queryHistory,
        removeHistoryEntry,
        clearHistory,
        bookmarks,
        bookmarkFolders,
        addBookmark,
        updateBookmark,
        removeBookmark,
        toggleBookmarkPin,
        createBookmarkFolder,
        deleteBookmarkFolder,
        exportBookmarks,
        importBookmarks,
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
