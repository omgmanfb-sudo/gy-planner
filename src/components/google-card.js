// Settings card for connecting Google Calendar and Tasks.

ACT.gsConnect = async () => {
  try {
    toast('Opening Google sign-in…');
    const cfg = await gsCall({ op: 'config' });
    await gsLoadGIS();
    const code = await new Promise((res, rej) => {
      const c = google.accounts.oauth2.initCodeClient({
        client_id: cfg.clientId,
        scope:
          'openid email https://www.googleapis.com/auth/calendar.app.created https://www.googleapis.com/auth/tasks',
        ux_mode: 'popup',
        callback: r =>
          r.code
            ? res(r.code)
            : rej(new Error(r.error_description || r.error || 'Google sign-in was cancelled')),
        error_callback: e =>
          rej(
            new Error(
              e.type === 'popup_closed'
                ? 'Google sign-in window was closed'
                : e.message || e.type || 'Google sign-in failed',
            ),
          ),
      });
      c.requestCode();
    });
    const r = await gsCall({ op: 'connect', code, origin: location.origin });
    S.settings.gsyncOn = true;
    S.settings.gsyncEmail = r.email || '';
    save('settings');
    toast('Google connected. Updating your calendar…');
    render();
    gsSoon(500);
  } catch (e) {
    gsNote({ state: 'err', msg: String(e.message || e) });
    toast(String(e.message || e), 8000);
  }
};
ACT.gsNow = () => {
  gsSoon(0);
  toast('Updating Google…');
};
ACT.gsOff = async () => {
  try {
    await gsCall({ op: 'disconnect' });
  } catch (e) {}
  S.settings.gsyncOn = false;
  save('settings');
  gsNote({ state: '', msg: '', at: 0 });
  toast('Google disconnected. The Orbit calendar and list stay in Google until you delete them');
  render();
};
CHG.gsOpt = el => {
  const o = Object.assign({}, S.settings.gsync || {});
  const k = el.dataset.k;
  o[k] = el.type === 'checkbox' ? el.checked : k === 'days' ? +el.value : el.value;
  S.settings.gsync = o;
  save('settings');
  gsSoon(1500);
};
function gsCard() {
  if (!STANDALONE) return '';
  const o = gs(),
    on = S.settings.gsyncOn;
  return `<div class="card"><h2>Google Calendar and Tasks</h2>
 <p class="small mute" style="margin-top:0">One way: Orbit writes your plan into a separate <b>Orbit</b> calendar and an <b>Orbit</b> task list in Google, and updates them a few seconds after every change. Edits made in Google are not read back and get overwritten. Your other calendars are never touched.</p>
 <details${on ? '' : ' open'}><summary class="small b">Setup steps (once, about 10 minutes)</summary><ol class="small" style="padding-left:18px;line-height:1.6">
 <li>Go to <a href="https://console.cloud.google.com/projectcreate" target="_blank" rel="noopener">console.cloud.google.com</a> and create a project called <b>Orbit</b>.</li>
 <li>In that project, open <a href="https://console.cloud.google.com/apis/library/calendar-json.googleapis.com" target="_blank" rel="noopener">Google Calendar API</a> and press <b>Enable</b>. Do the same for <a href="https://console.cloud.google.com/apis/library/tasks.googleapis.com" target="_blank" rel="noopener">Google Tasks API</a>.</li>
 <li>Open <a href="https://console.cloud.google.com/auth/branding" target="_blank" rel="noopener">Google Auth Platform</a> and press <b>Get started</b>: app name Orbit, your email, audience <b>External</b>. Then under <b>Audience</b>, press <b>Publish app</b> (otherwise Google signs you out every 7 days). Orbit stays private to you.</li>
 <li>Under <b>Clients</b>, press <b>Create client</b>: type <b>Web application</b>, and under Authorised JavaScript origins add <code>${esc(location.origin)}</code>. Create it and keep the Client ID and Client secret open.</li>
 <li>In Supabase, open <b>Edge Functions → Secrets</b> and add <code>GOOGLE_CLIENT_ID</code> and <code>GOOGLE_CLIENT_SECRET</code> with those two values.</li>
 <li>In Supabase <b>SQL Editor</b>, run this. <button class="btn sm" data-act="gsCopy" data-o="sql">Copy SQL</button></li>
 <li>In Supabase <b>Edge Functions → Deploy a new function → Via Editor</b>, name it <code>orbit-google</code>, paste this and Deploy. <button class="btn sm" data-act="gsCopy" data-o="ts">Copy function code</button> Then in its Details, turn <b>off</b> Verify JWT.</li>
 <li>Press <b>Connect Google</b> below. Google will warn that the app isn't verified: that's your own app, so press <b>Advanced → Go to Orbit</b>, and tick both boxes.</li></ol></details>
 <div class="row" style="margin-top:8px">${on ? `<button class="btn sm hi" data-act="gsNow">Update now</button><button class="btn sm" data-act="gsOff">Disconnect</button>` : `<button class="btn sm hi" data-act="gsConnect">Connect Google</button>`}</div>
 <div id="gsstate" style="margin-top:8px">${gsStateHtml()}</div>
 <div class="grid" style="gap:6px;margin-top:10px">
 <label class="small">Calendar <select data-ch="gsOpt" data-k="cal">${[
   ['all', 'All blocks and events'],
   ['study', 'Study blocks and events'],
   ['off', 'Off'],
 ]
   .map(([v, l]) => `<option value="${v}"${o.cal === v ? ' selected' : ''}>${l}</option>`)
   .join(
     '',
   )}</select> for the next <select data-ch="gsOpt" data-k="days">${[7, 14, 21].map(n => `<option${o.days === n ? ' selected' : ''}>${n}</option>`).join('')}</select> days</label>
 <label class="small"><input type="checkbox" data-ch="gsOpt" data-k="tasks"${o.tasks ? ' checked' : ''}> To-dos into Google Tasks (ticks sync too)</label>
 <label class="small"><input type="checkbox" data-ch="gsOpt" data-k="studyTasks"${o.studyTasks ? ' checked' : ''}> Also today's and tomorrow's study sittings as tasks</label></div>
 <p class="small mute">Google Calendar events have no alerts of their own, so you won't get double reminders alongside Orbit's. Past days are left as they were, so Google keeps a record of what you planned.</p></div>`;
}
ACT.gsCopy = async ds => {
  const t = ds.o === 'sql' ? GOOGLE_SQL : GOOGLE_TS;
  try {
    await navigator.clipboard.writeText(t);
    toast(ds.o === 'sql' ? 'SQL copied' : 'Function code copied');
  } catch (e) {
    dl(ds.o === 'sql' ? 'orbit-google.sql' : 'orbit-google.ts', t, 'text/plain');
    toast('Saved as a file instead');
  }
};
