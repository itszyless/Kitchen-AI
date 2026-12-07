-- Keep AI usage counters for 7 days only, as stated in the privacy policy.
create or replace function public.reserve_ai_call() returns boolean language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 if auth.uid() is null then return false; end if;
 -- Serialize the global allowance as well as per-account limits.
 perform pg_advisory_xact_lock(90810910);
 delete from public.ai_daily_usage where day < current_date - 7;
 if (select coalesce(sum(calls),0) from public.ai_daily_usage where day=current_date) >= 100 then return false; end if;
 insert into public.ai_daily_usage(user_id,day,calls) values(auth.uid(),current_date,1)
 on conflict(user_id,day) do update set calls=public.ai_daily_usage.calls+1 where public.ai_daily_usage.calls<10 returning calls into n;
 return n is not null;
end $$;
revoke all on function public.reserve_ai_call() from public,anon;
grant execute on function public.reserve_ai_call() to authenticated;
