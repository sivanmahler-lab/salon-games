import { useEffect } from "react";
import { COLORS } from "../constants/theme";
import { lsGet, lsSet } from "./soloHelpers";

/* Extras: look (dark / light / large text), sounds and vibration, the all-evenings scoreboard, and the share image. */

/* ---------------- look ---------------- */
export function loadPrefs() {
  try { return { light: lsGet("salon-light") === "1", large: lsGet("salon-large") === "1", sound: lsGet("salon-sound") !== "0" }; } catch (e) { return { light: false, large: false, sound: true }; }
}
export function savePref(key, on) { lsSet(`salon-${key}`, on ? "1" : "0"); }
/* The light mode: the rooms are drawn by day instead of in the evening. The colours of the texts and buttons stay the same. */
let light = false;
export const isLight = () => light;
export function applyLook(on) {
  light = on;
  document.body.style.background = COLORS.bg;
}
let soundOn = loadPrefs().sound;
export function setSoundOn(on) { soundOn = on; window.__salonMute = !on; }
window.__salonMute = !soundOn;

/* ---------------- sound and vibration ---------------- */
export function buzz(pattern = 60) { try { if (soundOn && navigator.vibrate) navigator.vibrate(pattern); } catch (e) { /* no vibration */ } }
export function cheer() {
  buzz([80, 60, 80, 60, 160]);
  if (!soundOn) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    if (ctx.resume) ctx.resume();
    [523, 659, 784, 1047].forEach((f, i) => {
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.type = "triangle"; osc.frequency.value = f; osc.connect(gain); gain.connect(ctx.destination);
      const at = ctx.currentTime + i * 0.14;
      gain.gain.setValueAtTime(0.0001, at); gain.gain.exponentialRampToValueAtTime(0.22, at + 0.02); gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
      osc.start(at); osc.stop(at + 0.32);
    });
    setTimeout(() => { try { ctx.close(); } catch (e) { /* closed */ } }, 1500);
  } catch (e) { /* no sound */ }
}

/* ---------------- scoreboard of all evenings (kept on the host device) ---------------- */
const BOARD_KEY = "salon-board";
const NIGHT_KEY = "salon-night";
const readJson = (k, fallback) => { try { return JSON.parse(lsGet(k)) || fallback; } catch (e) { return fallback; } };
export const loadBoard = () => readJson(BOARD_KEY, {});

// Adds only what this room earned since the last save, so opening the podium twice never counts twice.
export function saveNight(roomCode, players) {
  if (!players.some((p) => p.score > 0)) return;
  const last = readJson(NIGHT_KEY, {});
  const base = last.roomCode === roomCode ? last.pts || {} : {};
  const board = loadBoard();
  const pts = {};
  players.forEach((p) => {
    const cur = p.score || 0;
    const before = base[p.name] || 0;
    const add = cur >= before ? cur - before : cur;
    pts[p.name] = cur;
    const row = board[p.name] || { points: 0, nights: 0 };
    row.points += add;
    if (last.roomCode !== roomCode || !(p.name in base)) row.nights += 1;
    board[p.name] = row;
  });
  lsSet(BOARD_KEY, JSON.stringify(board));
  lsSet(NIGHT_KEY, JSON.stringify({ roomCode, pts }));
}
export function clearBoard() { lsSet(BOARD_KEY, "{}"); lsSet(NIGHT_KEY, "{}"); }

/* ---------------- share image ---------------- */
export async function shareScores(players) {
  const rows = [...players].sort((a, b) => b.score - a.score).slice(0, 10);
  const W = 1080, H = 360 + rows.length * 110 + 120;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d");
  const KARANTINA = "700 104px Karantina, Heebo, sans-serif";
  try { await Promise.all([document.fonts.load(KARANTINA, "סלון"), document.fonts.load("800 44px Heebo", "סלון")]); } catch (e) { /* drawn in the phone's own letters */ }
  g.fillStyle = "#F5E6C9"; g.fillRect(0, 0, W, H);
  ["#C65A3E", "#E6AC45", "#A9BF9A"].forEach((col, k) => { for (let x = k * 40; x < W; x += 120) { g.fillStyle = col; g.beginPath(); g.arc(x + 20, 0, 20, 0, Math.PI); g.fill(); } });
  g.direction = "rtl"; g.textAlign = "center";
  g.fillStyle = "#3B2318"; g.font = "700 150px Karantina, Heebo, sans-serif"; g.fillText("הערב בסלון", W / 2, 165);
  g.font = "700 40px Heebo, sans-serif"; g.fillText(new Date().toLocaleDateString("he-IL"), W / 2, 232);
  rows.forEach((p, i) => {
    const y = 290 + i * 110;
    g.fillStyle = i === 0 ? "#E6AC45" : "#FFFAEE"; g.fillRect(60, y, W - 120, 92);
    g.fillStyle = "#3B2318";
    g.textAlign = "right"; g.font = "800 46px Heebo, sans-serif"; g.fillText(`${i + 1}.  ${p.name}`, W - 90, y + 62);
    g.textAlign = "left"; g.font = "700 76px Karantina, Heebo, sans-serif"; g.fillText(String(p.score), 90, y + 70);
  });
  const blob = await new Promise((r) => c.toBlob(r, "image/png"));
  const file = new File([blob], "salon-scores.png", { type: "image/png" });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "הערב בסלון" }); return; }
  } catch (e) { return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "salon-scores.png"; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/* ---------------- the host's evening, saved so a refresh or a closed tab does not lose it ---------------- */
const HOST_KEY = "salon-host";
const HOST_MAX_AGE = 12 * 60 * 60 * 1000;
export function saveHost(roomCode, room, kind) {
  try { lsSet(HOST_KEY, JSON.stringify({ roomCode, room, kind, at: Date.now() })); } catch (e) { /* storage full or blocked */ }
}
export function loadHost() {
  try {
    const d = JSON.parse(lsGet(HOST_KEY));
    if (!d || !d.roomCode || !d.room || Date.now() - d.at > HOST_MAX_AGE) return null;
    if (!d.room.players || d.room.players.length === 0) return null;
    return d;
  } catch (e) { return null; }
}
// The summary of the saved evening was sent: remember it, and leave everything else (also its age) as it was.
export function markSavedHost(room) {
  try { lsSet(HOST_KEY, JSON.stringify({ ...JSON.parse(lsGet(HOST_KEY)), room })); } catch (e) { /* storage blocked */ }
}
/* An evening this device hosted and that was never closed (the TV was turned off, the tab was closed).
   Returns it once it is too old to go back to, so its summary can still be sent, and forgets it. */
export function takeAbandonedHost() {
  try {
    const d = JSON.parse(lsGet(HOST_KEY));
    if (!d || !d.room || Date.now() - d.at <= HOST_MAX_AGE) return null;
    clearHost();
    return d;
  } catch (e) { return null; }
}
export function clearHost() { try { lsSet(HOST_KEY, ""); } catch (e) { /* storage blocked */ } }

/* ---------------- scroll ---------------- */
// A new screen always opens from its top: the page scroll is reset whenever `key` changes.
export function useScrollTop(key) {
  useEffect(() => {
    try { window.scrollTo(0, 0); } catch (e) { /* no window */ }
  }, [key]);
}
