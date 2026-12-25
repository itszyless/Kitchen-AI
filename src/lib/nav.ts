import { Href, router } from "expo-router";

/** Leaves the current flow and lands on a root tab with nothing left to swipe back into. */
export function goHome(href: Href = "/") {
  router.dismissTo(href);
}

const REPEAT_MS = 400;
let lastBack = -Infinity;

/**
 * Back when there is history, otherwise to the fallback. The router queues
 * back actions, so a double tap could queue two while canGoBack() still
 * described the first screen. The second had nowhere to go and logged an
 * unhandled GO_BACK, so quick repeats are ignored.
 */
export function goBack(fallback: Href = "/") {
  const now = Date.now();
  if (Math.abs(now - lastBack) < REPEAT_MS) return;
  lastBack = now;
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
