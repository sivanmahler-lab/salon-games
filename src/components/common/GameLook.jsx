import React, { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { COLORS, GAME_DEFS } from "../../constants/theme";
import { Avatar } from "./UIComponents";

/* A small sign for every game, on one of the four warm colours. The sign differs, not only the colour,
   so a game is recognised even by someone who does not tell colours apart. */

// The one-phone and practice screens use their own names for the same games.
const ALIAS_IDS = { who: "whoami", psy: "shrink", lexquiz: "lexicon", boggle1: "boggle" };
const gameId = (id) => ALIAS_IDS[id] || id;
const CLAY = ["#A8452F", "#FFFAEE"], MUSTARD = ["#E6AC45", "#3B2318"], SAGE = ["#A9BF9A", "#3B2318"], PETROL = ["#1F4F55", "#FFFAEE"];
const LOOK = {
  whoami: { sign: "?", paint: CLAY },
  shrink: { sign: "!?", paint: SAGE },
  alias: { sign: "60", paint: MUSTARD }, // a minute on the clock
  lexicon: { sign: "אב", paint: PETROL },
  imposter: { sign: "X", paint: CLAY },
  boggle: { sign: "ק", paint: SAGE },
  five: { sign: "5", paint: MUSTARD },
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

export function GameTile({ id, size = 48 }) {
  const L = gameLook(id);
  if (!L) return null;
  // sizes in rem, so the tile grows with "large text" like everything around it
  return <span aria-hidden="true" className="flex shrink-0 items-center justify-center rounded-lg" style={{ width: `${size / 16}rem`, height: `${size / 16}rem`, background: L.paint[0], color: L.paint[1], border: "2px solid #3B2318", fontFamily: "Karantina, Heebo, sans-serif", fontWeight: 700, fontSize: `${(size * 0.74) / 16}rem`, lineHeight: 1 }}>{L.sign}</span>;
}

/* The game's name with its sign: in the title bar during the game, and on the phones. */
export function GameChip({ id, small, style, label }) {
  const L = gameLook(id);
  if (!L) return null;
  return (
    <div className="inline-flex max-w-full items-center gap-2" style={style}>
      <GameTile id={id} size={small ? 30 : 36} />
      <span className="truncate" style={{ color: COLORS.text, fontWeight: 700, fontSize: small ? "1.7rem" : "2.1rem", lineHeight: 1.1, fontFamily: "Karantina, Heebo, sans-serif" }}>{label || L.title}</span>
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
      {tip && <div className="mt-1.5 text-xs" style={{ color: COLORS.muted }}>{tip}</div>}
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
