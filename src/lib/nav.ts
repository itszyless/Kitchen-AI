import { Href, router } from "expo-router";

/** Leaves the current flow and lands on a root tab with nothing left to swipe back into. */
export function goHome(href: Href = "/") {
  router.dismissTo(href);
}

/** Back when there is history, otherwise to Home. */
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}
