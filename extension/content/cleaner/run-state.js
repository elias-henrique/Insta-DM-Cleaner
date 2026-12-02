import { Limits } from "../core/config.js";
import { Outcome } from "../instagram/thread.js";

export const RunMode = Object.freeze({
  DELETE_ALL: "direct",
  DELETE_SELECTED: "selected",
});

/**
 * Progress of a cleaning run.
 *
 * It is saved after every conversation, so a run continues from where it was
 * when Instagram reloads the page. Deleted conversations disappear from the list
 * and need no memory; only the ones that stay (groups, repeated errors) are tracked.
 */
export class RunState {
  constructor(saved) {
    this.mode = saved.mode;
    this.delayMs = saved.delayMs;
    this.tabId = saved.tabId ?? null;
    this.ok = saved.ok ?? 0;
    this.errors = saved.errors ?? 0;
    this.badReloads = saved.badReloads ?? 0;
    this.okAtLastReload = saved.okAtLastReload ?? null;
    /** Keys (name + preview) the delete-all mode must ignore from now on. */
    this.seenKeys = new Set(saved.seenKeys);
    /** Keys skipped because they look like groups or are protected. */
    this.skippedKeys = new Set(saved.skippedKeys);
    /** Conversation ids confirmed as groups. */
    this.groupIds = new Set(saved.groupIds);
    /** Conversation ids already deleted (detects a deletion that did not stick). */
    this.deletedIds = new Set(saved.deletedIds);
    /** Failed attempts per conversation id (or key when the id is unknown). */
    this.tries = new Map(Object.entries(saved.tries ?? {}));
    /** Delete-selected mode: conversations still to delete, by key. */
    this.pending = new Map((saved.pending ?? []).map((entry) => [entry.key, entry]));
  }

  get skipped() {
    return this.skippedKeys.size + this.groupIds.size;
  }

  /**
   * Records the outcome of one attempt.
   * @returns {{ giveUp: boolean, repeated: boolean }} giveUp: stop trying this conversation
   */
  record(outcome, threadId, key) {
    switch (outcome) {
      case Outcome.DELETED:
        if (threadId && this.deletedIds.has(threadId)) {
          return { giveUp: this.#countTry(threadId) >= Limits.TRIES_PER_CONVERSATION, repeated: true };
        }
        this.ok++;
        if (threadId) this.deletedIds.add(threadId);
        return { giveUp: false, repeated: false };

      case Outcome.GROUP:
      case Outcome.KNOWN_GROUP:
        if (threadId) this.groupIds.add(threadId);
        return { giveUp: true, repeated: false };

      default:
        this.errors++;
        return { giveUp: this.#countTry(threadId || key) >= Limits.TRIES_PER_CONVERSATION, repeated: false };
    }
  }

  /** Waits longer before each reload while reloads are not helping: 1, 2, 4 … 30 minutes. */
  nextReloadDelayMinutes() {
    this.badReloads = this.ok === this.okAtLastReload ? this.badReloads + 1 : 0;
    this.okAtLastReload = this.ok;
    return Math.min(Limits.MAX_RELOAD_BACKOFF_MINUTES, 2 ** this.badReloads);
  }

  #countTry(id) {
    const count = (this.tries.get(id) ?? 0) + 1;
    this.tries.set(id, count);
    return count;
  }

  toJSON() {
    return {
      mode: this.mode,
      delayMs: this.delayMs,
      tabId: this.tabId,
      ok: this.ok,
      errors: this.errors,
      badReloads: this.badReloads,
      okAtLastReload: this.okAtLastReload,
      seenKeys: [...this.seenKeys],
      skippedKeys: [...this.skippedKeys],
      groupIds: [...this.groupIds],
      deletedIds: [...this.deletedIds],
      tries: Object.fromEntries(this.tries),
      pending: [...this.pending.values()],
    };
  }
}
