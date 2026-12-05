-- Orbit alerts when the app is closed. Run once in Supabase → SQL Editor.
create table if not exists public.push_subs(
  endpoint text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  sub jsonb not null,
  device text,
  u timestamptz not null default now()
);
create table if not exists public.alerts(
  id bigserial primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  at timestamptz not null,
  title text not null,
  body text,
  tag text,
  sent boolean not null default false
);
create index if not exists alerts_due on public.alerts(sent, at);
create table if not exists public.push_keys(id int primary key, pub text not null, priv text not null);

alter table public.push_subs enable row level security;
alter table public.alerts enable row level security;
alter table public.push_keys enable row level security; -- no policies: only the function can read it

drop policy if exists "own subs" on public.push_subs;
create policy "own subs" on public.push_subs for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "own alerts" on public.alerts;
create policy "own alerts" on public.alerts for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on public.push_subs, public.alerts to authenticated;
grant usage, select on sequence public.alerts_id_seq to authenticated;
-- The function uses the service role; new Supabase tables don't grant it access automatically.
grant select, insert, update, delete on public.push_subs, public.alerts, public.push_keys to service_role;
grant usage, select on sequence public.alerts_id_seq to service_role;

-- Call the function every minute.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.unschedule('orbit-push') where exists (select 1 from cron.job where jobname = 'orbit-push');
select cron.schedule('orbit-push', '* * * * *', $$
  select net.http_post(
    url := '__URL__/functions/v1/orbit-push',
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body := '{"op":"send"}'::jsonb
  );
$$);
