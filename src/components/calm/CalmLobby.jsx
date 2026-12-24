import React, { useEffect, useRef } from "react";
import { INK, PAPER, CLAY_DARK } from "../../art/people";
import { CALM_ROOMS, WALLS, room } from "../../art/house";
import { Stage, WarmBackground, DISPLAY, at, useViewport } from "../warm/Art";
import { useScrollTop } from "../../utils/extras";
import { TO_HOME } from "../../utils/nav";
import { look, WAVES, moveByArrows } from "./room";

/* The lobby of סלון רגוע: who these games suit, and a room for each of them. No code and no names, a press opens a game. */

const raw = (html) => ({ dangerouslySetInnerHTML: { __html: html } });
export const CALM_TITLE = "הלובי הרגוע";
const WHO = "לסבים ולסבתות, למשפחה של כמה דורות ולמפגש במועדון. כולם מול מסך אחד, בלי טלפונים, בלי שעון ובלי ניקוד.";
const GAMES = {
  proverbs: ["משלימים פתגם", "למי שאוהב מילים וחוכמה של פעם"],
  songs: ["ממשיכים את השיר", "למי שגדל על שירים עבריים"],
  then: ["אז והיום", "למי שאוהב להיזכר ולספר"],
};

export default function CalmLobby({ light, onGame, onHome }) {
  const { w, h } = useViewport();
  const box = useRef(null);
  const c = look(light);
  useScrollTop("calm");
  useEffect(() => { box.current?.querySelector("[data-calm]")?.focus({ preventScroll: true }); }, []);
  return (
    <div ref={box} onKeyDown={(e) => moveByArrows(e, box.current)} className="salon-calm">
      <style>{`.salon-calm .salon-warm :focus-visible { outline: 8px solid ${CLAY_DARK} !important; outline-offset: 4px !important; }`}</style>
      {w > h ? <Wide {...{ c, onGame, onHome }} /> : <Tall {...{ c, onGame, onHome }} />}
    </div>
  );
}

function Wide({ c, onGame, onHome }) {
  return (
    <Stage sides={(wide) => (wide ? `linear-gradient(${c.band} 12%, ${INK} 12%, ${INK} 12.8%, ${c.wall} 12.8%)` : `linear-gradient(${c.band} 50%, ${c.wall} 50%)`)}>
      <svg aria-hidden="true" width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}
        {...raw(`<defs>${WAVES}</defs><rect width="1920" height="1080" fill="${c.wall}"/><rect y="136" width="1920" height="944" fill="url(#calmwall)" opacity="${c.waves}"/><rect width="1920" height="136" fill="${c.band}"/><rect y="130" width="1920" height="8" fill="${INK}"/>`)} />
      <header style={{ ...at(50, 8, 1820, 118), display: "flex", justifyContent: "space-between", alignItems: "center", color: INK }}>
        <h1 style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 700, fontSize: 120, lineHeight: 1, whiteSpace: "nowrap" }}>{CALM_TITLE}</h1>
        <button onClick={onHome} style={{ font: "800 46px Heebo, sans-serif", lineHeight: "58px", whiteSpace: "nowrap", color: INK, background: "transparent", border: `4px solid ${INK}`, borderRadius: 12, padding: "14px 40px", cursor: "pointer" }}>{TO_HOME}</button>
      </header>
      <section data-who="" style={{ ...at(50, 168, 1820, 196), boxSizing: "border-box", display: "flex", alignItems: "center", gap: 56, padding: "0 50px", background: PAPER, color: INK, border: `5px solid ${INK}`, borderRadius: 18 }}>
        <h2 style={{ margin: 0, flex: "none", fontFamily: DISPLAY, fontWeight: 700, fontSize: 92, lineHeight: 1, whiteSpace: "nowrap" }}>למי זה מתאים?</h2>
        <p style={{ margin: 0, fontWeight: 800, fontSize: 45, lineHeight: 1.32 }}>{WHO}</p>
      </section>
      {CALM_ROOMS.map((id, k) => (
        <button key={id} data-calm={id} aria-label={GAMES[id].join(", ")} onClick={() => onGame(id)} style={{ ...at(1278 - k * 614, 396, 592, 640), boxSizing: "border-box", padding: 0, overflow: "hidden", display: "flex", flexDirection: "column", background: PAPER, color: INK, border: `8px solid ${INK}`, borderRadius: 20, cursor: "pointer", fontFamily: "Heebo, sans-serif" }}>
          <svg aria-hidden="true" width="576" height="464" viewBox="0 0 576 464" style={{ flex: "none", display: "block" }} {...raw(room(id, 576, 464, { wall: WALLS.calm[k % 2], name: 104 }))} />
          <span style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 24px", fontWeight: 800, fontSize: 46, lineHeight: 1.2, textAlign: "center", textWrap: "balance" }}>{GAMES[id][1]}</span>
        </button>
      ))}
    </Stage>
  );
}

function Tall({ c, onGame, onHome }) {
  return (
    <div className="salon-warm relative z-10 mx-auto flex min-h-[100dvh] max-w-2xl flex-col" style={{ color: INK }}>
      <WarmBackground color={c.wall} />
      <header className="sticky top-0 z-20 flex items-center justify-between gap-2 px-4" style={{ background: c.band, borderBottom: `4px solid ${INK}`, paddingTop: "calc(env(safe-area-inset-top, 0px) + 7px)", paddingBottom: 7 }}>
        <h1 style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 700, fontSize: "min(3rem, 12.5vw)", lineHeight: 1, whiteSpace: "nowrap" }}>{CALM_TITLE}</h1>
        <button onClick={onHome} className="shrink-0 rounded-xl px-3.5 font-extrabold" style={{ border: `2px solid ${INK}`, minHeight: 50, fontSize: "min(1.2rem, 4.8vw)", color: INK, background: "transparent", whiteSpace: "nowrap" }}>{TO_HOME}</button>
      </header>
      <div className="flex flex-1 flex-col gap-3 px-4 py-3">
        <section data-who="" className="rounded-2xl px-4 py-3" style={{ background: PAPER, border: `3px solid ${INK}` }}>
          <h2 style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 700, fontSize: "min(2.2rem, 9.4vw)", lineHeight: 1 }}>למי זה מתאים?</h2>
          <p className="font-bold" style={{ margin: "6px 0 0", fontSize: "min(1.15rem, 4.8vw)", lineHeight: 1.35 }}>{WHO}</p>
        </section>
        {CALM_ROOMS.map((id, k) => (
          <button key={id} data-calm={id} aria-label={GAMES[id].join(", ")} onClick={() => onGame(id)} className="flex flex-1 items-stretch overflow-hidden rounded-2xl" style={{ padding: 0, background: PAPER, border: `4px solid ${INK}`, minHeight: "7.2rem", color: INK }}>
            <span className="flex w-[34%] shrink-0 items-end justify-center" style={{ background: WALLS.calm[k % 2], borderInlineEnd: `4px solid ${INK}` }}>
              <svg aria-hidden="true" viewBox="0 0 130 124" width="100%" style={{ display: "block" }} {...raw(room(id, 130, 124, { wall: WALLS.calm[k % 2] }))} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-4 text-right">
              <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: "min(2.6rem, 10.4vw)", lineHeight: 1 }}>{GAMES[id][0]}</span>
              <span className="font-bold" style={{ fontSize: "min(1.15rem, 4.8vw)", lineHeight: 1.25 }}>{GAMES[id][1]}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
