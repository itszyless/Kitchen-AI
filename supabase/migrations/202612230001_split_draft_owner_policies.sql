-- draft_owner covered SELECT as well, so every read of these tables checked two
-- policies. readable_recipe already lets authors read their own drafts, so
-- draft_owner now covers writes only. Who may read or write what is unchanged.
do $$ declare t text; owned text := 'exists(select 1 from public.recipes r where r.id=recipe_id and r.author_id=(select auth.uid()) and r.status in (''draft'',''pending''))'; begin
 foreach t in array array['recipe_ingredients','recipe_steps'] loop
 execute format('drop policy if exists draft_owner on public.%I',t);
 execute format('create policy draft_owner_insert on public.%I for insert to authenticated with check(%s)',t,owned);
 execute format('create policy draft_owner_update on public.%I for update to authenticated using(%s) with check(%s)',t,owned,owned);
 execute format('create policy draft_owner_delete on public.%I for delete to authenticated using(%s)',t,owned);
 end loop;
end $$;
