import { Limits } from "../core/config.js";
import { log } from "../core/logger.js";
import { sleep } from "../core/runtime.js";
import { normalize, waitFor } from "../core/utils.js";
import { isOwnElement, textLines } from "./dom.js";
import { ConversationRow, Text } from "./selectors.js";

/**
 * @typedef {Object} RowInfo
 * @property {string} key         name + preview (many conversations can share a name)
 * @property {string} name
 * @property {string} preview
 * @property {string|null} groupGuess  why the row looks like a group, if it does
 */

export const isOnInbox = () => location.pathname.startsWith("/direct");

/** Rows of the conversation list (the outermost element of each row). */
export function getConversationRows() {
  const candidates = [...document.querySelectorAll(ConversationRow.SELECTOR)].filter((el) => {
    if (isOwnElement(el)) return false;
    const rect = el.getBoundingClientRect();
    const fitsRow =
      rect.height >= ConversationRow.MIN_HEIGHT &&
      rect.height <= ConversationRow.MAX_HEIGHT &&
      rect.width >= ConversationRow.MIN_WIDTH &&
      rect.left <= window.innerWidth / 2;
    return fitsRow && Boolean(el.querySelector("img")) && textLines(el).length >= 2;
  });
  return candidates.filter((el) => !candidates.some((other) => other !== el && other.contains(el)));
}

/** "Você enviou uma foto · 18 sem" → "você enviou uma foto" (the time changes, the message does not). */
const previewWithoutTime = (preview) => normalize(preview).replace(/\s*·\s*[^·]*$/, "");

/** Quick guess from the list; the definitive check happens in the conversation details (ⓘ). */
function guessGroup(row, name) {
  const avatars = [...row.querySelectorAll("img")].filter((img) => {
    const { width, height } = img.getBoundingClientRect();
    return width >= ConversationRow.MIN_AVATAR_SIZE && height >= ConversationRow.MIN_AVATAR_SIZE;
  });
  if (avatars.length >= 2) return "duas fotos";
  if (Text.GROUP_NAME.test(name)) return "nome contém 'grupo'";
  if (Text.NAME_WITH_CONJUNCTION.test(name)) return "nome com 'e'";
  return null;
}

/**
 * Reads a row. The key combines name and preview because many conversations can share
 * a name — every deactivated account, for instance, shows up as "Usuário do Instagram".
 * @returns {RowInfo}
 */
export function readRow(row) {
  const [name = "", ...rest] = textLines(row);
  const preview = rest.join(" ");
  return {
    key: `k:${normalize(name)}¦${previewWithoutTime(preview)}`,
    name,
    preview,
    groupGuess: guessGroup(row, name),
  };
}

const listSignature = () =>
  getConversationRows()
    .map((row) => textLines(row)[0] ?? "")
    .join("|");

function findScroller() {
  let el = getConversationRows()[0]?.parentElement ?? null;
  while (el && el !== document.body) {
    const scrollable = /(auto|scroll)/.test(getComputedStyle(el).overflowY);
    if (scrollable && el.scrollHeight > el.clientHeight + 5) return el;
    el = el.parentElement;
  }
  return null;
}

/** Scrolls a bit and waits for the list to change. Returns true if anything moved. */
export async function scrollStep() {
  const scroller = findScroller();
  if (!scroller) return false;
  const before = scroller.scrollTop;
  const signature = listSignature();
  scroller.scrollTop += scroller.clientHeight * 0.85;
  const changed = await waitFor(() => listSignature() !== signature, { timeout: 2500, interval: 150 });
  await sleep(150);
  return scroller.scrollTop !== before || Boolean(changed);
}

export async function scrollListToTop() {
  const scroller = findScroller();
  if (!scroller) return;
  scroller.scrollTop = 0;
  await sleep(700);
}

/**
 * Patiently asks Instagram for more conversations.
 * @param {import("../cleaner/run-control.js").RunControl} control
 * @returns {Promise<boolean>} true if the list changed
 */
export async function loadMoreConversations(control) {
  for (let attempt = 1; attempt <= Limits.LOAD_MORE_ATTEMPTS && !control.stopped; attempt++) {
    await control.waitUntilVisible();
    if (await scrollStep()) return true;

    const scroller = findScroller();
    if (!scroller) return false;

    // Nudge: scroll up a little and back to the bottom to trigger lazy loading.
    const signature = listSignature();
    scroller.scrollTop = Math.max(0, scroller.scrollTop - 500);
    await sleep(400);
    scroller.scrollTop = scroller.scrollHeight;
    if (await waitFor(() => listSignature() !== signature, { timeout: 6000, interval: 250 })) return true;

    log("lista não carregou mais, tentativa", attempt);
  }
  return false;
}
