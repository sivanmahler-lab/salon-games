/* Push notifications to the owner's phone (ntfy), through the site's relay on Supabase.
   ntfy.sh refuses requests that come straight from a web browser, so the site sends a short structured message
   to the Supabase Edge Function "notify" (code in supabase/functions/notify), which sends it on to ntfy from the
   server. The ntfy topic is kept there as a secret and is not in the site's code.

   A message each time a game actually starts, in every salon (the card games send theirs from cards/js/ui/started.js).
   The relay makes one summary a day of them (.github/workflows/daily-summary.yml) and drops the one of each evening (the games, how many times each, who played and how long it lasted).
   Nothing is sent when someone joins, opens a room or opens the site, and nothing for practice on your own.
   No room code, secret words, answers or scores are sent. */

import { SUPABASE_URL } from "./roomSync";
import { GAME_DEFS } from "../constants/theme";
import { GAME_NAMES } from "../data/gameNames";
import { trackStart } from "./stats";

const RELAY = `${SUPABASE_URL}/functions/v1/notify`;

try { localStorage.removeItem("salon-ntfy-log"); } catch (e) { /* left by the notifications test box, which was removed */ }

// Never waits and never throws: a failed notification must not touch the game. Resolves to the relay's status (0 = not reached).
function send(payload, options = {}) {
  try {
    if (typeof fetch === "undefined") return Promise.resolve(0);
    return timed(fetch(RELAY, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), ...options }), 10000)
      .then((r) => r.status)
      .catch(() => 0);
  } catch (e) { return Promise.resolve(0); }
}
function timed(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("אין תשובה תוך 10 שניות")), ms);
    promise.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}

/* "A game is on": the game's name, who plays (names as typed), and the mode. The relay adds the time.
   mode: "room" (TV with phones), "solo" (one phone for everyone) or "calm" (one screen, no names). names may be empty (the Psychologist on one phone has none). */
export function notifyGameStart({ game, names = [], mode, namesLabel = "שחקנים" }) {
  const list = names.map((n) => String(n || "").trim()).filter(Boolean).slice(0, 12);
  send({ type: "game_start", game, names: list, mode, namesLabel });
}

// A game of one shared screen without names (סלון רגוע and המחסן): when the first card is answered.
export function calmStarted(id) {
  trackStart(id, "calm", null);
  notifyGameStart({ game: GAME_NAMES[id], mode: "calm" });
}

// Practice alone (lexquiz, boggle1): once for every time it is opened, when it really begins.
let practiceTold = false;
export function practiceStarted(id) {
  if (practiceTold) return;
  practiceTold = true;
  trackStart(id, "solo", null);
  notifyGameStart({ game: GAME_NAMES[id], mode: "calm" }); // told as "one screen", without names
}

/* One phone: once for every game that is opened, however many rounds are played in it. */
try { sessionStorage.removeItem("salon-solo-alerted"); } catch (e) { /* the old flag, no longer used */ }
export function notifySoloStartOnce({ id, ...info }) {
  const first = !solo.counted;
  noteSolo(info);
  if (!first) return;
  trackStart(id, "solo", info.namesLabel === "קבוצות" ? null : (info.names || []).filter(Boolean).length);
  notifyGameStart({ ...info, mode: "solo" });
}

/* The summary at the end of an evening. games: [{ game, times }]. late: the room was left without being closed, and the
   summary is sent the next time the site is opened on that device.
   Sent so that it goes out even if the page closes right after (keepalive, and a plain-text request that needs no
   permission round-trip first). If the relay is busy (many phones sending feedback at once), it is tried again. */
