import React, { useEffect, useRef, useState } from "react";
import { INK, PAPER, CREAM, CLAY_DARK, MUSTARD, PETROL, SAGE_LIGHT } from "../../art/people";
import { kitchen } from "../../art/kitchen";
import { Stage, WarmBackground, DISPLAY, at, useViewport } from "../warm/Art";
import { fit, fitText } from "../warm/Table";
import WhoFor, { WHO, WHO_TITLE } from "../common/WhoFor";
import { TO_HOME } from "../../utils/nav";
import { trackStart } from "../../utils/stats";
import { useScrollTop } from "../../utils/extras";
import { loadPlay, savePlay, isRight, inClues, shortDate, shareText, cluesOf, hasTracks, TRACKS, LINK } from "../../utils/riddle";

/* The kitchen: "מה מתבשל", one riddle a day about someone or something in the news. First a track is chosen, easy or hard,
   then clue after clue, a guess at any time, and in the end a short explanation and how many clues it took, to share. The same riddle for everyone. */

const raw = (html) => ({ dangerouslySetInnerHTML: { __html: html } });
const big = { margin: 0, fontFamily: DISPLAY, fontWeight: 700, lineHeight: 1 };
const TITLE = "מה מתבשל?";
const NOT_YET = ["עוד לא זה. אפשר לנסות שוב, או לבקש עוד רמז.", "קרוב או רחוק, עוד לא זה. מנסים שוב?", "זה עוד מתבשל. ניחוש נוסף, או עוד רמז?"];
const LAST = "עוד לא זה. זה היה הרמז האחרון, ואפשר לנסות שוב.";

export default function Kitchen({ status, riddle, onHome }) {
  const { w, h } = useViewport();
  const wide = w > h && h >= 480;
  return riddle
    ? <Riddle key={riddle.date} {...{ riddle, wide, onHome }} />
    : <Frame {...{ wide, onHome }} day="">
        <Card wide={wide}><p role="status" style={{ margin: 0, fontWeight: 800 }}>{{ loading: "רגע, מרימים את המכסה.", failed: "החידה לא הגיעה. כדאי לבדוק את החיבור לאינטרנט ולנסות שוב." }[status] || "החידה הראשונה עוד מתבשלת."}</p></Card>
      </Frame>;
}

function Riddle({ riddle, wide, onHome }) {
  const [play, setPlay] = useState(() => loadPlay(riddle.date));
  const [guess, setGuess] = useState("");
  const [tries, setTries] = useState(0); // guesses that were not it, since the last clue
  const [copied, setCopied] = useState("");
  const box = useRef(null);
  const choosing = hasTracks(riddle) && !play.track && !play.end;
  const clues = cluesOf(riddle, play.track);
  const n = clues.length;
  const open = Math.min(play.open, n);
  const done = !!play.end;
  const keep = (p) => { if (p.end && !play.end) trackStart("riddle", "kitchen", null); setPlay(p); savePlay(p); }; // only the daily summary counts it
  useScrollTop(play.end);
  useEffect(() => { if (done) box.current?.querySelector("[data-share]")?.focus({ preventScroll: true }); }, [done]);

  const [picked, setPicked] = useState(false);
  useEffect(() => { if (picked) box.current?.querySelector("[data-more]")?.focus({ preventScroll: true }); }, [picked]); // the button that was pressed is gone, and the arrows of a remote need a place to start from

  const choose = (track) => { keep({ ...play, track, open: 1 }); setPicked(true); };
  const send = (e) => {
    e.preventDefault();
    if (!guess.trim()) return;
    if (isRight(guess, riddle)) { document.activeElement?.blur(); keep({ ...play, open, end: "guessed" }); } else setTries((t) => t + 1);
  };
  const more = () => { setTries(0); keep({ ...play, open: open + 1 }); };
  const tell = () => keep({ ...play, open, end: "told" });
  const share = async () => {
    const text = shareText(riddle, play);
    try { if (navigator.share) { await navigator.share({ text, url: LINK }); return; } } catch (e) { if (e?.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(`${text}\n${LINK}`); setCopied("הועתק. אפשר להדביק בהודעה."); } catch { setCopied(`${text} ${LINK}`); }
  };
  // The arrows of a TV remote move between the buttons; inside the text they move between the letters.
  const arrows = (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1, ArrowLeft: 1, ArrowRight: -1 }[e.key];
    if (!step || (e.target.tagName === "INPUT" && /Left|Right/.test(e.key))) return;
    const all = [...box.current.querySelectorAll("button, input")];
    const k = all.indexOf(document.activeElement);
    e.preventDefault();
    all[k < 0 ? 0 : (k + step + all.length) % all.length].focus();
  };
  const say = tries ? (open === n ? LAST : NOT_YET[(tries - 1) % NOT_YET.length]) : "";
  const result = play.end === "guessed" ? `ניחשתם ${inClues(open)}!` : "הפעם זה נשאר סוד.";
  const shared = { riddle, clues, open, n, done, guess, setGuess, send, more, tell, say, tries, share, copied, result };
  return (
    <div ref={box} onKeyDown={arrows}>
      <Frame {...{ wide, onHome }} lift={done} day={`${riddle.isToday ? "החידה של היום" : "החידה האחרונה"}, ${shortDate(riddle.date)}${hasTracks(riddle) && play.track ? `, ${TRACKS[play.track]}` : ""}`}>
        {choosing ? <Choose {...{ wide, choose }} /> : wide ? <WideBody {...shared} /> : <TallBody {...shared} />}
      </Frame>
    </div>
  );
}

