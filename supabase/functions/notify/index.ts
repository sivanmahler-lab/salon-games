// Supabase Edge Function "notify": the site's relay to the owner's phone, through a Telegram bot, with ntfy as a backup.
//
// Why it exists: ntfy.sh refuses requests that come straight from a web browser (it answers 403 "blocked"
// to requests that carry a browser's Origin / user agent), so the site cannot send to ntfy by itself.
// The site sends a short structured message here, and this function sends it on to ntfy from the server.
//
// The ntfy topic lives only here, as the secret NTFY_TOPIC (Edge Functions > Secrets). It is not in the site's code.
//
// Abuse protection: only the few kinds of message the site sends are accepted, built here from checked
// fields (no free text except player names and the short feedback note), with length limits and a
// per-visitor and overall rate limit.
//
// If a message is refused or the service cannot be reached, it is tried again: twice within a few seconds, and then three more
// times in the background, for about two minutes. Every refusal is written to the function's Logs with the service's own reason.
//
// Why Telegram comes first: ntfy.sh counts its free daily messages by the sender's address, and this function shares its
// address with other people's Supabase projects, so the day's quota can be used up before the site sends anything
// (42908). A free ntfy account does not change that. A Telegram bot is counted by itself.
//
// Secrets TELEGRAM_TOKEN (the bot's token, from BotFather) and TELEGRAM_CHAT (the number of the owner's chat with the bot).
// With both, messages go through the bot, and ntfy is only the backup. Without them everything goes through ntfy, as before.
// With only TELEGRAM_TOKEN, the test message writes the numbers of the chats that wrote to the bot to the function's Logs.
//
// Optional secret NTFY_TOKEN: an access token of an ntfy account. When it exists, messages are sent as that account.

const GAMES = new Set(["מי אני?", "הפסיכולוג", "רמזים", "לקסיקון", "המתחזה", "קוביות", "החמישייה"]);
// A page that was opened before two games were renamed still sends the old names: they are accepted, and the new name is sent.
const RENAMED: Record<string, string> = { "אליאס": "רמזים", "בוגל": "קוביות" };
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
const gameName = (s: unknown) => { const n = clean(s, 20); return RENAMED[n] ?? n; };
const israelTime = () => new Date().toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jerusalem" });

const howMany = (n: number, label: string) => (n === 1 ? (label === "קבוצות" ? "קבוצה אחת" : "שחקן אחד") : `${n} ${label}`);

function duration(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  const hours = h === 0 ? "" : h === 1 ? "שעה" : h === 2 ? "שעתיים" : `${h} שעות`;
  const mins = m === 0 ? "" : m === 1 ? "דקה" : `${m} דקות`;
  return hours && mins ? `${hours} ו־${mins}` : hours || mins;
}

function build(body: Record<string, unknown>): string | null {
  if (body.type === "test") return "🔔 בדיקת התראה מהסלון";
  if (body.type === "game_start") {
    const game = gameName(body.game);
    if (!GAMES.has(game)) return null;
    const mode = body.mode === "solo" ? "טלפון אחד לכולם" : body.mode === "room" ? "טלוויזיה עם טלפונים" : null;
    if (!mode) return null;
    const label = body.namesLabel === "קבוצות" ? "קבוצות" : "שחקנים";
    const names = (Array.isArray(body.names) ? body.names : []).slice(0, 12).map((n) => clean(n, 16)).filter(Boolean);
    const who = names.length ? `${howMany(names.length, label)}: ${names.join(", ")}` : "בלי שמות שחקנים";
    return `🎲 מתקיים משחק בסלון: ${game}\n${who}\nמצב: ${mode}\nשעה: ${israelTime()}`;
  }
  if (body.type === "evening_summary") {
    const times = new Map<string, number>();
    for (const g of (Array.isArray(body.games) ? body.games : []).slice(0, 7)) {
      const game = gameName(g?.game);
      const n = Number(g?.times);
      if (!GAMES.has(game) || !Number.isInteger(n) || n < 1 || n > 99) return null;
      times.set(game, n);
    }
    if (!times.size) return null;
    const mode = body.mode === "solo" ? "טלפון אחד לכולם" : body.mode === "room" ? "טלוויזיה עם טלפונים" : null;
    if (!mode) return null;
    const label = body.namesLabel === "קבוצות" ? "קבוצות" : "שחקנים";
    const names = (Array.isArray(body.names) ? body.names : []).slice(0, 30).map((n) => clean(n, 16)).filter(Boolean);
    const who = names.length ? `${howMany(names.length, label)}: ${names.join(", ")}` : "בלי שמות שחקנים";
    const list = [...times].map(([game, n]) => `• ${game}: ${n === 1 ? "פעם אחת" : n === 2 ? "פעמיים" : `${n} פעמים`}`).join("\n");
    const minutes = Number(body.minutes);
    const length = Number.isInteger(minutes) && minutes >= 1 && minutes <= 1440 ? `\nמשך הערב: ${duration(minutes)}` : "";
    const end = body.late === true ? "\nהחדר נעזב בלי סגירה, ולכן הסיכום נשלח באיחור" : `\nשעה: ${israelTime()}`;
    return `🌙 סיכום ערב בסלון\n${list}\n${who}\nמצב: ${mode}${length}${end}`;
  }
  if (body.type === "feedback") {
    const rating = clean(body.rating, 20);
    if (!RATINGS.has(rating)) return null;
    const note = clean(body.note, 300);
    return `משוב מערב בסלון: ${rating}${note ? `\n${note}` : ""}`;
  }
  return null;
}

