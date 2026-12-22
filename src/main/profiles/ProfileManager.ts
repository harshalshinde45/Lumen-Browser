import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'fs';
import { join } from 'path';
import type { ProfileRecord } from '@shared/types';
import { LumenDatabase } from '../data/Database';
import { BrowserRepository } from '../data/BrowserRepository';

interface ProfilesFile {
  activeProfileId: string;
  profiles: Array<{ id: string; name: string; avatar: string; color: string }>;
}

const DEFAULT_PROFILES: ProfilesFile = {
  activeProfileId: 'default',
  profiles: [
    { id: 'default', name: 'Personal', avatar: '🏠', color: '#7C5CFF' },
    { id: 'work', name: 'Work', avatar: '💼', color: '#3B82F6' },
  ],
};

export interface LoadedProfileContext {
  profile: ProfileRecord;
  database: LumenDatabase;
  repository: BrowserRepository;
}

export class ProfileManager {
  private readonly baseDir: string;
  private readonly registryPath: string;
  private state: ProfilesFile;
  private readonly openDatabases = new Map<string, { database: LumenDatabase; repository: BrowserRepository }>();

  constructor(baseDir: string) {
    this.baseDir = baseDir;
    this.registryPath = join(baseDir, 'profiles.json');
    this.state = this.loadRegistry();
  }

  private loadRegistry(): ProfilesFile {
    try {
      if (existsSync(this.registryPath)) {
        const parsed = JSON.parse(readFileSync(this.registryPath, 'utf-8')) as Partial<ProfilesFile>;
        if (Array.isArray(parsed.profiles) && parsed.profiles.length > 0) {
          const activeId = parsed.profiles.some((p) => p.id === parsed.activeProfileId)
            ? (parsed.activeProfileId as string)
            : parsed.profiles[0].id;
          return { activeProfileId: activeId, profiles: parsed.profiles };
        }
      }
    } catch {
      // Fallback to defaults
    }
    this.saveRegistry(DEFAULT_PROFILES);
    return { ...DEFAULT_PROFILES, profiles: DEFAULT_PROFILES.profiles.map((p) => ({ ...p })) };
  }

  private saveRegistry(data: ProfilesFile): void {
    try {
      if (!existsSync(this.baseDir)) {
        mkdirSync(this.baseDir, { recursive: true });
      }
      const tmp = `${this.registryPath}.tmp`;
      writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf-8');
      renameSync(tmp, this.registryPath);
    } catch (err) {
      console.warn('[ProfileManager] Failed to save profile registry:', err);
    }
  }

  public getPartitionName(profileId: string): string {
    return `persist:lumen-profile-${profileId}`;
  }

  public listProfiles(activeOverrideId?: string): ProfileRecord[] {
    const activeId = activeOverrideId || this.state.activeProfileId;
    return this.state.profiles.map((p) => ({
      ...p,
      partition: this.getPartitionName(p.id),
      isActive: p.id === activeId,
    }));
  }

  public getActiveProfileId(): string {
    return this.state.activeProfileId;
  }

  public getProfile(profileId: string): ProfileRecord | null {
    const found = this.state.profiles.find((p) => p.id === profileId);
    if (!found) return null;
    return {
      ...found,
      partition: this.getPartitionName(found.id),
      isActive: found.id === this.state.activeProfileId,
    };
  }

  public setActiveProfile(profileId: string): ProfileRecord {
    const found = this.state.profiles.find((p) => p.id === profileId);
    if (!found) {
      throw new Error(`Unknown profile: ${profileId}`);
    }
    this.state.activeProfileId = profileId;
    this.saveRegistry(this.state);
    return {
      ...found,
      partition: this.getPartitionName(found.id),
      isActive: true,
    };
  }

  public createProfile(name: string, avatar = '✨', color = '#10B981'): ProfileRecord {
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 24);
    const id = `${slug || 'profile'}-${Date.now().toString(36)}`;
    const entry = { id, name: name.trim(), avatar: avatar || '✨', color: color || '#10B981' };
    this.state.profiles.push(entry);
    this.saveRegistry(this.state);
    return {
      ...entry,
      partition: this.getPartitionName(id),
      isActive: false,
    };
  }

  public deleteProfile(profileId: string): ProfileRecord[] {
    if (profileId === 'default' || this.state.profiles.length <= 1) {
      return this.listProfiles();
    }
    const open = this.openDatabases.get(profileId);
    if (open) {
      open.database.close();
      this.openDatabases.delete(profileId);
    }
    this.state.profiles = this.state.profiles.filter((p) => p.id !== profileId);
    if (this.state.activeProfileId === profileId) {
      this.state.activeProfileId = this.state.profiles[0].id;
    }
    this.saveRegistry(this.state);

    const profileDir = join(this.baseDir, 'profiles', profileId);
    try {
      rmSync(profileDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
    return this.listProfiles();
  }

  public openProfileContext(profileId: string): LoadedProfileContext {
    const profile = this.getProfile(profileId) || this.getProfile(this.state.activeProfileId)!;
    let cached = this.openDatabases.get(profile.id);
    if (!cached) {
      const dbPath = join(this.baseDir, 'profiles', profile.id, 'lumen.db');
      const database = new LumenDatabase(dbPath);
      const repository = new BrowserRepository(database.db);
      cached = { database, repository };
      this.openDatabases.set(profile.id, cached);
    }
    return {
      profile,
      database: cached.database,
      repository: cached.repository,
    };
  }

  public createPrivateContext(): LoadedProfileContext {
    const privateId = `private-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const database = new LumenDatabase(':memory:');
    const repository = new BrowserRepository(database.db);
    return {
      profile: {
        id: privateId,
        name: 'Private',
        avatar: '🕶️',
        color: '#8B5CF6',
        // Non-persistent partition (no "persist:" prefix) → strictly in-memory cookies/cache/storage
        partition: `lumen-private-${privateId}`,
        isActive: true,
      },
      database,
      repository,
    };
  }

  public closeAll(): void {
    for (const { database } of this.openDatabases.values()) {
      database.close();
    }
    this.openDatabases.clear();
  }
}
