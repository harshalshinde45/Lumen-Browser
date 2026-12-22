import { describe, it, expect } from 'vitest';
import { suggestWorkspaceOrganization } from '@shared/workspaceClassifier';
import { LumenDatabase } from '../../src/main/data/Database';
import { BrowserRepository } from '../../src/main/data/BrowserRepository';
import type { TabState, WorkspaceItem } from '@shared/types';

const WORKSPACES: WorkspaceItem[] = [
  { id: 'w-study', label: 'Study', icon: 'FileText', color: '#EAB308' },
  { id: 'w-work', label: 'Work', icon: 'Monitor', color: '#3B82F6' },
  { id: 'w-ent', label: 'Entertainment', icon: 'Play', color: '#EC4899' },
  { id: 'w-shop', label: 'Shopping', icon: 'Package', color: '#F97316' },
  { id: 'w-social', label: 'Social', icon: 'Users', color: '#06B6D4' },
];

function mkTab(partial: Partial<TabState>): TabState {
  return {
    id: partial.id || 'tab-1',
    title: partial.title || 'Tab',
    url: partial.url || 'https://example.com',
    favicon: '',
    isPinned: false,
    isLoading: false,
    isMuted: false,
    isAudible: false,
    isSuspended: false,
    canGoBack: false,
    canGoForward: false,
    zoomFactor: 1,
    workspaceId: partial.workspaceId || 'w-study',
    groupId: null,
    lastActiveAt: Date.now(),
    error: null,
  };
}

describe('Phase 8: Intelligent Workspace Classifier & Session Snapshots SQLite CRUD', () => {
  it('suggests explainable workspace moves without mutating tabs', () => {
    const tabs: TabState[] = [
      mkTab({ id: 't1', title: 'GitHub', url: 'https://github.com/openai', workspaceId: 'w-study' }),
      mkTab({ id: 't2', title: 'YouTube', url: 'https://www.youtube.com/watch?v=123', workspaceId: 'w-study' }),
      mkTab({ id: 't3', title: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Electron', workspaceId: 'w-study' }),
      mkTab({ id: 't4', title: 'New Tab', url: 'lumen://newtab', workspaceId: 'w-study' }),
    ];

    const suggestions = suggestWorkspaceOrganization(tabs, WORKSPACES);
    expect(suggestions).toHaveLength(2);
    expect(suggestions.find((s) => s.tabId === 't1')?.toWorkspaceId).toBe('w-work');
    expect(suggestions.find((s) => s.tabId === 't2')?.toWorkspaceId).toBe('w-ent');
    // t3 is already in w-study; t4 is internal lumen://newtab
    expect(suggestions.some((s) => s.tabId === 't3' || s.tabId === 't4')).toBe(false);
  });

  it('persists, lists, loads, and deletes Session Snapshots in SQLite migration v5', () => {
    const db = new LumenDatabase(':memory:');
    const repo = new BrowserRepository(db.db);

    const saved = repo.saveSessionSnapshot('Research Sprint', {
      version: 1,
      activeTabId: 't1',
      tabs: [
        { id: 't1', url: 'https://example.com', title: 'Example', favicon: '', isPinned: false, workspaceId: 'w-study', groupId: null },
        { id: 't2', url: 'https://github.com', title: 'GitHub', favicon: '', isPinned: true, workspaceId: 'w-work', groupId: null },
      ],
      groups: [],
      closedTabStack: [],
      savedAt: new Date().toISOString(),
    });

    expect(saved.name).toBe('Research Sprint');
    expect(saved.tabCount).toBe(2);
    expect(repo.listSessionSnapshots()).toHaveLength(1);

    const loaded = repo.loadSessionSnapshotPayload(saved.id);
    expect(loaded?.tabs).toHaveLength(2);
    expect(loaded?.tabs[1].url).toBe('https://github.com');

    const remaining = repo.deleteSessionSnapshot(saved.id);
    expect(remaining).toHaveLength(0);
    db.close();
  });
});
