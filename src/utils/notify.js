/* Push notifications to the owner's phone (through ntfy.sh).
   To receive them: install the ntfy app and subscribe to the topic below.
   Anyone who knows the topic name could read these messages, so it is a long random name, and the messages
   carry no room code, secret words, answers or scores.

   One message per evening: when the first game actually starts (in a room, or in "one phone for everyone").
   Nothing is sent when someone joins, opens a room or opens the site, and nothing for practice on your own. */

export const NTFY_TOPIC = "salon-sivan-wposfg2s0v";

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
// The message is the body (Hebrew and emoji only there); no headers at all, so no preflight request.
// Three ways, one after the other, only if the one before failed:
//   1. a normal request, whose answer can be read (accepted / refused with a status);
//   2. the same request in "no-cors" mode: sent even if the browser will not let the page read the answer
//      (Safari reports "Load failed" when it does not accept the answer's permissions);
//   3. navigator.sendBeacon, the browser's own "send this and forget" channel.
// What happened is recorded for the settings box. If step 1 failed only on reading the answer, step 2 can
// deliver the message a second time; that is rarer than losing it.
const URL_ = () => `https://ntfy.sh/${NTFY_TOPIC}`;
function timed(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(Object.assign(new Error("אין תשובה תוך 10 שניות"), { name: "Timeout" })), ms);
    promise.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}
function send(text, kind) {
  try {
    if (!NTFY_TOPIC || typeof fetch === "undefined") { record(kind, "לא נשלח: הדפדפן לא תומך"); return Promise.resolve(false); }
    const why = (e) => (e?.message || "חסימה של הדפדפן או של הרשת");
    return timed(fetch(URL_(), { method: "POST", body: text }), 10000)
      .then((r) => { record(kind, r.ok ? `התקבל אצל ntfy (${r.status})` : `נדחה (${r.status})`); return r.ok; })
      .catch((e1) => timed(fetch(URL_(), { method: "POST", body: text, mode: "no-cors" }), 10000)
        .then(() => { record(kind, `ניסיון 1 נכשל (${why(e1)}); נשלח בדרך חלופית (no-cors), בלי אפשרות לקרוא את התשובה`); return true; })
        .catch((e2) => {
          let queued = false;
          try { queued = !!navigator.sendBeacon && navigator.sendBeacon(URL_(), new Blob([text], { type: "text/plain;charset=UTF-8" })); } catch (e3) { queued = false; }
          record(kind, queued
            ? `ניסיונות 1–2 נכשלו (${why(e2)}); נשלח דרך sendBeacon, הדפדפן קיבל אותו לשליחה`
            : `נכשל בכל שלוש הדרכים (${why(e2)}): המכשיר או הרשת לא מגיעים ל־ntfy`);
          return queued;
        }));
  } catch (e) { record(kind, "נכשל לפני השליחה"); return Promise.resolve(false); }
}

/* A test message from the settings box: shows right away whether this device can reach ntfy. */
export function notifyTest() {
  return send("🔔 בדיקת התראה מהסלון", "בדיקה");
}

const clock = () => {
  try { return new Date().toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; }
};

/* "A game is on": the game's name, who plays (names as typed), the mode, and the time.
   mode: "room" (TV with phones) or "solo" (one phone for everyone). names may be empty (the Psychologist on one phone has none). */
export function notifyGameStart({ game, names = [], mode, namesLabel = "שחקנים" }) {
  const list = names.map((n) => String(n || "").trim()).filter(Boolean);
  const who = list.length ? `${list.length} ${namesLabel}: ${list.join(", ")}` : "בלי שמות שחקנים";
  const how = mode === "solo" ? "טלפון אחד לכולם" : "טלוויזיה עם טלפונים";
  send(`🎲 מתקיים משחק בסלון: ${game}\n${who}\nמצב: ${how}\nשעה: ${clock()}`, `תחילת משחק (${game})`);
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
  const extra = String(note || "").trim().slice(0, 300);
  send(`משוב מערב בסלון: ${rating}${extra ? `\n${extra}` : ""}`, "משוב");
}
