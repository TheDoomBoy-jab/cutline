-- Daily totals of finished work: saved MP4s and merged videos.
-- Run once in the Supabase SQL editor. Safe to run again.
-- Holds totals only: no address, account, file name or visitor id.
-- See the numbers with: select * from cutline_finished_totals;

create table if not exists public.cutline_finished_work (
  day date not null,
  event text not null check (event in ('export', 'sample_export', 'merge')),
  finished integer not null default 0,
  trimmed integer not null default 0,
  new_browsers integer not null default 0,
  seconds_trimmed numeric(12, 1) not null default 0,
  primary key (day, event)
);

alter table public.cutline_finished_work enable row level security;
-- No policies: visitors cannot read or change the totals directly.
revoke all on public.cutline_finished_work from anon, authenticated;

-- The only way in. The site's public key may call it, so it can only add one
-- video at a time and stops at 2,000 a day per event.
create or replace function public.cutline_count_finished(p_event text, p_seconds numeric, p_first boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  secs numeric := least(greatest(coalesce(p_seconds, 0), 0), 3600);
begin
  if p_event is null or p_event not in ('export', 'sample_export', 'merge') then
    raise exception 'unknown event';
  end if;
  insert into public.cutline_finished_work as w (day, event, finished, trimmed, new_browsers, seconds_trimmed)
  values ((now() at time zone 'utc')::date, p_event, 1, (secs > 0)::int, coalesce(p_first, false)::int, secs)
  on conflict (day, event) do update set
    finished = w.finished + 1,
    trimmed = w.trimmed + excluded.trimmed,
    new_browsers = w.new_browsers + excluded.new_browsers,
    seconds_trimmed = w.seconds_trimmed + excluded.seconds_trimmed
  where w.finished < 2000;
end;
$$;

revoke all on function public.cutline_count_finished(text, numeric, boolean) from public;
grant execute on function public.cutline_count_finished(text, numeric, boolean) to anon, authenticated, service_role;

create or replace view public.cutline_finished_totals with (security_invoker = true) as
  select event, sum(finished) as finished, sum(trimmed) as trimmed, sum(new_browsers) as browsers,
    sum(seconds_trimmed) as seconds_trimmed, min(day) as since, max(day) as latest
  from public.cutline_finished_work group by event;
revoke all on public.cutline_finished_totals from anon, authenticated;
