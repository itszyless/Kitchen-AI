import { beforeEach, expect, it, vi } from "vitest";
const auth = vi.hoisted(() => ({
  exchangeCodeForSession: vi.fn(),
  setSession: vi.fn(),
}));
vi.mock("@/services/supabase/client", () => ({ supabase: { auth } }));
import { callbackParams, completeSignIn } from "@/services/supabase/callback";
beforeEach(() => {
  vi.resetAllMocks();
  auth.exchangeCodeForSession.mockResolvedValue({ error: null });
});
it("reads values from the query and the fragment", () => {
  expect(callbackParams("kitchen-ai://auth?code=abc").code).toBe("abc");
  expect(
    callbackParams("kitchen-ai://auth#error_description=Link+expired")
      .error_description,
  ).toBe("Link expired");
});
it("uses a code once when it arrives twice", async () => {
  await Promise.all([
    completeSignIn({ code: "one" }),
    completeSignIn({ code: "one" }),
  ]);
  expect(auth.exchangeCodeForSession).toHaveBeenCalledTimes(1);
});
it("reports the reason when a link fails", async () => {
  await expect(
    completeSignIn({ error_description: "Email link has expired" }),
  ).rejects.toThrow("Email link has expired");
  expect(auth.exchangeCodeForSession).not.toHaveBeenCalled();
});
