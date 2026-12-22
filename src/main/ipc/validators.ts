import type { IpcMainInvokeEvent } from 'electron';
import type { ProfileMenuItem, TabGroup, ViewportBounds } from '@shared/types';

export function assertTrustedSender(event: IpcMainInvokeEvent, trustedWebContentsId: number): void {
  if (event.sender.id !== trustedWebContentsId) {
    throw new Error('Unauthorized IPC sender rejected.');
  }
}

export function validateNonEmptyString(value: unknown, fieldName: string, maxLength = 4096): string {
  if (typeof value !== 'string') {
    throw new Error(`Invalid ${fieldName}: expected string.`);
  }
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) {
    throw new Error(`Invalid ${fieldName}: length out of bounds.`);
  }
  return trimmed;
}

export function validateOptionalString(value: unknown, fieldName: string, maxLength = 4096): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string') {
    throw new Error(`Invalid ${fieldName}: expected string.`);
  }
  if (value.length > maxLength) {
    throw new Error(`Invalid ${fieldName}: exceeds max length.`);
  }
  return value;
}

export function validateNullableString(value: unknown, fieldName: string, maxLength = 128): string | null {
  if (value === null || value === undefined) return null;
  return validateNonEmptyString(value, fieldName, maxLength);
}

export function validateBoolean(value: unknown, fieldName: string): boolean {
  if (typeof value !== 'boolean') {
    throw new Error(`Invalid ${fieldName}: expected boolean.`);
  }
  return value;
}

export function validateBounds(value: unknown): ViewportBounds {
  if (!value || typeof value !== 'object') {
    throw new Error('Invalid viewport bounds: expected object.');
  }
  const raw = value as Record<string, unknown>;
  const fields = ['x', 'y', 'width', 'height'] as const;
  const result: ViewportBounds = { x: 0, y: 0, width: 0, height: 0 };

  for (const key of fields) {
    const num = raw[key];
    if (typeof num !== 'number' || !Number.isFinite(num)) {
      throw new Error(`Invalid viewport bounds.${key}: expected finite number.`);
    }
    result[key] = Math.max(0, Math.round(num));
  }
  return result;
}

export function validateCreateTabOptions(value: unknown): {
  url?: string;
  title?: string;
  isPinned?: boolean;
  workspaceId?: string;
  groupId?: string | null;
  activate?: boolean;
} {
  if (value === undefined || value === null) return {};
  if (typeof value !== 'object') {
    throw new Error('Invalid createTab options: expected object.');
  }
  const raw = value as Record<string, unknown>;
  return {
    url: validateOptionalString(raw.url, 'url'),
    title: validateOptionalString(raw.title, 'title', 512),
    isPinned: raw.isPinned === undefined ? undefined : validateBoolean(raw.isPinned, 'isPinned'),
    workspaceId: validateOptionalString(raw.workspaceId, 'workspaceId', 128),
    groupId: raw.groupId === undefined ? undefined : validateNullableString(raw.groupId, 'groupId', 128),
    activate: raw.activate === undefined ? undefined : validateBoolean(raw.activate, 'activate'),
  };
}

export function validateStringArray(value: unknown, fieldName: string, maxItems = 200): string[] {
  if (!Array.isArray(value) || value.length > maxItems) {
    throw new Error(`Invalid ${fieldName}: expected array.`);
  }
  return value.map((item, idx) => validateNonEmptyString(item, `${fieldName}[${idx}]`, 128));
}

export function validateGroupUpdates(value: unknown): Partial<Omit<TabGroup, 'id'>> {
  if (!value || typeof value !== 'object') {
    throw new Error('Invalid group updates: expected object.');
  }
  const raw = value as Record<string, unknown>;
  const updates: Partial<Omit<TabGroup, 'id'>> = {};
  if (raw.name !== undefined) updates.name = validateNonEmptyString(raw.name, 'group.name', 64);
  if (raw.color !== undefined) updates.color = validateNonEmptyString(raw.color, 'group.color', 32);
  if (raw.collapsed !== undefined) updates.collapsed = validateBoolean(raw.collapsed, 'group.collapsed');
  return updates;
}

export function validateIndex(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 10000) {
    throw new Error(`Invalid ${fieldName}: expected non-negative integer.`);
  }
  return value;
}

export function validateProfileMenuItems(value: unknown): ProfileMenuItem[] {
  if (!Array.isArray(value) || value.length > 50) {
    throw new Error('Invalid profile list.');
  }
  return value.map((item, idx) => {
    if (!item || typeof item !== 'object') {
      throw new Error(`Invalid profile item at index ${idx}.`);
    }
    const raw = item as Record<string, unknown>;
    return {
      id: validateNonEmptyString(raw.id, 'profile.id', 128),
      name: validateNonEmptyString(raw.name, 'profile.name', 128),
      avatar: validateOptionalString(raw.avatar, 'profile.avatar', 32) || '',
      isActive: validateBoolean(raw.isActive, 'profile.isActive'),
    };
  });
}
