export interface NavigationError {
  code: number;
  description: string;
  url: string;
}

export interface TabGroup {
  id: string;
  name: string;
  color: string;
  collapsed: boolean;
}

export interface TabState {
  id: string;
  title: string;
  url: string;
  favicon: string;
  isPinned: boolean;
  isLoading: boolean;
  isMuted: boolean;
  isAudible: boolean;
  isSuspended: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  workspaceId: string;
  groupId: string | null;
  lastActiveAt: number;
  error: NavigationError | null;
}

export interface TabsSnapshot {
  tabs: TabState[];
  groups: TabGroup[];
  activeTabId: string;
  canRestoreTab: boolean;
}

export interface ViewportBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface WindowState {
  isMaximized: boolean;
  isFullScreen: boolean;
  platform: string;
}

export interface HistoryVisitEvent {
  tabId: string;
  url: string;
  title: string;
  visitedAt: string;
}

export interface AppInfo {
  version: string;
  electronVersion: string;
  chromeVersion: string;
  nodeVersion: string;
  platform: string;
}

export interface ProfileMenuItem {
  id: string;
  name: string;
  avatar: string;
  isActive: boolean;
}

export type ShortcutAction =
  | 'focus-address-bar'
  | 'new-tab'
  | 'close-tab'
  | 'restore-closed-tab'
  | 'bookmark-active'
  | 'reload'
  | 'stop'
  | 'go-back'
  | 'go-forward'
  | 'toggle-devtools'
  | 'switch-tab-next'
  | 'switch-tab-prev';

export interface LumenAPI {
  tabs: {
    getState: () => Promise<TabsSnapshot>;
    create: (options?: {
      url?: string;
      title?: string;
      isPinned?: boolean;
      workspaceId?: string;
      groupId?: string | null;
      activate?: boolean;
    }) => Promise<TabsSnapshot>;
    close: (tabId: string) => Promise<TabsSnapshot>;
    closeOthers: (tabId: string) => Promise<TabsSnapshot>;
    closeToRight: (tabId: string) => Promise<TabsSnapshot>;
    select: (tabId: string) => Promise<TabsSnapshot>;
    duplicate: (tabId: string) => Promise<TabsSnapshot>;
    pin: (tabId: string) => Promise<TabsSnapshot>;
    mute: (tabId: string) => Promise<TabsSnapshot>;
    suspend: (tabId: string) => Promise<TabsSnapshot>;
    reorder: (fromIndex: number, toIndex: number) => Promise<TabsSnapshot>;
    restoreClosed: () => Promise<TabsSnapshot>;
    navigate: (tabId: string, rawInput: string, searchEngine?: string) => Promise<TabsSnapshot>;
    goBack: (tabId?: string) => Promise<TabsSnapshot>;
    goForward: (tabId?: string) => Promise<TabsSnapshot>;
    reload: (tabId?: string) => Promise<TabsSnapshot>;
    stop: (tabId?: string) => Promise<TabsSnapshot>;
    createGroup: (tabIds: string[], name: string, color?: string) => Promise<TabsSnapshot>;
    updateGroup: (groupId: string, updates: Partial<Omit<TabGroup, 'id'>>) => Promise<TabsSnapshot>;
    deleteGroup: (groupId: string) => Promise<TabsSnapshot>;
    assignGroup: (tabId: string, groupId: string | null) => Promise<TabsSnapshot>;
    setViewportBounds: (bounds: ViewportBounds) => Promise<void>;
    setViewportVisible: (visible: boolean) => Promise<void>;
    openDevTools: (tabId?: string) => Promise<void>;
    onStateUpdated: (callback: (snapshot: TabsSnapshot) => void) => () => void;
    onHistoryVisit: (callback: (visit: HistoryVisitEvent) => void) => () => void;
  };
  window: {
    getState: () => Promise<WindowState>;
    minimize: () => Promise<void>;
    maximize: () => Promise<void>;
    close: () => Promise<void>;
    newWindow: () => Promise<void>;
    showTabContextMenu: (tabId: string) => Promise<void>;
    showProfileMenu: (profiles: ProfileMenuItem[]) => Promise<string | null>;
    onStateUpdated: (callback: (state: WindowState) => void) => () => void;
    onShortcut: (callback: (action: ShortcutAction) => void) => () => void;
  };
  app: {
    getInfo: () => Promise<AppInfo>;
  };
}
