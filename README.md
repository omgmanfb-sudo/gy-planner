# gy's Planner — setup

The app runs in any modern browser and installs like an app. It needs no AI and no Claude.

## 1. Open and install it
- **Mac (Safari):** open the app's address, then File → Add to Dock.
- **Mac or PC (Chrome or Edge):** open the address, then click the install icon at the right of the address bar.
- **iPhone or iPad (Safari):** open the address, then Share → Add to Home Screen.

Once installed it opens in its own window and works offline.

## 2. Load your data (first device only)
Settings → Import backup → choose `gy-planner-starting-data.json`
(or a newer backup you exported from the old version).

## 3. Turn on sync with Supabase (free, about 5 minutes)
1. Go to https://supabase.com, sign up, and click **New project**. Pick the Singapore region and any database password.
2. When it's ready, open **SQL Editor → New query**, paste the block below and click **Run**:

```sql
create table if not exists public.planner (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  section text not null,
  json text not null,
  u bigint not null,
  primary key (user_id, section)
);
alter table public.planner enable row level security;
grant select, insert, update, delete on public.planner to authenticated;
drop policy if exists "own rows" on public.planner;
create policy "own rows" on public.planner
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
do $$ begin
  alter publication supabase_realtime add table public.planner;
exception when duplicate_object then null; end $$;
```

(Safe to run more than once.)

3. Open **Project Settings → API** (or **Connect**). Copy the **Project URL** and the **anon public** key.
4. In the app: Settings → Sync between devices → paste both → **Save project**.
5. Enter your email and a password → **Create account**. Confirm the email Supabase sends you, then **Sign in**.
6. On each other device: install the app, paste the same URL and key, and sign in with the same email. Your data appears there. Don't import the backup on those devices.

The anon key is safe to paste: row-level security means only your signed-in account can read or change your rows.

## 4. Optional: AI helper
AI helper (in the menu) can copy a summary of your plan for Muse, Claude, ChatGPT or any chat AI, and apply the changes it suggests.
You can also add your own Claude or OpenAI API key there. API use is billed separately from chat subscriptions, and the key stays on that device.

## Good to know
- Alerts 10 minutes before each block need the app open (it can be in the background). Turn on notifications in Settings.
- If sync is off, export a backup every week (the Today page reminds you).

## Apple Health (optional)
Web apps can't read Apple Health directly. In the app, open **Sleep & wake → Set up** for a 5-action iPhone Shortcut (Find sleep samples, Find steps, Sum, Text with `gyhealth:` + start/end dates as ISO 8601 variable tokens, Copy to Clipboard). Then press **Paste from Apple Health**; the app works out bedtime, wake time and time asleep (merging overlapping Watch/iPhone samples) and shows a preview before saving.
