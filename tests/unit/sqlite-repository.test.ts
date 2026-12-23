import { describe, it, expect, afterEach } from 'vitest';
import { LumenDatabase } from '../../src/main/data/Database';
import { BrowserRepository } from '../../src/main/data/BrowserRepository';

describe('Phase 3: SQLite LumenDatabase & BrowserRepository', () => {
  const openDbs: LumenDatabase[] = [];

  const createRepo = () => {
    const db = new LumenDatabase(':memory:');
    openDbs.push(db);
    return new BrowserRepository(db.db);
  };

  afterEach(() => {
    while (openDbs.length > 0) {
      openDbs.pop()!.close();
    }
  });

  it('records history without rapid duplicates, tracks visit counts, and filters by query/date', () => {
    const repo = createRepo();
    const t0 = new Date().toISOString();
    const oldDate = new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString();

    repo.recordVisit({ url: 'https://github.com', title: 'GitHub', visitedAt: oldDate });
    repo.recordVisit({ url: 'https://github.com', title: 'GitHub', visitedAt: t0 });
    // Duplicate within 2s should NOT add another row
    repo.recordVisit({ url: 'https://github.com', title: 'GitHub — Home', visitedAt: t0 });
    repo.recordVisit({ url: 'https://react.dev', title: 'React Docs', visitedAt: t0 });

    const all = repo.listHistory();
    expect(all).toHaveLength(3);
    expect(all[0].url).toBe('https://react.dev');
    expect(all[1].url).toBe('https://github.com');
    expect(all[1].visitCount).toBe(2);
    expect(all[1].title).toBe('GitHub — Home');

    const todayOnly = repo.listHistory({ dateFilter: 'today' });
    expect(todayOnly).toHaveLength(2);

    const searchReact = repo.listHistory({ query: 'react' });
    expect(searchReact).toHaveLength(1);
    expect(searchReact[0].url).toBe('https://react.dev');

    repo.removeHistoryEntry(searchReact[0].id);
    expect(repo.listHistory({ query: 'react' })).toHaveLength(0);

    repo.clearHistory('hour');
    expect(repo.listHistory()).toHaveLength(1); // Only the 45-day-old entry remains
  });

  it('deduplicates bookmarks, manages folders, and exports/imports Netscape HTML & JSON', () => {
    const repo = createRepo();

    const bm1 = repo.addBookmark({ url: 'https://github.com', title: 'GitHub', folder: 'Dev' });
    const bmDup = repo.addBookmark({ url: 'https://github.com', title: 'Duplicate GitHub', folder: 'Other' });
    expect(bm1?.id).toBe(bmDup?.id);
    expect(repo.listBookmarks()).toHaveLength(1);
    expect(repo.listFolders()).toContain('Dev');

    repo.updateBookmark(bm1!.id, { title: 'GitHub HQ', isPinned: true });
    expect(repo.listBookmarks()[0].title).toBe('GitHub HQ');
    expect(repo.listBookmarks()[0].isPinned).toBe(true);

    const html = repo.exportBookmarksHtml();
    expect(html).toContain('NETSCAPE-Bookmark-file-1');
    expect(html).toContain('https://github.com');
    expect(html).toContain('GitHub HQ');

    // Import into a brand new SQLite database
    const repo2 = createRepo();
    const res1 = repo2.importBookmarksContent(html);
    expect(res1.imported).toBe(1);
    expect(res1.skipped).toBe(0);
    expect(repo2.listBookmarks()[0].folder).toBe('Dev');

    // Re-importing same HTML skips duplicates
    const res2 = repo2.importBookmarksContent(html);
    expect(res2.imported).toBe(0);
    expect(res2.skipped).toBe(1);

    // Deleting custom folder moves bookmarks back to General
    repo2.deleteFolder('Dev');
    expect(repo2.listBookmarks()[0].folder).toBe('General');
  });

  it('persists preferences, workspaces, search history, and sessions cleanly', () => {
    const repo = createRepo();

    repo.setPreferencesBulk({ searchEngineName: 'DuckDuckGo', blurAmount: 12 });
    expect(repo.getAllPreferences()).toMatchObject({ searchEngineName: 'DuckDuckGo', blurAmount: 12 });

    const ws = repo.addWorkspace('Research');
    expect(repo.listWorkspaces().activeWorkspaceId).toBe(ws.id);
    repo.renameWorkspace(ws.id, 'Deep Research');
    expect(repo.listWorkspaces().workspaces.find((w) => w.id === ws.id)?.label).toBe('Deep Research');

    repo.recordSearch('how to learn DSA', 'https://duckduckgo.com/?q=');
    expect(repo.listSearchHistory()).toHaveLength(1);

    repo.clearBrowsingData({ history: true, searchHistory: true, bookmarks: false });
    expect(repo.listSearchHistory()).toHaveLength(0);
  });

  it('persists SQLite v6 spatial canvas nodes, layouts, and normalized session_tabs', () => {
    const db = new LumenDatabase(':memory:');
    openDbs.push(db);
    const repo = new BrowserRepository(db.db);

    const initial = repo.getSpaceCanvas('w-study');
    expect(initial.nodes).toHaveLength(0);
    expect(initial.layout.viewportZoom).toBe(1);

    const afterAdd = repo.upsertSpatialNode({
      id: 'node-1',
      spaceId: 'w-study',
      nodeType: 'note',
      refId: '',
      title: 'Architecture Note',
      url: '',
      content: 'Use session-scoped singletons.',
      x: 120,
      y: 80,
      width: 260,
      height: 160,
      zIndex: 1,
      collapsed: false,
    });
    expect(afterAdd.nodes).toHaveLength(1);
    expect(afterAdd.nodes[0].x).toBe(120);

    const savedLayout = repo.saveCanvasLayout({
      spaceId: 'w-study',
      viewportX: 10,
      viewportY: 20,
      viewportZoom: 1.2,
      gridSnap: true,
    });
    expect(savedLayout.viewportZoom).toBe(1.2);
    expect(repo.getSpaceCanvas('w-study').layout.viewportZoom).toBe(1.2);

    const afterDel = repo.deleteSpatialNode('w-study', 'node-1');
    expect(afterDel.nodes).toHaveLength(0);

    repo.saveSession({
      version: 1,
      activeTabId: 'tab-1',
      tabs: [
        { id: 'tab-1', url: 'https://example.com', title: 'Example', favicon: '', isPinned: true, workspaceId: 'w-study', groupId: null },
        { id: 'tab-2', url: 'https://github.com', title: 'GitHub', favicon: '', isPinned: false, workspaceId: 'w-work', groupId: null },
      ],
      groups: [],
      closedTabStack: [],
      savedAt: new Date().toISOString(),
    });
    const sessionTabsCount = (
      db.db.prepare("SELECT COUNT(*) as c FROM session_tabs WHERE session_key = 'primary'").get() as { c: number }
    ).c;
    expect(sessionTabsCount).toBe(2);
    expect(repo.loadSession()?.tabs).toHaveLength(2);
  });

  it('updates workspace label, icon, and color via updateWorkspace', () => {
    const repo = createRepo();
    const updated = repo.updateWorkspace('w-study', {
      label: 'Deep Focus',
      icon: 'Package',
      color: '#10B981',
    });
    expect(updated).toEqual({
      id: 'w-study',
      label: 'Deep Focus',
      icon: 'Package',
      color: '#10B981',
    });
    const listed = repo.listWorkspaces().workspaces.find((w) => w.id === 'w-study');
    expect(listed).toEqual(updated);
  });

  it('recovers session tabs from normalized session_tabs when legacy JSON blob is missing or corrupt', () => {
    const db = new LumenDatabase(':memory:');
    openDbs.push(db);
    const repo = new BrowserRepository(db.db);

    repo.saveSession({
      version: 1,
      activeTabId: 'tab-2',
      tabs: [
        { id: 'tab-1', url: 'https://example.com', title: 'Example', favicon: '', isPinned: true, workspaceId: 'w-study', groupId: null },
        { id: 'tab-2', url: 'https://github.com', title: 'GitHub', favicon: '', isPinned: false, workspaceId: 'w-work', groupId: 'grp-1' },
      ],
      groups: [],
      closedTabStack: [],
      savedAt: new Date().toISOString(),
    });

    // Case 1: legacy JSON row corrupted
    db.db.prepare("UPDATE sessions SET value_json = '{invalid-json' WHERE key = 'primary'").run();
    const recoveredCorrupt = repo.loadSession('primary');
    expect(recoveredCorrupt?.tabs).toHaveLength(2);
    expect(recoveredCorrupt?.tabs[0].url).toBe('https://example.com');
    expect(recoveredCorrupt?.tabs[0].isPinned).toBe(true);
    expect(recoveredCorrupt?.tabs[1].groupId).toBe('grp-1');

    // Case 2: legacy JSON row deleted completely
    db.db.prepare("DELETE FROM sessions WHERE key = 'primary'").run();
    const recoveredMissing = repo.loadSession('primary');
    expect(recoveredMissing?.tabs).toHaveLength(2);
    expect(recoveredMissing?.activeTabId).toBe('tab-1');
  });
});
