// Orbit → Google Calendar and Google Tasks (one way). Deploy as a Supabase Edge Function named orbit-google
// with Verify JWT turned off. Needs two secrets: GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.
// Orbit only ever writes to its own "Orbit" calendar and "Orbit" task list; your other calendars are never touched.
import { createClient } from "npm:@supabase/supabase-js@2";

const firstSecret = () => {
  try { return Object.values(JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"))[0] as string; } catch { return ""; }
};
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || firstSecret();
const sb = createClient(Deno.env.get("SUPABASE_URL")!, KEY, { auth: { persistSession: false } });
const CID = Deno.env.get("GOOGLE_CLIENT_ID") || "", CSEC = Deno.env.get("GOOGLE_CLIENT_SECRET") || "";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const out = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });
class Oops extends Error {}

type Link = { user_id: string; refresh: string; email?: string; cal_id?: string; list_id?: string };

async function token(refresh: string) {
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: CID, client_secret: CSEC, refresh_token: refresh, grant_type: "refresh_token" }),
  });
  const j = await r.json();
  if (!r.ok) throw new Oops(j.error === "invalid_grant" ? "Google access was removed or expired. Press Connect Google again." : "Google token: " + (j.error_description || j.error));
  return j.access_token as string;
}

function api(at: string) {
  return async (method: string, url: string, body?: unknown) => {
    for (let attempt = 0; ; attempt++) {
      const r = await fetch(url, {
        method, headers: { Authorization: "Bearer " + at, ...(body ? { "Content-Type": "application/json" } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
      if ((r.status === 403 || r.status === 429 || r.status >= 500) && attempt < 4) {
        const t = await r.text();
        if (r.status !== 403 || /rate|quota|limit/i.test(t)) { await new Promise((s) => setTimeout(s, 600 * 2 ** attempt)); continue; }
        throw new Oops(`Google ${r.status}: ${t.slice(0, 200)}`);
      }
      if (r.status === 204) return {};
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { const e = new Oops(`Google ${r.status}: ${j?.error?.message || ""}`); (e as any).status = r.status; throw e; }
      return j;
    }
  };
}

async function pool<T>(items: T[], n: number, fn: (x: T) => Promise<void>) {
  let i = 0; const errs: string[] = [];
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) { const x = items[i++]; try { await fn(x); } catch (e) { errs.push(String((e as Error).message)); } }
  }));
  return errs;
}

async function ensureCal(g: ReturnType<typeof api>, link: Link, tz: string) {
  if (link.cal_id) {
    try { await g("GET", `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(link.cal_id)}`); return link.cal_id; }
    catch (e) { if ((e as any).status !== 404 && (e as any).status !== 403) throw e; }
  }
  const c = await g("POST", "https://www.googleapis.com/calendar/v3/calendars", { summary: "Orbit", description: "Your Orbit study plan. Orbit keeps this calendar up to date; changes made here are overwritten.", timeZone: tz });
  await sb.from("google_link").update({ cal_id: c.id }).eq("user_id", link.user_id);
  return c.id as string;
}
async function ensureList(g: ReturnType<typeof api>, link: Link) {
  if (link.list_id) {
    try { await g("GET", `https://tasks.googleapis.com/tasks/v1/users/@me/lists/${link.list_id}`); return link.list_id; }
    catch (e) { if ((e as any).status !== 404) throw e; }
  }
  const l = await g("POST", "https://tasks.googleapis.com/tasks/v1/users/@me/lists", { title: "Orbit" });
  await sb.from("google_link").update({ list_id: l.id }).eq("user_id", link.user_id);
  return l.id as string;
}

type Ev = { k: string; summary: string; description?: string; start: string; end: string; colorId?: string };
type Tk = { k: string; title: string; notes?: string; due?: string; done?: boolean };
const evHash = (e: Ev) => [e.summary, e.description || "", e.start, e.end, e.colorId || ""].join("|");
const MARK = /\n?\[orbit:([^\]]+)\]\s*$/;

