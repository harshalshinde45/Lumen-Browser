import React, { useState, useMemo, useEffect, useRef, useContext } from 'react';
import {
  Search, Globe, Star, History, Terminal, Columns2, EyeOff, BookOpen,
  Activity, Camera, Shield, Puzzle, Download, Settings, Moon, Sun,
  PanelLeft, PanelRight, Plus, Lock, Sparkles, LayoutGrid
} from 'lucide-react';
import { isInternalUrl } from '@shared/url';
import { BrowserContext } from '../../context/BrowserContext';
import useTabs from '../../hooks/useTabs';

export default function CommandPalette({
  isOpen,
  onClose,
  isFocusMode,
  onToggleFocusMode,
  onToggleSplitView,
  onToggleReaderMode,
  onOpenOrganizeModal,
}) {
  const {
    bookmarks,
    history,
    settings,
    updateSettings,
    setActiveSidebarId,
    openPrivateWindow,
  } = useContext(BrowserContext);

  const {
    tabs,
    activeTabId,
    selectTab,
    openTab,
    navigateActiveTab,
  } = useTabs();

  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const commands = useMemo(
    () => [
      {
        id: 'cmd-new-tab',
        category: 'Command',
        label: 'New Tab',
        sublabel: 'Cmd/Ctrl+T',
        icon: Plus,
        run: () => {
          openTab(settings.homepage || 'lumen://newtab', 'New Tab');
          setActiveSidebarId('home');
        },
      },
      {
        id: 'cmd-private',
        category: 'Command',
        label: 'New Private Window',
        sublabel: 'Cmd/Ctrl+Shift+N',
        icon: Lock,
        run: () => void openPrivateWindow(),
      },
      {
        id: 'cmd-split',
        category: 'Command',
        label: 'Toggle Split View',
        sublabel: 'View two tabs side by side (Cmd/Ctrl+Shift+S)',
        icon: Columns2,
        run: () => onToggleSplitView(),
      },
      {
        id: 'cmd-focus',
        category: 'Command',
        label: isFocusMode ? 'Exit Focus Mode' : 'Enter Focus Mode',
        sublabel: 'Distraction-free minimal chrome (Cmd/Ctrl+Shift+F)',
        icon: EyeOff,
        run: () => onToggleFocusMode(),
      },
      {
        id: 'cmd-reader',
        category: 'Command',
        label: 'Toggle Smart Reader',
        sublabel: 'Clean typography view for current article (Cmd/Ctrl+Shift+R)',
        icon: BookOpen,
        run: () => onToggleReaderMode(),
      },
      {
        id: 'cmd-vertical-tabs',
        category: 'Command',
        label: settings.verticalTabs ? 'Switch to Horizontal Tab Bar' : 'Switch to Vertical Tabs',
        sublabel: 'Move primary tab strip into the sidebar',
        icon: PanelLeft,
        run: () => updateSettings({ verticalTabs: !settings.verticalTabs }),
      },
      {
        id: 'cmd-organize',
        category: 'Command',
        label: 'Organize Tabs into Workspaces',
        sublabel: 'Preview suggested workspace moves with your approval',
        icon: Sparkles,
        run: () => onOpenOrganizeModal(),
      },
      {
        id: 'cmd-right-panel',
        category: 'Command',
        label: settings.rightPanelOpen ? 'Close Contextual Side Panel' : 'Open Contextual Side Panel',
        sublabel: 'Reading list, quick notes, activity, workspace & page tools (Cmd/Ctrl+Shift+B)',
        icon: PanelRight,
        run: () => updateSettings({ rightPanelOpen: !settings.rightPanelOpen }),
      },
      {
        id: 'cmd-canvas',
        category: 'Command',
        label: 'Open Space Canvas',
        sublabel: 'Visual spatial board for this workspace (lumen://canvas)',
        icon: LayoutGrid,
        run: () => setActiveSidebarId('canvas'),
      },
      {
        id: 'cmd-monitor',
        category: 'Command',
        label: 'Open Resource Monitor',
        sublabel: 'Live RAM, CPU, and per-tab suspension controls',
        icon: Activity,
        run: () => setActiveSidebarId('monitor'),
      },
      {
        id: 'cmd-snapshots',
        category: 'Command',
        label: 'Open Session Snapshots',
        sublabel: 'Save and restore complete multi-tab sessions',
        icon: Camera,
        run: () => setActiveSidebarId('snapshots'),
      },
      {
        id: 'cmd-privacy',
        category: 'Command',
        label: 'Open Privacy Dashboard',
        sublabel: 'Tracker blocker stats, cookies, and site permissions',
        icon: Shield,
        run: () => setActiveSidebarId('privacy'),
      },
      {
        id: 'cmd-extensions',
        category: 'Command',
        label: 'Open Extensions',
        sublabel: 'Load and manage Chromium extensions',
        icon: Puzzle,
        run: () => setActiveSidebarId('extensions'),
      },
      {
        id: 'cmd-downloads',
        category: 'Command',
        label: 'Open Downloads',
        sublabel: 'View active and completed downloads',
        icon: Download,
        run: () => setActiveSidebarId('downloads'),
      },
      {
        id: 'cmd-settings',
        category: 'Command',
        label: 'Open Settings',
        sublabel: 'Configure search engine, profiles, and browser preferences',
        icon: Settings,
        run: () => setActiveSidebarId('settings'),
      },
      {
        id: 'cmd-theme',
        category: 'Command',
        label: settings.darkMode ? 'Switch to Light Theme' : 'Switch to Dark Theme',
        sublabel: 'Toggle color appearance',
        icon: settings.darkMode ? Sun : Moon,
        run: () => updateSettings({ themeMode: settings.darkMode ? 'light' : 'dark' }),
      },
    ],
    [
      isFocusMode,
      onToggleFocusMode,
      onToggleSplitView,
      onToggleReaderMode,
      onOpenOrganizeModal,
      openPrivateWindow,
      openTab,
      setActiveSidebarId,
      settings.darkMode,
      settings.homepage,
      settings.rightPanelOpen,
      settings.verticalTabs,
      updateSettings,
    ]
  );

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const results = [];

    // 1. Open Tabs
    for (const tab of tabs) {
      if (!q || tab.title.toLowerCase().includes(q) || tab.url.toLowerCase().includes(q)) {
        results.push({
          id: `tab-${tab.id}`,
          category: tab.id === activeTabId ? 'Active Tab' : 'Open Tab',
          label: tab.title,
          sublabel: tab.url,
          icon: Globe,
          run: () => {
            selectTab(tab.id);
            setActiveSidebarId(isInternalUrl(tab.url) ? 'home' : null);
          },
        });
      }
    }

    // 2. Commands
    for (const cmd of commands) {
      if (!q || cmd.label.toLowerCase().includes(q) || cmd.sublabel.toLowerCase().includes(q)) {
        results.push(cmd);
      }
    }

    // 3. Bookmarks
    for (const bm of bookmarks) {
      if (q && (bm.title.toLowerCase().includes(q) || bm.url.toLowerCase().includes(q))) {
        results.push({
          id: `bm-${bm.id}`,
          category: 'Bookmark',
          label: bm.title,
          sublabel: bm.url,
          icon: Star,
          run: () => {
            navigateActiveTab(bm.url);
            setActiveSidebarId(null);
          },
        });
      }
    }

    // 4. History
    const seenUrls = new Set(results.map((r) => r.sublabel));
    for (const h of history) {
      if (q && !seenUrls.has(h.url) && (h.title.toLowerCase().includes(q) || h.url.toLowerCase().includes(q))) {
        seenUrls.add(h.url);
        results.push({
          id: `hist-${h.id}`,
          category: 'History',
          label: h.title,
          sublabel: h.url,
          icon: History,
          run: () => {
            navigateActiveTab(h.url);
            setActiveSidebarId(null);
          },
        });
      }
    }

    // 5. Fallback web search / navigation if query entered
    if (q) {
      results.push({
        id: 'cmd-web-go',
        category: 'Web',
        label: `Search or navigate to "${query.trim()}"`,
        sublabel: `Using ${settings.searchEngineName || 'Google'}`,
        icon: Terminal,
        run: () => {
          navigateActiveTab(query.trim(), { searchEngine: settings.searchEngine });
          setActiveSidebarId(null);
        },
      });
    }

    return results.slice(0, 14);
  }, [
    query,
    tabs,
    activeTabId,
    commands,
    bookmarks,
    history,
    selectTab,
    setActiveSidebarId,
    navigateActiveTab,
    settings.searchEngine,
    settings.searchEngineName,
  ]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const onGlobalKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const executeItem = (item) => {
    if (!item) return;
    onClose();
    item.run();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => (items.length > 0 ? (i + 1) % items.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => (items.length > 0 ? (i - 1 + items.length) % items.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      executeItem(items[selectedIdx]);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick Commands and Unified Search"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-start justify-center pt-20 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-[var(--radius-lg)] border border-[var(--border-hover)] bg-[var(--bg-popover)] shadow-[var(--shadow-popover)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 h-12 border-b border-[var(--border-color)]">
          <Search size={15} aria-hidden="true" className="text-[var(--accent)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            aria-label="Search tabs, bookmarks, history, or type a command"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search tabs, bookmarks, history, or type a command..."
            className="flex-1 bg-transparent text-[13px] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none"
          />
          <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-[11px] font-mono text-[var(--text-secondary)]">
            ESC
          </kbd>
        </div>

        <div role="listbox" aria-label="Search results" className="max-h-96 overflow-y-auto custom-scrollbar py-1.5">
          {items.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-[var(--text-secondary)]">
              No matching tabs, bookmarks, history, or commands.
            </div>
          ) : (
            items.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === selectedIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => executeItem(item)}
                  className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                    isSelected ? 'bg-[var(--bg-active)]' : 'hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon
                      size={15}
                      aria-hidden="true"
                      className="shrink-0"
                      style={{ color: isSelected ? 'var(--accent)' : 'var(--text-secondary)' }}
                    />
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                        {item.label}
                      </div>
                      {item.sublabel && (
                        <div className="text-[11px] text-[var(--text-secondary)] truncate">
                          {item.sublabel}
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--bg-hover)] text-[var(--text-secondary)] shrink-0">
                    {item.category}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
