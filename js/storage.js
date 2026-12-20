const STORAGE_KEY = "backtrack-items-v1";
const THEME_KEY = "backtrack-theme-v1";
const DISMISSED_PAIRS_KEY = "backtrack-dismissed-pairs-v1";
const APP_STATE_KEY = "backtrack-state-v1";

export class StorageError extends Error {
  constructor(message, cause) {
    super(message);
    this.name = "StorageError";
    this.cause = cause;
  }
}

export function clearSavedBoard() {
  try {
    localStorage.removeItem(APP_STATE_KEY);
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(DISMISSED_PAIRS_KEY);
  } catch (error) {
    throw new StorageError("The saved board could not be reset in this browser.", error);
  }
}

export function readAppState() {
  try {
    const savedState = localStorage.getItem(APP_STATE_KEY);
    if (savedState) {
      const parsed = JSON.parse(savedState);
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.items)) {
        throw new Error("Saved app state is invalid.");
      }
      const rejectedPairs = parsed.rejectedPairs || [];
      const recoveredPairs = parsed.recoveredPairs || [];
      if (!Array.isArray(rejectedPairs) || rejectedPairs.some((pair) =>
        !pair || typeof pair.lostId !== "string" || typeof pair.foundId !== "string"
      )) {
        throw new Error("Saved rejected pairs are invalid.");
      }
      if (!Array.isArray(recoveredPairs)) throw new Error("Saved recovered pairs are invalid.");
      return {
        items: parsed.items,
        matches: Array.isArray(parsed.matches) ? parsed.matches : [],
        rejectedPairs,
        recoveredPairs,
        migrated: false
      };
    }

    const legacyItems = localStorage.getItem(STORAGE_KEY);
    if (!legacyItems) return null;
    const items = JSON.parse(legacyItems);
    if (!Array.isArray(items)) throw new Error("Saved items are not a list.");
    const legacyRejected = localStorage.getItem(DISMISSED_PAIRS_KEY);
    const itemById = new Map(items.map((item) => [item.id, item]));
    const rejectedPairs = legacyRejected ? JSON.parse(legacyRejected).map((key) => {
      const ids = JSON.parse(key);
      if (!Array.isArray(ids) || ids.length !== 2 || ids.some((id) => typeof id !== "string")) {
        throw new Error("Saved rejected pair id is invalid.");
      }
      const [first, second] = ids;
      return itemById.get(first)?.type === "lost"
        ? { lostId: first, foundId: second }
        : itemById.get(second)?.type === "lost"
          ? { lostId: second, foundId: first }
          : { lostId: first, foundId: second };
    }) : [];
    return { items, matches: [], rejectedPairs, recoveredPairs: [], migrated: true };
  } catch (error) {
    throw new StorageError("Your saved board could not be read from this browser.", error);
  }
}

export function writeAppState(state) {
  try {
    localStorage.setItem(APP_STATE_KEY, JSON.stringify(state));
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(DISMISSED_PAIRS_KEY);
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
    throw new StorageError("Your board could not be saved in this browser.", error);
  }
}

export function clearStoredData() {
  try {
    localStorage.removeItem(APP_STATE_KEY);
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(THEME_KEY);
    localStorage.removeItem(DISMISSED_PAIRS_KEY);
  } catch (error) {
    throw new StorageError("Saved posts and theme could not be cleared from this browser.", error);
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
