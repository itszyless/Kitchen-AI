-- Lets the kitchen-ai edge function read its Groq key from Supabase Vault
-- when the GROQ_API_KEY function secret is not set. Only the service role
-- may call it; app users (anon, authenticated) cannot.
create or replace function public.ai_provider_key()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select decrypted_secret from vault.decrypted_secrets
  where name = 'groq_api_key' limit 1;
$$;
revoke all on function public.ai_provider_key() from public, anon, authenticated;
grant execute on function public.ai_provider_key() to service_role;
