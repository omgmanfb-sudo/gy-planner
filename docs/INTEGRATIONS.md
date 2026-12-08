# Orbit integrations: permissions, failure modes, off switches

Every integration is optional. With all of them off (or with no internet at all) Orbit still plans, records and saves everything on the device; this is checked by the `gate` and `offline` tests.

| Integration | What it can access | Where secrets live | If it fails | Off switch |
|---|---|---|---|---|
| **Supabase sync** | Your own `planner` rows (RLS: `user_id = auth.uid()`) | Project URL and anon key, entered by you, stored on the device. No service-role key in the app. | Changes wait on the device ("Waiting to upload"). Edits made on two devices are never silently overwritten: a conflict is kept and shown for review. | Settings › Sync › sign out, or leave the URL blank. Data stays on the device. |
| **Push alerts** (orbit-push Edge Function, pg_cron) | A push subscription for this device, upcoming alert times and titles | VAPID private key and service-role key only in Supabase (function secrets / `push_keys`, service_role only) | You still get in-app alerts while Orbit is open. A failed send is logged in the function; expired subscriptions are removed. | Settings › Alerts › Turn off on this device (unsubscribes). Unschedule the cron job to stop all sends. |
| **Google Calendar and Tasks** (orbit-google, one way) | Only an "Orbit" calendar and an "Orbit" task list that it creates; your other calendars are never read or changed | OAuth client secret in function secrets; refresh token in `google_link` (service_role only). The browser never sees either. | Orbit is unaffected; the Google copy is just out of date until the next update. "Access blocked" means the Google app is still in testing mode without you as a test user. | Settings › Google › Disconnect (revokes the token and deletes the link row). The Orbit calendar and list stay in Google until you delete them. |
| **Apple Health** (iPhone Shortcut) | Only the sleep and step numbers the Shortcut copies | None | Nothing is imported; log by hand. | Delete the Shortcut or its automation. |
| **Calendar file (.ics)** | A file you download | None | n/a | Don't export. |
| **AI helper** | Only the summary shown on the AI page, and only when you press send (or copy/paste it yourself) | Your own API key, stored on this device only | Nothing changes; replies are only applied after you review them. | Choose "Copy and paste" (no key), or clear the key. Hide the page in Appearance. |

Trading in Orbit is a paper-trading journal for learning only; it never connects to a broker.