export function notifyEvening({ games, names = [], mode, minutes, late = false, namesLabel = "שחקנים" }, tries = 3) {
  if (!games.length) return;
  const list = names.map((n) => String(n || "").trim()).filter(Boolean).slice(0, 30);
  const payload = { type: "evening_summary", games, names: list, mode, namesLabel, late, minutes: Math.max(1, Math.round(minutes || 0)) };
  send(payload, { headers: { "Content-Type": "text/plain" }, keepalive: true }).then((status) => {
    if (status === 429 && tries > 1) setTimeout(() => notifyEvening({ games, names, mode, minutes, late, namesLabel }, tries - 1), 65000);
  });
}
export function notifyRoomEvening(evening, endAt, late = false) {
  const games = GAME_DEFS.filter((g) => evening.games?.[g.id]).map((g) => ({ game: g.title, times: evening.games[g.id] }));
  notifyEvening({ games, names: evening.names, mode: "room", minutes: (endAt - evening.start) / 60000, late });
}

/* One phone: there is no "close the room" button, so the evening ends when the group goes back to the site's first page
   and does not start another game for two minutes, or when the site is closed. Once each time the site is opened. */
let solo = { games: {}, players: [], teams: [], start: 0, end: 0, counted: false, sent: false, timer: null };
export const SUMMARY_WAIT = 2 * 60 * 1000;
export function soloGameOpened() { practiceTold = false; clearTimeout(solo.timer); solo.counted = false; solo.end = 0; }
function noteSolo({ game, names = [], namesLabel }) {
  if (!solo.start) {
    solo.start = Date.now();
    window.addEventListener("pagehide", sendSolo);
  }
  if (!solo.counted) solo.games[game] = (solo.games[game] || 0) + 1;
  solo.counted = true;
  const list = namesLabel === "קבוצות" ? solo.teams : solo.players;
  names.forEach((n) => { if (n && !list.includes(n)) list.push(n); });
}
function sendSolo() {
  clearTimeout(solo.timer);
  if (!solo.start || solo.sent) return;
  solo.sent = true;
  const teams = !solo.players.length && solo.teams.length > 0;
  notifyEvening({
    games: Object.entries(solo.games).map(([game, times]) => ({ game, times })),
    names: teams ? solo.teams : solo.players,
    namesLabel: teams ? "קבוצות" : "שחקנים",
    mode: "solo",
    minutes: ((solo.end || Date.now()) - solo.start) / 60000,
  });
}
export function soloLeft() {
  if (!solo.start || solo.sent) return;
  solo.end = Date.now();
  clearTimeout(solo.timer);
  solo.timer = setTimeout(sendSolo, SUMMARY_WAIT);
}

/* Feedback from the end of an evening, sent to the same phone notifications. No room code, no player name. */
export function notifyFeedback(_roomCode, rating, note) {
  send({ type: "feedback", rating, note: String(note || "").trim().slice(0, 300) });
}

/* "הערות ובקשות" on the home page: free words from anyone, to the same phone notifications. Resolves to true when they were
   taken. A relay that knows the "note" message gets them whole. The one that is installed today does not: there they go the
   way of the feedback at the end of an evening, which has to come with a rating, in parts of its length. */
export const NOTE_MAX = 900;
const PART = 240;
const taken = (status) => status >= 200 && status < 300;
let relayKnowsNotes = true;
let sentParts = { text: "", n: 0 }; // when the sending stopped in the middle, trying again goes on from there
export async function sendNote(words) {
  const text = String(words || "").trim().slice(0, NOTE_MAX);
  if (!text) return false;
  if (relayKnowsNotes) {
    const status = await send({ type: "note", note: text });
    if (taken(status)) return true;
    if (status !== 400) return false;
    relayKnowsNotes = false;
  }
  const flat = text.replace(/\s+/g, " ");
  const parts = [];
  for (let rest = flat; rest;) {
    const cut = rest.length <= PART ? rest.length : rest.lastIndexOf(" ", PART) > PART / 2 ? rest.lastIndexOf(" ", PART) : PART;
    parts.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (sentParts.text !== flat) sentParts = { text: flat, n: 0 };
  for (let k = sentParts.n; k < parts.length; k++) {
    const head = `הערה מדף הבית, בלי דירוג${parts.length > 1 ? ` (${k + 1} מתוך ${parts.length})` : ""}: `;
    if (!taken(await send({ type: "feedback", rating: "🙂 טוב", note: head + parts[k] }))) return false;
    sentParts.n = k + 1;
  }
  sentParts = { text: "", n: 0 };
  return true;
}
