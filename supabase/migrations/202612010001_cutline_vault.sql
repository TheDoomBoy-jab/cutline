create schema cutline_private;
revoke all on schema cutline_private from public;
grant usage on schema cutline_private to authenticated;

create function cutline_private.cutline_vault_allowed()
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and (
    auth.jwt()->>'aal' = 'aal2' or not exists (
      select 1 from auth.mfa_factors
      where user_id = auth.uid() and status = 'verified'
    )
  );
$$;
revoke all on function cutline_private.cutline_vault_allowed() from public;
grant execute on function cutline_private.cutline_vault_allowed() to authenticated;

create table public.cutline_reels (
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  media_id text not null check (media_id ~ '^[0-9]{8,24}$'),
  published_date date not null,
  snapshot jsonb not null check (octet_length(snapshot::text) <= 8192),
  primary key (owner, media_id)
);
create table public.cutline_windsor (
  owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  ciphertext text not null check (length(ciphertext) <= 2048)
);
alter table public.cutline_reels enable row level security;
alter table public.cutline_windsor enable row level security;
revoke all on public.cutline_reels, public.cutline_windsor from anon, authenticated;
grant select, insert, update, delete on public.cutline_reels, public.cutline_windsor to authenticated;
create policy own_reels on public.cutline_reels for all to authenticated
  using (owner = (select auth.uid()) and (select cutline_private.cutline_vault_allowed()))
  with check (owner = (select auth.uid()) and (select cutline_private.cutline_vault_allowed()));
create policy own_windsor on public.cutline_windsor for all to authenticated
  using (owner = (select auth.uid()) and (select cutline_private.cutline_vault_allowed()))
  with check (owner = (select auth.uid()) and (select cutline_private.cutline_vault_allowed()));
