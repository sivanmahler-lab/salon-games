import React, { useEffect, useRef, useState } from "react";
import { INK, PAPER, CREAM, CLAY_DARK, MUSTARD } from "../../art/people";
import { storeroom, yearPage, WOOD } from "../../art/storeroom";
import { Stage, WarmBackground, DISPLAY, at, useViewport } from "../warm/Art";
import WhoFor, { WHO, WHO_TITLE } from "../common/WhoFor";
import CompleteGame from "../calm/CompleteGame";
import { moveByArrows } from "../calm/room";
import { STORE_LINE, storeFails } from "../../utils/storeroom";
import { TO_HOME } from "../../utils/nav";
import { useScrollTop } from "../../utils/extras";

/* המחסן: games that are open for one evening only. Until then there is a note on the crate; that evening the crate is open. */

const raw = (html) => ({ dangerouslySetInnerHTML: { __html: html } });
const big = { margin: 0, fontFamily: DISPLAY, fontWeight: 700, lineHeight: 1 };
const left = (days) => (days === 0 ? "זה קורה הערב" : days === 1 ? "מחר בערב" : days === 2 ? "עוד יומיים" : `עוד ${days} ימים`);
const NOTES = {
  soon: { title: "בסילבסטר פותחים את המחסן", text: "בארגז הזה מחכים משחקים לסוף השנה. פותחים אותו לערב אחד בלבד, ואז נועלים שוב.", when: ["יום חמישי, 31 בדצמבר,", "משעה 18:00"], end: "הישארו tuned." },
  open: { title: "הארגז נפתח!", text: "משחקים לסוף השנה, רק הלילה. בבוקר המחסן ננעל שוב." },
  locked: { title: "המחסן נעול", text: "משחקי סוף השנה היו כאן לערב אחד. כשיהיה פה משהו חדש, הדלת תיפתח שוב." },
};
const When = ({ parts }) => parts.map((x) => <span key={x} style={{ display: "inline-block", whiteSpace: "nowrap" }}>{x} </span>);
const GAME = { title: "מה קרה השנה?", text: "2026 מינואר עד דצמבר. מה אתם זוכרים?" };

export default function Storeroom({ state, days, test, light, onHome }) {
  if (storeFails) throw new Error("storeroom check: ?store=fail");
  const [playing, setPlaying] = useState(false); // whoever started before the door was locked finishes the game
  const [result, setResult] = useState(null);
  const { w, h } = useViewport();
  const wide = w > h && h >= 480;
  const box = useRef(null);
  useScrollTop(`${state}|${playing}|${!!result}`);
  useEffect(() => { if (!playing) box.current?.querySelector("[data-main]")?.focus({ preventScroll: true }); }, [playing, state, result]);
  if (playing) return <CompleteGame game="year" light={light} onLobby={() => setPlaying(false)} onHome={onHome} onDone={(r) => { setResult(r); setPlaying(false); }} />;

  const start = () => { setResult(null); setPlaying(true); };
  const note = result ? { title: "זאת הייתה 2026", text: `זכרתם יחד ${result.hits} מתוך ${result.total}. שתהיה שנה טובה, עם הרבה סיפורים ל־2027!` } : { ...NOTES[state], ...(test && { text: "זאת בדיקה. כל השאר רואים דלת סגורה עד 31 בדצמבר בשעה 18:00." }), count: state === "soon" ? left(days) : "" };
  const shared = { note, onHome, open: state === "open" || !!result, play: state === "open" ? start : null, again: !!result };
  return (
    <div ref={box} onKeyDown={(e) => moveByArrows(e, box.current)} className="salon-store">
      <style>{`.salon-store :focus-visible { outline: 6px solid ${MUSTARD} !important; outline-offset: 4px !important; } .salon-store header :focus-visible { outline-color: ${CLAY_DARK} !important; }
        @keyframes storeParty { 0%, 100% { transform: translateY(3px) } 50% { transform: translateY(-5px) } } .store-party { animation: storeParty 3.2s ease-in-out infinite; } @media (prefers-reduced-motion: reduce) { .store-party { animation: none } } @media (max-height: 479px) and (orientation: landscape) { .store-view { display: none !important } }`}</style>
      {wide ? <Wide {...shared} /> : <Tall {...shared} />}
    </div>
  );
}

