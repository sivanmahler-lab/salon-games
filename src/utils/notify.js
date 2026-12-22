/* Push notifications to the owner's phone (ntfy), through the site's relay on Supabase.
   ntfy.sh refuses requests that come straight from a web browser, so the site sends a short structured message
   to the Supabase Edge Function "notify" (code in supabase/functions/notify), which sends it on to ntfy from the
   server. The ntfy topic is kept there as a secret and is not in the site's code.

   One message per evening: when the first game actually starts (in a room, or in "one phone for everyone").
   Nothing is sent when someone joins, opens a room or opens the site, and nothing for practice on your own.
   No room code, secret words, answers or scores are sent. */

import { SUPABASE_URL } from "./roomSync";

const RELAY = `${SUPABASE_URL}/functions/v1/notify`;

/* A small record of the last attempts (time, what, result), kept on this device only, for the
   "בדיקת התראות" box in the display settings. It never holds the topic, names or the message text. */
const LOG_KEY = "salon-ntfy-log";
export function ntfyLog() {
  try { return JSON.parse(localStorage.getItem(LOG_KEY) || "[]"); } catch (e) { return []; }
}
function record(kind, result) {
  try {
    const t = new Date().toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    localStorage.setItem(LOG_KEY, JSON.stringify([{ t, kind, result }, ...ntfyLog()].slice(0, 6)));
    window.dispatchEvent(new Event("salon-ntfy-log"));
  } catch (e) { /* no storage */ }
}

// Never waits and never throws: a failed notification must not touch the game.
// What happened (sent by the relay to ntfy / refused and why / relay not reachable) is recorded for the settings box.
const REASONS = {
  sent: "נשלח: המתווך העביר ל־ntfy",
  "rate-limit": "נדחה: יותר מדי הודעות בזמן קצר",
  "not-allowed": "נדחה: סוג הודעה לא מוכר",
  "no-topic": "המתווך מותקן אבל חסר לו שם הערוץ (הסוד NTFY_TOPIC)",
  "ntfy-unreachable": "המתווך לא הצליח להגיע ל־ntfy",
};
function send(payload, kind) {
  try {
    if (typeof fetch === "undefined") { record(kind, "לא נשלח: הדפדפן לא תומך"); return Promise.resolve(false); }
    return timed(fetch(RELAY, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }), 10000)
      .then(async (r) => {
        let result = "";
        try { result = (await r.json()).result || ""; } catch (e) { /* not the relay's answer */ }
        if (r.status === 404) record(kind, "המתווך עוד לא הותקן ב־Supabase (404)");
        else record(kind, REASONS[result] || (result.startsWith("ntfy-") ? `ntfy דחה (${result.slice(5)})` : `תשובה ${r.status}${result ? ` (${result})` : ""}`));
        return r.ok;
      })
      .catch((e) => { record(kind, `נכשל: לא הגענו למתווך (${e?.message || "חסימה של הדפדפן או של הרשת"})`); return false; });
  } catch (e) { record(kind, "נכשל לפני השליחה"); return Promise.resolve(false); }
}
function timed(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("אין תשובה תוך 10 שניות")), ms);
    promise.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}

/* A test message from the settings box: shows right away whether this device can reach ntfy. */
export function notifyTest() {
  return send({ type: "test" }, "בדיקה");
}

/* "A game is on": the game's name, who plays (names as typed), and the mode. The relay adds the time.
   mode: "room" (TV with phones) or "solo" (one phone for everyone). names may be empty (the Psychologist on one phone has none). */
export function notifyGameStart({ game, names = [], mode, namesLabel = "שחקנים" }) {
  const list = names.map((n) => String(n || "").trim()).filter(Boolean).slice(0, 12);
  send({ type: "game_start", game, names: list, mode, namesLabel }, `תחילת משחק (${game})`);
}

/* One phone: once each time the site is opened (kept in this page's memory only, so nothing left in the
   browser from an earlier evening can block it; opening or reloading the site starts fresh). */
let soloSent = false;
try { sessionStorage.removeItem("salon-solo-alerted"); } catch (e) { /* the old flag, no longer used */ }
export function notifySoloStartOnce(info) {
  if (soloSent) { record(`תחילת משחק (${info.game})`, "לא נשלח: כבר נשלחה התראה מאז שהאתר נפתח"); return; }
  soloSent = true;
  notifyGameStart({ ...info, mode: "solo" });
}

/* Feedback from the end of an evening, sent to the same phone notifications. No room code, no player name. */
export function notifyFeedback(_roomCode, rating, note) {
  send({ type: "feedback", rating, note: String(note || "").trim().slice(0, 300) }, "משוב");
}
