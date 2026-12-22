-- Remote viewer tests: only Cutline's server (service role) may write.
-- Run after 002_viewer_tests.sql, before setting CUTLINE_SUPABASE_SERVICE_ROLE_KEY.
-- The earlier policies let a signed-in creator edit rows directly, including clip
-- paths and votes. The server already checks the owner on every request.

drop policy if exists "Creators manage own viewer tests" on public.cutline_viewer_tests;
drop policy if exists "Creators read invites for own viewer tests" on public.cutline_viewer_invites;

create policy "Creators read own viewer tests"
  on public.cutline_viewer_tests
  for select
  to authenticated
  using (auth.uid() = owner);

create policy "Creators read own viewer invites"
  on public.cutline_viewer_invites
  for select
  to authenticated
  using (
    exists (
      select 1 from public.cutline_viewer_tests t
      where t.id = test_id and t.owner = auth.uid()
    )
  );

revoke insert, update, delete, truncate on public.cutline_viewer_tests from anon, authenticated;
revoke insert, update, delete, truncate on public.cutline_viewer_invites from anon, authenticated;