/* The room around the riddle: the band with the name and the way out, and the pot on the fire. */
function Frame({ wide, onHome, day, lift, children }) {
  const vw = Math.min(672, useViewport().w); // the width of the picture on a phone or a tablet held upright
  const css = `.salon-kitchen :focus-visible { outline: 5px solid ${MUSTARD} !important; outline-offset: 3px !important; } .salon-kitchen header :focus-visible { outline-color: ${INK} !important; }
    @keyframes kitchenSteam { 0%, 100% { transform: translateY(5px); opacity: .55 } 50% { transform: translateY(-5px); opacity: .95 } } .kitchen-steam { animation: kitchenSteam 3.6s ease-in-out infinite; } @media (prefers-reduced-motion: reduce) { .kitchen-steam { animation: none } } @media (max-height: 479px) and (orientation: landscape) { .kitchen-view { display: none !important } }`;
  if (wide) {
    return (
      <div className="salon-kitchen">
        <style>{css}</style>
        <Stage sides={(wider) => (wider ? `linear-gradient(${MUSTARD} 12%, ${INK} 12%, ${INK} 12.8%, ${PETROL} 12.8%)` : `linear-gradient(${MUSTARD} 50%, ${PETROL} 50%)`)}>
          <svg aria-hidden="true" width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}
            {...raw(`<rect width="1920" height="1080" fill="${PETROL}"/><rect width="1920" height="136" fill="${MUSTARD}"/><rect y="130" width="1920" height="8" fill="${INK}"/><svg y="138" width="720" height="942">${kitchen(720, 942, { lift, s: 2.5 })}</svg><rect x="716" y="138" width="8" height="942" fill="${INK}"/>`)} />
          <header style={{ ...at(50, 8, 1820, 118), display: "flex", justifyContent: "space-between", alignItems: "center", color: INK }}>
            <div style={{ display: "flex", alignItems: "center", gap: 44 }}>
              <h1 style={{ ...big, fontSize: 120, whiteSpace: "nowrap" }}>{TITLE}</h1>
              <div style={{ fontWeight: 800, fontSize: 42, whiteSpace: "nowrap" }}>{day}</div>
            </div>
            <button onClick={onHome} style={{ font: "800 42px Heebo, sans-serif", lineHeight: "58px", color: INK, background: "transparent", border: `4px solid ${INK}`, borderRadius: 12, padding: "14px 34px", cursor: "pointer" }}>{TO_HOME}</button>
          </header>
          <section data-who="" style={{ ...at(40, 172, 640, 306), boxSizing: "border-box", display: "flex", flexDirection: "column", justifyContent: "center", gap: 10, padding: "0 34px", background: PAPER, color: INK, border: `5px solid ${INK}`, borderRadius: 18 }}>
            <h2 style={{ ...big, fontSize: 80 }}>{WHO_TITLE}</h2>
            <p style={{ margin: 0, fontWeight: 800, fontSize: 36, lineHeight: 1.28, textWrap: "pretty" }}>{WHO.kitchen}</p>
          </section>
          {children}
        </Stage>
      </div>
    );
  }
  return (
    <div className="salon-kitchen salon-warm relative z-10 mx-auto flex min-h-[100dvh] max-w-2xl flex-col" style={{ color: INK }}>
      <style>{css}</style>
      <WarmBackground color={PETROL} />
      <header className="sticky top-0 z-20 flex items-center justify-between gap-2 px-4" style={{ background: MUSTARD, borderBottom: `4px solid ${INK}`, paddingTop: "calc(env(safe-area-inset-top, 0px) + 7px)", paddingBottom: 7 }}>
        <h1 style={{ ...big, fontSize: "min(3rem, 12.5vw)", whiteSpace: "nowrap" }}>{TITLE}</h1>
        <button onClick={onHome} className="shrink-0 rounded-xl px-3.5 font-extrabold" style={{ border: `2px solid ${INK}`, minHeight: 48, fontSize: "min(1.15rem, 4.8vw)", background: "transparent" }}>{TO_HOME}</button>
      </header>
      <div className="px-4 py-3"><WhoFor id="kitchen" /></div>
      <svg aria-hidden="true" viewBox={`0 0 ${vw} 150`} preserveAspectRatio="xMidYMax slice" className="kitchen-view block w-full shrink-0" style={{ height: "min(150px, 20vh)", borderTop: `4px solid ${INK}`, borderBottom: `4px solid ${INK}` }} {...raw(kitchen(vw, 150, { lift }))} />
      <div className="flex flex-1 flex-col gap-3 px-4 pb-5 pt-3" style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 20px)" }}>
        {day && <p className="text-center font-extrabold" style={{ margin: 0, color: CREAM, fontSize: "min(1.1rem, 4.8vw)" }}>{day}</p>}
        {children}
      </div>
    </div>
  );
}
const Card = ({ wide, children }) => <section className="rounded-2xl" style={{ background: PAPER, color: INK, border: `4px solid ${INK}`, ...(wide ? { ...at(790, 340, 1060, 360), display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", fontSize: 60, padding: 50, lineHeight: 1.3 } : { padding: "1.4rem", fontSize: "1.35rem", textAlign: "center" }) }}>{children}</section>;

/* Before the first clue: which track. */
const ABOUT = { easy: "רמזים ברורים יותר", hard: "רמזים שצריך לפצח" };
const CHOOSE = "באיזה מסלול?";
const SAME = "שלושה רמזים בכל מסלול, ואותה תשובה בשניהם. בוחרים פעם אחת לכל חידה.";
function Choose({ wide, choose }) {
  const look = { easy: { background: SAGE_LIGHT, color: INK }, hard: { background: CLAY_DARK, color: PAPER } };
  const buttons = Object.keys(TRACKS).map((t, i) => (
    <button key={t} type="button" data-track={t} onClick={() => choose(t)} className={wide ? undefined : "min-w-0 flex-1 rounded-2xl px-2 py-4"}
      style={{ ...look[t], border: `${wide ? 6 : 4}px solid ${INK}`, cursor: "pointer", ...(wide ? { ...at(i ? 774 : 1336, 480, 534, 380), borderRadius: 22, padding: 20 } : {}) }}>
      <span style={{ ...big, display: "block", fontSize: wide ? 116 : "min(2.9rem, 11vw)" }}>{TRACKS[t]}</span>
      <span style={{ display: "block", fontFamily: "Heebo, sans-serif", fontWeight: 800, marginTop: wide ? 22 : 8, fontSize: wide ? 44 : "min(1.15rem, 4.5vw)", lineHeight: 1.25 }}>{ABOUT[t]}</span>
    </button>
  ));
  if (wide) {
    return (
      <>
        <h2 style={{ ...big, ...at(774, 190, 1096, 130), color: CREAM, fontSize: 124 }}>{CHOOSE}</h2>
        <p style={{ ...at(774, 330, 1096, 120), margin: 0, color: CREAM, fontWeight: 800, fontSize: 42, lineHeight: 1.3, textWrap: "balance" }}>{SAME}</p>
        {buttons}
      </>
    );
  }
  return (
    <>
      <h2 className="text-center" style={{ ...big, color: CREAM, fontSize: "min(3.2rem, 13vw)" }}>{CHOOSE}</h2>
      <div className="flex gap-2.5">{buttons}</div>
      <p className="m-0 text-center font-bold" style={{ color: CREAM, fontSize: "min(1.1rem, 4.7vw)", lineHeight: 1.35, textWrap: "balance" }}>{SAME}</p>
    </>
  );
}

const field = { background: "#fff", color: INK, border: `3px solid ${INK}`, borderBottomWidth: 7, borderRadius: 6, fontWeight: 800, minWidth: 0 };
const LABEL = "על מי או על מה מדובר?";

function WideBody({ riddle, clues, open, n, done, guess, setGuess, send, more, tell, say, tries, share, copied, result }) {
  const gap = 16, why = done && riddle.explain, H = Math.min(180, ((why ? 470 : 600) - gap * (n - 1)) / n); // the explanation takes its place from the clues
  const z = Math.min(54, ...clues.map((c) => fitText(c, 880, H - 24, 54, 30)));
  const btn = (bg, fg) => ({ background: bg, color: fg, border: `5px solid ${INK}`, borderRadius: 14, font: "800 44px Heebo, sans-serif", cursor: "pointer", whiteSpace: "nowrap" });
  return (
    <>
      <ol aria-label="הרמזים" style={{ ...at(774, 166, 1096), margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap }}>
        {clues.map((c, i) => (i < open || done
          ? <li key={i} data-clue="" className={i === open - 1 ? "salon-in" : undefined} style={{ boxSizing: "border-box", height: H, display: "flex", alignItems: "center", gap: 28, padding: "0 28px", background: i < open ? PAPER : CREAM, color: INK, border: `5px solid ${INK}`, borderRadius: 16 }}><Num i={i} s={78} /><span style={{ fontWeight: 800, fontSize: z, lineHeight: 1.2, textWrap: "balance" }}>{c}</span></li>
          : <li key={i} aria-hidden="true" style={{ boxSizing: "border-box", height: H, display: "flex", alignItems: "center", gap: 28, padding: "0 28px", color: CREAM, border: `4px dashed ${CREAM}`, borderRadius: 16, opacity: 0.6 }}><span style={{ ...big, fontSize: 70 }}>רמז {i + 1}</span></li>))}
      </ol>
      {!done ? (
        <form onSubmit={send}>
          <label htmlFor="kitchen-guess" style={{ ...at(774, 782, 1096, 60), color: CREAM, fontWeight: 800, fontSize: 44, lineHeight: "60px" }}>{LABEL}</label>
          <input id="kitchen-guess" value={guess} onChange={(e) => setGuess(e.target.value)} maxLength={60} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="send" style={{ ...field, ...at(1180, 850, 690, 104), padding: "0 26px", fontSize: 52 }} />
          <button type="submit" style={{ ...btn(MUSTARD, INK), ...at(774, 850, 388, 104) }}>זה הניחוש שלי</button>
          <p role="status" style={{ ...at(1180, 966, 690, 96), margin: 0, display: "flex", alignItems: "center", color: CREAM, fontWeight: 800, fontSize: 36, lineHeight: 1.2 }}><span key={tries} className={say ? "salon-pop" : undefined}>{say}</span></p>
          <button type="button" data-more="" onClick={open < n ? more : tell} style={{ ...btn(open < n ? PAPER : PETROL, open < n ? INK : CREAM), ...at(774, 970, 388, 88), borderColor: open < n ? INK : CREAM, fontSize: 40 }}>{open < n ? "עוד רמז" : "גלו לי"}</button>
        </form>
      ) : (
        <section role="status" className="salon-in" style={{ ...(why ? at(774, 656, 1096, 400) : at(774, 790, 1096, 266)), boxSizing: "border-box", display: "flex", flexWrap: "wrap", alignContent: "center", alignItems: "center", justifyContent: "space-between", gap: why ? "14px 30px" : 30, padding: "0 40px", background: SAGE_LIGHT, color: INK, border: `6px solid ${INK}`, borderRadius: 18 }}>
          <div style={{ minWidth: 0, flex: "1 1 0" }}>
            <div data-answer="" style={{ ...big, color: CLAY_DARK, fontSize: fit(riddle.answer, 590, why ? 116 : 140, why ? 120 : 150) }}>{riddle.answer}</div>
            <div data-result="" style={{ fontWeight: 800, fontSize: 48, lineHeight: 1.2, marginTop: 14 }}>{result}</div>
            {copied && <div style={{ fontWeight: 800, fontSize: 30, lineHeight: 1.25, marginTop: 6, overflowWrap: "anywhere" }}>{copied}</div>}
          </div>
          <button data-share="" onClick={share} style={{ ...btn(MUSTARD, INK), height: 124, width: 376, flex: "none", fontSize: 48 }}>לשתף</button>
          {why && <p data-explain="" style={{ margin: 0, flex: "1 0 100%", fontWeight: 700, fontSize: fitText(why, 1000, 140, 40, 28), lineHeight: 1.25, textWrap: "pretty" }}>{why}</p>}
        </section>
      )}
    </>
  );
}
const Num = ({ i, s }) => <span aria-label={`רמז ${i + 1}`} style={{ ...big, flex: "none", width: s, height: s, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: CLAY_DARK, color: PAPER, fontSize: s * 0.74 }}>{i + 1}</span>;

function TallBody({ riddle, clues, open, n, done, guess, setGuess, send, more, tell, say, tries, share, copied, result }) {
  const btn = (bg, fg, edge = INK) => ({ background: bg, color: fg, border: `3px solid ${edge}`, borderRadius: 12, fontWeight: 800, minHeight: "3.5rem", padding: "0 .8rem" });
  const answer = done && (
    <section role="status" className="salon-in rounded-2xl px-4 py-4 text-center" style={{ background: SAGE_LIGHT, border: `4px solid ${INK}` }}>
      <div data-answer="" style={{ ...big, color: CLAY_DARK, fontSize: `min(4.4rem, ${Math.min(17, Math.max(10, 170 / riddle.answer.length), 170 / Math.max(...riddle.answer.split(" ").map((x) => x.length)))}vw)`, overflowWrap: "anywhere", textWrap: "balance" }}>{riddle.answer}</div>
      <div data-result="" className="mt-2 font-extrabold" style={{ fontSize: "min(1.6rem, 6.6vw)", lineHeight: 1.2 }}>{result}</div>
      {riddle.explain && <p data-explain="" className="mb-0 mt-2 font-bold" style={{ fontSize: "min(1.2rem, 5vw)", lineHeight: 1.35, textWrap: "pretty" }}>{riddle.explain}</p>}
      <button data-share="" onClick={share} className="mt-3 w-full text-xl" style={{ ...btn(MUSTARD, INK), minHeight: "3.8rem" }}>לשתף את התוצאה</button>
      {copied && <p className="mb-0 mt-2 font-bold" style={{ overflowWrap: "anywhere" }}>{copied}</p>}
    </section>
  );
  return (
    <>
      {answer}
      <ol aria-label="הרמזים" className="m-0 flex list-none flex-col gap-2.5 p-0">
        {clues.slice(0, done ? n : open).map((c, i) => (
          <li key={i} data-clue="" className={`flex items-center gap-3 rounded-2xl px-3.5 py-3 ${i === open - 1 ? "salon-in" : ""}`} style={{ background: i < open ? PAPER : CREAM, border: `3px solid ${INK}` }}>
            <Num i={i} s={42} /><span className="font-extrabold" style={{ fontSize: "min(1.4rem, 5.6vw)", lineHeight: 1.3 }}>{c}</span>
          </li>
        ))}
      </ol>
      {!done && (
        <form onSubmit={send} className="flex flex-col gap-2.5">
          <label htmlFor="kitchen-guess" className="mt-1 font-extrabold" style={{ color: CREAM, fontSize: "min(1.3rem, 5.4vw)" }}>{LABEL}</label>
          <input id="kitchen-guess" value={guess} onChange={(e) => setGuess(e.target.value)} maxLength={60} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="send" className="w-full px-4 text-2xl" style={{ ...field, height: "3.9rem" }} />
          {say && <p key={tries} role="status" className="salon-pop m-0 font-extrabold" style={{ color: CREAM, fontSize: "min(1.1rem, 4.7vw)", lineHeight: 1.3 }}>{say}</p>}
          <div className="flex gap-2.5">
            <button type="submit" className="flex-[3]" style={{ ...btn(MUSTARD, INK), fontSize: "min(1.25rem, 5.2vw)" }}>זה הניחוש שלי</button>
            <button type="button" data-more="" onClick={open < n ? more : tell} className="flex-[2]" style={{ ...btn(open < n ? PAPER : "transparent", open < n ? INK : CREAM, open < n ? INK : CREAM), fontSize: "min(1.25rem, 5.2vw)" }}>{open < n ? "עוד רמז" : "גלו לי"}</button>
          </div>
          <p className="m-0 text-center font-bold" style={{ color: CREAM }}>{open === 1 ? "רמז אחד" : `${open} רמזים`} מתוך {n}</p>
        </form>
      )}
    </>
  );
}