async function syncCal(g: ReturnType<typeof api>, cal: string, tz: string, from: string, to: string, want: Ev[]) {
  const base = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(cal)}/events`;
  const have: any[] = []; let page = "";
  do {
    const q = new URLSearchParams({ timeMin: from, timeMax: to, singleEvents: "true", maxResults: "2500", showDeleted: "false" });
    if (page) q.set("pageToken", page);
    const r = await g("GET", base + "?" + q); have.push(...(r.items || [])); page = r.nextPageToken || "";
  } while (page);
  const byK = new Map<string, any>();
  const dupes: any[] = [];
  const fromT = new Date(from).getTime();
  for (const h of have) { const k = h.extendedProperties?.private?.k; if (!k) continue; if (new Date(h.start?.dateTime || h.start?.date).getTime() < fromT) continue; if (byK.has(k)) dupes.push(h); else byK.set(k, h); }
  const body = (e: Ev) => ({
    summary: e.summary, description: e.description || "", colorId: e.colorId || undefined,
    start: { dateTime: e.start, timeZone: tz }, end: { dateTime: e.end, timeZone: tz },
    reminders: { useDefault: false, overrides: [] }, transparency: "opaque",
    extendedProperties: { private: { k: e.k, h: evHash(e) } },
  });
  const ins: Ev[] = [], upd: [any, Ev][] = [];
  const wantK = new Set(want.map((e) => e.k));
  for (const e of want) { const h = byK.get(e.k); if (!h) ins.push(e); else if (h.extendedProperties.private.h !== evHash(e)) upd.push([h, e]); }
  const del = [...dupes, ...[...byK.values()].filter((h) => !wantK.has(h.extendedProperties.private.k))];
  const errs = [
    ...(await pool(ins, 4, async (e) => { await g("POST", base, body(e)); })),
    ...(await pool(upd, 4, async ([h, e]) => { await g("PUT", `${base}/${h.id}`, body(e)); })),
    ...(await pool(del, 4, async (h) => { try { await g("DELETE", `${base}/${h.id}`); } catch (x) { if ((x as any).status !== 410 && (x as any).status !== 404) throw x; } })),
  ];
  return { added: ins.length, changed: upd.length, removed: del.length, errors: errs.slice(0, 3) };
}

async function syncTasks(g: ReturnType<typeof api>, list: string, want: Tk[]) {
  const base = `https://tasks.googleapis.com/tasks/v1/lists/${list}/tasks`;
  const have: any[] = []; let page = "";
  do {
    const q = new URLSearchParams({ maxResults: "100", showCompleted: "true", showHidden: "true" });
    if (page) q.set("pageToken", page);
    const r = await g("GET", base + "?" + q); have.push(...(r.items || [])); page = r.nextPageToken || "";
  } while (page);
  const byK = new Map<string, any>(); const dupes: any[] = [];
  for (const h of have) { const m = (h.notes || "").match(MARK); if (!m) continue; if (byK.has(m[1])) dupes.push(h); else byK.set(m[1], h); }
  const body = (t: Tk) => ({
    title: t.title, notes: ((t.notes || "") + "\n[orbit:" + t.k + "]").trim(),
    due: t.due ? t.due + "T00:00:00.000Z" : null, status: t.done ? "completed" : "needsAction",
    ...(t.done ? {} : { completed: null }),
  });
  const same = (h: any, t: Tk) => {
    const b = body(t);
    return h.title === b.title && (h.notes || "") === b.notes && (h.due || "").slice(0, 10) === (t.due || "") && h.status === b.status;
  };
  const ins: Tk[] = [], upd: [any, Tk][] = []; const wantK = new Set(want.map((t) => t.k));
  for (const t of want) { const h = byK.get(t.k); if (!h) ins.push(t); else if (!same(h, t)) upd.push([h, t]); }
  const del = [...dupes, ...[...byK.values()].filter((h) => !wantK.has((h.notes || "").match(MARK)[1]))];
  const errs = [
    ...(await pool(ins, 3, async (t) => { await g("POST", base, body(t)); })),
    ...(await pool(upd, 3, async ([h, t]) => { await g("PATCH", `${base}/${h.id}`, body(t)); })),
    ...(await pool(del, 3, async (h) => { try { await g("DELETE", `${base}/${h.id}`); } catch (x) { if ((x as any).status !== 404) throw x; } })),
  ];
  return { added: ins.length, changed: upd.length, removed: del.length, errors: errs.slice(0, 3) };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    if (!KEY) return out({ error: "No service key found in the function environment" }, 500);
    if (!CID || !CSEC) return out({ error: "Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET under Edge Functions → Secrets" }, 500);
    const body = await req.json().catch(() => ({}));
    if (body.op === "config") return out({ clientId: CID });
    const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: u } = await sb.auth.getUser(jwt);
    if (!u?.user) return out({ error: "Sign in to Orbit (Settings → Sync) first" }, 401);
    const me = u.user.id;

    if (body.op === "connect") {
      let r: Response | null = null, j: any = {};
      for (const ru of [body.origin, "postmessage"].filter(Boolean)) {
        r = await fetch("https://oauth2.googleapis.com/token", {
          method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ code: body.code, client_id: CID, client_secret: CSEC, redirect_uri: ru, grant_type: "authorization_code" }),
        });
        j = await r.json();
        if (r.ok || j.error !== "redirect_uri_mismatch") break;
      }
      if (!r!.ok) return out({ error: "Google sign-in: " + (j.error_description || j.error) }, 400);
      let email = "";
      try { email = JSON.parse(atob(j.id_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).email || ""; } catch { /* no id token */ }
      const { data: old } = await sb.from("google_link").select("refresh").eq("user_id", me).maybeSingle();
      const refresh = j.refresh_token || old?.refresh;
      if (!refresh) return out({ error: "Google didn't send a long-term token. Remove Orbit's access at myaccount.google.com/permissions, then connect again." }, 400);
      const { error } = await sb.from("google_link").upsert({ user_id: me, refresh, email, u: new Date().toISOString() });
      if (error) return out({ error: "google_link: " + error.message }, 500);
      return out({ ok: true, email });
    }

    const { data: link, error: le } = await sb.from("google_link").select("*").eq("user_id", me).maybeSingle();
    if (le) return out({ error: "google_link: " + le.message }, 500);
    if (body.op === "status") return out({ connected: !!link, email: link?.email || "" });
    if (!link) return out({ error: "Not connected to Google yet" }, 400);

    if (body.op === "disconnect") {
      await fetch("https://oauth2.googleapis.com/revoke?token=" + encodeURIComponent(link.refresh), { method: "POST" }).catch(() => {});
      await sb.from("google_link").delete().eq("user_id", me);
      return out({ ok: true });
    }

    if (body.op === "sync") {
      const g = api(await token(link.refresh));
      const tz = body.tz || "Asia/Singapore";
      const res: Record<string, unknown> = {};
      if (body.calendar) {
        const cal = await ensureCal(g, link, tz);
        res.calendar = await syncCal(g, cal, tz, body.from, body.to, body.events || []);
      }
      if (body.tasks) {
        const list = await ensureList(g, link);
        res.tasks = await syncTasks(g, list, body.taskList || []);
      }
      await sb.from("google_link").update({ u: new Date().toISOString() }).eq("user_id", me);
      return out(res);
    }
    return out({ error: "Unknown request" }, 400);
  } catch (e) {
    return out({ error: String((e as Error).message || e) }, e instanceof Oops ? 400 : 500);
  }
});
