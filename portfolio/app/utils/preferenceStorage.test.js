import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  LOCALE_STORAGE_KEY,
  readPreference,
  writePreference,
} from './preferenceStorage';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('preferenceStorage', () => {
  it('returns the fallback when there is no window', () => {
    expect(readPreference(LOCALE_STORAGE_KEY, 'ko')).toBe('ko');
    expect(writePreference(LOCALE_STORAGE_KEY, 'en')).toBe(false);
  });

  it('reads and writes values through localStorage', () => {
    const store = new Map();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key) => (store.has(key) ? store.get(key) : null),
        setItem: (key, value) => store.set(key, value),
      },
    });

    expect(readPreference(LOCALE_STORAGE_KEY, 'ko')).toBe('ko');
    expect(writePreference(LOCALE_STORAGE_KEY, 'en')).toBe(true);
    expect(readPreference(LOCALE_STORAGE_KEY, 'ko')).toBe('en');
  });

  it('falls back when localStorage throws', () => {
    vi.stubGlobal('window', {
      localStorage: {
        getItem: () => {
          throw new Error('blocked');
        },
        setItem: () => {
          throw new Error('blocked');
        },
      },
    });

    expect(readPreference(LOCALE_STORAGE_KEY, 'ko')).toBe('ko');
    expect(writePreference(LOCALE_STORAGE_KEY, 'en')).toBe(false);
  });
});
