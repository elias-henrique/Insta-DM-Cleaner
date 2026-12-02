import { TEXT } from "../ui/texts.js";

/**
 * @typedef {Object} Conversation
 * @property {string} key          name + preview
 * @property {string} name
 * @property {string} preview
 * @property {string|null} group   why it is (or may be) a group
 * @property {boolean} locked      confirmed group: can never be selected
 * @property {boolean} checked
 * @property {boolean} done
 * @property {string|null} error
 */

/** Conversations shown in the panel, keyed by name + preview. */
export class ConversationList {
  /** @type {Map<string, Conversation>} */
  #items = new Map();

  get size() {
    return this.#items.size;
  }

  values() {
    return [...this.#items.values()];
  }

  get(key) {
    return this.#items.get(key);
  }

  clear() {
    this.#items.clear();
  }

  /**
   * Adds the conversation read from a row (if new) and returns it.
   * @param {import("../instagram/inbox.js").RowInfo} info
   */
  upsert({ key, name, preview, groupGuess }) {
    if (!this.#items.has(key)) {
      this.#items.set(key, {
        key,
        name,
        preview,
        group: groupGuess ? TEXT.likelyGroup(groupGuess) : null,
        locked: false,
        checked: !groupGuess,
        done: false,
        error: null,
      });
    }
    return this.#items.get(key);
  }

  /** Re-creates an entry saved in a run (used when resuming after a page reload). */
  restore({ key, name, preview = "" }) {
    if (!this.#items.has(key)) {
      this.#items.set(key, { key, name, preview, group: null, locked: false, checked: true, done: false, error: null });
    }
    return this.#items.get(key);
  }

  /** Conversations the user chose to delete. */
  selected() {
    return this.values().filter((item) => item.checked && !item.done && !item.locked);
  }

  /** "Select all" never selects groups, confirmed or likely. */
  setAllChecked(checked) {
    for (const item of this.#items.values()) {
      if (!item.done) item.checked = checked && !item.locked && !item.group;
    }
  }

  /** Unchecks confirmed groups and conversations protected by the "never delete" list. */
  applyProtection(isProtected) {
    for (const item of this.#items.values()) {
      if (item.locked || isProtected(item)) item.checked = false;
    }
  }
}
