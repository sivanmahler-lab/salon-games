import React, { useEffect, useRef, useState } from "react";
import { PROVERBS } from "../../data/proverbs";
import { INK, CREAM, PAPER, MUSTARD, SAGE, SAGE_LIGHT, CLAY_DARK } from "../../art/people";
import { Stage, Person, WarmBackground, DISPLAY, at, useViewport } from "../warm/Art";
import { useScrollTop } from "../../utils/extras";
import { TO_HOME } from "../../utils/nav";

/* "משלימים פתגם", the first game of סלון רגוע (for older adults). One shared screen: no code, no names, no clock and no
   score. Half a saying and three endings; whatever is pressed, the whole saying is shown with a sentence about it. */

const DARK_SAGE = "#263B2E"; // the sage of this salon, in the evening
const look = (light) => (light
  ? { wall: SAGE, ink: INK, card: PAPER, cardInk: INK, mark: CLAY_DARK, opt: PAPER, line: INK, go: CLAY_DARK, goInk: PAPER, focus: CLAY_DARK, arch: SAGE_LIGHT }
  : { wall: DARK_SAGE, ink: CREAM, card: "#17251C", cardInk: PAPER, mark: "#F3CC84", opt: SAGE_LIGHT, line: CREAM, go: MUSTARD, goInk: INK, focus: PAPER, arch: "#3A5544" });

const ASK = "איך ממשיך הפתגם? בחרו אחת משלוש האפשרויות.";
const READ = "קראו יחד, ולחצו על ״עוד אחד״ לפתגם הבא.";
const RIGHT = ["נכון!", "בדיוק כך!", "יפה מאוד!"];
const OTHER = ["גם זה יפה! ואומרים כך:", "רעיון נחמד! והפתגם הוא:", "אפשר גם כך! ואומרים:"]; // never "wrong"
const PAUSE = 800; // a double press must not also press the button that takes the place of the first one

const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const newDeck = (last) => {
  const d = shuffle(PROVERBS);
  return d[0] === last ? [...d.slice(1), last] : d;
};
const deal = (deck) => ({ deck, p: deck[0], options: shuffle([deck[0].end, ...deck[0].wrong]), picked: null });
export const together = (n) => (n === 0 ? "אוספים פתגמים יחד" : n === 1 ? "אספנו יחד פתגם אחד" : `אספנו יחד ${n} פתגמים`);

export default function ProverbGame({ light, onHome }) {
  const [round, setRound] = useState(() => deal(newDeck()));
  const [count, setCount] = useState(0);
  const { w, h } = useViewport();
  const since = useRef(0); // when the screen last changed
  const box = useRef(null);
  const { p, options, picked } = round;
  useScrollTop(`${p.start}|${picked}`);

  // The TV remote and the keyboard always start from the first big button of the screen.
  useEffect(() => {
    since.current = Date.now();
    box.current?.querySelector("[data-main]")?.focus({ preventScroll: true });
  }, [p, picked]);
  const ready = () => Date.now() - since.current > PAUSE;

  const choose = (o) => {
    if (picked !== null || !ready()) return;
    setRound((r) => ({ ...r, picked: o }));
    setCount((n) => n + 1);
  };
  const next = () => {
    if (!ready()) return;
    setRound((r) => deal(r.deck.length > 1 ? r.deck.slice(1) : newDeck(r.p)));
  };
  // The arrows of a remote move between the buttons.
  const arrows = (e) => {
    const step = { ArrowDown: 1, ArrowLeft: 1, ArrowUp: -1, ArrowRight: -1 }[e.key];
    if (!step) return;
    const all = [...box.current.querySelectorAll("button")];
    const k = all.indexOf(document.activeElement);
    e.preventDefault();
    all[k < 0 ? 0 : (k + step + all.length) % all.length].focus();
  };

  const c = look(light);
  const right = picked === p.end;
  const say = picked === null ? "" : (right ? RIGHT : OTHER)[count % 3];
  const shared = { c, p, options, picked, right, say, count: together(count), choose, next, onHome };
  return (
    <div ref={box} onKeyDown={arrows} className="salon-calm">
      <style>{`.salon-calm .salon-warm :focus-visible { outline: 7px solid ${c.focus} !important; outline-offset: 5px !important; }`}</style>
      {w > h ? <Wide {...shared} /> : <Tall {...shared} />}
    </div>
  );
}

const Whole = ({ p, c }) => <>{p.start} <span style={{ color: c.mark }}>{p.end}</span></>;
// The largest letters that keep a line of this many signs inside this width.
const fit = (text, width, max) => Math.min(max, Math.floor(width / (text.length * 0.56)));

