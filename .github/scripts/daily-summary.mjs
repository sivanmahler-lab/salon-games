import { GAME_NAMES } from "../../src/data/gameNames.js";
/* The summary of the day that has just ended in Israel: how many games were played, and which. It reads the usage counts
   (no names there) and hands the numbers to the notification relay. SEND=no only shows them. */

const BASE = "https://sshfawsafagentkefere.supabase.co";
const KEY = "sb_publishable_alsSqoA6sGOTUzG7HRCwqA_9MVgNxpK"; // public, the one the site uses in the browser
const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit" });
const hour = (t) => Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", hour: "2-digit", hourCycle: "h23" }).format(t));

// Midnight in Israel is 21:00 UTC in summer and 22:00 in winter. Both are scheduled, and the wrong one stops here.
const now = Date.now();
const cron = process.env.CRON || "";
if (cron) {
  const start = new Date(now); start.setUTCHours(Number(cron.split(" ")[1]), 5, 0, 0);
  if (start.getTime() > now) start.setUTCDate(start.getUTCDate() - 1); // it was delayed past midnight UTC
  if (hour(start) !== 0) { console.log(`Not midnight in Israel (${hour(start)}:05). The other schedule does it.`); process.exit(0); }
}
const today = day.format(now);
const date = day.format(Date.parse(`${today}T00:00:00Z`) - 12 * 36e5); // the day before, whatever the clock does
const rows = [];
for (let from = 0; ; from += 1000) {
  const since = new Date(Date.parse(`${date}T00:00:00Z`) - 6 * 36e5).toISOString();
  const r = await fetch(`${BASE}/rest/v1/game_starts?select=game,created_at&created_at=gte.${since}&order=id&limit=1000&offset=${from}`, { headers: { apikey: KEY } });
  if (!r.ok) throw new Error(`The counts could not be read: ${r.status} ${(await r.text()).slice(0, 200)}`);
  const part = await r.json();
  rows.push(...part);
  if (part.length < 1000) break;
}
const times = {};
for (const r of rows) if (day.format(new Date(r.created_at)) === date && GAME_NAMES[r.game]) times[GAME_NAMES[r.game]] = (times[GAME_NAMES[r.game]] || 0) + 1;
const games = Object.entries(times).sort((a, b) => b[1] - a[1]).map(([game, n]) => ({ game, times: n }));
const [, m, d] = date.split("-").map(Number);
const body = { type: "daily", date: `${d}.${m}`, games };
console.log(JSON.stringify(body, null, 1));
if (process.env.SEND !== "no") {
  const r = await fetch(`${BASE}/functions/v1/notify`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const said = await r.text();
  console.log(r.status, said);
  if (!r.ok) throw new Error(r.status === 400 ? "The relay does not know the daily summary yet: update the function notify in Supabase." : "The summary was not sent.");
}
