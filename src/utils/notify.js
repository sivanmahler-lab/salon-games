/* Push notifications to the owner's phone (through ntfy.sh).
   To receive them: install the ntfy app and subscribe to the topic below.
   Anyone who knows the topic name could read these messages, so it is a long random name, and the messages
   carry no room code, secret words, answers or scores.

   One message per evening: when the first game actually starts (in a room, or in "one phone for everyone").
   Nothing is sent when someone joins, opens a room or opens the site, and nothing for practice on your own. */

export const NTFY_TOPIC = "salon-sivan-wposfg2s0v";

// Never waits and never throws: a failed notification must not touch the game.
function send(text) {
  try {
    if (!NTFY_TOPIC || typeof fetch === "undefined") return;
    // Plain text body and no custom headers, so the browser sends it without a preflight request.
    fetch(`https://ntfy.sh/${NTFY_TOPIC}`, { method: "POST", body: text }).catch(() => {});
  } catch (e) { /* ignore */ }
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
  send(`🎲 מתקיים משחק בסלון: ${game}\n${who}\nמצב: ${how}\nשעה: ${clock()}`);
}

/* One phone: once per visit (a refresh of the page does not send it again). */
const SOLO_KEY = "salon-solo-alerted";
export function notifySoloStartOnce(info) {
  try {
    if (sessionStorage.getItem(SOLO_KEY)) return;
    sessionStorage.setItem(SOLO_KEY, "1");
  } catch (e) { /* no storage: still send once for this page */ if (notifySoloStartOnce.sent) return; notifySoloStartOnce.sent = true; }
  notifyGameStart({ ...info, mode: "solo" });
}

/* Feedback from the end of an evening, sent to the same phone notifications. It carries no player name. */
export function notifyFeedback(roomCode, rating, note) {
  const extra = String(note || "").trim().slice(0, 300);
  send(`משוב מחדר ${roomCode}: ${rating}${extra ? `\n${extra}` : ""}`);
}
