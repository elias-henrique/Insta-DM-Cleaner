import { ROOT_ELEMENT_ID } from "../core/config.js";
import { normalize } from "../core/utils.js";
import { CLICKABLE_SELECTOR, TEXT_CANDIDATE_SELECTOR, Text } from "./selectors.js";

const CLICK_SEQUENCE = ["pointerover", "mouseover", "pointerdown", "mousedown", "pointerup", "mouseup"];

export const isVisible = (el) => {
  const { width, height } = el.getBoundingClientRect();
  return width > 0 && height > 0;
};

/** True for our own UI (the Shadow DOM host), which must never be clicked by the automation. */
export const isOwnElement = (el) => Boolean(el.closest(`#${ROOT_ELEMENT_ID}`));

export const textLines = (el) =>
  (el.innerText || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

const centerOf = (el) => {
  const rect = el.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
};

function dispatchPointerEvent(el, type, { x, y }) {
  const init = {
    bubbles: true,
    cancelable: true,
    view: window,
    clientX: x,
    clientY: y,
    pointerId: 1,
    isPrimary: true,
    button: 0,
  };
  el.dispatchEvent(type.startsWith("pointer") ? new PointerEvent(type, init) : new MouseEvent(type, init));
}

/** Clicks like a user would: pointer and mouse events first (React listens to them), then click(). */
export function simulateClick(el, point = centerOf(el)) {
  for (const type of CLICK_SEQUENCE) dispatchPointerEvent(el, type, point);
  el.click();
}

export function pressEscape() {
  const target = document.activeElement || document.body;
  for (const type of ["keydown", "keyup"]) {
    target.dispatchEvent(new KeyboardEvent(type, { key: "Escape", code: "Escape", keyCode: 27, bubbles: true }));
  }
}

/**
 * Finds the innermost visible element whose whole text matches `pattern`
 * and returns its clickable ancestor (or the element itself).
 */
export function findClickableByText(pattern, root = document) {
  const matches = [...root.querySelectorAll(TEXT_CANDIDATE_SELECTOR)].filter((el) => {
    if (isOwnElement(el) || !isVisible(el)) return false;
    const text = normalize(el.innerText);
    return text.length > 0 && text.length <= Text.MAX_LABEL_LENGTH && pattern.test(text);
  });
  const innermost = matches.find((el) => !matches.some((other) => other !== el && el.contains(other)));
  return innermost ? innermost.closest(CLICKABLE_SELECTOR) || innermost : null;
}
