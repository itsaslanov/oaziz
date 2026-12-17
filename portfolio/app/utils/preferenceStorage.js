// Tiny localStorage wrapper for UI preferences (language, theme).
// These are strictly functional values kept in the browser only; they are
// never sent to the server or used for tracking.
//
// Access is wrapped in try/catch because localStorage can throw in private
// browsing / when site storage is blocked, and that must never break the page.

export const LOCALE_STORAGE_KEY = 'locale';
export const THEME_STORAGE_KEY = 'theme';

export function readPreference(key, fallback = null) {
  if (typeof window === 'undefined') return fallback;

  try {
    const value = window.localStorage.getItem(key);
    return value === null ? fallback : value;
  } catch {
    return fallback;
  }
}

export function writePreference(key, value) {
  if (typeof window === 'undefined') return false;

  try {
    window.localStorage.setItem(key, String(value));
    return true;
  } catch {
    return false;
  }
}
