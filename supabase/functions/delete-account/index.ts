import { createClient } from "npm:@supabase/supabase-js@2.116.0";
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization,x-client-info,apikey,content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });
// Permanently deletes the signed-in user. Every table holding user data
// references auth.users with on delete cascade, so their rows go with it.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const user = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: {
        headers: { Authorization: req.headers.get("authorization") || "" },
      },
      auth: { persistSession: false },
    });
    const { data, error } = await user.auth.getUser();
    if (error || !data.user)
      return reply({ error: "Please sign in again first." }, 401);
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error: deleteError } = await admin.auth.admin.deleteUser(
      data.user.id,
    );
    if (deleteError)
      return reply({ error: "Your account could not be deleted. Try again." }, 500);
    return reply({ deleted: true });
  } catch {
    return reply({ error: "Your account could not be deleted. Try again." }, 500);
  }
});
