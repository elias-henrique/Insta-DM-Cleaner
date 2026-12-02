import { sleep } from "../core/runtime.js";
import { waitFor } from "../core/utils.js";
import { findClickableByText, isOwnElement, isVisible, simulateClick } from "./dom.js";
import { DIALOG_SELECTOR, INBOX_LINK_SELECTOR, InfoButton, Text, THREAD_PATH } from "./selectors.js";

/** Result of one attempt to delete a conversation. */
export const Outcome = Object.freeze({
  DELETED: "deleted",
  /** Confirmed as a group in the details panel: never deleted. */
  GROUP: "group",
  /** Opened a conversation already known to be a group. */
  KNOWN_GROUP: "known",
  ERROR: "error",
});

const isThreadOpen = () => location.pathname.startsWith("/direct/t/");

/** Clicks the row on its avatar/name area: the row container itself has no click handler. */
function openRow(row) {
  const rect = row.getBoundingClientRect();
  const point = { x: rect.left + Math.min(rect.width * 0.4, 160), y: rect.top + rect.height / 2 };
  let target = document.elementFromPoint(point.x, point.y);
  if (!target || isOwnElement(target) || !row.contains(target)) target = row.querySelector("img") || row;
  simulateClick(target, point);
}

function findInfoButton() {
  const label = [...document.querySelectorAll("[aria-label]")].find((el) => {
    if (isOwnElement(el) || !isVisible(el)) return false;
    if (!InfoButton.LABEL.test(el.getAttribute("aria-label") ?? "")) return false;
    const rect = el.getBoundingClientRect();
    return rect.top < InfoButton.MAX_TOP && rect.left > window.innerWidth * InfoButton.MIN_LEFT_RATIO;
  });
  return label ? label.closest('[role="button"], button') || label : null;
}

function findConfirmButton() {
  for (const dialog of document.querySelectorAll(DIALOG_SELECTOR)) {
    if (isOwnElement(dialog) || !isVisible(dialog)) continue;
    const button = findClickableByText(Text.CONFIRM_DELETE, dialog);
    if (button) return button;
  }
  return null;
}

/** Leaves an open conversation through the inbox link (client-side navigation, no reload). */
export async function goToInbox() {
  if (!isThreadOpen()) return;
  const link = [...document.querySelectorAll(INBOX_LINK_SELECTOR)].find((el) => !isOwnElement(el) && isVisible(el));
  if (!link) return;
  simulateClick(link);
  await waitFor(() => !isThreadOpen(), { timeout: 4000 });
  await sleep(500);
}

/**
 * Opens a conversation, opens its details (ⓘ) and deletes it.
 * Groups are recognised in the details panel and left untouched.
 *
 * @param {Element} row
 * @param {{ threadId?: string|null, onOpened?: (threadId: string) => ("skip"|null) }} context
 *   receives the id of the opened conversation; `onOpened` may veto the deletion
 * @returns {Promise<string>} an {@link Outcome}; throws when a step fails
 */
export async function deleteConversation(row, context = {}) {
  const previousPath = location.pathname;
  row.scrollIntoView({ block: "center" });
  await sleep(300);
  openRow(row);

  const opened = await waitFor(() => isThreadOpen() && location.pathname !== previousPath, { timeout: 8000 });
  if (!opened) throw new Error("a conversa não abriu");

  context.threadId = location.pathname.match(THREAD_PATH)?.[1] ?? null;
  if (context.threadId && context.onOpened?.(context.threadId) === "skip") return Outcome.KNOWN_GROUP;
  await sleep(1000);

  const infoButton = await waitFor(findInfoButton, { timeout: 6000 });
  if (!infoButton) throw new Error("botão ⓘ (informações da conversa) não encontrado");
  simulateClick(infoButton);

  const detailsOpen = await waitFor(
    () => findClickableByText(Text.GROUP_DETAILS) || findClickableByText(Text.DELETE_CHAT),
    { timeout: 6000 },
  );
  if (!detailsOpen) throw new Error("detalhes da conversa não abriram / 'Excluir conversa' não apareceu");
  await sleep(500);

  if (findClickableByText(Text.GROUP_DETAILS)) {
    simulateClick(infoButton); // closes the details panel
    return Outcome.GROUP;
  }

  const deleteButton = findClickableByText(Text.DELETE_CHAT);
  if (!deleteButton) throw new Error("opção 'Excluir conversa' não encontrada");
  simulateClick(deleteButton);

  const confirmButton = await waitFor(findConfirmButton, { timeout: 5000 });
  if (!confirmButton) throw new Error("janela de confirmação não apareceu");
  const threadPath = location.pathname;
  simulateClick(confirmButton);

  await waitFor(() => location.pathname !== threadPath || !findConfirmButton(), { timeout: 8000 });
  await sleep(700);
  return Outcome.DELETED;
}
