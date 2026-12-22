import { safeStorage } from 'electron';
import type { CredentialMeta } from '@shared/types';
import type { BrowserRepository } from '../data/BrowserRepository';

export class SecretStore {
  private readonly repository: BrowserRepository;

  constructor(repository: BrowserRepository) {
    this.repository = repository;
  }

  public isAvailable(): boolean {
    try {
      return safeStorage.isEncryptionAvailable();
    } catch {
      return false;
    }
  }

  public list(): { available: boolean; items: CredentialMeta[] } {
    const available = this.isAvailable();
    const rows = this.repository.listEncryptedCredentials();
    return {
      available,
      items: rows.map((r) => ({
        id: r.id,
        origin: r.origin,
        siteName: r.siteName,
        username: r.username,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
        osEncryptionAvailable: available,
      })),
    };
  }

  public save(input: {
    origin: string;
    siteName: string;
    username: string;
    password: string;
  }): CredentialMeta {
    if (!this.isAvailable()) {
      throw new Error('OS-level keychain encryption (safeStorage) is unavailable; refusing to store plaintext password.');
    }
    const encryptedBuffer = safeStorage.encryptString(input.password);
    const passwordEncrypted = encryptedBuffer.toString('base64');
    const saved = this.repository.saveEncryptedCredential({
      origin: input.origin,
      siteName: input.siteName,
      username: input.username,
      passwordEncrypted,
    });
    return {
      id: saved.id,
      origin: input.origin,
      siteName: input.siteName,
      username: input.username,
      createdAt: saved.createdAt,
      updatedAt: saved.updatedAt,
      osEncryptionAvailable: true,
    };
  }

  public reveal(id: string): string | null {
    if (!this.isAvailable()) return null;
    const encryptedB64 = this.repository.getEncryptedCredential(id);
    if (!encryptedB64) return null;
    try {
      const buf = Buffer.from(encryptedB64, 'base64');
      return safeStorage.decryptString(buf);
    } catch {
      return null;
    }
  }

  public remove(id: string): void {
    this.repository.deleteEncryptedCredential(id);
  }
}
