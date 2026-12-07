/** Central configuration: element ids, storage keys, limits and timings. */

export const ROOT_ELEMENT_ID = "igdm-root";
export const INBOX_URL = "https://www.instagram.com/direct/inbox/";

export const StorageKey = Object.freeze({
  RUN: "igdmRun",
  KEEP_LIST: "igdmKeepList",
  /** Older versions kept the "never delete" list in the page's localStorage. */
  LEGACY_KEEP_LIST: "igdm-keep",
  /** Per-tab log history (sessionStorage), so it survives page reloads. */
  LOGS: "igdm-logs",
  /** Where the user dragged the floating launcher. */
  LAUNCHER_POSITION: "igdmLauncherPosition",
});

export const Limits = Object.freeze({
  LOG_ENTRIES: 400,
  TRIES_PER_CONVERSATION: 2,
  CONSECUTIVE_ERRORS_BEFORE_RELOAD: 4,
  /** Full passes over the list without finding anything before the run ends. */
  END_OF_LIST_PASSES: 2,
  LOAD_MORE_ATTEMPTS: 4,
  SCAN_IDLE_STEPS: 3,
  MAX_RELOAD_BACKOFF_MINUTES: 30,
  RUN_MAX_AGE_MS: 12 * 60 * 60 * 1000,
});

export const Timing = Object.freeze({
  DEFAULT_DELAY_S: 3,
  /** Each deletion waits a random time between delay and delay × jitter. */
  DELAY_JITTER: 1.6,
  AFTER_SKIP_MS: 800,
  RESUME_COUNTDOWN_S: 5,
  LIST_READY_TIMEOUT_MS: 30_000,
});
