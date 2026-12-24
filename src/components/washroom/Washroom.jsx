import React, { useEffect, useRef } from "react";
import { INK, PAPER, MUSTARD, CLAY_DARK, SAGE } from "../../art/people";
import { CALM_ROOMS, WALLS, room } from "../../art/house";
import { washroom, tiles, AQUA } from "../../art/washroom";
import { Stage, WarmBackground, DISPLAY, at, useViewport } from "../warm/Art";
import WhoFor, { WHO, WHO_TITLE } from "../common/WhoFor";
import { CALM_GAMES } from "../calm/CalmLobby";
import { LEVELS, moveByArrows } from "../calm/room";
import { useScrollTop } from "../../utils/extras";
import { CARDS_URL, TO_HOME } from "../../utils/nav";

/* השירותים: the games that can be played alone. It has no games of its own, only doors into the solo ways of the others:
   the cards against the computer (cards/js/ui/common.js, SOLO), the two practice games, and all the games of סלון רגוע. */

export const WASHROOM_LINK = "alone"; // ?alone: the way back from the card pages
const TITLE = "השירותים";
const LEVEL = "ובסלון רגוע, איזו רמה?";
const WALL = "#CFE3DF";
const raw = (html) => ({ dangerouslySetInnerHTML: { __html: html } });
const title = { margin: 0, fontFamily: DISPLAY, fontWeight: 700, lineHeight: 1 };
const cards = (game) => () => { window.location.href = `${CARDS_URL}${game}.html?solo=1`; };
const FIRST = [
  ["whist", "וויסט", "מול המחשב, מכריזים ומדייקים", "cards", cards("whist")],
  ["sheshiyot", "שישיות", "מול המחשב, הכי מעט נקודות", "cards", cards("sheshiyot")],
  ["touch", "טאצ׳", "מול המחשב, לא לפספס את האמצע", "cards", cards("touch")],
  ["boggle", "קוביות", "90 שניות, כמה מילים תמצאו?", "party", "boggle1"],
  ["lexicon", "לקסיקון", "מילה לועזית, מה הפירוש?", "party", "lexquiz"],
];

export default function Washroom({ light, level, onLevel, onSolo, onCalm, onHome }) {
  const { w, h } = useViewport();
  const box = useRef(null);
  useScrollTop("washroom");
  useEffect(() => { box.current?.querySelector("[data-alone]")?.focus({ preventScroll: true }); }, []);
  const first = FIRST.map(([id, name, text, walls, go], k) => ({ id, name, text, wall: WALLS[walls][k % 2], fg: walls === "cards" ? PAPER : INK, go: typeof go === "string" ? () => onSolo(go) : go }));
  const calm = CALM_ROOMS.map((id, k) => ({ id, name: CALM_GAMES[id][0], text: CALM_GAMES[id][1], wall: WALLS.calm[k % 2], fg: INK, go: () => onCalm(id) }));
  const shared = { wall: light ? "#E6F0EC" : WALL, level, onLevel, onHome, first, calm };
  return (
    <div ref={box} onKeyDown={(e) => moveByArrows(e, box.current)} className="salon-washroom">
      <style>{`.salon-washroom .salon-warm :focus-visible { outline: 7px solid ${CLAY_DARK} !important; outline-offset: 3px !important; }`}</style>
      {w > h && h >= 480 ? <Wide {...shared} /> : <Tall {...shared} />}
    </div>
  );
}

// The little window over the lock of the door.
const Free = ({ size }) => <span aria-hidden="true" style={{ display: "inline-flex", alignItems: "center", fontFamily: "Heebo, sans-serif", fontWeight: 800, fontSize: size, lineHeight: 1, padding: ".4em .8em", color: INK, background: SAGE, border: `.12em solid ${INK}`, borderRadius: 99, boxShadow: `inset 0 0 0 .14em ${PAPER}` }}>פנוי</span>;

