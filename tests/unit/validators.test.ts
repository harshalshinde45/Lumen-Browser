import { describe, it, expect } from 'vitest';
import {
  validateBounds,
  validateCreateTabOptions,
  validateIndex,
  validateNonEmptyString,
  validateProfileMenuItems,
} from '../../src/main/ipc/validators';

describe('IPC payload validators', () => {
  it('validates and clamps viewport bounds', () => {
    expect(validateBounds({ x: 240.4, y: 56.6, width: 1000, height: 700 })).toEqual({
      x: 240,
      y: 57,
      width: 1000,
      height: 700,
    });
    expect(validateBounds({ x: -10, y: 0, width: -5, height: 100 })).toEqual({
      x: 0,
      y: 0,
      width: 0,
      height: 100,
    });
    expect(() => validateBounds({ x: NaN, y: 0, width: 100, height: 100 })).toThrow();
    expect(() => validateBounds(null)).toThrow();
  });

  it('validates non-empty strings and rejects invalid types', () => {
    expect(validateNonEmptyString('  tab-1  ', 'tabId')).toBe('tab-1');
    expect(() => validateNonEmptyString('   ', 'tabId')).toThrow();
    expect(() => validateNonEmptyString(123, 'tabId')).toThrow();
  });

  it('validates createTab options', () => {
    expect(validateCreateTabOptions(undefined)).toEqual({});
    expect(validateCreateTabOptions({ url: 'https://github.com', isPinned: true })).toEqual({
      url: 'https://github.com',
      title: undefined,
      isPinned: true,
      workspaceId: undefined,
      activate: undefined,
    });
    expect(() => validateCreateTabOptions({ isPinned: 'yes' })).toThrow();
  });

  it('validates indices and profile menu items', () => {
    expect(validateIndex(0, 'fromIndex')).toBe(0);
    expect(() => validateIndex(-1, 'fromIndex')).toThrow();
    expect(() => validateIndex(1.5, 'fromIndex')).toThrow();

    expect(
      validateProfileMenuItems([{ id: 'p1', name: 'Work', avatar: '💼', isActive: true }])
    ).toHaveLength(1);
    expect(() => validateProfileMenuItems('not-an-array')).toThrow();
  });
});
