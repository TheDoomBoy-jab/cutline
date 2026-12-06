-- Private, consented remote viewer tests for Cutline
-- Run in your Supabase SQL editor if using cloud-backed remote invite links.

create table if not exists public.cutline_viewer_tests (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users(id) on delete cascade,
  title text not null,
  question text default '',
  variant_a_name text not null,
  variant_b_name text not null,
  clip_a_path text,
  clip_b_path text,
  target_invites integer not null default 20 check (target_invites between 4 and 100),
  creator_approved_share boolean not null default false,
  revoked boolean not null default false,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.cutline_viewer_invites (
  token text primary key,
  test_id uuid not null references public.cutline_viewer_tests(id) on delete cascade,
  variant text not null check (variant in ('A', 'B')),
  used boolean not null default false,
  watched_seconds numeric,
  held_3s boolean,
  completed boolean,
  understood text check (understood in ('yes', 'unsure', 'no')),
  clarity_note text default '',
  submitted_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.cutline_viewer_tests enable row level security;
alter table public.cutline_viewer_invites enable row level security;

create policy "Creators manage own viewer tests"
  on public.cutline_viewer_tests
  for all
  using (auth.uid() = owner)
  with check (auth.uid() = owner);

create policy "Creators read invites for own viewer tests"
  on public.cutline_viewer_invites
  for all
  using (
    exists (
      select 1 from public.cutline_viewer_tests t
      where t.id = test_id and t.owner = auth.uid()
    )
  );
