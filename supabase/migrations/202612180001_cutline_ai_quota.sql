-- Daily allowance for Cutline's free (site-paid) AI calls.
-- Optional: without it the server counts in memory per instance. With it, the
-- per-visitor allowance and the global daily cap hold across every Vercel instance.
-- Run in the Supabase SQL editor. Only the server's service-role key can call it.
-- Clients are stored as salted hashes, never as raw IP addresses or user ids.

create table if not exists public.cutline_ai_quota (
  day date not null,
  client text not null check (char_length(client) between 1 and 64),
  used integer not null default 0 check (used >= 0),
  primary key (day, client)
);

alter table public.cutline_ai_quota enable row level security;
-- No policies: anon and signed-in users cannot read or write it.

create or replace function public.cutline_ai_quota_take(
  p_client text, p_day date, p_cost integer, p_client_limit integer, p_global_limit integer
) returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  g integer;
  c integer;
begin
  if p_client = '*' or p_cost < 1 then
    raise exception 'invalid quota request';
  end if;
  insert into cutline_ai_quota (day, client, used) values (p_day, '*', 0) on conflict do nothing;
  select used into g from cutline_ai_quota where day = p_day and client = '*' for update;
  if g + p_cost > p_global_limit then
    return 'global';
  end if;
  insert into cutline_ai_quota (day, client, used) values (p_day, p_client, 0) on conflict do nothing;
  select used into c from cutline_ai_quota where day = p_day and client = p_client for update;
  if c + p_cost > p_client_limit then
    return 'client';
  end if;
  update cutline_ai_quota set used = used + p_cost where day = p_day and client in ('*', p_client);
  delete from cutline_ai_quota where day < p_day - 3;
  return 'ok';
end;
$$;

revoke all on function public.cutline_ai_quota_take(text, date, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.cutline_ai_quota_take(text, date, integer, integer, integer) to service_role;
