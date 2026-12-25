import { afterEach, beforeEach, expect, it, vi } from "vitest";
const router = vi.hoisted(() => ({
  canGoBack: vi.fn(),
  back: vi.fn(),
  replace: vi.fn(),
  dismissTo: vi.fn(),
}));
vi.mock("expo-router", () => ({ router }));
let goBack: typeof import("../src/lib/nav").goBack;
beforeEach(async () => {
  vi.useFakeTimers();
  vi.resetAllMocks();
  vi.resetModules();
  ({ goBack } = await import("../src/lib/nav"));
});
afterEach(() => vi.useRealTimers());
it("sends one back action for a double tap", () => {
  router.canGoBack.mockReturnValue(true);
  goBack();
  goBack();
  expect(router.back).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(500);
  goBack();
  expect(router.back).toHaveBeenCalledTimes(2);
});
it("opens the fallback when there is no history", () => {
  router.canGoBack.mockReturnValue(false);
  goBack("/settings");
  expect(router.replace).toHaveBeenCalledWith("/settings");
  expect(router.back).not.toHaveBeenCalled();
});
