export interface NavigationError {
  code: number;
  description: string;
  url: string;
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
  canGoBack: boolean;
  canGoForward: boolean;
  workspaceId: string;
  error: NavigationError | null;
}

export interface TabsSnapshot {
  tabs: TabState[];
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
    create: (options?: { url?: string; title?: string; isPinned?: boolean; workspaceId?: string; activate?: boolean }) => Promise<TabsSnapshot>;
    close: (tabId: string) => Promise<TabsSnapshot>;
    select: (tabId: string) => Promise<TabsSnapshot>;
    duplicate: (tabId: string) => Promise<TabsSnapshot>;
    pin: (tabId: string) => Promise<TabsSnapshot>;
    mute: (tabId: string) => Promise<TabsSnapshot>;
    reorder: (fromIndex: number, toIndex: number) => Promise<TabsSnapshot>;
    restoreClosed: () => Promise<TabsSnapshot>;
    navigate: (tabId: string, rawInput: string, searchEngine?: string) => Promise<TabsSnapshot>;
    goBack: (tabId?: string) => Promise<TabsSnapshot>;
    goForward: (tabId?: string) => Promise<TabsSnapshot>;
    reload: (tabId?: string) => Promise<TabsSnapshot>;
    stop: (tabId?: string) => Promise<TabsSnapshot>;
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
