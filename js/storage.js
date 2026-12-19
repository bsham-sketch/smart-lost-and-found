const STORAGE_KEY = "backtrack-items-v1";
const THEME_KEY = "backtrack-theme-v1";

export class StorageError extends Error {
  constructor(message, cause) {
    super(message);
    this.name = "StorageError";
    this.cause = cause;
  }
}

export function readItems() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return null;
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new Error("Saved items are not a list.");
    return parsed;
  } catch (error) {
    throw new StorageError("Your saved posts could not be read from this browser.", error);
  }
}

export function writeItems(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (error) {
    const quotaExceeded = error && (
      error.name === "QuotaExceededError" ||
      error.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
      error.code === 22 ||
      error.code === 1014
    );
    if (quotaExceeded) {
      throw new StorageError("This browser is out of local storage. Remove a few old posts or try a smaller photo.", error);
    }
    throw new StorageError("Your post could not be saved in this browser.", error);
  }
}

export function readTheme() {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch (error) {
    console.warn("Theme preference could not be read.", error);
    return null;
  }
}

export function writeTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (error) {
    console.warn("Theme preference could not be saved.", error);
  }
}
