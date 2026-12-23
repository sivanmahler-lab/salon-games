import React from "react";
import { person, INK, MUSTARD, CREAM, PAPER, PETROL, SAGE, CLAY_DARK } from "../../art/people";
import { isLight } from "../../utils/extras";
import { DISPLAY, Face, WarmBackground } from "./Art";
import { frieze, MASK, lookOf } from "./Table";

/* A player's phone during a game: the name of the game, one line that says what to do now, a picture, a table cloth with
   what only this player sees, and the buttons. The buttons and the "ניקוד / שלט מנחה" row (`bar`) are part of the page, so nothing
   covers anything: when there is a lot to show, or the letters are large, the picture shrinks first and then the page scrolls. */

const raw = (html) => ({ dangerouslySetInnerHTML: { __html: html } });
const FRIEZE = frieze(1400, 10);
export const cloth = () => (isLight() ? "#C9D8BC" : PETROL);
const Edge = ({ flip }) => <svg aria-hidden="true" height="10" width="100%" style={{ display: "block", transform: flip ? "scaleY(-1)" : undefined }}><g {...raw(FRIEZE)} /></svg>;

export default function Phone({ name, right, clock, msg, quiet, peak, art, artText, artMin = 0, children, main, note, bar, wide }) {
  return (
    <div className="salon-warm salon-phone relative z-10 mx-auto flex min-h-[100dvh] max-w-lg flex-col" style={{ color: INK, fontWeight: 700, paddingTop: "calc(env(safe-area-inset-top, 0px) + 8px)", paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 10px)" }}>
      <WarmBackground color={isLight() ? PAPER : CREAM} />
      <header className="flex shrink-0 items-center justify-between gap-2 px-4" style={{ minHeight: 48, paddingLeft: "calc(3.4rem + 34px)" }}>
        <h1 style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 700, fontSize: "min(2.9rem, 13.5vw)", lineHeight: 1, whiteSpace: "nowrap" }}>{name}</h1>
        <div data-right="" className="min-w-0 text-left text-base font-extrabold leading-tight" style={clock ? { fontFamily: DISPLAY, fontWeight: 700, fontSize: "min(2.9rem, 13.5vw)", lineHeight: 1 } : undefined}>{right}</div>
      </header>
      <div className="shrink-0 px-4 pt-1.5"><div data-msg="" role="status" key={peak ? "peak" : "msg"} className={`${peak ? "salon-pop" : ""} flex items-center justify-center rounded-xl px-3 text-center text-lg font-extrabold leading-tight`} style={{ minHeight: 46, background: quiet ? INK : peak ? CLAY_DARK : MUSTARD, color: quiet || peak ? CREAM : INK }}>{msg}</div></div>
      {art ? <div className={`relative flex w-full flex-col justify-center ${artText ? "" : "overflow-hidden"}`} style={artText ? { flex: "1 0 auto", maxHeight: "34dvh" } : { flex: "6 1 0", minHeight: artMin, maxHeight: "30dvh" }}>{art}</div> : <div className="h-2 shrink-0" />}
      <section className="flex flex-col" style={{ flex: wide || !art ? "2 0 auto" : "1 0 auto", background: cloth(), borderTop: `6px solid ${INK}`, borderBottom: `6px solid ${INK}` }}>
        <Edge />
        <div className="flex flex-1 flex-col justify-center gap-2 px-5 py-2.5">{children}</div>
        <Edge flip />
      </section>
      <div className="flex shrink-0 flex-col gap-2.5 px-4 pt-2.5">
        {note && <p className="text-center text-sm font-bold leading-snug">{note}</p>}
        {main && <div className="flex gap-2.5">{main}</div>}
        {bar}
      </div>
    </div>
  );
}

export const Act = ({ children, dark, grow = 1, style, className = "", ...p }) => (
  <button {...p} className={`min-w-0 rounded-xl px-2 py-1.5 text-lg font-extrabold leading-tight disabled:opacity-40 ${className}`} style={{ flex: `${grow} 1 0`, minHeight: 58, border: `2px solid ${INK}`, background: dark ? INK : "transparent", color: dark ? CREAM : INK, ...style }}>{children}</button>
);
export const Sheet = ({ children, bg = PAPER, pop, grow = true, className = "", style }) => <div className={`${pop ? "salon-pop" : ""} flex flex-col items-center justify-center gap-1 rounded-2xl px-4 py-3 text-center ${className}`} style={{ flex: grow ? "1 0 auto" : "none", background: bg, color: INK, ...style }}>{children}</div>;
export const Line = ({ children, z = "1.1rem", style }) => <div style={{ fontWeight: 700, fontSize: z, lineHeight: 1.35, ...style }}>{children}</div>;
export const Strong = ({ children, z = "1.5rem", style }) => <div style={{ fontWeight: 800, fontSize: z, lineHeight: 1.25, overflowWrap: "anywhere", ...style }}>{children}</div>;
// The word this phone holds, as large as it can be on a phone 320 wide and up.
export const Word = ({ children, max = 9.4 }) => {
  const t = String(children ?? "");
  const longest = Math.max(1, ...t.split(/\s+/).map((x) => x.length));
  const vw = Math.max(9, Math.min(38, 76 / (0.4 * Math.max(longest, Math.min(t.length, 9)))));
  return <div data-secret="" style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: `min(${max}rem, ${vw.toFixed(1)}vw, ${(vw * 5.2).toFixed(0)}px)`, lineHeight: 1, overflowWrap: "anywhere" }}>{t}</div>;
};
const Round = ({ children }) => <svg aria-hidden="true" viewBox="0 0 390 230" preserveAspectRatio="xMidYMax meet" width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>{children}</svg>;
// The player this moment is about.
export const Figure = ({ player, index, pose = "", over = "" }) => (
  <Round><circle cx="195" cy="160" r="150" fill={SAGE} opacity=".55" /><g {...raw(`<g transform="translate(195 274) scale(.84)">${person(lookOf(player, index), pose)}${over}</g>`)} /></Round>
);
export const MaskArt = () => <Round><circle cx="195" cy="118" r="92" fill={SAGE} opacity=".6" /><g {...raw(`<g transform="translate(195 580) scale(2.25)">${MASK}</g>`)} /></Round>;

/* Who is ready and who we are waiting for. Only that someone is done, never what they chose. */
export function Waiting({ players, isDone, myId, children }) {
  const done = players.filter((p) => isDone(p.id)).length;
  return (
    <Sheet>
      <Strong z="1.25rem"><bdi>{done}</bdi> מתוך <bdi>{players.length}</bdi> סיימו</Strong>
      <ul className="flex flex-wrap justify-center gap-x-1.5 gap-y-1">
        {players.map((p, i) => {
          const ok = isDone(p.id);
          return (
            <li key={p.id} className="w-14 text-center">
              <span className="relative mx-auto block w-10 rounded-xl" style={{ background: ok ? MUSTARD : "#EADDC2", opacity: ok ? 1 : 0.6 }}><Face look={lookOf(p, i)} />{ok && <span aria-hidden="true" className="absolute -left-2 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full text-xs font-extrabold" style={{ background: INK, color: CREAM }}>✓</span>}</span>
              <span className="block text-xs font-bold leading-tight" style={{ overflowWrap: "anywhere" }}>{p.id === myId ? "אצלי" : p.name}</span>
              <span className="sr-only">{ok ? "סיים" : "עוד לא"}</span>
            </li>
          );
        })}
      </ul>
      {children && <Line z=".95rem">{children}</Line>}
    </Sheet>
  );
}
