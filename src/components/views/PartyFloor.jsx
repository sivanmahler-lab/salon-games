import React, { useState } from "react";
import { GAME_DEFS } from "../../constants/theme";
import { useScrollTop } from "../../utils/extras";
import { TO_HOME, TO_LOBBY } from "../../utils/nav";
import { INK, CLAY_DARK, MUSTARD, CREAM, PAPER } from "../../art/people";
import { PARTY_ROOMS, WALLS, room } from "../../art/house";
import { WarmBackground, DISPLAY } from "../warm/Art";
import WhoFor from "../common/WhoFor";
import HowToPlay from "../common/HowToPlay";

/* The party floor on a phone, before an evening is open: a room for every game. An evening with a code opens from the
   button at the top; inside a room, the ways to play that game. */

const raw = (html) => ({ dangerouslySetInnerHTML: { __html: html } });
const h2 = { margin: 0, fontFamily: DISPLAY, fontWeight: 700, lineHeight: 1 };
const openLook = () => window.dispatchEvent(new Event("salon-settings"));
export const ONE_PHONE = { alias: "alias", whoami: "who", shrink: "psy" }; // played with one phone that goes around
export const ALONE = { lexicon: "lexquiz", boggle: "boggle1" }; // practice

const bold = (bg, fg, border = bg) => ({ background: bg, color: fg, border: `2px solid ${border}`, borderRadius: 12, fontWeight: 800, minHeight: "3.6rem", padding: "0 1rem" });

export function FloorBar({ title, children }) {
  return (
    <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4" style={{ background: MUSTARD, borderBottom: `4px solid ${INK}`, paddingTop: "calc(env(safe-area-inset-top, 0px) + 8px)", paddingBottom: 8 }}>
      <h1 style={{ ...h2, fontSize: "min(2.8rem, 12vw)", whiteSpace: "nowrap" }}>{title}</h1>
      <div className="flex gap-2">{children}</div>
    </header>
  );
}
export const BarBtn = ({ children, ...p }) => <button {...p} className="rounded-xl px-2.5 font-extrabold" style={{ fontSize: "min(0.95rem, 4vw)", border: `2px solid ${INK}`, minHeight: 44, color: INK, background: "transparent", whiteSpace: "nowrap" }}>{children}</button>;

// The rooms, as buttons: the first across the whole width, the others in pairs.
export function Rooms({ ids = PARTY_ROOMS, picked, onPick }) {
  return (
    <div className="grid grid-cols-2 gap-1.5 p-1.5" style={{ background: INK }}>
      {ids.map((id, k) => {
        const first = k === 0 && ids.length % 2 === 1;
        const [w, h] = first ? [354, 132] : [174, 132];
        const on = picked === id;
        const g = GAME_DEFS.find((x) => x.id === id);
        return (
          <button key={id} data-game={id} aria-pressed={picked === undefined ? undefined : on} aria-label={g.title} onClick={() => onPick(id)} className={first ? "col-span-2" : ""} style={{ padding: 0, border: 0, display: "block", outlineOffset: -4 }}>
            <svg aria-hidden="true" viewBox={`0 0 ${w} ${h}`} width="100%" style={{ display: "block" }} {...raw(room(id, w, h, { wall: WALLS.party[(k + (k >> 1)) % 2], name: first ? 44 : 34, side: first, on }))} />
          </button>
        );
      })}
    </div>
  );
}

export default function PartyFloor({ onHome, onOpen, onSolo, game, setGame }) {
  const [help, setHelp] = useState(false);
  useScrollTop(game);
  const g = GAME_DEFS.find((x) => x.id === game);
  const links = (
    <div className="flex justify-center gap-6 pb-2 text-base font-bold">
      <button onClick={() => setHelp(true)} className="min-h-[44px] underline underline-offset-4">איך משחקים?</button>
      <button onClick={openLook} className="min-h-[44px] underline underline-offset-4" aria-label="הגדרות תצוגה">תצוגה וצליל</button>
    </div>
  );
  return (
    <div className="salon-warm relative z-10 mx-auto flex min-h-[100dvh] max-w-xl flex-col" style={{ color: INK }}>
      <WarmBackground />
      <FloorBar title={g ? g.title : "לובי החברה"}>
        {g && <BarBtn onClick={() => setGame(null)}>{TO_LOBBY}</BarBtn>}
        <BarBtn onClick={onHome}>{TO_HOME}</BarBtn>
      </FloorBar>
      {g ? (
        <div className="relative flex flex-1 flex-col gap-3 px-4 py-3">
          <div style={{ border: `6px solid ${INK}` }}>
            <svg aria-hidden="true" viewBox="0 0 346 236" width="100%" style={{ display: "block", maxHeight: "38dvh" }} {...raw(room(g.id, 346, 236, { wall: MUSTARD }))} />
          </div>
          <p className="text-lg font-bold leading-snug">{g.desc}.</p>
          <p className="text-base font-bold" style={{ color: "#6A4C3A" }}>{g.players} שחקנים</p>
          <h2 className="mt-1 text-xl font-extrabold">איך משחקים הערב?</h2>
          <button onClick={() => onOpen(g.id)} className="text-xl" style={bold(CLAY_DARK, PAPER)}>עם טלוויזיה וקוד</button>
          {ONE_PHONE[g.id] && <button onClick={() => onSolo(ONE_PHONE[g.id])} className="text-xl" style={bold(PAPER, INK, INK)}>טלפון אחד לכולם</button>}
          {ALONE[g.id] && <button onClick={() => onSolo(ALONE[g.id])} className="text-xl" style={bold(PAPER, INK, INK)}>אימון לבד</button>}
          <div className="mt-auto">{links}</div>
        </div>
      ) : (
        <div className="relative flex flex-1 flex-col gap-3 px-4 py-3">
          <WhoFor id="party" />
          <button onClick={() => onOpen(null)} className="text-xl" style={bold(CLAY_DARK, PAPER)}>פותחים ערב ומקבלים קוד</button>
          <Rooms onPick={setGame} />
          <div className="mt-auto">{links}</div>
        </div>
      )}
      {help && <HowToPlay onClose={() => setHelp(false)} />}
    </div>
  );
}
