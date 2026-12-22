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
});
