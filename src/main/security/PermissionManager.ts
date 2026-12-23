import { BrowserWindow, dialog, session } from 'electron';
import type { SitePermissionRecord } from '@shared/types';
import type { BrowserRepository } from '../data/BrowserRepository';

const PROMPTED_PERMISSIONS = new Set([
  'media',
  'geolocation',
  'notifications',
  'clipboard-read',
  'clipboard-sanitized-write',
  'midi',
  'midiSysex',
  'speaker-selection',
  'mediaKeySystem',
]);

const PERMISSION_LABELS: Record<string, string> = {
  media: 'Camera & Microphone',
  geolocation: 'Location',
  notifications: 'Notifications',
  'clipboard-read': 'Read Clipboard',
  'clipboard-sanitized-write': 'Write Clipboard',
  midi: 'MIDI Devices',
};

export class PermissionManager {
  private readonly windows = new Set<BrowserWindow>();
  private readonly partition: string;
  private readonly repository: BrowserRepository | null;
  private readonly isPrivate: boolean;
  private readonly sessionDecisions = new Map<string, 'allow' | 'deny'>();
  private boundSession: Electron.Session | null = null;

  constructor(options: {
    hostWindow: BrowserWindow;
    partition: string;
    repository: BrowserRepository | null;
    isPrivate: boolean;
  }) {
    this.windows.add(options.hostWindow);
    this.partition = options.partition;
    this.repository = options.repository;
    this.isPrivate = options.isPrivate;
    this.attach();
  }

  public attachWindow(win: BrowserWindow): void {
    this.windows.add(win);
  }

  public detachWindow(win: BrowserWindow): void {
    this.windows.delete(win);
  }

  private resolvePromptWindow(): BrowserWindow | null {
    const focused = BrowserWindow.getFocusedWindow();
    if (focused && !focused.isDestroyed() && this.windows.has(focused)) {
      return focused;
    }
    for (const win of Array.from(this.windows)) {
      if (!win.isDestroyed()) return win;
      this.windows.delete(win);
    }
    return null;
  }

  private getOrigin(rawUrl: string): string {
    try {
      return new URL(rawUrl).origin;
    } catch {
      return rawUrl;
    }
  }

  private lookupDecision(origin: string, permission: string): 'allow' | 'deny' | null {
    const key = `${origin}|${permission}`;
    const mem = this.sessionDecisions.get(key);
    if (mem) return mem;
    if (!this.isPrivate && this.repository) {
      return this.repository.getSitePermission(origin, permission);
    }
    return null;
  }

  private attach(): void {
    const ses = session.fromPartition(this.partition);
    this.boundSession = ses;

    ses.setPermissionCheckHandler((_wc, permission, requestingOrigin) => {
      if (permission === 'fullscreen') return true;
      const origin = this.getOrigin(requestingOrigin);
      return this.lookupDecision(origin, permission) === 'allow';
    });

    ses.setPermissionRequestHandler((wc, permission, callback) => {
      if (permission === 'fullscreen') {
        callback(true);
        return;
      }

      if (!PROMPTED_PERMISSIONS.has(permission)) {
        callback(false);
        return;
      }

      const origin = this.getOrigin(wc.getURL());
      const existing = this.lookupDecision(origin, permission);
      if (existing) {
        callback(existing === 'allow');
        return;
      }

      const promptWin = this.resolvePromptWindow();
      if (!promptWin) {
        callback(false);
        return;
      }

      const label = PERMISSION_LABELS[permission] || permission;
      void dialog
        .showMessageBox(promptWin, {
          type: 'question',
          title: 'Site Permission Request',
          message: `${origin} wants to access ${label}`,
          detail: 'You can change or revoke site permissions anytime in the Lumen Privacy Dashboard.',
          buttons: ['Allow', 'Always Allow', 'Deny', 'Always Deny'],
          defaultId: 2,
          cancelId: 2,
        })
        .then(({ response }) => {
          const allow = response === 0 || response === 1;
          const remember = response === 1 || response === 3;
          const decision: 'allow' | 'deny' = allow ? 'allow' : 'deny';
          this.sessionDecisions.set(`${origin}|${permission}`, decision);
          if (remember && !this.isPrivate && this.repository) {
            this.repository.setSitePermission(origin, permission, decision);
          }
          callback(allow);
        })
        .catch(() => callback(false));
    });
  }

  public list(): SitePermissionRecord[] {
    if (this.isPrivate || !this.repository) {
      return Array.from(this.sessionDecisions.entries()).map(([key, decision]) => {
        const [origin, permission] = key.split('|');
        return { origin, permission, decision, updatedAt: new Date().toISOString() };
      });
    }
    return this.repository.listSitePermissions();
  }

  public revoke(origin: string, permission: string): SitePermissionRecord[] {
    this.sessionDecisions.delete(`${origin}|${permission}`);
    if (!this.isPrivate && this.repository) {
      return this.repository.revokeSitePermission(origin, permission);
    }
    return this.list();
  }

  public destroy(): void {
    if (this.boundSession) {
      this.boundSession.setPermissionCheckHandler(null);
      this.boundSession.setPermissionRequestHandler(null);
      this.boundSession = null;
    }
  }
}