const BAND = "#D9A76A";
function Wide({ note, open, play, again, onHome }) {
  return (
    <Stage sides={(wider) => (wider ? `linear-gradient(${BAND} 12%, ${INK} 12%, ${INK} 12.8%, ${WOOD} 12.8%)` : `linear-gradient(${BAND} 50%, ${WOOD} 50%)`)}>
      <svg aria-hidden="true" width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}
        {...raw(`<rect width="1920" height="1080" fill="${WOOD}"/><rect width="1920" height="136" fill="${BAND}"/><rect y="130" width="1920" height="8" fill="${INK}"/><svg y="138" width="720" height="942">${storeroom(720, 942, { open, s: 2.5 })}</svg><rect x="716" y="138" width="8" height="942" fill="${INK}"/>`)} />
      <header style={{ ...at(50, 8, 1820, 118), display: "flex", justifyContent: "space-between", alignItems: "center", color: INK }}>
        <div style={{ display: "flex", alignItems: "center", gap: 44, whiteSpace: "nowrap" }}><h1 style={{ ...big, fontSize: 120 }}>המחסן</h1><div style={{ fontWeight: 800, fontSize: 48 }}>{STORE_LINE}</div></div>
        <button onClick={onHome} style={{ font: "800 42px Heebo, sans-serif", lineHeight: "58px", color: INK, background: "transparent", border: `4px solid ${INK}`, borderRadius: 12, padding: "14px 34px", cursor: "pointer" }}>{TO_HOME}</button>
      </header>
      <section data-who="" style={{ ...at(774, 172, 1096, 176), display: "flex", flexDirection: "column", justifyContent: "center", gap: 6, padding: "0 36px", background: PAPER, color: INK, border: `5px solid ${INK}`, borderRadius: 18 }}>
        <h2 style={{ ...big, fontSize: 64 }}>{WHO_TITLE}</h2>
        <p style={{ margin: 0, fontWeight: 800, fontSize: 34, lineHeight: 1.25, textWrap: "pretty" }}>{WHO.store}</p>
      </section>
      <section data-note="" role="status" className="salon-in" style={{ ...at(774, 376, 1096, play ? 330 : 664), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: play ? 14 : 24, padding: "0 60px", textAlign: "center", background: CREAM, color: INK, border: `6px solid ${INK}`, borderRadius: 18 }}>
        <h2 style={{ ...big, fontSize: note.when ? 108 : play ? 116 : 130, color: CLAY_DARK, textWrap: "balance" }}>{note.title}</h2>
        <p style={{ margin: 0, fontWeight: 800, fontSize: 44, lineHeight: 1.3, textWrap: "balance" }}>{note.text}</p>
        {note.when && <p style={{ margin: 0, padding: "14px 34px", borderRadius: 12, background: INK, color: CREAM, fontWeight: 800, fontSize: 48, lineHeight: 1.2 }}><When parts={note.when} /></p>}
        {note.end && <p style={{ margin: 0, fontWeight: 800, fontSize: 48, lineHeight: 1.2 }}>{note.count}. {note.end}</p>}
      </section>
      {play && (
        <button data-main="" data-play="" onClick={play} style={{ ...at(774, 734, 1096, 306), display: "flex", alignItems: "center", gap: 50, padding: "0 56px", background: MUSTARD, color: INK, border: `6px solid ${INK}`, borderRadius: 18, cursor: "pointer", textAlign: "right", fontFamily: "Heebo, sans-serif" }}>
          <svg aria-hidden="true" viewBox="-84 -104 168 200" width="210" height="250" style={{ flex: "none" }} {...raw(yearPage)} />
          <span><span style={{ ...big, display: "block", fontSize: 128, whiteSpace: "nowrap" }}>{GAME.title}</span><span style={{ display: "block", marginTop: 12, fontWeight: 800, fontSize: 42, lineHeight: 1.25, textWrap: "balance" }}>{again ? "עוד סיבוב, מההתחלה" : GAME.text}</span></span>
        </button>
      )}
    </Stage>
  );
}

