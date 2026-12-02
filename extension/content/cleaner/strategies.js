import { log } from "../core/logger.js";
import { getConversationRows, readRow } from "../instagram/inbox.js";
import { TEXT } from "../ui/texts.js";

/**
 * Strategies decide *which* conversation to delete next; the Cleaner runs the shared loop.
 *
 * @typedef {Object} Target
 * @property {Element} row
 * @property {import("./conversations.js").Conversation} item
 * @property {string} key
 *
 * @typedef {Object} DeletionStrategy
 * @property {() => boolean} isComplete
 * @property {() => Target|null} findTarget
 * @property {(target: Target, outcome: string, result: { giveUp: boolean }) => void} onOutcome
 * @property {(info: { interrupted: boolean }) => void} finalize
 * @property {(name: string) => string} progressText
 * @property {() => string} endOfListText
 * @property {() => string} summary
 */

/** Deletes every individual conversation, top to bottom, skipping groups and protected names. */
export class DeleteAllStrategy {
  #state;
  #conversations;
  #isProtected;

  constructor(state, conversations, isProtected) {
    this.#state = state;
    this.#conversations = conversations;
    this.#isProtected = isProtected;
  }

  isComplete() {
    return false; // ends when a full pass over the list finds nothing to delete
  }

  findTarget() {
    for (const row of getConversationRows()) {
      const info = readRow(row);
      if (!info.name || this.#state.seenKeys.has(info.key)) continue;

      const item = this.#conversations.upsert(info);
      const skipReason = this.#skipReason(info, item);
      if (!skipReason) return { row, item, key: info.key };

      if (!this.#state.skippedKeys.has(info.key)) {
        this.#state.skippedKeys.add(info.key);
        log(`pulado (${skipReason}):`, info.name);
      }
    }
    return null;
  }

  #skipReason(info, item) {
    if (info.groupGuess) return "provável grupo";
    if (this.#isProtected(item)) {
      item.checked = false;
      return "nunca apagar";
    }
    return null;
  }

  onOutcome(target, _outcome, { giveUp }) {
    if (giveUp) this.#state.seenKeys.add(target.key);
  }

  finalize() {}

  progressText(name) {
    return TEXT.progressAll(name, this.#state);
  }

  endOfListText() {
    return TEXT.endOfListAll;
  }

  summary() {
    return TEXT.summaryAll(this.#state);
  }
}

/** Deletes the conversations the user selected after a scan. */
export class DeleteSelectedStrategy {
  #state;
  #conversations;

  constructor(state, conversations) {
    this.#state = state;
    this.#conversations = conversations;
    for (const entry of state.pending.values()) conversations.restore(entry);
  }

  isComplete() {
    return this.#state.pending.size === 0;
  }

  findTarget() {
    for (const row of getConversationRows()) {
      const { key } = readRow(row);
      if (this.#state.pending.has(key)) return { row, item: this.#conversations.get(key), key };
    }
    return null;
  }

  // A deleted entry stays pending: other conversations may share the same name and preview.
  onOutcome(target, _outcome, { giveUp }) {
    if (giveUp) this.#state.pending.delete(target.key);
  }

  finalize({ interrupted }) {
    if (interrupted) return;
    for (const key of this.#state.pending.keys()) {
      const item = this.#conversations.get(key);
      if (item && !item.done && !item.locked) item.error ||= TEXT.notFound;
    }
  }

  #remaining() {
    return [...this.#state.pending.keys()].filter((key) => !this.#conversations.get(key)?.done).length;
  }

  progressText(name) {
    return TEXT.progressSelected(name, this.#state.ok, this.#remaining());
  }

  endOfListText() {
    return TEXT.endOfListSelected(this.#remaining());
  }

  summary() {
    return TEXT.summarySelected(this.#state.ok, this.#remaining());
  }
}
