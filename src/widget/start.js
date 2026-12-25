// Runs the widget: draws it on the Home or Lock Screen, or signs you in and shows the whole day when you open it.

async function say(title, message) {
  const a = new Alert();
  a.title = title;
  a.message = message;
  a.addAction('OK');
  await a.presentAlert();
}
// Asks for your Orbit sign-in until it works. Returns false if you cancel.
async function askSignIn() {
  let email = CONF.email || '',
    note = 'Use the same email and password as Sync in Orbit. The password is not saved.';
  for (;;) {
    const a = new Alert();
    a.title = 'Sign in to Orbit';
    a.message = note;
    a.addTextField('Email', email);
    a.addSecureTextField('Password', '');
    a.addAction('Sign in');
    a.addCancelAction('Cancel');
    if ((await a.presentAlert()) < 0) return false;
    email = a.textFieldValue(0).trim();
    try {
      await signIn(email, a.textFieldValue(1));
      return true;
    } catch (e) {
      note = 'That didn’t work: ' + e.message;
    }
  }
}
async function openInApp() {
  let first = false,
    st = await loadPlan();
  if (st.signIn) {
    if (!(await askSignIn())) return;
    first = true;
    st = await loadPlan();
  }
  if (!st.at) return say('Couldn’t load your plan', st.problem || 'Try again in a moment.');
  if (first)
    await say(
      'Signed in',
      'Now add the widget: hold your Home Screen, tap Edit, Add Widget, Scriptable, pick a size. Then hold the new widget, tap Edit Widget and choose this script.',
    );
  const w = planWidget('large', st);
  Script.setWidget(w);
  await w.presentLarge();
}
async function showWidget() {
  const size = config.widgetFamily || 'medium';
  let w;
  try {
    const st = await loadPlan();
    if (st.signIn) w = messageWidget(size, 'Sign in to Orbit', 'Tap here to sign in.');
    else if (!st.at) w = messageWidget(size, 'Can’t load your plan', st.problem);
    else w = planWidget(size, st);
  } catch (e) {
    w = messageWidget(size, 'Orbit widget error', String(e.message || e));
  }
  Script.setWidget(w);
}
if (!CONF.url) await say('Copy the code from Orbit', 'Open Orbit, go to Settings, iPhone widget, and copy the code from there.');
else if (config.runsInWidget || args.widgetAction) await showWidget(); // widgetAction: ↻ was tapped
else await openInApp();
Script.complete();