function Wide({ wall, level, onLevel, onHome, first, calm }) {
  const door = (g, x, y, w, h, art, name) => (
    <button key={g.id} data-alone={g.id} aria-label={`${g.name}, ${g.text}`} onClick={g.go} style={{ ...at(x, y, w, h), boxSizing: "border-box", padding: 0, overflow: "hidden", display: "flex", flexDirection: "column", background: PAPER, color: INK, border: `7px solid ${INK}`, borderRadius: 18, cursor: "pointer", fontFamily: "Heebo, sans-serif" }}>
      <svg aria-hidden="true" width={w - 14} height={art} viewBox={`0 0 ${w - 14} ${art}`} style={{ flex: "none", display: "block" }} {...raw(room(g.id, w - 14, art, { wall: g.wall, fg: g.fg, name }))} />
      <span style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 10px", fontWeight: 800, fontSize: 30, lineHeight: 1.15, textAlign: "center", textWrap: "balance" }}>{g.text}</span>
    </button>
  );
  return (
    <Stage sides={(wider) => (wider ? `linear-gradient(${AQUA} 12%, ${INK} 12%, ${INK} 12.8%, ${wall} 12.8%)` : `linear-gradient(${AQUA} 50%, ${wall} 50%)`)}>
      <svg aria-hidden="true" width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}
        {...raw(`<rect width="1920" height="1080" fill="${wall}"/><g opacity=".22">${tiles(1920, 1080, 60, PAPER)}</g><rect width="1920" height="136" fill="${AQUA}"/><rect y="130" width="1920" height="8" fill="${INK}"/><svg x="50" y="158" width="440" height="176">${washroom(440, 176)}</svg><rect x="52" y="160" width="436" height="172" rx="4" fill="none" stroke="${INK}" stroke-width="6"/>`)} />
      <header style={{ ...at(50, 8, 1820, 118), display: "flex", justifyContent: "space-between", alignItems: "center", color: INK }}>
        <div style={{ display: "flex", alignItems: "center", gap: 36 }}><h1 style={{ ...title, fontSize: 120, whiteSpace: "nowrap" }}>{TITLE}</h1><Free size={36} /></div>
        <button onClick={onHome} style={{ font: "800 42px Heebo, sans-serif", lineHeight: "58px", whiteSpace: "nowrap", color: INK, background: "transparent", border: `4px solid ${INK}`, borderRadius: 12, padding: "14px 34px", cursor: "pointer" }}>{TO_HOME}</button>
      </header>
      <section data-who="" style={{ ...at(516, 158, 1354, 176), boxSizing: "border-box", display: "flex", flexDirection: "column", justifyContent: "center", gap: 6, padding: "0 36px", background: PAPER, color: INK, border: `5px solid ${INK}`, borderRadius: 18 }}>
        <h2 style={{ ...title, fontSize: 64 }}>{WHO_TITLE}</h2>
        <p style={{ margin: 0, fontWeight: 800, fontSize: 36, lineHeight: 1.25, textWrap: "pretty" }}>{WHO.washroom}</p>
      </section>
      {first.map((g, k) => door(g, 1870 - 350 - k * 367.5, 356, 350, 270, 178, 56))}
      <section role="group" aria-label={LEVEL} style={{ ...at(50, 646, 1820, 82), display: "flex", alignItems: "center", gap: 24, color: INK }}>
        <h2 style={{ ...title, margin: "0 0 0 16px", fontSize: 66, whiteSpace: "nowrap" }}>{LEVEL}</h2>
        {LEVELS.map(([id, name]) => <button key={id} data-level={id} aria-pressed={level === id} onClick={() => onLevel(id)} style={{ font: "800 40px Heebo, sans-serif", lineHeight: 1, width: 280, height: 78, color: INK, background: level === id ? MUSTARD : PAPER, border: `${level === id ? 7 : 4}px solid ${INK}`, borderRadius: 16, cursor: "pointer" }}>{name}</button>)}
      </section>
      {calm.map((g, k) => door(g, 1870 - 350 - k * 367.5, 748, 350, 308, 208, 48))}
    </Stage>
  );
}

function Tall({ wall, level, onLevel, onHome, first, calm }) {
  const door = (g, wideOne) => (
    <button key={g.id} data-alone={g.id} aria-label={`${g.name}, ${g.text}`} onClick={g.go} className={`flex items-stretch overflow-hidden rounded-2xl ${wideOne ? "col-span-2 flex-row" : "flex-col"}`} style={{ padding: 0, background: PAPER, border: `4px solid ${INK}`, color: INK }}>
      <svg aria-hidden="true" viewBox="0 0 170 92" className={wideOne ? "w-1/2 shrink-0" : "w-full shrink-0"} style={{ display: "block", background: g.wall, [wideOne ? "borderInlineEnd" : "borderBottom"]: `4px solid ${INK}` }} {...raw(room(g.id, 170, 92, { wall: g.wall, fg: g.fg }))} />
      <span className={`flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-2 py-2 ${wideOne ? "text-right" : "text-center"}`}>
        <span style={{ ...title, fontSize: "min(1.9rem, 7.4vw)", textWrap: "balance" }}>{g.name}</span>
        <span className="font-bold" style={{ fontSize: "min(.95rem, 3.9vw)", lineHeight: 1.25, textWrap: "balance" }}>{g.text}</span>
      </span>
    </button>
  );
  return (
    <div className="salon-warm relative z-10 mx-auto flex min-h-[100dvh] max-w-2xl flex-col" style={{ color: INK }}>
      <WarmBackground color={wall} />
      <header className="sticky top-0 z-20 flex items-center justify-between gap-2 px-4" style={{ background: AQUA, borderBottom: `4px solid ${INK}`, paddingTop: "calc(env(safe-area-inset-top, 0px) + 7px)", paddingBottom: 7 }}>
        <div className="flex items-center gap-2.5"><h1 style={{ ...title, fontSize: "min(3rem, 12.5vw)", whiteSpace: "nowrap" }}>{TITLE}</h1><Free size="min(.85rem, 3.5vw)" /></div>
        <button onClick={onHome} className="shrink-0 rounded-xl px-3.5 font-extrabold" style={{ border: `2px solid ${INK}`, minHeight: 48, fontSize: "min(1.15rem, 4.8vw)", color: INK, background: "transparent", whiteSpace: "nowrap" }}>{TO_HOME}</button>
      </header>
      <div className="flex flex-1 flex-col gap-3 px-4 py-3" style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 20px)" }}>
        <WhoFor id="washroom" />
        <div className="grid grid-cols-2 gap-3">{first.map((g, k) => door(g, k === first.length - 1))}</div>
        <section role="group" aria-label={LEVEL} className="flex flex-wrap items-center gap-2.5">
          <h2 className="w-full" style={{ ...title, fontSize: "min(1.9rem, 8vw)" }}>{LEVEL}</h2>
          {LEVELS.map(([id, name]) => <button key={id} data-level={id} aria-pressed={level === id} onClick={() => onLevel(id)} className="min-w-0 flex-1 rounded-xl font-extrabold" style={{ minHeight: 48, fontSize: "min(1.2rem, 5vw)", color: INK, background: level === id ? MUSTARD : PAPER, border: `${level === id ? 4 : 2}px solid ${INK}` }}>{name}</button>)}
        </section>
        <div className="grid grid-cols-2 gap-3">{calm.map((g, k) => door(g, k === calm.length - 1))}</div>
      </div>
    </div>
  );
}
