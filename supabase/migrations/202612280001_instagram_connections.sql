-- Instagram accounts connected by a signed-in creator. Each row holds one account's
-- access token, encrypted by Cutline's server with CUTLINE_VAULT_KEY before it is stored.
create table public.cutline_instagram (
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  account_id text not null check (account_id ~ '^[0-9]{1,30}$'),
  ciphertext text not null check (length(ciphertext) <= 8192),
  primary key (owner, account_id)
);
alter table public.cutline_instagram enable row level security;
revoke all on public.cutline_instagram from anon, authenticated;
grant select, insert, update, delete on public.cutline_instagram to authenticated;
create policy own_instagram on public.cutline_instagram for all to authenticated
  using (owner = (select auth.uid()) and (select cutline_private.cutline_vault_allowed()))
  with check (owner = (select auth.uid()) and (select cutline_private.cutline_vault_allowed()));
