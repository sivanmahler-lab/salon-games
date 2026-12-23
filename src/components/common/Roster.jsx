import React from "react";
import { COLORS } from "../../constants/theme";
import { lookColor } from "../../constants/looks";
import { Face } from "../warm/Art";

/* Everyone who is in the room right now: character and full name, always on screen in the lobby (main screen and phones).
   Names are never cut and the list never scrolls: it wraps to more lines, and gets a little smaller when many people join. */
export default function Roster({ players, offline = [], myId, tv = false, className = "" }) {
  const n = players.length;
  const rem = tv ? (n <= 6 ? 1.3 : n <= 12 ? 1.1 : 0.9) : n <= 8 ? 0.95 : 0.85;
  return (
    <ul className={`flex flex-wrap ${tv ? "justify-start" : "justify-center"} ${tv && n <= 12 ? "gap-2" : "gap-1.5"} ${className}`} aria-label="המשתתפים בחדר" style={{ fontSize: tv ? `min(${rem}rem, 3.6vh)` : `min(${rem}rem, ${n <= 8 ? 2.8 : 2.3}vh)` }}>
      {players.map((p) => {
        const has = Number.isInteger(p.look);
        const color = has ? lookColor(p.look) : COLORS.purple;
        const off = offline.includes(p.id);
        return (
          <li key={p.id} data-roster={p.name} className="salon-pop flex max-w-full items-center rounded-2xl border font-bold" style={{ gap: "0.4em", padding: "0.25em 0.7em 0.25em 0.3em", paddingInlineStart: "0.3em", paddingInlineEnd: "0.7em", borderColor: p.id === myId ? COLORS.amber : `${color}88`, background: COLORS.surface, color: COLORS.text }}>
            <span aria-hidden="true" className="flex shrink-0 items-center justify-center overflow-hidden rounded-xl font-black" style={{ width: "1.8em", height: "1.8em", background: color, color: "#1F1613", opacity: off ? 0.5 : 1 }}>
              {has ? <Face look={p.look} /> : <span style={{ fontSize: "1.15em", lineHeight: 1 }}>{(p.name || "?").trim()[0]}</span>}
            </span>
            <span className="min-w-0 leading-tight" style={{ overflowWrap: "anywhere" }}>
              {p.name}
              {off && <span style={{ color: COLORS.coral, fontSize: "0.75em" }}> (לא מחובר)</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
