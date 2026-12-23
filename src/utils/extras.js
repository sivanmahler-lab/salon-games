import { useEffect, useLayoutEffect } from "react";
import { COLORS } from "../constants/theme";
import { lsGet, lsSet } from "./soloHelpers";

/* Extras: look (dark / light / large text), sounds and vibration, the all-evenings scoreboard, and the share image. */

/* ---------------- look ---------------- */
const DARK = { ...COLORS };
const LIGHT = { bg: "#F6EEDF", bg2: "#EDE2CF", surface: "#FFFBF3", surfaceAlt: "#EFE4D2", border: "#D9CBB4", emerald: "#2F7A5F", amber: "#8F4E0A", purple: "#7A4FA8", coral: "#B8473F", sky: "#2F6694", lime: "#55772A", butter: "#86650F", text: "#1F1613", muted: "#5A4A40", ink: "#FFFFFF" };

export function loadPrefs() {
  try { return { light: lsGet("salon-light") === "1", large: lsGet("salon-large") === "1", sound: lsGet("salon-sound") !== "0" }; } catch (e) { return { light: false, large: false, sound: true }; }
}
export function savePref(key, on) { lsSet(`salon-${key}`, on ? "1" : "0"); }
/* The home page and the lobby are drawn in the "רטרו חם" look: everything on them, dialogs included, uses these colours,
   in the evening and in the light mode alike (the drawings themselves change between the two). */
const WARM = { bg: "#F5E6C9", bg2: "#EFDDBB", surface: "#FFFAEE", surfaceAlt: "#F0DFBE", border: "#C9B38B", emerald: "#1F6B52", amber: "#A8452F", purple: "#1F4F55", coral: "#A5322A", sky: "#1F4F55", lime: "#4E6B2C", butter: "#7F5A12", text: "#3B2318", muted: "#6A4C3A", ink: "#FFFAEE" };
let light = false;
let warm = false;
export const isWarm = () => warm;
const setColors = () => Object.assign(COLORS, warm ? WARM : light ? LIGHT : DARK);
const paintPage = () => {
  const bright = warm || light;
  document.body.style.background = COLORS.bg;
  // Tell the browser which look the page draws itself, so a phone's automatic "dark mode for websites"
  // does not repaint it on top (that turned light-mode texts grey on black and titles black on dark green).
  document.documentElement.style.colorScheme = bright ? "only light" : "only dark";
  document.querySelector('meta[name="color-scheme"]')?.setAttribute("content", bright ? "only light" : "only dark");
};
export function applyLook(on) {
  light = on;
  setColors();
  paintPage();
}
/* Called at the top of a screen: true for the screens of the "רטרו חם" look, false for the rest. The colours change
   before the screen is drawn, so there is no flash of the other look. */
export function useWarm(on) {
  if (warm !== on) { warm = on; setColors(); }
  useLayoutEffect(paintPage, [on]);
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
  g.fillStyle = "#1F1613"; g.fillRect(0, 0, W, H);
  const grad = g.createLinearGradient(0, 0, W, 0); grad.addColorStop(0, "#F2A93B"); grad.addColorStop(1, "#F2A0A0");
  g.fillStyle = grad; g.fillRect(0, 0, W, 16);
  g.direction = "rtl"; g.textAlign = "center";
  g.fillStyle = "#F6EEDF"; g.font = "700 84px Fredoka, Rubik, Heebo, sans-serif"; g.fillText("משחקי סלון", W / 2, 150);
  g.fillStyle = "#CDBFA8"; g.font = "500 40px Heebo, sans-serif"; g.fillText(`הניקוד של הערב · ${new Date().toLocaleDateString("he-IL")}`, W / 2, 225);
  rows.forEach((p, i) => {
    const y = 300 + i * 110;
    g.fillStyle = i === 0 ? "#F2A93B33" : "#2C201B"; g.fillRect(60, y, W - 120, 90);
    g.textAlign = "right"; g.fillStyle = "#F6EEDF"; g.font = "800 44px Heebo, sans-serif";
    g.fillText(`${["🥇", "🥈", "🥉"][i] || i + 1 + "."}  ${p.name}`, W - 90, y + 62);
    g.textAlign = "left"; g.fillStyle = "#F2A93B"; g.font = "700 48px Fredoka, Rubik, sans-serif"; g.fillText(String(p.score), 90, y + 62);
  });
  const blob = await new Promise((r) => c.toBlob(r, "image/png"));
  const file = new File([blob], "salon-scores.png", { type: "image/png" });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "משחקי סלון" }); return; }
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
