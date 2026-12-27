// Settings card for putting your schedule on the iPhone's Home Screen and Lock Screen.

// The widget script with your project address, public key and email filled in, so only the password is typed on the phone.
function widgetCode() {
  const c = PlannerSB.cfg();
  const app = new URL('./', location.href).href;
  const conf = { url: c.url, key: c.key, email: PlannerSB.diag.user || '', app };
  return WIDGET_JS.replace("'__ORBIT_CONF__'", () => JSON.stringify(conf));
}
function widgetCard() {
  const ready = !!(window.PlannerSB && PlannerSB.cfg());
  return `<div class="card"><h2>iPhone widget</h2>
 <p class="small mute" style="margin-top:0">Shows what's on now and what's next on your Home Screen or Lock Screen. iPhones don't let web apps make widgets, so it runs in <a href="https://apps.apple.com/app/id1405459188" target="_blank" rel="noopener">Scriptable</a>, a free app, and reads your plan from your own Supabase project.</p>
 ${
   ready
     ? `<ol class="small" style="padding-left:18px;line-height:1.6">
 <li>On your iPhone, install Scriptable. Then copy the widget: <button class="btn sm hi" data-act="widgetCopy">Copy widget code</button></li>
 <li>In Scriptable, tap <b>+</b>, paste, and tap the title at the top to name it <b>Orbit</b>. Tap the play button and sign in with your Orbit email and password.</li>
 <li>Hold your Home Screen, then <b>Edit → Add Widget → Scriptable</b>, and pick a size. The large size shows 12 hours around now. On iOS 27 the tallest size fills a whole page and shows the whole day. Hold the new widget, tap <b>Edit Widget</b>, and choose <b>Orbit</b> as the script.</li>
 <li>For the Lock Screen, hold it, then <b>Customise → Lock Screen → Add Widgets → Scriptable</b>, and choose the same script.</li>
 <li>Tapping the widget opens Orbit in your browser, because iPhones don't let widgets open Home Screen web apps. The browser keeps its own copy of Orbit, so set up sync and sign in there once, before you change anything in it. To try opening the Home Screen app instead, type <code>app</code> under <b>Edit Widget → Parameter</b>. It only works on some iOS versions; clear it if a tap does nothing.</li></ol>
 <p class="small mute">iOS decides when widgets update, usually every 15 to 60 minutes. The red clock at the top always ticks, but the red line only moves when the widget updates. To update it straight away, tap the round arrow at the top right of the two largest sizes (it turns green once the update is done), or run the script in Scriptable. It only reads your plan, so tick blocks off in Orbit. Signing out of sync in Orbit signs the widget out too, within an hour.</p>`
     : `<p class="small">Set up <b>Sync between devices</b> above first. The widget gets your plan from there.</p>`
 }</div>`;
}
ACT.widgetCopy = async () => {
  const t = widgetCode();
  try {
    await navigator.clipboard.writeText(t);
    toast('Widget code copied. Paste it into Scriptable');
  } catch (e) {
    dl('Orbit.js', t, 'text/javascript');
    toast('Saved as a file instead');
  }
};
