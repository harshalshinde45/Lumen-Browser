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
    isSuspended: false,
    canGoBack: false,
    canGoForward: false,
    workspaceId: 'w-study',
    groupId: null,
    lastActiveAt: Date.now(),
    error: null,
  },
];

export function TabsProvider({ children, settings, onHistoryVisit }) {
  const [tabs, setTabs] = useState(FALLBACK_TABS);
  const [groups, setGroups] = useState([]);
  const [activeTabId, setActiveTabId] = useState('tab-home');
  const [splitTabId, setSplitTabId] = useState(null);
  const [splitRatio, setSplitRatioState] = useState(0.5);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState('w-study');
  const [canRestoreTab, setCanRestoreTab] = useState(false);

  const historyCallbackRef = useRef(onHistoryVisit);
  historyCallbackRef.current = onHistoryVisit;

  const isElectron = typeof window !== 'undefined' && Boolean(window.lumen?.tabs);

  const applySnapshot = useCallback((snapshot) => {
    if (!snapshot || !Array.isArray(snapshot.tabs)) return;
    setTabs(snapshot.tabs);
    setGroups(Array.isArray(snapshot.groups) ? snapshot.groups : []);
    setActiveTabId(snapshot.activeTabId);
    setSplitTabId(snapshot.splitTabId ?? null);
    if (typeof snapshot.splitRatio === 'number') setSplitRatioState(snapshot.splitRatio);
    if (snapshot.activeWorkspaceId) setActiveWorkspaceId(snapshot.activeWorkspaceId);
    setCanRestoreTab(Boolean(snapshot.canRestoreTab));
  }, []);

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

  const selectTab = useCallback(async (id) => {
    if (!isElectron) { setActiveTabId(id); return; }
    applySnapshot(await window.lumen.tabs.select(id));
  }, [isElectron, applySnapshot]);

  const openTab = useCallback(async (url = INTERNAL_NEWTAB_URL, title = 'New Tab', isPinned = false, workspaceId, groupId = null) => {
    if (!isElectron) return null;
    const snap = await window.lumen.tabs.create({
      url,
      title,
      isPinned,
      workspaceId: workspaceId || activeWorkspaceId,
      groupId,
      activate: true,
    });
    applySnapshot(snap);
    return snap.activeTabId;
  }, [isElectron, activeWorkspaceId, applySnapshot]);

  const closeTab = useCallback(async (id) => {
    if (!isElectron) return;
    applySnapshot(await window.lumen.tabs.close(id));
  }, [isElectron, applySnapshot]);

  const closeOtherTabs = useCallback(async (id) => {
    if (!isElectron) return;
    applySnapshot(await window.lumen.tabs.closeOthers(id));
  }, [isElectron, applySnapshot]);

  const closeTabsToRight = useCallback(async (id) => {
    if (!isElectron) return;
    applySnapshot(await window.lumen.tabs.closeToRight(id));
  }, [isElectron, applySnapshot]);

  const duplicateTab = useCallback(async (id) => {
    if (!isElectron) return;
    applySnapshot(await window.lumen.tabs.duplicate(id));
  }, [isElectron, applySnapshot]);

  const restoreClosedTab = useCallback(async () => {
    if (!isElectron) return;
    applySnapshot(await window.lumen.tabs.restoreClosed());
  }, [isElectron, applySnapshot]);

  const togglePinTab = useCallback(async (id) => {
    if (!isElectron) return;
    applySnapshot(await window.lumen.tabs.pin(id));
  }, [isElectron, applySnapshot]);

  const toggleMuteTab = useCallback(async (id) => {
    if (!isElectron) return;
    applySnapshot(await window.lumen.tabs.mute(id));
  }, [isElectron, applySnapshot]);

  const suspendTab = useCallback(async (id) => {
    if (!isElectron) return;
    applySnapshot(await window.lumen.tabs.suspend(id));
  }, [isElectron, applySnapshot]);

  const reorderTabs = useCallback(async (fromIndex, toIndex) => {
    if (!isElectron) return;
    applySnapshot(await window.lumen.tabs.reorder(fromIndex, toIndex));
  }, [isElectron, applySnapshot]);

  const createGroup = useCallback(async (tabIds, name, color) => {
    if (!isElectron) return;
    applySnapshot(await window.lumen.tabs.createGroup(tabIds, name, color));
  }, [isElectron, applySnapshot]);

  const updateGroup = useCallback(async (groupId, updates) => {
    if (!isElectron) return;
    applySnapshot(await window.lumen.tabs.updateGroup(groupId, updates));
  }, [isElectron, applySnapshot]);

  const deleteGroup = useCallback(async (groupId) => {
    if (!isElectron) return;
    applySnapshot(await window.lumen.tabs.deleteGroup(groupId));
  }, [isElectron, applySnapshot]);

  const assignGroup = useCallback(async (tabId, groupId) => {
    if (!isElectron) return;
    applySnapshot(await window.lumen.tabs.assignGroup(tabId, groupId));
  }, [isElectron, applySnapshot]);

  const navigateActiveTab = useCallback(async (rawUrl, { searchEngine } = {}) => {
    if (!isElectron || !rawUrl || !rawUrl.trim()) return;
    const engine = searchEngine || settings?.searchEngine || DEFAULT_SEARCH_ENGINE_URL;
    applySnapshot(await window.lumen.tabs.navigate(activeTabId, rawUrl.trim(), engine));
  }, [isElectron, activeTabId, settings?.searchEngine, applySnapshot]);

  const navigateTab = useCallback(async (tabId, rawUrl, opts = {}) => {
    if (!isElectron || !rawUrl || !rawUrl.trim()) return;
    const engine = opts.searchEngine || settings?.searchEngine || DEFAULT_SEARCH_ENGINE_URL;
    applySnapshot(await window.lumen.tabs.navigate(tabId, rawUrl.trim(), engine));
  }, [isElectron, settings?.searchEngine, applySnapshot]);

  const goBack = useCallback(async (tabId) => {
    if (!isElectron) return;
    applySnapshot(await window.lumen.tabs.goBack(tabId));
  }, [isElectron, applySnapshot]);

  const goForward = useCallback(async (tabId) => {
    if (!isElectron) return;
    applySnapshot(await window.lumen.tabs.goForward(tabId));
  }, [isElectron, applySnapshot]);

  const refreshTab = useCallback(async (tabId) => {
    if (!isElectron) return;
    applySnapshot(await window.lumen.tabs.reload(tabId));
  }, [isElectron, applySnapshot]);

  const stopLoading = useCallback(async (tabId) => {
    if (!isElectron) return;
    applySnapshot(await window.lumen.tabs.stop(tabId));
  }, [isElectron, applySnapshot]);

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

  const setWorkspace = useCallback(async (workspaceId) => {
    if (!isElectron) {
      setActiveWorkspaceId(workspaceId);
      return null;
    }
    const snap = await window.lumen.tabs.setWorkspace(workspaceId);
    applySnapshot(snap);
    return snap;
  }, [isElectron, applySnapshot]);

  const moveTabToWorkspace = useCallback(async (tabId, workspaceId) => {
    if (!isElectron) return null;
    const snap = await window.lumen.tabs.moveToWorkspace(tabId, workspaceId);
    applySnapshot(snap);
    return snap;
  }, [isElectron, applySnapshot]);

  const setSplitView = useCallback(async (secondaryTabId) => {
    if (!isElectron || !window.lumen.tabs.setSplitView) return null;
    const snap = await window.lumen.tabs.setSplitView(secondaryTabId);
    applySnapshot(snap);
    return snap;
  }, [isElectron, applySnapshot]);

  const setSplitRatio = useCallback(async (ratio) => {
    if (!isElectron || !window.lumen.tabs.setSplitRatio) return null;
    const snap = await window.lumen.tabs.setSplitRatio(ratio);
    applySnapshot(snap);
    return snap;
  }, [isElectron, applySnapshot]);

  const swapSplitView = useCallback(async () => {
    if (!isElectron || !window.lumen.tabs.swapSplitView) return null;
    const snap = await window.lumen.tabs.swapSplitView();
    applySnapshot(snap);
    return snap;
  }, [isElectron, applySnapshot]);

  const extractReader = useCallback(async (tabId) => {
    if (!isElectron || !window.lumen.tabs.extractReader) return null;
    return window.lumen.tabs.extractReader(tabId);
  }, [isElectron]);

  const workspaceTabs = tabs.filter((t) => t.workspaceId === activeWorkspaceId);
  const canGoBack = Boolean(activeTab?.canGoBack);
  const canGoForward = Boolean(activeTab?.canGoForward);

  return (
    <TabsContext.Provider
      value={{
        isElectron,
        tabs,
        workspaceTabs,
        activeWorkspaceId,
        setWorkspace,
        moveTabToWorkspace,
        groups,
        activeTab,
        activeTabId,
        splitTabId,
        splitRatio,
        setSplitView,
        setSplitRatio,
        swapSplitView,
        extractReader,
        refreshSnapshotFromRestore: applySnapshot,
        selectTab,
        openTab,
        closeTab,
        closeOtherTabs,
        closeTabsToRight,
        duplicateTab,
        togglePinTab,
        toggleMuteTab,
        suspendTab,
        reorderTabs,
        createGroup,
        updateGroup,
        deleteGroup,
        assignGroup,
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
