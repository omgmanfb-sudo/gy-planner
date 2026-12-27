// Signs the widget in to your own Supabase project and downloads your plan (read only), keeping a copy for when you're offline.

const S = {}; // the same shape the app uses, so the app's day-planning code works here unchanged
const CONF = '__ORBIT_CONF__'; // Orbit fills in its own address and your project address, public key and email when you copy the code
const SESSION = 'orbit-widget-session';
const NEEDED = ['settings', 'study', 'sched'];

const files = FileManager.local();
const copyPath = files.joinPath(files.documentsDirectory(), 'orbit-widget.json');

// The sign-in is kept in the iPhone's Keychain. Your password is never saved.
function readSession() {
  try {
    const s = Keychain.contains(SESSION) ? JSON.parse(Keychain.get(SESSION)) : null;
    return s && s.url === CONF.url ? s : null;
  } catch (e) {
    return null;
  }
}
function saveSession(r) {
  const s = {
    url: CONF.url,
    access: r.access_token,
    refresh: r.refresh_token,
    until: Date.now() + (r.expires_in || 3600) * 1000,
  };
  Keychain.set(SESSION, JSON.stringify(s));
  return s;
}
function forget() {
  if (Keychain.contains(SESSION)) Keychain.remove(SESSION);
  if (files.fileExists(copyPath)) files.remove(copyPath);
}

// One request to Supabase. Throws only when there is no answer at all (offline).
async function ask(path, body, token) {
  const r = new Request(CONF.url + path);
  r.timeoutInterval = args.widgetAction ? 4 : 10; // after a tap, don't keep you waiting: show the saved copy instead
  r.headers = { apikey: CONF.key, 'Content-Type': 'application/json' };
  if (token) r.headers = { ...r.headers, Authorization: 'Bearer ' + token };
  if (body) {
    r.method = 'POST';
    r.body = JSON.stringify(body);
  }
  const text = await r.loadString();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch (e) {}
  return { status: r.response.statusCode, json };
}
async function signIn(email, password) {
  const r = await ask('/auth/v1/token?grant_type=password', { email, password });
  if (r.status === 200 && r.json?.access_token) return saveSession(r.json);
  throw new Error(r.json?.msg || r.json?.error_description || 'Supabase answered ' + r.status);
}
const signInNeeded = () => Object.assign(new Error('Sign in needed'), { signIn: true });

// Swap an expired sign-in for a new one. Two widgets can do this at the same moment, so if ours is refused,
// use the one the other widget has just saved.
async function renew(old) {
  const r = await ask('/auth/v1/token?grant_type=refresh_token', { refresh_token: old.refresh });
  if (r.status === 200 && r.json?.access_token) return saveSession(r.json);
  if (r.status !== 400 && r.status !== 401 && r.status !== 403)
    throw new Error('Supabase answered ' + r.status);
  const other = readSession();
  if (other && other.refresh !== old.refresh) return other;
  forget();
  throw signInNeeded();
}
async function download() {
  let s = readSession();
  if (!s) throw signInNeeded();
  if (s.until < Date.now() + 60000) s = await renew(s);
  const path = `/rest/v1/planner?select=section,json&section=in.(${NEEDED.join(',')})`;
  let r = await ask(path, null, s.access);
  if (r.status === 401) {
    s = await renew(s);
    r = await ask(path, null, s.access);
  }
  if (r.status !== 200 || !Array.isArray(r.json))
    throw new Error(r.json?.message || 'Supabase answered ' + r.status);
  const got = {};
  for (const row of r.json) got[row.section] = JSON.parse(row.json);
  if (!got.sched?.templates || !got.settings)
    throw new Error('No plan in your account yet. Open Orbit and check sync in Settings.');
  return got;
}
function fill(d) {
  Object.assign(S, d);
  S.study = { subjects: [], sessions: [], papers: [], errors: [], ...S.study };
  S.sched = { days: {}, events: [], ...S.sched };
}
// Fills S with your plan. Returns when it was downloaded, or what is wrong.
async function loadPlan() {
  try {
    const got = await download();
    fill(got);
    try {
      files.writeString(copyPath, JSON.stringify({ at: Date.now(), got }));
    } catch (e) {}
    return { at: Date.now() };
  } catch (e) {
    if (e.signIn) return { signIn: true };
    try {
      const c = JSON.parse(files.readString(copyPath));
      fill(c.got);
      return { at: c.at, problem: e.message };
    } catch (x) {
      return { problem: e.message };
    }
  }
}