type Try = { ok: boolean; again: boolean; why: string };
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

const secret = (name: string) => Deno.env.get(name)?.trim() || "";

// One attempt through the bot. The token is part of the address, so an address is never written to the logs.
async function viaTelegram(text: string): Promise<Try> {
  try {
    const r = await fetch(`https://api.telegram.org/bot${secret("TELEGRAM_TOKEN")}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: secret("TELEGRAM_CHAT"), text }),
      signal: AbortSignal.timeout(5000),
    });
    if (r.ok) { await r.body?.cancel(); return { ok: true, again: false, why: "telegram" }; }
    const said = await r.json().catch(() => null);
    return { ok: false, again: r.status === 429 || r.status >= 500, why: `telegram-${r.status}${said?.description ? ` (${clean(said.description, 120)})` : ""}` };
  } catch (e) {
    return { ok: false, again: true, why: `telegram-unreachable (${(e as Error)?.name || "error"})` };
  }
}

// Setting up: who wrote to the bot. Only to the Logs, which only the project's owner sees; never in the answer.
async function logChats(): Promise<string> {
  try {
    const r = await fetch(`https://api.telegram.org/bot${secret("TELEGRAM_TOKEN")}/getUpdates`, { signal: AbortSignal.timeout(5000) });
    const said = await r.json().catch(() => null);
    if (!r.ok) return `telegram-${r.status} (${clean(said?.description, 120)})`;
    const chats = new Map<number, string>();
    for (const u of said?.result || []) if (u.message?.chat?.type === "private") chats.set(u.message.chat.id, clean(u.message.chat.first_name, 40));
    if (!chats.size) return "no-message-to-the-bot-yet";
    for (const [id, name] of chats) console.log(`TELEGRAM_CHAT for ${name}: ${id}`);
    return "chat-number-is-in-the-logs";
  } catch (e) {
    return `telegram-unreachable (${(e as Error)?.name || "error"})`;
  }
}

async function once(topic: string, text: string): Promise<Try> {
  if (!secret("TELEGRAM_TOKEN") || !secret("TELEGRAM_CHAT")) return viaNtfy(topic, text);
  const t = await viaTelegram(text);
  if (t.ok || !topic) return t;
  console.error(`notify: ${t.why}, trying ntfy`);
  const n = await viaNtfy(topic, text);
  return n.ok ? { ok: true, again: false, why: `ntfy, because ${t.why}` } : { ok: false, again: t.again || n.again, why: `${t.why}; ${n.why}` };
}

// One attempt through ntfy. From the server: no browser Origin or user agent, which is what ntfy.sh accepts.
async function viaNtfy(topic: string, text: string): Promise<Try> {
  const token = Deno.env.get("NTFY_TOKEN");
  try {
    const r = await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, {
      method: "POST",
      body: text,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      signal: AbortSignal.timeout(5000),
    });
    if (r.ok) { await r.body?.cancel(); return { ok: true, again: false, why: "ntfy" }; }
    // ntfy explains a refusal with its own number and a sentence, such as 42908 for the daily limit
    const said = await r.json().catch(() => null);
    const why = `ntfy-${r.status}${said?.code ? ` (${said.code}: ${clean(said.error, 120)})` : ""}`;
    return { ok: false, again: r.status === 429 || r.status >= 500, why };
  } catch (e) {
    return { ok: false, again: true, why: `ntfy-unreachable (${(e as Error)?.name || "error"})` };
  }
}

// Tries again after each of the waits (in seconds) until it is sent, or until there is no point in trying.
async function attempts(topic: string, text: string, waits: number[], first: number): Promise<Try> {
  let t: Try = { ok: false, again: true, why: "" };
  for (let k = 0; k < waits.length && t.again; k++) {
    if (waits[k]) await wait(waits[k] * 1000);
    t = await once(topic, text);
    if (t.ok) console.log(`notify: sent on attempt ${first + k} (${t.why})`);
    else console.error(`notify: attempt ${first + k} refused: ${t.why}`);
  }
  return t;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  const reply = (status: number, result: string, why?: string) => new Response(JSON.stringify(why ? { result, why } : { result }), { status, headers: { ...CORS, "Content-Type": "application/json" } });
  if (req.method !== "POST") return reply(405, "method");
  const topic = secret("NTFY_TOPIC");
  if (!topic && !(secret("TELEGRAM_TOKEN") && secret("TELEGRAM_CHAT"))) return reply(500, "no-topic");
  const raw = await req.text();
  if (raw.length > 2000) return reply(413, "too-long");
  let body: Record<string, unknown>;
  try { body = JSON.parse(raw); } catch { return reply(400, "bad-json"); }
  const text = build(body || {});
  if (!text) return reply(400, "not-allowed");
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  if (!allowed(ip)) return reply(429, "rate-limit");

  if (body.type === "test" && secret("TELEGRAM_TOKEN") && !secret("TELEGRAM_CHAT")) return reply(200, "almost", await logChats());

  const t = await attempts(topic, text, [0, 1, 2], 1);
  if (t.ok) return reply(200, "sent", t.why);
  if (!t.again) return reply(502, "refused", t.why);
  // The site gets its answer now, and the function goes on trying after it.
  const later = attempts(topic, text, [15, 40, 60], 4);
  const runtime = (globalThis as unknown as { EdgeRuntime?: { waitUntil(p: Promise<unknown>): void } }).EdgeRuntime;
  if (runtime) runtime.waitUntil(later);
  return reply(202, "trying-again", t.why);
});
