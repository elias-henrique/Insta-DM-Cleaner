import { StorageKey } from "./config.js";
import { log } from "./logger.js";

const area = chrome.storage.local;

/** Progress of the current cleaning run. Lives in chrome.storage, so it survives page reloads. */
export const runStorage = {
  async load() {
    try {
      return (await area.get(StorageKey.RUN))[StorageKey.RUN] ?? null;
    } catch {
      return null;
    }
  },

  async save(run) {
    try {
      await area.set({ [StorageKey.RUN]: { ...run, updatedAt: Date.now() } });
    } catch (error) {
      log("não consegui salvar o progresso:", error.message);
    }
  },

  async clear() {
    try {
      await area.remove(StorageKey.RUN);
    } catch {
      // nothing to clear
    }
  },
};

/** The "never delete" list typed by the user (one name per line). */
export const keepListStorage = {
  async load() {
    try {
      const stored = (await area.get(StorageKey.KEEP_LIST))[StorageKey.KEEP_LIST];
      if (typeof stored === "string") return stored;
    } catch {
      // fall back to the legacy location below
    }
    try {
      return localStorage.getItem(StorageKey.LEGACY_KEEP_LIST) ?? "";
    } catch {
      return "";
    }
  },

  async save(text) {
    try {
      await area.set({ [StorageKey.KEEP_LIST]: text });
    } catch (error) {
      log("não consegui salvar a lista 'Nunca apagar':", error.message);
    }
  },
};
