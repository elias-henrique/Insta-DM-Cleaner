import { log } from "../core/logger.js";
import { sleep } from "../core/runtime.js";
import { TEXT } from "../ui/texts.js";

/**
 * Stop flag shared by the long-running loops, plus the pause while the tab is hidden.
 */
export class RunControl {
  #stopped = false;
  #status;

  /** @param {{ setStatus(text: string): void, getStatus(): string }} status */
  constructor(status) {
    this.#status = status;
  }

  get stopped() {
    return this.#stopped;
  }

  reset() {
    this.#stopped = false;
  }

  stop() {
    this.#stopped = true;
  }

  /** Instagram does not load the list while the tab is hidden, so wait until it is visible again. */
  async waitUntilVisible() {
    if (!document.hidden) return;
    const previous = this.#status.getStatus();
    this.#status.setStatus(TEXT.pausedHidden);
    log(TEXT.pausedHidden);
    while (document.hidden && !this.#stopped) await sleep(1000);
    if (!this.#stopped) this.#status.setStatus(previous);
  }
}
