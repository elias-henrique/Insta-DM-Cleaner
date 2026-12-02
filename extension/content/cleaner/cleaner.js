import { INBOX_URL, Limits, Timing } from "../core/config.js";
import { log } from "../core/logger.js";
import { getTabId, sleep } from "../core/runtime.js";
import { runStorage } from "../core/storage.js";
import { formatCountdown, normalize, randomBetween, waitFor } from "../core/utils.js";
import { pressEscape } from "../instagram/dom.js";
import {
  getConversationRows,
  isOnInbox,
  loadMoreConversations,
  readRow,
  scrollListToTop,
  scrollStep,
} from "../instagram/inbox.js";
import { deleteConversation, goToInbox, Outcome } from "../instagram/thread.js";
import { TEXT } from "../ui/texts.js";
import { ConversationList } from "./conversations.js";
import { RunControl } from "./run-control.js";
import { RunMode, RunState } from "./run-state.js";
import { DeleteAllStrategy, DeleteSelectedStrategy } from "./strategies.js";

/**
 * Orchestrates scanning and deleting. The panel only renders what this class decides.
 */
export class Cleaner {
  /** @type {import("../ui/panel.js").Panel} */
  #panel;
  #control;
  #conversations = new ConversationList();
  #tabId = null;
  #busy = false;

  constructor(panel) {
    this.#panel = panel;
    this.#control = new RunControl(panel);
  }

  /** Must be called once after construction: resumes a run interrupted by a page reload. */
  async init() {
    this.#tabId = await getTabId();
    await this.#refreshResumeButton();
    await this.#resumeAfterReload();
  }

  // ───────────────────────────── actions bound to the panel ─────────────────────────────

