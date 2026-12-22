// Supabase Edge Function "notify": the site's relay to ntfy.
//
// Why it exists: ntfy.sh refuses requests that come straight from a web browser (it answers 403 "blocked"
// to requests that carry a browser's Origin / user agent), so the site cannot send to ntfy by itself.
// The site sends a short structured message here, and this function sends it on to ntfy from the server.
//
// The ntfy topic lives only here, as the secret NTFY_TOPIC (Edge Functions > Secrets). It is not in the site's code.
//
// Abuse protection: only the three kinds of message the site sends are accepted, built here from checked
// fields (no free text except player names and the short feedback note), with length limits and a
// per-visitor and overall rate limit.

const GAMES = new Set(["מי אני?", "הפסיכולוג", "אליאס", "לקסיקון", "המתחזה", "בוגל", "החמישייה"]);
const RATINGS = new Set(["😍 מעולה", "🙂 טוב", "😐 ככה ככה", "🙁 לא משהו"]); // the four choices on the end-of-evening screen
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
};

// rate limits (per running instance): 6 a minute per visitor, 60 an hour overall
const perVisitor = new Map<string, number[]>();
let overall: number[] = [];
function allowed(ip: string): boolean {
  const now = Date.now();
  const mine = (perVisitor.get(ip) || []).filter((t) => now - t < 60_000);
  overall = overall.filter((t) => now - t < 3_600_000);
  if (mine.length >= 6 || overall.length >= 60) return false;
  mine.push(now);
  overall.push(now);
  perVisitor.set(ip, mine);
  if (perVisitor.size > 5000) perVisitor.clear();
  return true;
}

const clean = (s: unknown, max: number) => String(s ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const israelTime = () => new Date().toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jerusalem" });

function build(body: Record<string, unknown>): string | null {
  if (body.type === "test") return "🔔 בדיקת התראה מהסלון";
  if (body.type === "game_start") {
    const game = clean(body.game, 20);
    if (!GAMES.has(game)) return null;
    const mode = body.mode === "solo" ? "טלפון אחד לכולם" : body.mode === "room" ? "טלוויזיה עם טלפונים" : null;
    if (!mode) return null;
    const label = body.namesLabel === "קבוצות" ? "קבוצות" : "שחקנים";
    const names = (Array.isArray(body.names) ? body.names : []).slice(0, 12).map((n) => clean(n, 16)).filter(Boolean);
    const who = names.length ? `${names.length} ${label}: ${names.join(", ")}` : "בלי שמות שחקנים";
    return `🎲 מתקיים משחק בסלון: ${game}\n${who}\nמצב: ${mode}\nשעה: ${israelTime()}`;
  }
  if (body.type === "feedback") {
    const rating = clean(body.rating, 20);
    if (!RATINGS.has(rating)) return null;
    const note = clean(body.note, 300);
    return `משוב מערב בסלון: ${rating}${note ? `\n${note}` : ""}`;
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  const reply = (status: number, result: string) => new Response(JSON.stringify({ result }), { status, headers: { ...CORS, "Content-Type": "application/json" } });
  if (req.method !== "POST") return reply(405, "method");
  const topic = Deno.env.get("NTFY_TOPIC");
  if (!topic) return reply(500, "no-topic");
  const raw = await req.text();
  if (raw.length > 2000) return reply(413, "too-long");
  let body: Record<string, unknown>;
  try { body = JSON.parse(raw); } catch { return reply(400, "bad-json"); }
  const text = build(body || {});
  if (!text) return reply(400, "not-allowed");
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  if (!allowed(ip)) return reply(429, "rate-limit");
  try {
    // from the server: no browser Origin or user agent, which is what ntfy.sh accepts
    const r = await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, { method: "POST", body: text });
    return reply(r.ok ? 200 : 502, r.ok ? "sent" : `ntfy-${r.status}`);
  } catch {
    return reply(502, "ntfy-unreachable");
  }
});
