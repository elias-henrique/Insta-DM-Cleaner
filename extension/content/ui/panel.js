import { ROOT_ELEMENT_ID, StorageKey, Timing } from "../core/config.js";
import { keepListStorage } from "../core/storage.js";
import { normalize } from "../core/utils.js";
import { makeDraggable } from "./launcher-drag.js";
import { TEXT } from "./texts.js";

const MARKUP_PATH = "content/ui/panel.html";
const STYLES_PATH = "content/ui/panel.css";
const LOGO_PATH = "icons/symbol128.png";

/** Actions that stay clickable while a run is in progress. */
const ALWAYS_ENABLED = new Set(["toggle", "close", "stop", "copy-log"]);

const assetUrl = (path) => chrome.runtime.getURL(path);

async function fetchText(path) {
  const response = await fetch(assetUrl(path));
  if (!response.ok) throw new Error(`Falha ao carregar ${path}: HTTP ${response.status}`);
  return response.text();
}

/**
 * Floating launcher + side panel.
 *
 * Markup lives in panel.html and styles in panel.css; both are rendered inside a
 * Shadow DOM so Instagram's styles and ours never affect each other.
 * The panel holds no business logic: it renders state and reports user actions.
 */
export class Panel {
  #root;
  #panel;
  #status;
  #list;
  #itemTemplate;
  #keepInput;
  #delayInput;
  #handlers = {};

  /** Creates the host element, loads markup and styles, and returns the ready panel. */
  static async mount() {
    const [markup, styles] = await Promise.all([fetchText(MARKUP_PATH), fetchText(STYLES_PATH)]);

    const host = document.createElement("div");
    host.id = ROOT_ELEMENT_ID;
    const root = host.attachShadow({ mode: "open" });

    const style = document.createElement("style");
    style.textContent = styles;
    const template = document.createElement("template");
    template.innerHTML = markup; // trusted: packaged with the extension
    root.append(style, template.content.cloneNode(true));
    document.documentElement.append(host);

    const panel = new Panel(root);
    await panel.#loadKeepList();
    return panel;
  }

  /** @param {ShadowRoot} root */
  constructor(root) {
    this.#root = root;
    this.#panel = root.querySelector("[data-panel]");
    this.#status = root.querySelector("[data-status]");
    this.#list = root.querySelector("[data-list]");
    this.#itemTemplate = root.querySelector('[data-template="conversation"]');
    this.#keepInput = root.querySelector('[data-field="keep"]');
    this.#delayInput = root.querySelector('[data-field="delay"]');

    for (const logo of root.querySelectorAll("[data-logo]")) logo.src = assetUrl(LOGO_PATH);
    makeDraggable(root.querySelector(".launcher"), StorageKey.LAUNCHER_POSITION);
    this.#delayInput.value = String(Timing.DEFAULT_DELAY_S);

    root.addEventListener("click", (event) => this.#onClick(event));
    root.addEventListener("change", (event) => this.#onChange(event));
    this.#keepInput.addEventListener("input", () => this.#onKeepListInput());
  }

  /**
   * Registers handlers by action name (the `data-action` of each button),
   * plus `check(key, checked)` and `keepListChange()`.
   */
  on(handlers) {
    Object.assign(this.#handlers, handlers);
  }

  open() {
    this.#panel.hidden = false;
  }

  close() {
    this.#panel.hidden = true;
  }

  toggle() {
    this.#panel.hidden = !this.#panel.hidden;
  }

  getStatus() {
    return this.#status.textContent;
  }

  setStatus(text) {
    this.#status.textContent = text;
  }

  get delayMs() {
    return Math.max(1, Number(this.#delayInput.value) || Timing.DEFAULT_DELAY_S) * 1000;
  }

  /** Normalized names from the "never delete" field. */
  get keepNames() {
    return this.#keepInput.value.split("\n").map(normalize).filter(Boolean);
  }

  setBusy(busy) {
    for (const button of this.#root.querySelectorAll("button[data-action]")) {
      const { action } = button.dataset;
      if (action === "stop") button.disabled = !busy;
      else if (!ALWAYS_ENABLED.has(action)) button.disabled = busy;
    }
    this.#keepInput.disabled = busy;
    this.#delayInput.disabled = busy;
  }

  /** @param {number|null} deletedSoFar null hides the "continue" button */
  showResume(deletedSoFar) {
    const button = this.#root.querySelector('[data-action="resume"]');
    button.hidden = deletedSoFar === null;
    if (deletedSoFar !== null) button.textContent = TEXT.resumeButton(deletedSoFar);
  }

  /** @param {import("../cleaner/conversations.js").Conversation[]} items */
  renderConversations(items) {
    if (!items.length) return;
    const fragment = document.createDocumentFragment();
    for (const item of items) fragment.append(this.#renderItem(item));
    this.#list.replaceChildren(fragment);

    const selected = items.filter((item) => item.checked && !item.done).length;
    this.#root.querySelector('[data-action="delete-selected"]').textContent = TEXT.deleteSelectedButton(selected);
  }

  #renderItem(item) {
    const node = this.#itemTemplate.content.firstElementChild.cloneNode(true);
    const failed = Boolean(item.error) && !item.done;
    node.classList.toggle("conversation--done", item.done);
    node.classList.toggle("conversation--error", failed);
    node.title = item.error || item.group || "";

    const checkbox = node.querySelector("input");
    checkbox.dataset.key = item.key;
    checkbox.checked = item.checked;
    checkbox.disabled = item.done || item.locked;

    const name = node.querySelector("[data-name]");
    name.textContent = item.name;
    const badge = this.#badgeFor(item);
    if (badge) name.after(badge);

    node.querySelector("[data-meta]").textContent = failed ? `⚠ ${item.error}` : item.preview;
    return node;
  }

  #badgeFor(item) {
    if (!item.group) return null;
    const badge = document.createElement("span");
    badge.className = item.locked ? "badge badge--group" : "badge badge--maybe";
    badge.textContent = item.locked ? TEXT.badgeGroup : TEXT.badgeLikelyGroup;
    return badge;
  }

  #onClick(event) {
    const button = event.target.closest("[data-action]");
    if (!button || button.disabled) return;
    const { action } = button.dataset;
    if (action === "toggle") this.toggle();
    else if (action === "close") this.close();
    else this.#handlers[action]?.();
  }

  #onChange(event) {
    const { key } = event.target.dataset ?? {};
    if (key) this.#handlers.check?.(key, event.target.checked);
  }

  async #onKeepListInput() {
    await keepListStorage.save(this.#keepInput.value);
    this.#handlers.keepListChange?.();
  }

  async #loadKeepList() {
    this.#keepInput.value = await keepListStorage.load();
  }
}