function Tall({ note, open, play, again, onHome }) {
  const vw = Math.min(672, useViewport().w); // the width of the picture
  return (
    <div className="salon-warm relative z-10 mx-auto flex min-h-[100dvh] max-w-2xl flex-col" style={{ color: INK }}>
      <WarmBackground color={WOOD} />
      <header className="sticky top-0 z-20 flex items-center justify-between gap-2 px-4" style={{ background: BAND, borderBottom: `4px solid ${INK}`, paddingTop: "calc(env(safe-area-inset-top, 0px) + 7px)", paddingBottom: 7 }}>
        <div style={{ whiteSpace: "nowrap" }}><h1 style={{ ...big, fontSize: "min(2.7rem, 11vw)", lineHeight: 0.9 }}>המחסן</h1><div className="font-extrabold" style={{ fontSize: "min(1.05rem, 4.2vw)", lineHeight: 1.2 }}>{STORE_LINE}</div></div>
        <button onClick={onHome} className="shrink-0 rounded-xl px-3.5 font-extrabold" style={{ border: `2px solid ${INK}`, minHeight: 48, fontSize: "min(1.15rem, 4.8vw)", background: "transparent" }}>{TO_HOME}</button>
      </header>
      <div className="px-4 py-3"><WhoFor id="store" /></div>
      <svg aria-hidden="true" viewBox={`0 0 ${vw} 210`} preserveAspectRatio="xMidYMax slice" className="store-view block w-full shrink-0" style={{ height: "min(210px, 26vh)", borderTop: `4px solid ${INK}`, borderBottom: `4px solid ${INK}` }} {...raw(storeroom(vw, 210, { open }))} />
      <div className="flex flex-1 flex-col gap-3 px-4 pt-3" style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 20px)" }}>
        <section data-note="" role="status" className="salon-in flex flex-col items-center gap-3 rounded-2xl px-4 py-5 text-center" style={{ background: CREAM, border: `4px solid ${INK}` }}>
          <h2 style={{ ...big, color: CLAY_DARK, fontSize: "min(3.6rem, 14.5vw)", textWrap: "balance" }}>{note.title}</h2>
          <p className="m-0 font-extrabold" style={{ fontSize: "min(1.3rem, 5.4vw)", lineHeight: 1.35, textWrap: "balance" }}>{note.text}</p>
          {note.when && <p className="m-0 rounded-xl px-4 py-2.5 font-extrabold" style={{ background: INK, color: CREAM, fontSize: "min(1.25rem, 5.2vw)", lineHeight: 1.3, textWrap: "balance" }}><When parts={note.when} /></p>}
          {note.end && <p className="m-0 font-extrabold" style={{ fontSize: "min(1.3rem, 5.4vw)" }}>{note.count}. {note.end}</p>}
        </section>
        {play && (
          <button data-main="" data-play="" onClick={play} className="flex items-center gap-4 rounded-2xl px-4 py-3 text-right" style={{ background: MUSTARD, color: INK, border: `4px solid ${INK}` }}>
            <svg aria-hidden="true" viewBox="-84 -104 168 200" style={{ flex: "none", width: "min(22vw, 110px)" }} {...raw(yearPage)} />
            <span className="min-w-0"><span style={{ ...big, display: "block", fontSize: "min(3.4rem, 13vw)" }}>{GAME.title}</span><span className="mt-1 block font-extrabold" style={{ fontSize: "min(1.15rem, 4.8vw)", lineHeight: 1.3 }}>{again ? "עוד סיבוב, מההתחלה" : GAME.text}</span></span>
          </button>
        )}
      </div>
    </div>
  );
}
