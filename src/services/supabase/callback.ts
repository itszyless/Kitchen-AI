import { supabase } from "./client";

type Params = Record<string, string | null | undefined>;

/** Reads the values Supabase adds to the return address, as query or fragment. */
export function callbackParams(url: string): Params {
  const query = url.split("#")[0].split("?")[1] ?? "";
  const hash = url.split("#")[1] ?? "";
  return Object.fromEntries([
    ...new URLSearchParams(hash),
    ...new URLSearchParams(query),
  ]);
}

const exchanges = new Map<string, Promise<void>>();

async function finish(params: Params) {
  if (!supabase) throw new Error("Sign-in is unavailable.");
  if (params.code) {
    const { error } = await supabase.auth.exchangeCodeForSession(params.code);
    if (error) throw error;
    return;
  }
  if (!params.access_token || !params.refresh_token)
    throw new Error(params.error_description || "Sign-in was not completed.");
  const { error } = await supabase.auth.setSession({
    access_token: params.access_token,
    refresh_token: params.refresh_token,
  });
  if (error) throw error;
}

/**
 * Turns a return from Google or a confirmation email into a session. A code
 * works once, but Android can deliver the same return address both to the
 * browser session and to the router, so both share one exchange.
 */
export function completeSignIn(params: Params): Promise<void> {
  if (!params.code) return finish(params);
  let pending = exchanges.get(params.code);
  if (!pending) exchanges.set(params.code, (pending = finish(params)));
  return pending;
}
