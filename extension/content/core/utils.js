import { sleep } from "./runtime.js";

export const randomBetween = (min, max) => min + Math.random() * (max - min);

/** Lowercase, trimmed, single-spaced text: used to compare names and labels. */
export const normalize = (text) =>
  String(text ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

/** 125 → "2:05" */
export const formatCountdown = (totalSeconds) =>
  `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, "0")}`;

/** Polls `predicate` until it returns something truthy (returned) or the timeout expires (null). */
export async function waitFor(predicate, { timeout = 5000, interval = 200 } = {}) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const value = predicate();
    if (value) return value;
    await sleep(interval);
  }
  return predicate() || null;
}
