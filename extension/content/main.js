import { MessageType } from "../shared/messages.js";
import { Cleaner } from "./cleaner/cleaner.js";
import { getLogReport, log } from "./core/logger.js";
import { Panel } from "./ui/panel.js";
import { TEXT } from "./ui/texts.js";

/** Builds the UI, wires the actions and resumes a run interrupted by a page reload. */
export async function start() {
  const panel = await Panel.mount();
  const cleaner = new Cleaner(panel);

  panel.on({
    "delete-all": () => cleaner.deleteAll(),
    "delete-selected": () => cleaner.deleteSelected(),
    resume: () => cleaner.continueSaved(),
    scan: () => cleaner.scan(),
    stop: () => cleaner.stop(),
    "select-all": () => cleaner.selectAll(true),
    "select-none": () => cleaner.selectAll(false),
    "copy-log": () => copyLog(panel),
    check: (key, checked) => cleaner.setChecked(key, checked),
    keepListChange: () => cleaner.refreshProtection(),
  });

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === MessageType.TOGGLE_PANEL) panel.toggle();
  });

  if (globalThis.__igdmOpenOnLoad) panel.open();
  log("carregado em", location.href);
  await cleaner.init();
}

async function copyLog(panel) {
  try {
    await navigator.clipboard.writeText(getLogReport());
    panel.setStatus(TEXT.logCopied);
  } catch {
    panel.setStatus(TEXT.logCopyFailed);
  }
}
