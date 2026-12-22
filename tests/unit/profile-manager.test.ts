import { describe, it, expect, afterEach } from 'vitest';
import { existsSync, mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { ProfileManager } from '../../src/main/profiles/ProfileManager';

describe('Phase 4: ProfileManager isolated SQLite databases & partitions', () => {
  const dirs: string[] = [];

  const makeTemp = () => {
    const d = mkdtempSync(join(tmpdir(), 'lumen-prof-test-'));
    dirs.push(d);
    return d;
  };

  afterEach(() => {
    while (dirs.length > 0) {
      rmSync(dirs.pop()!, { recursive: true, force: true });
    }
  });

  it('creates isolated SQLite databases and distinct partitions per profile', () => {
    const dir = makeTemp();
    const pm = new ProfileManager(dir);

    const list = pm.listProfiles();
    expect(list.map((p) => p.id)).toEqual(['default', 'work']);

    const p1 = pm.openProfileContext('default');
    const p2 = pm.openProfileContext('work');

    expect(p1.profile.partition).toBe('persist:lumen-profile-default');
    expect(p2.profile.partition).toBe('persist:lumen-profile-work');
    expect(p1.database.dbPath).not.toBe(p2.database.dbPath);

    // Data written to profile 1 must NOT leak into profile 2
    p1.repository.addBookmark({ url: 'https://personal.example.com', title: 'Personal Only' });
    expect(p1.repository.listBookmarks()).toHaveLength(1);
    expect(p2.repository.listBookmarks()).toHaveLength(0);

    // Create & delete a custom profile
    const created = pm.createProfile('Dev Labs', '🧪', '#10B981');
    const ctx3 = pm.openProfileContext(created.id);
    expect(existsSync(ctx3.database.dbPath)).toBe(true);

    pm.deleteProfile(created.id);
    expect(pm.listProfiles().some((p) => p.id === created.id)).toBe(false);
    expect(existsSync(ctx3.database.dbPath)).toBe(false);

    // Private context uses non-persistent partition and in-memory DB
    const priv = pm.createPrivateContext();
    expect(priv.profile.partition.startsWith('persist:')).toBe(false);
    expect(priv.database.dbPath).toBe(':memory:');

    priv.database.close();
    pm.closeAll();
  });
});
