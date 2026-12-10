// Settings card for turning closed-app phone alerts on and off.

function pushCard() {
  if (!STANDALONE) return '';
  const ios = isIOS() && !isHome();
  return `<div class="card"><h2>Alerts when Orbit is closed</h2>
 <p class="small mute" style="margin-top:0">Orbit's ${+S.settings.alertMins || 10}-minute reminders normally only appear while the app is open. This sends them through your own Supabase project instead, so they arrive on your lock screen even when Orbit is closed. One-time setup, about 5 minutes.</p>
 ${ios ? `<p class="small badc">On iPhone and iPad this only works from the Home Screen app: tap Share, then Add to Home Screen, then open Orbit from that icon and come back here.</p>` : ''}
 <details><summary class="small b">Setup steps (once per Supabase project)</summary><ol class="small" style="padding-left:18px;line-height:1.6">
 <li>In Supabase, open <b>SQL Editor</b> → New query, paste this and press Run. It already contains your project address. <button class="btn sm" data-act="pushCopy" data-o="sql">Copy SQL</button></li>
 <li>Open <b>Edge Functions</b> → <b>Deploy a new function</b> → <b>Via Editor</b>. Name it exactly <code>orbit-push</code>, replace the sample code with this, and press Deploy. <button class="btn sm" data-act="pushCopy" data-o="ts">Copy function code</button><br>Then open the function's <b>Details</b> and turn <b>off</b> “Verify JWT” (sometimes called “Enforce JWT verification”), and save.</li>
 <li>Back here, press <b>Turn on for this device</b> on every device you want alerts on, then <b>Send test</b>.</li></ol></details>
 <div class="row" style="margin-top:8px">${pushOn() ? `<button class="btn sm" data-act="pushTest">Send test</button><button class="btn sm" data-act="pushSync">Update now</button><button class="btn sm" data-act="pushOff">Turn off here</button>` : `<button class="btn sm hi" data-act="pushOn">Turn on for this device</button>`}</div>
 <div id="pushstate" style="margin-top:8px">${pushStateHtml()}</div>
 <p class="small mute">Only the time, block name and assigned chapter of the next 3 days are uploaded to your own project. Reminders refresh whenever you change the plan; if you don't open Orbit for 3 days they run out.</p></div>`;
}
ACT.pushCopy = async ds => {
  const t = ds.o === 'sql' ? pushSQL() : PUSH_TS;
  try {
    await navigator.clipboard.writeText(t);
    toast(ds.o === 'sql' ? 'SQL copied' : 'Function code copied');
  } catch (e) {
    dl(ds.o === 'sql' ? 'orbit-push.sql' : 'orbit-push.ts', t, 'text/plain');
    toast('Saved as a file instead');
  }
};
ACT.pushOn = async () => {
  toast('Turning on…');
  try {
    await pushEnable();
    toast('Alerts on for this device');
    render();
  } catch (e) {
    pushInfo = { state: 'err', msg: String(e.message || e) };
    localStorage.removeItem(PUSH_LS);
    render();
    const el = document.getElementById('pushstate');
    if (el) el.innerHTML = `<span class="small badc">${esc(pushInfo.msg)}</span>`;
  }
};
ACT.pushOff = async () => {
  await pushDisable();
  toast('Alerts off for this device');
  render();
};
ACT.pushSync = async () => {
  await pushUpload();
  toast(pushInfo.state === 'err' ? 'Couldn’t update' : 'Reminders updated');
};
ACT.pushTest = async () => {
  try {
    const { sb } = await pushSb();
    const { data, error } = await sb.functions.invoke('orbit-push', { body: { op: 'test' } });
    if (error || data?.error) throw new Error(await fnErr(error, data));
    toast(
      data.ok
        ? `Test sent to ${data.ok} of ${data.devices} device${data.devices === 1 ? '' : 's'}`
        : `Not delivered${data.errors?.[0] ? ': ' + data.errors[0] : ''}`,
      8000,
    );
  } catch (e) {
    toast('Test failed: ' + (e.message || e), 8000);
  }
};
