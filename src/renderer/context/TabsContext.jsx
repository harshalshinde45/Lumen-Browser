import React, { createContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  DEFAULT_SEARCH_ENGINE_URL,
  INTERNAL_NEWTAB_URL,
  normalizeAddressInput,
} from '@shared/url';

export const TabsContext = createContext(null);

const FALLBACK_TABS = [
  {
    id: 'tab-home',
    title: 'New Tab',
    url: INTERNAL_NEWTAB_URL,
    favicon: '',
    isPinned: false,
    isLoading: false,
    isMuted: false,
    isAudible: false,
    canGoBack: false,
    canGoForward: false,
    workspaceId: 'w-study',
    error: null,
  },
];

export function TabsProvider({ children, settings, onHistoryVisit }) {
  const [tabs, setTabs] = useState(FALLBACK_TABS);
  const [activeTabId, setActiveTabId] = useState('tab-home');
  const [canRestoreTab, setCanRestoreTab] = useState(false);

  const historyCallbackRef = useRef(onHistoryVisit);
  historyCallbackRef.current = onHistoryVisit;

  const isElectron = typeof window !== 'undefined' && Boolean(window.lumen?.tabs);

  const applySnapshot = useCallback((snapshot) => {
    if (!snapshot || !Array.isArray(snapshot.tabs)) return;
    setTabs(snapshot.tabs);
    setActiveTabId(snapshot.activeTabId);
    setCanRestoreTab(Boolean(snapshot.canRestoreTab));
  }, []);

  // Hydrate initial state and subscribe to Electron Main Process tab lifecycle events
  useEffect(() => {
    if (!isElectron) return;

    let mounted = true;
    window.lumen.tabs
      .getState()
      .then((snap) => {
        if (mounted) applySnapshot(snap);
      })
      .catch((err) => console.error('Failed to hydrate tabs from Electron:', err));

    const unsubState = window.lumen.tabs.onStateUpdated((snap) => {
      if (mounted) applySnapshot(snap);
    });

    const unsubHistory = window.lumen.tabs.onHistoryVisit((visit) => {
      if (mounted && historyCallbackRef.current) {
        historyCallbackRef.current({
          title: visit.title,
          url: visit.url,
          visitedAt: visit.visitedAt,
        });
      }
    });

    return () => {
      mounted = false;
      unsubState();
      unsubHistory();
    };
  }, [isElectron, applySnapshot]);

  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];

  const normalizeUrl = useCallback(
    (raw, searchEngine = settings?.searchEngine || DEFAULT_SEARCH_ENGINE_URL) => {
      return normalizeAddressInput(raw, searchEngine)?.url || null;
    },
    [settings?.searchEngine]
  );

  const selectTab = useCallback(
    async (id) => {
      if (!isElectron) {
        setActiveTabId(id);
        return;
      }
      const snap = await window.lumen.tabs.select(id);
      applySnapshot(snap);
    },
    [isElectron, applySnapshot]
  );

  const openTab = useCallback(
    async (url = INTERNAL_NEWTAB_URL, title = 'New Tab', isPinned = false, workspaceId = 'w-study') => {
      if (!isElectron) return null;
      const snap = await window.lumen.tabs.create({
        url,
        title,
        isPinned,
        workspaceId,
        activate: true,
      });
      applySnapshot(snap);
      return snap.activeTabId;
    },
    [isElectron, applySnapshot]
  );

  const closeTab = useCallback(
    async (id) => {
      if (!isElectron) return;
      const snap = await window.lumen.tabs.close(id);
      applySnapshot(snap);
    },
    [isElectron, applySnapshot]
  );

  const duplicateTab = useCallback(
    async (id) => {
      if (!isElectron) return;
      const snap = await window.lumen.tabs.duplicate(id);
      applySnapshot(snap);
    },
    [isElectron, applySnapshot]
  );

  const restoreClosedTab = useCallback(async () => {
    if (!isElectron) return;
    const snap = await window.lumen.tabs.restoreClosed();
    applySnapshot(snap);
  }, [isElectron, applySnapshot]);

  const togglePinTab = useCallback(
    async (id) => {
      if (!isElectron) return;
      const snap = await window.lumen.tabs.pin(id);
      applySnapshot(snap);
    },
    [isElectron, applySnapshot]
  );

  const toggleMuteTab = useCallback(
    async (id) => {
      if (!isElectron) return;
      const snap = await window.lumen.tabs.mute(id);
      applySnapshot(snap);
    },
    [isElectron, applySnapshot]
  );

  const reorderTabs = useCallback(
    async (fromIndex, toIndex) => {
      if (!isElectron) return;
      const snap = await window.lumen.tabs.reorder(fromIndex, toIndex);
      applySnapshot(snap);
    },
    [isElectron, applySnapshot]
  );

  const navigateActiveTab = useCallback(
    async (rawUrl, { searchEngine } = {}) => {
      if (!isElectron || !rawUrl || !rawUrl.trim()) return;
      const engine = searchEngine || settings?.searchEngine || DEFAULT_SEARCH_ENGINE_URL;
      const snap = await window.lumen.tabs.navigate(activeTabId, rawUrl.trim(), engine);
      applySnapshot(snap);
    },
    [isElectron, activeTabId, settings?.searchEngine, applySnapshot]
  );

  const navigateTab = useCallback(
    async (tabId, rawUrl, opts = {}) => {
      if (!isElectron || !rawUrl || !rawUrl.trim()) return;
      const engine = opts.searchEngine || settings?.searchEngine || DEFAULT_SEARCH_ENGINE_URL;
      const snap = await window.lumen.tabs.navigate(tabId, rawUrl.trim(), engine);
      applySnapshot(snap);
    },
    [isElectron, settings?.searchEngine, applySnapshot]
  );

  const goBack = useCallback(
    async (tabId) => {
      if (!isElectron) return;
      const snap = await window.lumen.tabs.goBack(tabId);
      applySnapshot(snap);
    },
    [isElectron, applySnapshot]
  );

  const goForward = useCallback(
    async (tabId) => {
      if (!isElectron) return;
      const snap = await window.lumen.tabs.goForward(tabId);
      applySnapshot(snap);
    },
    [isElectron, applySnapshot]
  );

  const refreshTab = useCallback(
    async (tabId) => {
      if (!isElectron) return;
      const snap = await window.lumen.tabs.reload(tabId);
      applySnapshot(snap);
    },
    [isElectron, applySnapshot]
  );

  const stopLoading = useCallback(
    async (tabId) => {
      if (!isElectron) return;
      const snap = await window.lumen.tabs.stop(tabId);
      applySnapshot(snap);
    },
    [isElectron, applySnapshot]
  );

  const setViewportBounds = useCallback((bounds) => {
    if (!isElectron) return;
    void window.lumen.tabs.setViewportBounds(bounds);
  }, [isElectron]);

  const setViewportVisible = useCallback((visible) => {
    if (!isElectron) return;
    void window.lumen.tabs.setViewportVisible(visible);
  }, [isElectron]);

  const openDevTools = useCallback((tabId) => {
    if (!isElectron) return;
    void window.lumen.tabs.openDevTools(tabId);
  }, [isElectron]);

  const canGoBack = Boolean(activeTab?.canGoBack);
  const canGoForward = Boolean(activeTab?.canGoForward);

  return (
    <TabsContext.Provider
      value={{
        isElectron,
        tabs,
        activeTab,
        activeTabId,
        selectTab,
        openTab,
        closeTab,
        duplicateTab,
        togglePinTab,
        toggleMuteTab,
        reorderTabs,
        refreshTab,
        stopLoading,
        navigateActiveTab,
        navigateTab,
        goBack,
        goForward,
        canGoBack,
        canGoForward,
        restoreClosedTab,
        canRestoreTab,
        setViewportBounds,
        setViewportVisible,
        openDevTools,
        normalizeUrl,
      }}
    >
      {children}
    </TabsContext.Provider>
  );
}
