/** Message types exchanged between the content script and the service worker. */
export const MessageType = Object.freeze({
  /** Content → worker: resolve after `ms` (worker timers are not throttled in background tabs). */
  SLEEP: "IGDM_SLEEP",
  /** Content → worker: which tab am I? Used to resume a run only in its own tab. */
  GET_TAB_ID: "IGDM_TABID",
  /** Worker → content: the toolbar icon was clicked. */
  TOGGLE_PANEL: "IGDM_TOGGLE",
});
