import { describe, it, expect, afterEach } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { SessionStore } from '../../src/main/engine/SessionStore';

describe('SessionStore atomic persistence & sanitization', () => {
  const dirs: string[] = [];

  const makeTempDir = () => {
    const dir = mkdtempSync(join(tmpdir(), 'lumen-session-test-'));
    dirs.push(dir);
    return dir;
  };

  afterEach(() => {
    while (dirs.length > 0) {
      rmSync(dirs.pop()!, { recursive: true, force: true });
    }
  });

  it('saves and reloads tabs, groups, activeTabId, and closedTabStack', () => {
    const dir = makeTempDir();
    const store = new SessionStore(dir);

    store.save({
      version: 1,
      activeTabId: 't2',
      tabs: [
        { id: 't1', url: 'https://github.com', title: 'GitHub', favicon: '', isPinned: true, workspaceId: 'w-work', groupId: null },
        { id: 't2', url: 'https://react.dev', title: 'React', favicon: '', isPinned: false, workspaceId: 'w-work', groupId: 'g1' },
      ],
      groups: [{ id: 'g1', name: 'Docs', color: '#7C5CFF', collapsed: false }],
      closedTabStack: [{ url: 'https://example.com', title: 'Example', favicon: '', workspaceId: 'w-study' }],
      savedAt: new Date().toISOString(),
    });

    const loaded = store.load();
    expect(loaded).not.toBeNull();
    expect(loaded!.activeTabId).toBe('t2');
    expect(loaded!.tabs).toHaveLength(2);
    expect(loaded!.tabs[0].isPinned).toBe(true);
    expect(loaded!.groups).toEqual([{ id: 'g1', name: 'Docs', color: '#7C5CFF', collapsed: false }]);
    expect(loaded!.closedTabStack).toHaveLength(1);
  });

  it('strips unsafe schemes and recovers cleanly from corrupted JSON', () => {
    const dir = makeTempDir();
    const store = new SessionStore(dir);

    writeFileSync(join(dir, 'lumen-session.json'), '{not-valid-json', 'utf-8');
    expect(store.load()).toBeNull();

    store.save({
      version: 1,
      activeTabId: 't-evil',
      tabs: [
        { id: 't-evil', url: 'javascript:alert(1)', title: 'Evil', favicon: '', isPinned: false, workspaceId: 'w-study', groupId: null },
        { id: 't-file', url: 'file:///etc/passwd', title: 'File', favicon: '', isPinned: false, workspaceId: 'w-study', groupId: null },
        { id: 't-safe', url: 'https://example.com', title: 'Safe', favicon: '', isPinned: false, workspaceId: 'w-study', groupId: null },
      ],
      groups: [],
      closedTabStack: [],
      savedAt: new Date().toISOString(),
    });

    const loaded = store.load();
    expect(loaded!.tabs.map((t) => t.id)).toEqual(['t-safe']);
    expect(loaded!.activeTabId).toBe('t-safe');
  });
});
