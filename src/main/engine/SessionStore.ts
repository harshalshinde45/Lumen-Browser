import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import type { TabGroup } from '@shared/types';
import { isSafeNavigationUrl } from '@shared/url';

export interface PersistedTabRecord {
  id: string;
  url: string;
  title: string;
  favicon: string;
  isPinned: boolean;
  workspaceId: string;
  groupId: string | null;
}

export interface PersistedClosedTab {
  url: string;
  title: string;
  favicon: string;
  workspaceId: string;
}

export interface PersistedSession {
  version: 1;
  activeTabId: string;
  tabs: PersistedTabRecord[];
  groups: TabGroup[];
  closedTabStack: PersistedClosedTab[];
  savedAt: string;
}

export class SessionStore {
  private readonly filePath: string;

  constructor(storageDir: string, filename = 'lumen-session.json') {
    this.filePath = join(storageDir, filename);
  }

  public load(): PersistedSession | null {
    try {
      if (!existsSync(this.filePath)) return null;
      const raw = readFileSync(this.filePath, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PersistedSession>;

      if (!parsed || !Array.isArray(parsed.tabs) || parsed.tabs.length === 0) {
        return null;
      }

      const safeTabs: PersistedTabRecord[] = parsed.tabs
        .filter((t) => t && typeof t.id === 'string' && typeof t.url === 'string' && isSafeNavigationUrl(t.url))
        .map((t) => ({
          id: t.id,
          url: t.url,
          title: typeof t.title === 'string' && t.title.trim() ? t.title : t.url,
          favicon: typeof t.favicon === 'string' ? t.favicon : '',
          isPinned: Boolean(t.isPinned),
          workspaceId: typeof t.workspaceId === 'string' && t.workspaceId ? t.workspaceId : 'w-study',
          groupId: typeof t.groupId === 'string' ? t.groupId : null,
        }));

      if (safeTabs.length === 0) return null;

      const safeGroups: TabGroup[] = Array.isArray(parsed.groups)
        ? parsed.groups
            .filter((g) => g && typeof g.id === 'string' && typeof g.name === 'string')
            .map((g) => ({
              id: g.id,
              name: g.name,
              color: typeof g.color === 'string' ? g.color : '#7C5CFF',
              collapsed: Boolean(g.collapsed),
            }))
        : [];

      const safeClosed: PersistedClosedTab[] = Array.isArray(parsed.closedTabStack)
        ? parsed.closedTabStack
            .filter((c) => c && typeof c.url === 'string' && isSafeNavigationUrl(c.url))
            .slice(0, 25)
            .map((c) => ({
              url: c.url,
              title: typeof c.title === 'string' ? c.title : c.url,
              favicon: typeof c.favicon === 'string' ? c.favicon : '',
              workspaceId: typeof c.workspaceId === 'string' ? c.workspaceId : 'w-study',
            }))
        : [];

      const activeTabId = safeTabs.some((t) => t.id === parsed.activeTabId)
        ? (parsed.activeTabId as string)
        : safeTabs[0].id;

      return {
        version: 1,
        activeTabId,
        tabs: safeTabs,
        groups: safeGroups,
        closedTabStack: safeClosed,
        savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
      };
    } catch {
      return null;
    }
  }

  public save(session: PersistedSession): void {
    try {
      const dir = dirname(this.filePath);
      if (!existsSync(dir)) {
        mkdirSync(dir, { recursive: true });
      }
      const tmpPath = `${this.filePath}.tmp`;
      writeFileSync(tmpPath, JSON.stringify(session, null, 2), 'utf-8');
      renameSync(tmpPath, this.filePath);
    } catch (err) {
      console.warn('[SessionStore] Failed to persist session:', err);
    }
  }
}
