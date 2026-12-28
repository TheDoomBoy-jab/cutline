-- Deletes the Windsor API keys creators saved before Cutline had Instagram login.
-- Run it only after the Instagram version is live and working: the older version of
-- the site needs this table, and the saved keys can't be brought back.
drop table if exists public.cutline_windsor;
