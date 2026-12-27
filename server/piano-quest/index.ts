// Piano Quest: receives anonymous daily totals and problem reports, and serves them to the private stats page.
// Nothing here knows who a player is: no names, no ids, no addresses are stored.
// Deployed as the Supabase Edge Function "piano-quest" (project hq-aj), with JWT checks off.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
};
const out = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const KEY = /^[a-z0-9_.:-]{1,64}$/;
const REASONS = ["too-hard", "mic", "broke", "other"];
const APPS = ["web", "ios"];
const INPUTS = ["mic", "midi", "keys", ""];
const clean = (s: unknown, n: number) => String(s ?? "").replace(/[^\p{L}\p{N} .,:;!?'"()\/_+=#%-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, n);
const jakartaDay = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const sha256 = async (s: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return out({ error: "POST only" }, 405);
  const text = await req.text();
  if (text.length > 8000) return out({ error: "too big" }, 413);
  let b: any;
  try { b = JSON.parse(text); } catch { return out({ error: "bad json" }, 400); }

  if (b.type === "counts") {
    const keys: string[] = [], ns: number[] = [];
    for (const [k, v] of Object.entries(b.counts ?? {}).slice(0, 60)) {
      const n = Math.min(50, Math.max(0, Math.floor(Number(v) || 0)));
      if (n && KEY.test(k)) { keys.push(k); ns.push(n); }
    }
    for (const [m, v] of Object.entries(b.errors ?? {}).slice(0, 10)) {
      const msg = clean(m, 110), n = Math.min(20, Math.max(0, Math.floor(Number(v) || 0)));
      if (msg && n) { keys.push("err:" + msg); ns.push(n); }
    }
    if (!keys.length) return out({ ok: true, saved: 0 });
    const { error } = await db.rpc("pq_bump", { p_day: jakartaDay(), p_keys: keys, p_ns: ns });
    return error ? out({ error: "save failed" }, 500) : out({ ok: true, saved: keys.length });
  }

  if (b.type === "report") {
    const reason = REASONS.includes(b.reason) ? b.reason : "other";
    const row = {
      reason,
      note: clean(b.note, 240) || null,
      place: clean(b.place, 60) || null,
      version: clean(b.v, 12) || null,
      app: APPS.includes(b.app) ? b.app : null,
      input: INPUTS.includes(b.input) ? b.input || null : null,
    };
    const { error } = await db.from("pq_reports").insert(row);
    return error ? out({ error: "save failed" }, 500) : out({ ok: true });
  }

  if (b.type === "stats") {
    const { data: cfg } = await db.from("pq_config").select("value").eq("name", "stats_key_sha256").single();
    if (!cfg || typeof b.key !== "string" || (await sha256(b.key)) !== cfg.value) return out({ error: "wrong key" }, 403);
    const since = new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10);
    const [c, r] = await Promise.all([
      db.from("pq_counts").select("day,key,n").gte("day", since).order("day", { ascending: false }).limit(20000),
      db.from("pq_reports").select("at,reason,note,place,version,app,input").order("at", { ascending: false }).limit(200),
    ]);
    if (c.error || r.error) return out({ error: "read failed" }, 500);
    return out({ counts: c.data, reports: r.data });
  }

  return out({ error: "unknown type" }, 400);
});
