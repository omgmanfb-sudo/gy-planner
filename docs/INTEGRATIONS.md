# Orbit integrations: permissions, failure modes, off switches

Every integration is optional. With all of them off (or with no internet at all) Orbit still plans, records and saves everything on the device; this is checked by the `gate` and `offline` tests.

| Integration | What it can access | Where secrets live | If it fails | Off switch |
|---|---|---|---|---|
| **Supabase sync** | Your own `planner` rows (RLS: `user_id = auth.uid()`) | Project URL and anon key, entered by you, stored on the device. No service-role key in the app. | Changes wait on the device ("Waiting to upload"). Edits made on two devices are never silently overwritten: a conflict is kept and shown for review. | Settings › Sync › sign out, or leave the URL blank. Data stays on the device. |
| **Push alerts** (orbit-push Edge Function, pg_cron) | A push subscription for this device, upcoming alert times and titles | VAPID private key and service-role key only in Supabase (function secrets / `push_keys`, service_role only) | You still get in-app alerts while Orbit is open. A failed send is logged in the function; expired subscriptions are removed. | Settings › Alerts › Turn off on this device (unsubscribes). Unschedule the cron job to stop all sends. |
| **Google Calendar and Tasks** (orbit-google, one way) | Only an "Orbit" calendar and an "Orbit" task list that it creates; your other calendars are never read or changed | OAuth client secret in function secrets; refresh token in `google_link` (service_role only). The browser never sees either. | Orbit is unaffected; the Google copy is just out of date until the next update. "Access blocked" means the Google app is still in testing mode without you as a test user. | Settings › Google › Disconnect (revokes the token and deletes the link row). The Orbit calendar and list stay in Google until you delete them. |
| **Apple Health** (iPhone Shortcut) | Only the sleep and step numbers the Shortcut copies | None | Nothing is imported; log by hand. | Delete the Shortcut or its automation. |
| **iPhone widget** (Scriptable app) | Reads your `planner` rows for settings, study and schedule; never writes | The script holds your project URL, anon key and email. Your sign-in token is in the iPhone Keychain; the password is not saved. | Offline: shows the last downloaded plan, labelled with its time after an hour. Sign-in refused: asks you to sign in again. | Delete the widget and the script in Scriptable. Signing out of sync in Orbit also signs the widget out and removes its copy, within an hour. |
| **Calendar file (.ics)** | A file you download | None | n/a | Don't export. |
| **AI helper** | Only the summary shown on the AI page, and only when you press send (or copy/paste it yourself) | Your own API key, stored on this device only | Nothing changes; replies are only applied after you review them. | Choose "Copy and paste" (no key), or clear the key. Hide the page in Appearance. |

Trading in Orbit is a paper-trading journal for learning only; it never connects to a broker.

## How to verify on your own devices (cannot be done from the development environment)
These need your Supabase project, Google account and iPhone, so they have **not** been verified by automated tests. The app and function code paths are unit-checked (payloads, alert selection, error messages); the live services are not.

**Push alerts**
1. Optional but recommended after v29: Settings › Alerts › Setup steps › *Copy function code*, paste into the `orbit-push` function in Supabase and Deploy (v29 stops two overlapping runs from sending the same alert twice). Keep *Verify JWT* off.
2. On iPhone, open Orbit from the Home Screen icon › Settings › Alerts › *Turn on for this device* › *Send test*. Expected: a toast "Test sent to 1 of 1 device" and a lock-screen notification within a few seconds.
3. Close Orbit and lock the phone; the next block's alerts should arrive at the times picked in Settings › Alerts (10 minutes before and at the start, unless changed).
4. If not: Supabase › Edge Functions › orbit-push › Logs (expect a 200 response every minute), and in SQL Editor `select status, return_message from cron.job_run_details order by start_time desc limit 5;` (expect `succeeded`) and `select count(*) from alerts where sent = false;` (expect more than 0 after opening Orbit). An HTTP 500 mentioning `push_keys`/`permission` means the service_role grant lines in step 1 SQL have not run.

**Google Calendar and Tasks**
1. Settings › Google › *Connect Google*. If Google shows "Access blocked", in Google Cloud Console › Google Auth Platform › Audience either add your Google address as a test user or press *Publish app*.
2. Expected: status "Connected as you@…" and a result like "Calendar +40 ~0 −0 · Tasks +5".
3. In Google Calendar, an "Orbit" calendar shows the next 14 days of blocks; in Google Tasks, an "Orbit" list shows to-dos, today's and tomorrow's study blocks, and (from v29) homework and tests with due dates.
4. If a sync fails, the exact Google error is shown under the status line.

**iPhone widget**
1. On iPhone, open Orbit › Settings › iPhone widget and follow the four steps. Expected: after signing in, Scriptable shows today's plan.
2. Compare the widget with Orbit's Today page: same current block, same next blocks.
3. Tap the widget. Expected: Orbit opens in the browser (its copy there is separate from the Home Screen app, so sign in to sync once). With `app` as the widget's Parameter it tries `webapp://`, which opens the Home Screen app on some iOS versions and does nothing or shows an error on others.
4. After an Orbit release that changes the widget or how days are planned, copy the code again and paste it over the old script. The first lines of the script show its version.

## Known behaviour to be aware of
- "Combine both" on a sync conflict keeps the changes from both devices; where both changed the same item, the device you are on wins. If Orbit has no copy of the last shared version, it keeps every record instead, so an item deleted on one device can come back.
- A change made straight in the `planner` table must raise `u`, and should only be saved if `u` is still the value that was read (`update ... where user_id = ... and section = 'sched' and u = <value read>`). Without a new `u`, devices ignore the change and later overwrite it. Reminders and Google follow once Orbit is open on a signed-in device.
- Alerts are queued for the next 3 days each time Orbit opens; if no device opens Orbit for 3 days, closed-app alerts stop until it is opened again.
- Google is one-way: edits made in Google are overwritten at the next update.
