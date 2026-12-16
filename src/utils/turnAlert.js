/* "It's your turn": a two-note chime, a short vibration (phones that allow it; iPhones don't) and a flash on screen.
   Phones only play sound after the player has touched the page once, so the sound is unlocked on the first touch. */

let ctx = null;
function unlock() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!ctx) ctx = new Ctx();
    if (ctx.state === "suspended" && ctx.resume) ctx.resume();
    const buf = ctx.createBuffer(1, 1, 22050); // a silent sound, played inside the touch, opens the sound for later
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start(0);
  } catch (e) { /* no sound on this phone */ }
}
if (typeof document !== "undefined") {
  ["pointerdown", "touchend", "keydown"].forEach((ev) => document.addEventListener(ev, unlock, { passive: true }));
}

export function turnAlert() {
  if (typeof window === "undefined" || window.__salonMute) return;
  try { if (navigator.vibrate) navigator.vibrate([150, 80, 150]); } catch (e) { /* no vibration */ }
  try {
    if (!ctx) unlock();
    if (!ctx) return;
    if (ctx.state === "suspended" && ctx.resume) ctx.resume();
    [[0, 784], [0.22, 1047]].forEach(([t, f]) => { // a rising "ding-dong", different from the time-is-up beeps
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = f;
      osc.connect(gain);
      gain.connect(ctx.destination);
      const at = ctx.currentTime + t;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.4, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.45);
      osc.start(at);
      osc.stop(at + 0.5);
    });
  } catch (e) { /* no sound */ }
}

// What this phone has to do right now, or null when nothing is waiting on it. A new value means a new turn.
export function myTurn(room, myId) {
  const s = room.screen;
  if ((s === "whoami" || s === "alias") && room[s]) {
    const g = room[s];
    if (room.players[g.turnIdx]?.id !== myId || (g.phase !== "ready" && g.phase !== "playing")) return null;
    return { key: `${s}:${g.turnIdx}`, text: s === "whoami" ? "התור שלך לנחש!" : "התור שלך להסביר!" };
  }
  if (s === "shrink" && room.shrink) {
    const S = room.shrink;
    return S.psychId === myId && S.phase !== "select" ? { key: "shrink", text: "התור שלך לאבחן!" } : null;
  }
  if (s === "five" && room.five) {
    const F = room.five;
    return F.targetId === myId && F.phase === "write" ? { key: `five:${F.round}`, text: "החמישייה הזאת שלך!" } : null;
  }
  if (s === "imposter" && room.imposter) {
    const I = room.imposter;
    return I.phase === "guess" && I.imposterId === myId ? { key: `imp:${I.round}`, text: "נתפסת! נחשו את המילה" } : null;
  }
  return null;
}
