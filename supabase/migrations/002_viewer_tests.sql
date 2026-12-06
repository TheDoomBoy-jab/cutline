-- Private, consented remote viewer tests for Cutline
-- Run in your Supabase SQL editor if using cloud-backed remote invite links.

create table if not exists public.cutline_viewer_tests (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  question text not null default '' check (char_length(question) <= 140),
  variant_a_name text not null check (char_length(variant_a_name) between 1 and 60),
  variant_b_name text not null check (char_length(variant_b_name) between 1 and 60),
  clip_a_path text,
  clip_b_path text,
  target_invites integer not null default 20 check (target_invites between 4 and 100),
  creator_approved_share boolean not null default false check (creator_approved_share = true),
  revoked boolean not null default false,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.cutline_viewer_invites (
  token text primary key check (char_length(token) between 16 and 96),
  test_id uuid not null references public.cutline_viewer_tests(id) on delete cascade,
  variant text not null check (variant in ('A', 'B')),
  used boolean not null default false,
  watched_seconds numeric check (watched_seconds is null or (watched_seconds >= 0 and watched_seconds <= 600)),
  held_3s boolean,
  completed boolean,
  understood text check (understood in ('yes', 'unsure', 'no')),
  clarity_note text not null default '' check (char_length(clarity_note) <= 240),
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  check (not coalesce(held_3s, false) or coalesce(watched_seconds, 0) >= 3)
);

create index if not exists idx_cutline_viewer_invites_test_id on public.cutline_viewer_invites(test_id);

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