// The hostess of this salon. She smiles at every answer, and lifts her arms when it is the one in the saying.
const SMILE = "M-16-173Q0-168 16-173Q13-151 0-151Q-13-151-16-173z";
const Hostess = ({ picked, right, ...where }) => (
  <g transform={`translate(${where.x || 0} ${where.y || 0}) scale(${where.s || 1})`}>
    <Person look={5} pose={right ? "yes" : ""} />
    {picked !== null && !right && <><path d={SMILE} fill="#7C2A22" /><path d="M-13-171Q0-167 13-171L11-165Q0-162-11-165z" fill={PAPER} /></>}
  </g>
);

/* A TV, a computer or a phone held sideways: one picture that always fits, without scrolling. */
function Wide({ c, p, options, picked, right, say, count, choose, next, onHome }) {
  const small = Math.min(...options.map((o) => fit(o, 1130, 86)));
  const whole = `${p.start} ${p.end}`;
  const big = { borderRadius: 24, fontFamily: "Heebo, sans-serif", fontWeight: 800, cursor: "pointer" };
  return (
    <Stage sides={() => c.wall}>
      <button onClick={onHome} style={{ ...big, ...at(1500, 32, 370, 104), background: "transparent", color: c.ink, border: `5px solid ${c.line}`, fontSize: 46 }}>{TO_HOME}</button>
      <h1 style={{ ...at(560, 32, 800, 104), margin: 0, textAlign: "center", fontFamily: DISPLAY, fontWeight: 700, fontSize: 96, lineHeight: "104px", color: c.ink }}>משלימים פתגם</h1>
      <div role="status" style={{ ...at(50, 32, 560, 104), color: c.ink, fontSize: 42, lineHeight: "104px", textAlign: "left" }}>{count}</div>

      <svg aria-hidden="true" width="480" height="540" viewBox="0 0 480 540" style={{ position: "absolute", left: 50, top: 540 }}>
        <path d="M20 500V240A220 220 0 0 1 460 240V500z" fill={c.arch} />
        <Hostess picked={picked} right={right} x={240} y={455} s={1.3} />
        <rect x="0" y="440" width="480" height="100" fill={INK} />
        <path d="M352 384h62v34a22 22 0 0 1-22 22h-18a22 22 0 0 1-22-22zM414 394h12a12 12 0 0 1 0 26h-12" fill={CLAY_DARK} stroke={INK} strokeWidth="4" />
        <rect x="0" y="440" width="480" height="10" fill={MUSTARD} />
      </svg>

      {picked === null ? (
        <div key={p.start} className="salon-in">
          <div style={{ ...at(50, 166, 1820, 290), background: c.card, color: c.cardInk, border: `6px solid ${c.line}`, borderRadius: 28, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
            <h2 style={{ margin: 0, fontWeight: 900, fontSize: fit(`${p.start} …`, 1680, 150), lineHeight: 1.15, whiteSpace: "nowrap" }}>{p.start} <span style={{ color: c.mark }}>…</span></h2>
          </div>
          <p style={{ ...at(590, 466, 1280, 74), margin: 0, color: c.ink, fontSize: 48, fontWeight: 700, lineHeight: "74px", textAlign: "center" }}>{ASK}</p>
          {options.map((o, k) => (
            <button key={o} data-main={k === 0 ? "" : undefined} data-option="" onClick={() => choose(o)} style={{ ...big, ...at(590, 552 + k * 172, 1280, 144), background: c.opt, color: INK, border: `6px solid ${c.line}`, fontSize: small, lineHeight: 1.1, whiteSpace: "nowrap" }}>{o}</button>
          ))}
        </div>
      ) : (
        <div key="whole" className="salon-in">
          <div style={{ ...at(50, 166, 1820, 350), background: c.card, color: c.cardInk, border: `6px solid ${c.line}`, borderRadius: 28, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, textAlign: "center", padding: "0 50px" }} role="status">
            <div data-say="" style={{ fontSize: 56, fontWeight: 700, lineHeight: 1.2 }}>{say}</div>
            <h2 data-whole="" style={{ margin: 0, fontWeight: 900, fontSize: whole.length > 24 ? Math.min(104, fit(whole, 3000, 104)) : 124, lineHeight: 1.14, textWrap: "balance" }}><Whole p={p} c={c} /></h2>
          </div>
          <div style={{ ...at(590, 530, 1280, 230), display: "flex", alignItems: "center", justifyContent: "center", color: c.ink, textAlign: "center" }}>
            <p data-why="" style={{ margin: 0, fontSize: 54, fontWeight: 700, lineHeight: 1.3, textWrap: "balance" }}>{p.why}</p>
          </div>
          <button data-main="" data-next="" onClick={next} style={{ ...big, ...at(590, 774, 1280, 184), background: c.go, color: c.goInk, border: `6px solid ${c.line}`, fontSize: 104, fontWeight: 900, lineHeight: 1 }}>עוד אחד</button>
          <p style={{ ...at(590, 974, 1280, 74), margin: 0, color: c.ink, fontSize: 46, fontWeight: 700, lineHeight: "74px", textAlign: "center" }}>{READ}</p>
        </div>
      )}
    </Stage>
  );
}

/* A phone or a tablet held upright. */
function Tall({ c, p, options, picked, right, say, count, choose, next, onHome }) {
  const big = { borderRadius: 18, fontWeight: 800, border: `3px solid ${c.line}`, width: "100%" };
  const tall = useViewport().h >= 700; // on a short phone the words come before the picture
  const card = { background: c.card, color: c.cardInk, border: `3px solid ${c.line}`, borderRadius: 20 };
  return (
    <div className="salon-warm relative z-10 mx-auto flex min-h-[100dvh] max-w-2xl flex-col gap-2.5 px-4" style={{ color: c.ink, paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 14px)" }}>
      <WarmBackground color={c.wall} />
      <header className="sticky top-0 z-10 -mx-4 flex items-center justify-between gap-2 px-4 pb-2" style={{ background: c.wall, paddingTop: "calc(env(safe-area-inset-top, 0px) + 10px)" }}>
        <h1 style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 700, fontSize: "min(2.5rem, 8.4vw)", lineHeight: 1, whiteSpace: "nowrap" }}>משלימים פתגם</h1>
        <button onClick={onHome} className="shrink-0 px-3 font-extrabold" style={{ border: `3px solid ${c.line}`, borderRadius: 14, minHeight: 52, fontSize: "min(1.2rem, 4.6vw)", color: c.ink, background: "transparent", whiteSpace: "nowrap" }}>{TO_HOME}</button>
      </header>
      {picked === null ? (
        <div key={p.start} className="salon-in flex flex-1 flex-col gap-3">
          <div className="flex flex-1 items-center justify-center px-3 py-3 text-center" style={{ ...card, minHeight: "7rem" }}>
            <h2 style={{ margin: 0, fontWeight: 900, fontSize: p.start.length < 15 ? "min(3.7rem, 15vw)" : "min(2.9rem, 12vw)", lineHeight: 1.2, textWrap: "balance" }}>{p.start} <span style={{ color: c.mark }}>…</span></h2>
          </div>
          <p className="text-center font-bold" style={{ margin: 0, fontSize: "min(1.3rem, 5.4vw)", lineHeight: 1.3, textWrap: "balance" }}>{ASK}</p>
          <div className="flex flex-col gap-3.5">
            {options.map((o, k) => (
              <button key={o} data-main={k === 0 ? "" : undefined} data-option="" onClick={() => choose(o)} className="px-3 py-2" style={{ ...big, background: c.opt, color: INK, minHeight: "clamp(4rem, 11dvh, 5.4rem)", fontSize: "min(1.85rem, 7.6vw)", lineHeight: 1.15 }}>{o}</button>
            ))}
          </div>
        </div>
      ) : (
        <div key="whole" className="salon-in flex flex-1 flex-col gap-3">
          <div role="status" className="flex flex-1 flex-col items-center justify-center gap-2 px-3 py-4 text-center" style={card}>
            {tall && <svg aria-hidden="true" viewBox="-110 -290 220 185" height="132" style={{ flex: "none" }}><Hostess picked={picked} right={right} /></svg>}
            <div data-say="" className="font-bold" style={{ fontSize: "min(1.45rem, 6vw)", lineHeight: 1.2 }}>{say}</div>
            <h2 data-whole="" style={{ margin: 0, fontWeight: 900, fontSize: p.start.length + p.end.length < 26 ? "min(3.1rem, 12.5vw)" : "min(2.4rem, 10vw)", lineHeight: 1.2, textWrap: "balance" }}><Whole p={p} c={c} /></h2>
          </div>
          <p data-why="" className="text-center font-bold" style={{ margin: 0, fontSize: "min(1.4rem, 5.8vw)", lineHeight: 1.35, textWrap: "balance" }}>{p.why}</p>
          <button data-main="" data-next="" onClick={next} style={{ ...big, background: c.go, color: c.goInk, minHeight: "clamp(5rem, 13dvh, 6.5rem)", fontSize: "min(2.7rem, 11vw)", fontWeight: 900 }}>עוד אחד</button>
          <p className="text-center font-bold" style={{ margin: 0, fontSize: "min(1.15rem, 4.9vw)", lineHeight: 1.3, textWrap: "balance" }}>{READ}</p>
        </div>
      )}
      <div role="status" className="text-center font-extrabold" style={{ fontSize: "min(1.2rem, 5vw)", lineHeight: 1.3 }}>{count}</div>
    </div>
  );
}
