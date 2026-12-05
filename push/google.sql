-- Orbit → Google Calendar and Tasks. Run once in Supabase → SQL Editor.
create table if not exists public.google_link(
  user_id uuid primary key references auth.users on delete cascade,
  refresh text not null,
  email text,
  cal_id text,
  list_id text,
  u timestamptz not null default now()
);
-- Holds your Google sign-in token, so only the orbit-google function may read it (no policies for the app).
alter table public.google_link enable row level security;
revoke all on public.google_link from anon, authenticated;
grant select, insert, update, delete on public.google_link to service_role;
