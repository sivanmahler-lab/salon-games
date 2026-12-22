import React, { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { COLORS, GAME_DEFS } from "../../constants/theme";
import { Avatar } from "./UIComponents";

/* ============================================================================
   A small identity for every game: its accent colour, its icon, and a motif that
   does not depend on colour (a sign in the corner of the tile and a pattern in the
   background), so a game is recognised even by someone who does not tell colours apart.
   Pure CSS: no pictures, nothing extra to download.
============================================================================ */

// The one-phone and practice screens use their own names for the same games.
const ALIAS_IDS = { who: "whoami", psy: "shrink", lexquiz: "lexicon", boggle1: "boggle" };
const gameId = (id) => ALIAS_IDS[id] || id;

const LOOK = {
  whoami: { sign: "?", pattern: "dots" }, // a question mark: who am I?
  shrink: { sign: "✎", pattern: "waves" }, // the therapist's notepad
  alias: { sign: "»", pattern: "stripes" }, // speed: explaining against the clock
  lexicon: { sign: "א·A", pattern: "lines" }, // a foreign word and its Hebrew meaning, ruled like a dictionary
  imposter: { sign: "◐", pattern: "zigzag" }, // half a face: one of us is hiding
  boggle: { sign: "▦", pattern: "grid" }, // the letter board
  five: { sign: "5", pattern: "plus" }, // five answers
};

export function gameDef(id) {
  return GAME_DEFS.find((g) => g.id === gameId(id)) || null;
}
/* The one identity colour of a game, everywhere (lobby card, title, host and player screens).
   It follows the light/dark look: the light version is a deeper shade of the same colour. */
export function gameColor(id) {
  return gameDef(id)?.color || COLORS.amber;
}
export function gameLook(id) {
  const g = gameDef(id);
  if (!g) return null;
  return { ...LOOK[g.id], id: g.id, title: g.title, color: g.color, icon: g.icon };
}

// The background motif of a game, drawn with CSS gradients in its accent colour.
export function gamePattern(id, strength = 0.16) {
  const L = gameLook(id);
  if (!L) return undefined;
  const a = Math.round(strength * 255).toString(16).padStart(2, "0");
  const c = `${L.color}${a}`;
  switch (L.pattern) {
    case "dots": return `radial-gradient(${c} 1.6px, transparent 1.8px) 0 0 / 12px 12px`;
    case "waves": return `repeating-radial-gradient(circle at 0 100%, transparent 0 8px, ${c} 8px 9.5px)`;
    case "stripes": return `repeating-linear-gradient(-45deg, ${c} 0 3px, transparent 3px 11px)`;
    case "lines": return `repeating-linear-gradient(0deg, ${c} 0 1.5px, transparent 1.5px 10px)`;
    case "zigzag": return `linear-gradient(135deg, ${c} 25%, transparent 25%) -6px 0 / 12px 12px, linear-gradient(225deg, ${c} 25%, transparent 25%) -6px 0 / 12px 12px`;
    case "grid": return `linear-gradient(${c} 1.5px, transparent 1.5px) 0 0 / 11px 11px, linear-gradient(90deg, ${c} 1.5px, transparent 1.5px) 0 0 / 11px 11px`;
    case "plus": return `radial-gradient(circle, ${c} 2.2px, transparent 2.4px) 0 0 / 14px 14px, radial-gradient(circle, ${c} 2.2px, transparent 2.4px) 7px 7px / 14px 14px`;
    default: return undefined;
  }
}

/* The game's tile: icon on its colour, with the game's sign in the corner. Replaces the plain icon square. */
export function GameTile({ id, size = 48 }) {
  const L = gameLook(id);
  if (!L) return null;
  const Icon = L.icon;
  return (
    // sizes in rem, so the tile grows with the TV screen and with "large text" like everything around it
    <div aria-hidden="true" className="relative flex shrink-0 items-center justify-center rounded-xl" style={{ width: `${size / 16}rem`, height: `${size / 16}rem`, background: L.color, overflow: "hidden" }}>
      <Icon style={{ width: "46%", height: "46%" }} color={COLORS.ink} strokeWidth={2.2} />
      <span
        className="absolute flex items-center justify-center rounded-full font-black leading-none"
        style={{ bottom: -2, left: -2, minWidth: `${(size * 0.46) / 16}rem`, height: `${(size * 0.46) / 16}rem`, padding: "0 0.2rem", fontSize: `${(size * (L.sign.length > 1 ? 0.2 : 0.28)) / 16}rem`, background: COLORS.ink, color: L.color, border: `2px solid ${L.color}`, fontFamily: "Fredoka, Rubik, sans-serif" }}
      >
        {L.sign}
      </span>
    </div>
  );
}

/* A strip of the game's pattern, for the side of a card (the card stays readable: the pattern never sits behind text). */
export function GameEdge({ id, side = "right", width = 10 }) {
  return <div aria-hidden="true" className="pointer-events-none absolute inset-y-0" style={{ [side]: 0, width, background: gamePattern(id, 0.55), opacity: 0.9 }} />;
}

/* The game's name with its tile and pattern: in the title bar during the game, and on the phones. */
export function GameChip({ id, small, style, label }) {
  const L = gameLook(id);
  if (!L) return null;
  return (
    <div className="inline-flex max-w-full items-center gap-2 rounded-full border-2 py-1 pe-3 ps-1" style={{ borderColor: L.color, background: COLORS.surface, ...style }}>
      <GameTile id={id} size={small ? 26 : 32} />
      <span className="truncate font-black" style={{ color: COLORS.text, fontSize: small ? "0.8rem" : "0.95rem", fontFamily: "Fredoka, Rubik, sans-serif" }}>{label || L.title}</span>
      <span aria-hidden="true" className="shrink-0 rounded" style={{ width: "1.5rem", height: "1rem", background: gamePattern(id, 0.6) }} />
    </div>
  );
}

/* Points that count up from zero to their value (at once for someone who asked for less motion). */
export function CountUp({ value, ms = 650 }) {
  const [n, setN] = useState(value);
  const raf = useRef(0);
  useEffect(() => {
    const target = Number(value) || 0;
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !target) { setN(target); return undefined; }
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / ms);
      setN(Math.round(target * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf.current = requestAnimationFrame(step);
    };
    setN(0);
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [value, ms]);
  return <bdi dir="ltr" style={{ fontVariantNumeric: "tabular-nums" }}>{n}</bdi>;
}

/* The waiting screen: who is ready (✓ on their character), how many out of how many, who we are waiting for,
   and what happens next. It shows only that someone is done, never what they chose. */
export function WaitRoster({ players, isDone, myId, next, tip }) {
  const done = players.filter((p) => isDone(p.id));
  const waiting = players.filter((p) => !isDone(p.id));
  return (
    <div className="w-full rounded-2xl border p-3 text-center" style={{ borderColor: COLORS.border, background: COLORS.surface }} role="status">
      <div className="text-sm font-black" style={{ color: COLORS.text }}>
        <bdi dir="ltr">{done.length}/{players.length}</bdi> סיימו
        {waiting.length > 0 && <span style={{ color: COLORS.muted }}> · עוד לא: {waiting.map((p) => (p.id === myId ? "את/ה" : p.name)).join(", ")}</span>}
      </div>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        {players.map((p) => {
          const ok = isDone(p.id);
          return (
            <div key={p.id} className="flex w-14 flex-col items-center gap-0.5" style={{ opacity: ok ? 1 : 0.55 }}>
              <div className="relative">
                <Avatar name={p.name} player={p} index={players.indexOf(p)} />
                <span className={`absolute -bottom-1 -left-1 flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-black ${ok ? "salon-pop" : ""}`} style={{ background: ok ? COLORS.emerald : COLORS.surfaceAlt, color: ok ? COLORS.ink : COLORS.muted, border: `2px solid ${COLORS.surface}` }} aria-hidden="true">
                  {ok ? <Check size={12} strokeWidth={3} /> : "…"}
                </span>
              </div>
              <span className="w-full truncate text-[11px] font-bold" style={{ color: COLORS.text }}>{p.name}</span>
              <span className="sr-only">{ok ? "סיים" : "עוד לא"}</span>
            </div>
          );
        })}
      </div>
      {next && <div className="mt-2 text-xs font-bold" style={{ color: COLORS.muted }}>{next}</div>}
      {tip && <div className="mt-1.5 text-xs" style={{ color: COLORS.muted }}>💡 {tip}</div>}
    </div>
  );
}

/* A short line that pops in when something happened: right (✓), wrong (✗), points, time up. Never covers anything. */
export function Feedback({ kind, children }) {
  const ok = kind === "ok";
  const bad = kind === "bad";
  const color = ok ? COLORS.emerald : bad ? COLORS.coral : COLORS.amber;
  return (
    <div role="status" className={`${bad ? "salon-shake" : "salon-pop"} inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-black`} style={{ background: `${color}22`, color, border: `2px solid ${color}` }}>
      <span aria-hidden="true">{ok ? "✓" : bad ? "✗" : "⏰"}</span>
      <span>{children}</span>
    </div>
  );
}

export const reduceMotion = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