  async scan() {
    if (!this.#ensureInbox()) return;
    const control = this.#control;
    control.reset();
    this.#setBusy(true);
    this.#conversations.clear();

    await scrollListToTop();
    let idleSteps = 0;
    while (!control.stopped && idleSteps < Limits.SCAN_IDLE_STEPS) {
      for (const row of getConversationRows()) {
        const info = readRow(row);
        if (info.name) this.#conversations.upsert(info);
      }
      this.refreshProtection();
      this.#report(TEXT.scanning(this.#conversations.size), { quiet: true });
      idleSteps = (await scrollStep()) ? 0 : idleSteps + 1;
    }
    await scrollListToTop();

    this.refreshProtection();
    const items = this.#conversations.values();
    this.#report(TEXT.scanDone(items.length, items.filter((item) => item.group).length));
    this.#setBusy(false);
  }

  async deleteAll(saved = null) {
    if (!this.#ensureInbox()) return;
    if (!saved && !confirm(TEXT.confirmAll)) return;
    const state = new RunState(saved ?? { mode: RunMode.DELETE_ALL, delayMs: this.#panel.delayMs });
    await this.#execute(state, new DeleteAllStrategy(state, this.#conversations, this.#isProtected));
  }

  async deleteSelected(saved = null) {
    if (!this.#ensureInbox()) return;
    let state = saved ? new RunState(saved) : null;
    if (!state) {
      this.#conversations.applyProtection(this.#isProtected);
      const selected = this.#conversations.selected();
      if (!selected.length) {
        this.#report(TEXT.nothingSelected);
        return;
      }
      if (!confirm(TEXT.confirmSelected(selected.length))) return;
      state = new RunState({
        mode: RunMode.DELETE_SELECTED,
        delayMs: this.#panel.delayMs,
        pending: selected.map(({ key, name, preview }) => ({ key, name, preview })),
      });
    }
    await this.#execute(state, new DeleteSelectedStrategy(state, this.#conversations));
  }

  async continueSaved() {
    const saved = await runStorage.load();
    if (!saved) {
      await this.#refreshResumeButton();
      return;
    }
    if (this.#ensureInbox()) await this.#resume(saved);
  }

  stop() {
    this.#control.stop();
    runStorage.clear();
    this.#report(TEXT.stopping);
  }

  selectAll(checked) {
    this.#conversations.setAllChecked(checked);
    this.refreshProtection();
  }

  setChecked(key, checked) {
    const item = this.#conversations.get(key);
    if (item) item.checked = checked && !item.locked;
    this.#render();
  }

  /** Re-applies the "never delete" list and confirmed groups, then re-renders. */
  refreshProtection() {
    this.#conversations.applyProtection(this.#isProtected);
    this.#render();
  }

  // ───────────────────────────── the run loop ─────────────────────────────

  /**
   * Shared loop of both deletion modes.
   * @param {RunState} state
   * @param {import("./strategies.js").DeletionStrategy} strategy
   */
  async #execute(state, strategy) {
    const control = this.#control;
    state.tabId = this.#tabId;
    control.reset();
    this.#setBusy(true);
    const save = () => (control.stopped ? undefined : runStorage.save(state.toJSON()));
    await save();
    this.#render();
    log(`iniciando (${state.mode}): ${state.ok} apagadas até agora`);

    let consecutiveErrors = 0;
    let emptyPasses = 0;
    let reloadReason = null;
    try {
      await scrollListToTop();
      while (!control.stopped && !strategy.isComplete()) {
        const target = strategy.findTarget();
        this.#render();

        if (!target) {
          if (await loadMoreConversations(control)) continue;
          if (++emptyPasses >= Limits.END_OF_LIST_PASSES) break;
          this.#report(strategy.endOfListText());
          await scrollListToTop();
          continue;
        }
        emptyPasses = 0;

        this.#report(strategy.progressText(target.item.name));
        const context = { threadId: null, onOpened: (id) => (state.groupIds.has(id) ? "skip" : null) };
        const outcome = await this.#attempt(target, context);
        const result = state.record(outcome, context.threadId, target.key);
        if (result.repeated) log("a conversa continuou na lista depois de apagar:", target.item.name);
        strategy.onOutcome(target, outcome, result);
        this.#render();

        if (outcome === Outcome.ERROR) {
          consecutiveErrors++;
          await control.waitUntilVisible();
        } else {
          consecutiveErrors = 0;
        }
        await save();

        if (consecutiveErrors >= Limits.CONSECUTIVE_ERRORS_BEFORE_RELOAD) {
          reloadReason = TEXT.tooManyErrors;
          break;
        }
        await sleep(
          outcome === Outcome.DELETED
            ? randomBetween(state.delayMs, state.delayMs * Timing.DELAY_JITTER)
            : Timing.AFTER_SKIP_MS,
        );
        await scrollListToTop(); // the list changes after each deletion
      }
    } catch (error) {
      log("erro inesperado:", error.stack || error.message);
      reloadReason = TEXT.unexpectedError(error.message);
    }

    strategy.finalize({ interrupted: Boolean(reloadReason) });
    this.#render();
    await this.#finish(state, reloadReason, strategy.summary());
  }

  /** One attempt on one conversation. Never throws: failures become Outcome.ERROR. */
  async #attempt({ row, item }, context) {
    try {
      const outcome = await deleteConversation(row, context);
      if (outcome === Outcome.DELETED) {
        item.done = true;
        item.error = null;
        log("apagada:", item.name);
        return outcome;
      }
      if (outcome === Outcome.GROUP) {
        Object.assign(item, { group: TEXT.confirmedGroup, locked: true, checked: false });
        log("pulado, é grupo:", item.name);
      } else {
        log("já conhecida (grupo), pulando:", item.name);
      }
      await goToInbox();
      return outcome;
    } catch (error) {
      item.error = error.message;
      log("erro em", `${item.name}:`, error.message);
      pressEscape();
      await sleep(400);
      pressEscape();
      await goToInbox();
      return Outcome.ERROR;
    }
  }

  async #finish(state, reloadReason, summary) {
    if (reloadReason && !this.#control.stopped && (await this.#reloadLater(state, reloadReason))) return;
    const stopped = this.#control.stopped;
    await runStorage.clear();
    this.#setBusy(false);
    this.#report((stopped ? TEXT.stopped : TEXT.finished) + summary);
  }

  /** Saves the run, waits (with backoff) and reloads the page; the run resumes on load. */
  async #reloadLater(state, reason) {
    const minutes = state.nextReloadDelayMinutes();
    await runStorage.save(state.toJSON());
    log(`${reason} Recarregando em ${minutes} min.`);
    for (let seconds = minutes * 60; seconds > 0 && !this.#control.stopped; seconds--) {
      this.#report(TEXT.reloadCountdown(reason, formatCountdown(seconds)), { quiet: true });
      await sleep(1000);
    }
    if (this.#control.stopped) return false;
    location.reload();
    return true;
  }

  async #resumeAfterReload() {
    const saved = await runStorage.load();
    if (!saved || saved.tabId !== this.#tabId) return; // other tabs only get the "continue" button
    if (Date.now() - (saved.updatedAt ?? 0) > Limits.RUN_MAX_AGE_MS) return;

    const control = this.#control;
    this.#panel.open();
    log(`página carregou de novo; retomando (${saved.ok ?? 0} apagadas até agora)`);
    control.reset();
    this.#setBusy(true);

    for (let seconds = Timing.RESUME_COUNTDOWN_S; seconds > 0 && !control.stopped; seconds--) {
      this.#report(TEXT.resumeCountdown(seconds, saved.ok ?? 0), { quiet: true });
      await sleep(1000);
    }
    if (control.stopped) {
      this.#setBusy(false);
      return;
    }
    if (!isOnInbox()) {
      location.href = INBOX_URL;
      return;
    }

    this.#report(TEXT.waitingForList, { quiet: true });
    await control.waitUntilVisible();
    const ready = await waitFor(() => getConversationRows().length > 0, {
      timeout: Timing.LIST_READY_TIMEOUT_MS,
      interval: 500,
    });
    if (control.stopped) {
      this.#setBusy(false);
      return;
    }
    if (!ready) {
      if (!(await this.#reloadLater(new RunState(saved), TEXT.listDidNotLoad))) this.#setBusy(false);
      return;
    }

    await sleep(1500);
    this.#setBusy(false);
    await this.#resume(saved);
  }

  #resume(saved) {
    return saved.mode === RunMode.DELETE_SELECTED ? this.deleteSelected(saved) : this.deleteAll(saved);
  }

  // ───────────────────────────── helpers ─────────────────────────────

  #isProtected = (item) => {
    const name = normalize(item.name);
    return this.#panel.keepNames.some((protectedName) => name.includes(protectedName));
  };

  #ensureInbox() {
    if (isOnInbox()) return true;
    this.#report(TEXT.openInboxFirst);
    return false;
  }

  #report(text, { quiet = false } = {}) {
    this.#panel.setStatus(text);
    if (!quiet) log(text);
  }

  #setBusy(busy) {
    this.#busy = busy;
    this.#panel.setBusy(busy);
    this.#refreshResumeButton();
  }

  async #refreshResumeButton() {
    const saved = await runStorage.load();
    this.#panel.showResume(saved && !this.#busy ? (saved.ok ?? 0) : null);
  }

  #render() {
    this.#panel.renderConversations(this.#conversations.values());
  }
}
