import { MessageType } from "../shared/messages.js";

const INSTAGRAM_ORIGIN = "https://www.instagram.com/";
const INBOX_URL = `${INSTAGRAM_ORIGIN}direct/inbox/`;
const MAX_SLEEP_MS = 25_000;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message?.type) {
    case MessageType.SLEEP:
      setTimeout(() => sendResponse(true), clamp(Number(message.ms) || 0, 0, MAX_SLEEP_MS));
      return true; // keeps the channel open for the async response

    case MessageType.GET_TAB_ID:
      sendResponse(sender.tab?.id ?? null);
      return false;

    default:
      return false;
  }
});

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.url?.startsWith(INSTAGRAM_ORIGIN)) {
    await chrome.tabs.create({ url: INBOX_URL });
    return;
  }
  try {
    await chrome.tabs.sendMessage(tab.id, { type: MessageType.TOGGLE_PANEL });
  } catch {
    // No content script in the tab yet (e.g. Brave with site access set to "on click").
    await injectContentScript(tab.id);
  }
});

async function injectContentScript(tabId) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      func: () => {
        globalThis.__igdmOpenOnLoad = true;
      },
    });
    await chrome.scripting.executeScript({ target: { tabId }, files: ["content/loader.js"] });
  } catch (error) {
    console.error("[IGDM] Could not inject the content script:", error);
  }
}
