// Orbit alerts: sends your planned reminders as push notifications, even when the app is closed.
// Deploy as a Supabase Edge Function named orbit-push (Verify JWT turned off). A cron job calls it every minute.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const firstSecret = () => {
  try { return Object.values(JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"))[0] as string; } catch { return ""; }
};
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || firstSecret();
const sb = createClient(Deno.env.get("SUPABASE_URL")!, KEY, { auth: { persistSession: false } });
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const out = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });

async function vapid() {
  const { data, error } = await sb.from("push_keys").select("pub,priv").eq("id", 1).maybeSingle();
  if (error) throw new Error("push_keys: " + error.message);
  if (data) return data;
  const k = webpush.generateVAPIDKeys();
  const { error: e2 } = await sb.from("push_keys").insert({ id: 1, pub: k.publicKey, priv: k.privateKey });
  if (e2 && !/duplicate/i.test(e2.message)) throw new Error("push_keys: " + e2.message);
  const { data: d2 } = await sb.from("push_keys").select("pub,priv").eq("id", 1).single();
  return d2!;
}

async function sendTo(userId: string, payload: object) {
  const { data: subs } = await sb.from("push_subs").select("endpoint,sub").eq("user_id", userId);
  let ok = 0; const errors: string[] = [];
  for (const s of subs || []) {
    try { await webpush.sendNotification(s.sub, JSON.stringify(payload), { TTL: 600, urgency: "high" }); ok++; }
    catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await sb.from("push_subs").delete().eq("endpoint", s.endpoint);
      errors.push((code || "") + " " + String((e as Error).message || e).slice(0, 160));
    }
  }
  return { devices: (subs || []).length, ok, errors };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    if (!KEY) return out({ error: "No service key found in the function environment" }, 500);
    const body = await req.json().catch(() => ({}));
    const k = await vapid();
    if (body.op === "key") return out({ key: k.pub });
    webpush.setVapidDetails("https://omgmanfb-sudo.github.io/gy-planner/", k.pub, k.priv);

    if (body.op === "test") {
      const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
      const { data: u } = await sb.auth.getUser(token);
      if (!u?.user) return out({ error: "Sign in to Orbit first" }, 401);
      return out(await sendTo(u.user.id, { title: "Orbit", body: "Test alert: alerts reach this device even when Orbit is closed.", tag: "orbit-test" }));
    }

    // Default: send every alert that is due now (missed ones up to 15 min late), then tidy up.
    const now = Date.now();
    const { data: due, error } = await sb.from("alerts").select("id,user_id,title,body,tag")
      .eq("sent", false).lte("at", new Date(now + 20000).toISOString()).gte("at", new Date(now - 15 * 60000).toISOString()).limit(200);
    if (error) return out({ error: "alerts: " + error.message }, 500);
    let sent = 0;
    for (const a of due || []) {
      // Claim the alert first, so two overlapping cron runs can never send it twice.
      const { data: claimed } = await sb.from("alerts").update({ sent: true }).eq("id", a.id).eq("sent", false).select("id");
      if (!claimed || !claimed.length) continue;
      const r = await sendTo(a.user_id, { title: a.title, body: a.body || "", tag: a.tag || String(a.id) });
      sent += r.ok;
    }
    await sb.from("alerts").delete().lt("at", new Date(now - 2 * 86400000).toISOString());
    return out({ due: (due || []).length, sent });
  } catch (e) {
    return out({ error: String((e as Error).message || e) }, 500);
  }
});
