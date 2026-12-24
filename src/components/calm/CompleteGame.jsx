import React, { useEffect, useRef, useState } from "react";
import { PROVERBS } from "../../data/proverbs";
import { SONGS } from "../../data/songs";
import { THEN } from "../../data/thenCards";
import { firstCards } from "../../data/firstCards";
import { THINGS } from "../../art/things";
import { INK, CREAM, PAPER, MUSTARD, CLAY, CLAY_DARK } from "../../art/people";
import { Stage, Person, WarmBackground, DISPLAY, at, useViewport } from "../warm/Art";
import { frieze, fit, fitText } from "../warm/Table";
import { calmStarted } from "../../utils/notify";
import { useScrollTop } from "../../utils/extras";
import { TO_CALM, TO_STORE, TO_HOME } from "../../utils/nav";
import { look, storeLook, WAVES, moveByArrows } from "./room";
import { YEAR_CARDS, MONTHS } from "../../data/year2026";

/* The games of סלון רגוע (for older adults): "משלימים פתגם", "ממשיכים את השיר", "אז והיום", "מה קדם למה?" and a mix of
   them all. One shared screen: no code, no names, no clock and no score. A beginning and three endings (or two); whatever is pressed, the whole is shown with a sentence.
   The room is the one of every other game (a band with the name, one line that says what happens now, people on the
   sofa, a table with a cloth), painted in the sage of this salon. */

const raw = (html) => ({ dangerouslySetInnerHTML: { __html: html } });
const RIGHT = ["נכון!", "בדיוק כך!", "יפה מאוד!"];
// What is different between the games. `other` is said after another ending was chosen, and never says "wrong".
const GAMES = {
  proverbs: {
    title: "משלימים פתגם", cards: (level) => PROVERBS[level], count: ["אוספים פתגמים יחד", "אספנו יחד פתגם אחד", (n) => `אספנו יחד ${n} פתגמים`],
    ask: "איך ממשיך הפתגם? בחרו אחת משלוש האפשרויות.", read: "קראו יחד, ולחצו על ״עוד אחד״ לפתגם הבא.",
    other: ["גם זה יפה! ואומרים כך:", "רעיון נחמד! והפתגם הוא:", "אפשר גם כך! ואומרים:"],
  },
  songs: {
    title: "ממשיכים את השיר", cards: (level) => SONGS[level], count: ["אוספים שירים יחד", "אספנו יחד שיר אחד", (n) => `אספנו יחד ${n} שירים`],
    ask: "איך זה ממשיך? בחרו אחת משלוש האפשרויות.", read: "מכירים? שירו יחד, ולחצו על ״עוד אחד״ לשיר הבא.",
    other: ["גם זה יפה! והשיר הוא:", "רעיון נחמד! והשיר הוא:", "אפשר גם כך! והשיר הוא:"],
  },
  then: { // a question instead of a beginning, sometimes with a drawing of a thing
    title: "אז והיום", cards: (level) => THEN[level], question: true, count: ["אוספים זיכרונות יחד", "אספנו יחד זיכרון אחד", (n) => `אספנו יחד ${n} זיכרונות`],
    ask: "מה התשובה? בחרו אחת משלוש האפשרויות.", read: "ספרו זה לזה, ולחצו על ״עוד אחד״ לכרטיס הבא.",
    other: ["גם זה יפה! והתשובה היא:", "רעיון נחמד! והתשובה היא:", "אפשר היה לחשוב! והתשובה היא:"],
  },
  first: { // two things that happened, and which of them came first
    title: "מה קדם למה?", cards: firstCards, question: true, count: ["נזכרים יחד", "נזכרנו יחד פעם אחת", (n) => `נזכרנו יחד ${n} פעמים`],
    ask: "מה מהשניים היה קודם? בחרו אחד.", read: "ספרו זה לזה, ולחצו על ״עוד אחד״ לזוג הבא.",
    other: ["גם זה היה מזמן! וקודם היה:", "אפשר היה לחשוב! וקודם היה:", "קשה לזכור! וקודם היה:"],
  },
};
// "קצת מהכול": the cards of all the games together, each with the words of its own game.
const KINDS = Object.keys(GAMES);
const MIX = { title: "קצת מהכול", count: ["קצת מכל משחק", "עשינו יחד כרטיס אחד", (n) => `עשינו יחד ${n} כרטיסים`], read: "ספרו זה לזה, ולחצו על ״עוד אחד״ לכרטיס הבא." };
// "מה קרה השנה" of the storeroom: not a game of סלון רגוע. From January to December, once, and then it is over (onDone).
const YEAR_GAME = {
  title: "מה קרה השנה?", question: true, look: storeLook, lobby: TO_STORE,
  count: (n, hits, p) => (n === 0 ? `${MONTHS[p.month - 1]} 2026` : `${MONTHS[p.month - 1]}. זכרנו ${hits} מתוך ${n}`),
  ask: "זוכרים? בחרו אחת משלוש האפשרויות.", read: "מי זכר ראשון? לחצו על ״עוד אחד״, והשנה ממשיכה.",
  other: ["כמעט! והתשובה היא:", "הייתה שנה ארוכה! והתשובה היא:", "מי זוכר הכול? והתשובה היא:"],
};
const PAUSE = 800; // a double press must not also press the button that takes the place of the first one

const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const cardsOf = (kind, level) => shuffle(GAMES[kind].cards(level)).map((c) => ({ ...c, kind }));
const newDeck = (game, level, last) => {
  if (game === "year") return YEAR_CARDS;
  let d;
  if (game === "mix") { // one card of every game, in another order every time
    const piles = KINDS.map((k) => cardsOf(k, level));
    d = Array.from({ length: Math.min(...piles.map((x) => x.length)) }, (_, i) => shuffle(piles.map((x) => x[i]))).flat();
  } else d = cardsOf(game, level);
  return last && d[0].start + d[0].end === last.start + last.end ? [...d.slice(1), d[0]] : d;
};
const deal = (deck) => ({ deck, p: deck[0], options: shuffle([deck[0].end, ...deck[0].wrong]), picked: null });
const together = ([none, one, many], n) => (n === 0 ? none : n === 1 ? one : many(n));

export default function CompleteGame({ game, level, light, onLobby, lobbyName, onHome, onDone }) {
  const [round, setRound] = useState(() => deal(newDeck(game, level)));
  const [count, setCount] = useState(0);
  const [hits, setHits] = useState(0); // how many were remembered; said only in "מה קרה השנה"
  const { w, h } = useViewport();
  const since = useRef(0); // when the screen last changed
  const box = useRef(null);
  const { p, options, picked } = round;
  const g = game === "year" ? YEAR_GAME : game === "mix" ? { ...GAMES[p.kind], ...MIX } : GAMES[game];
  useScrollTop(`${p.start}|${p.why}|${picked}`);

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
    if (count === 0) calmStarted(game);
    if (o === p.end) setHits((n) => n + 1);
  };
  const next = () => {
    if (!ready()) return;
    if (onDone && round.deck.length === 1) { onDone({ hits, total: count }); return; }
    setRound((r) => deal(r.deck.length > 1 ? r.deck.slice(1) : newDeck(game, level, r.p)));
  };
  const c = (g.look || look)(light);
  const right = picked === p.end;
  const say = picked === null ? "" : (right ? RIGHT : g.other)[count % 3];
  const shared = { c, g, p, options, picked, right, say, count: typeof g.count === "function" ? g.count(count, hits, p) : together(g.count, count), lobby: lobbyName || g.lobby || TO_CALM, choose, next, onLobby, onHome };
  return (
    <div ref={box} onKeyDown={(e) => moveByArrows(e, box.current)} className="salon-calm">
      <style>{`.salon-calm .salon-warm :focus-visible { outline: 8px solid ${c.ring} !important; outline-offset: 4px !important; } .salon-calm .salon-warm header :focus-visible { outline-color: ${CLAY_DARK} !important; }`}</style>
      {w > h ? <Wide {...shared} /> : <Tall {...shared} />}
    </div>
  );
}

const Thing = ({ id, ...rest }) => <svg aria-hidden="true" viewBox="-104 -104 208 208" {...rest} {...raw(THINGS[id])} />;
const Whole = ({ p, c }) => <>{p.start} <span style={{ color: c.mark }}>{p.end}</span></>;

const Words = ({ g, p, c, ask }) => {
  if (g.question) return ask ? p.start : <span style={{ color: c.mark }}>{p.end}</span>;
  return ask ? <>{p.start} <span style={{ color: c.mark }}>…</span></> : <Whole p={p} c={c} />;
};

/* The people on the sofa smile at every answer, and lift their arms when it is the one in the saying. */
const SMILE = `<path d="M-16-173Q0-168 16-173Q13-151 0-151Q-13-151-16-173z" fill="#7C2A22"/><path d="M-13-171Q0-167 13-171L11-165Q0-162-11-165z" fill="${PAPER}"/>`;
function Guest({ who, x, y, s, picked, right, k, still }) {
  return (
    <g className={right && !still ? "salon-jump" : undefined} style={right && !still ? { animationDelay: `${k * 0.09}s` } : undefined}>
      <Person look={who} x={x} y={y} s={s} pose={right ? "yes" : ""} />
      {picked !== null && !right && <g transform={`translate(${x} ${y}) scale(${s})`} {...raw(SMILE)} />}
    </g>
  );
}
const GUESTS = [5, 4, 8, 10];

const TOP = 560; // where the table starts
const SOFA = `<rect x="70" y="${TOP - 90}" width="1780" height="150" rx="26" fill="${CLAY_DARK}"/>${[34, 1826].map((a) => `<path d="M${a} ${TOP + 40}V${TOP - 40}A30 30 0 0 1 ${a + 60} ${TOP - 40}V${TOP + 40}z" fill="${CLAY}"/><circle cx="${a + 30}" cy="${TOP - 40}" r="19" fill="${MUSTARD}"/><circle cx="${a + 30}" cy="${TOP - 40}" r="9" fill="${CLAY}"/>`).join("")}`;
/* A TV, a computer or a phone held sideways: one picture that always fits, without scrolling. */
function Wide({ c, g, p, options, picked, right, say, count, lobby, choose, next, onLobby, onHome }) {
  const ask = picked === null;
  const what = p.pic && p.start.startsWith("מה החפץ"); // the drawing is the whole question
  const text = g.question ? (ask ? p.start : p.end) : ask ? `${p.start} …` : `${p.start} ${p.end}`;
  const two = options.length === 2;
  const bw = two ? 873 : 572; // the width of an answer
  const z = Math.min(...options.map((o) => optionSize(o, bw - 52, 250, 100)));
  const card = { border: `5px solid ${INK}`, borderRadius: 18, color: INK, fontFamily: "Heebo, sans-serif", fontWeight: 800, cursor: "pointer", textAlign: "center" };
  const paper = { borderRadius: 18, background: PAPER, color: INK, boxShadow: "0 8px 0 rgba(27,16,10,.35)", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" };
  return (
    <Stage sides={(wide) => (wide ? `linear-gradient(${c.band} 12%, ${INK} 12%, ${INK} 12.8%, ${c.wall} 12.8%)` : `linear-gradient(${c.band} 50%, ${c.wood} 50%)`)}>
      <svg aria-hidden="true" width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        <defs {...raw(WAVES)} />
        <rect width="1920" height="1080" fill={c.wall} /><rect y="136" width="1920" height="944" fill="url(#calmwall)" opacity={c.waves} />
        <rect width="1920" height="136" fill={c.band} /><rect y="130" width="1920" height="8" fill={INK} />
        <g {...raw(SOFA)} />
        {GUESTS.map((who, k) => <Guest key={who} who={who} k={k} x={[1785, 1625, 295, 135][k]} y={TOP + 54} s={1} picked={picked} right={right} />)}
        <g {...raw(`<rect x="20" y="${TOP}" width="1880" height="${1064 - TOP}" rx="18" fill="${c.wood}"/><rect x="38" y="${TOP + 10}" width="1844" height="${1036 - TOP}" rx="8" fill="${c.cloth}"/><g transform="translate(78 ${TOP + 14})">${FRIEZE}</g><g transform="translate(78 1042) scale(1 -1)">${FRIEZE}</g>`)} />
      </svg>

      <header style={{ ...at(50, 8, 1820, 118), display: "flex", justifyContent: "space-between", alignItems: "center", gap: 24, color: INK }}>
        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          <h1 style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 700, fontSize: 120, lineHeight: 1, whiteSpace: "nowrap" }}>{g.title}</h1>
          <div role="status" style={{ fontWeight: 800, fontSize: 42, whiteSpace: "nowrap" }}>{count}</div>
        </div>
        <div style={{ display: "flex", gap: 20 }}>
          {[[lobby, onLobby], [TO_HOME, onHome]].map(([name, go]) => <button key={name} onClick={go} style={{ font: "800 42px Heebo, sans-serif", lineHeight: "58px", whiteSpace: "nowrap", color: INK, background: "transparent", border: `4px solid ${INK}`, borderRadius: 12, padding: "14px 30px", cursor: "pointer" }}>{name}</button>)}
        </div>
      </header>
      <div data-say="" role="status" key={say || "ask"} className={ask ? "" : "salon-pop"} style={{ ...at(400, 150, 1120, 76), display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 46, lineHeight: 1, whiteSpace: "nowrap", color: CREAM, background: ask ? INK : CLAY_DARK, borderRadius: 12, border: `5px solid ${INK}` }}>{ask ? g.ask : say}</div>

      <div data-card="" role="status" style={{ ...paper, ...at(400, 244, 1120, 300), padding: "0 30px", gap: 40 }}>
        {p.pic && <Thing id={p.pic} width="280" height="280" style={{ flex: "none" }} />}
        <div>
        {g.question && !ask && !what && <div style={{ fontWeight: 800, fontSize: Math.min(46, fitText(p.start, p.pic ? 690 : 1000, 100, 46, 34)), lineHeight: 1.2, marginBottom: 14, textWrap: "balance" }}>{p.start}</div>}
        <h2 key={text} data-whole={ask ? undefined : ""} className="salon-in" style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 700, fontSize: p.pic ? fit(text, 690, what || ask ? 200 : 150, what || ask ? 260 : 150) : g.question && !ask ? fit(text, 1000, 190, 200) : fit(text, 1000, 230, 276), lineHeight: 1, textWrap: "balance" }}><Words {...{ g, p, c, ask }} /></h2>
        </div>
      </div>

      {ask ? options.map((o, k) => (
        <button key={o} data-main={k === 0 ? "" : undefined} data-option="" onClick={() => choose(o)} className="salon-in" style={{ ...card, ...at(1842 - bw - k * (bw + (two ? 18 : 30)), TOP + 58, bw, 380), background: PAPER, padding: "10px 20px", fontSize: z, lineHeight: 1.15, textWrap: "balance" }}>{o}</button>
      )) : (
        <div className="salon-in">
          <div data-why-box="" style={{ ...paper, ...at(700, TOP + 58, 1142, 290), padding: "10px 40px" }}>
            <p data-why="" style={{ margin: 0, fontWeight: 800, fontSize: whySize(p.why), lineHeight: 1.2, textWrap: "balance", whiteSpace: "pre-line" }}>{p.why}</p>
          </div>
          <button data-main="" data-next="" onClick={next} style={{ ...card, ...at(78, TOP + 58, 592, 290), background: MUSTARD, fontFamily: DISPLAY, fontWeight: 700, fontSize: 190, lineHeight: 1 }}>עוד אחד</button>
          <p style={{ ...at(78, TOP + 368, 1764, 70), margin: 0, color: c.onCloth, fontSize: 48, fontWeight: 800, lineHeight: "70px", textAlign: "center" }}>{g.read}</p>
        </div>
      )}
    </Stage>
  );
}
const FRIEZE = frieze(1764, 14);
const whySize = (why) => (why.includes("\n") ? Math.min(66, Math.floor(1050 / (0.55 * Math.max(...why.split("\n").map((x) => x.length))))) : fitText(why, 1050, 250, 66, 40));
// Large letters on as many lines as fit, and never a word that is wider than its card.
function optionSize(text, w, h, max) {
  const longest = Math.max(...text.split(" ").map((x) => x.length));
  return Math.min(fitText(text, w, h, max, 44), Math.floor(w / (0.62 * longest)));
}

const Edge = ({ flip }) => <svg aria-hidden="true" height="10" width="100%" style={{ display: "block", transform: flip ? "scaleY(-1)" : undefined }}><g {...raw(EDGE)} /></svg>;
const EDGE = frieze(1400, 10);

/* A phone or a tablet held upright. */
function Tall({ c, g, p, options, picked, right, say, count, lobby, choose, next, onLobby, onHome }) {
  const ask = picked === null;
  const what = p.pic && p.start.startsWith("מה החפץ"); // the drawing is the whole question
  const { w, h } = useViewport();
  const roomy = h >= 740; // on a short phone the words come before the picture
  const card = { border: `3px solid ${INK}`, borderRadius: 16, color: INK, fontWeight: 800, width: "100%" };
  const text = g.question ? (ask ? p.start : p.end) : ask ? `${p.start} …` : `${p.start} ${p.end}`;
  const cw = Math.min(w, 672) - 64 - (p.pic ? Math.min(w * 0.38, h * 0.24, 260) + 12 : 0);
  const max = Math.min(w * (roomy ? 0.21 : 0.17), 150);
  const lines = text.length > 30 ? 3 : 2;
  const longest = Math.max(...text.split(" ").map((x) => x.length));
  const z = Math.min(max, p.pic ? (cw - 12) / (0.5 * longest) : max, Math.max(fit(text, cw, max), cw / (0.365 * (text.length / lines + 3))));
  return (
    <div className="salon-warm relative z-10 mx-auto flex min-h-[100dvh] max-w-2xl flex-col" style={{ color: INK }}>
      <WarmBackground color={c.wall} />
      <header className="sticky top-0 z-20 flex items-center justify-between gap-2 px-4" style={{ background: c.band, borderBottom: `4px solid ${INK}`, paddingTop: "calc(env(safe-area-inset-top, 0px) + 7px)", paddingBottom: 7 }}>
        <h1 style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 700, fontSize: `min(3rem, ${g.title.length > 13 ? 10.4 : 12.5}vw)`, lineHeight: 1, whiteSpace: "nowrap" }}>{g.title}</h1>
        <button onClick={onLobby} className="shrink-0 rounded-xl px-3 font-extrabold" style={{ border: `2px solid ${INK}`, minHeight: 50, fontSize: "min(1.1rem, 4.4vw)", color: INK, background: "transparent", whiteSpace: "nowrap" }}>{lobby}</button>
      </header>
      <div className="px-4 pt-3">
        <div data-say="" role="status" key={say || "ask"} className={`${ask ? "" : "salon-pop"} flex items-center justify-center rounded-xl px-3 py-2 text-center font-extrabold`} style={{ background: ask ? INK : CLAY_DARK, color: CREAM, fontSize: "min(1.25rem, 5.2vw)", lineHeight: 1.25, textWrap: "balance" }}>{ask ? g.ask : say}</div>
      </div>
      {roomy ? (
        <svg aria-hidden="true" viewBox="0 0 390 112" width="100%" className="mt-3 shrink-0" style={{ display: "block", maxHeight: "24dvh" }}>
          <g {...raw(`<rect x="24" y="62" width="342" height="60" rx="12" fill="${CLAY_DARK}"/>`)} />
          {GUESTS.map((who, k) => <Guest key={who} who={who} k={k} x={330 - k * 90} y={134} s={0.46} still picked={picked} right={right} />)}
        </svg>
      ) : <div className="h-3 shrink-0" />}
      <section className="flex flex-1 flex-col" style={{ background: c.cloth, borderTop: `6px solid ${INK}`, borderBottom: `6px solid ${INK}` }}>
        <Edge />
        <div className="flex flex-1 flex-col gap-2.5 px-4 py-2">
          <div data-card="" role="status" className="flex flex-1 items-center justify-center gap-3 rounded-2xl px-3 py-2 text-center" style={{ background: PAPER, minHeight: "6rem" }}>
            {p.pic && <Thing id={p.pic} style={{ flex: "none", width: "min(38vw, 24dvh, 260px)" }} />}
            <div className="min-w-0">
            {g.question && !ask && !what && <div className="mb-2 font-extrabold" style={{ fontSize: "min(1.2rem, 5vw)", lineHeight: 1.25, textWrap: "balance" }}>{p.start}</div>}
            <h2 key={text} data-whole={ask ? undefined : ""} className="salon-in" style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 700, fontSize: z, lineHeight: 1, textWrap: "balance" }}><Words {...{ g, p, c, ask }} /></h2>
            </div>
          </div>
          {ask ? options.map((o, k) => (
            <button key={o} data-main={k === 0 ? "" : undefined} data-option="" onClick={() => choose(o)} className="salon-in px-3 py-1.5" style={{ ...card, background: PAPER, minHeight: "clamp(3.8rem, 10.5dvh, 5.4rem)", fontSize: "min(1.9rem, 7.8vw)", lineHeight: 1.12 }}>{o}</button>
          )) : (
            <>
              <p data-why="" className="salon-in rounded-2xl px-4 py-3 text-center" style={{ margin: 0, background: PAPER, fontWeight: 800, fontSize: "min(1.45rem, 6vw)", lineHeight: 1.3, textWrap: "balance", whiteSpace: "pre-line" }}>{p.why}</p>
              <button data-main="" data-next="" onClick={next} className="salon-in" style={{ ...card, background: MUSTARD, minHeight: "clamp(5rem, 13dvh, 6.5rem)", fontFamily: DISPLAY, fontWeight: 700, fontSize: "min(4rem, 17vw)", lineHeight: 1 }}>עוד אחד</button>
            </>
          )}
        </div>
        <Edge flip />
      </section>
      <div className="px-4 pt-2 text-center font-extrabold" style={{ fontSize: "min(1.15rem, 4.8vw)", lineHeight: 1.3, paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 10px)", textWrap: "balance" }}>
        {!ask && <p style={{ margin: 0 }}>{g.read}</p>}
        <div className="mt-1 flex items-center justify-between gap-3">
          <div role="status">{count}</div>
          <button onClick={onHome} className="shrink-0 rounded-xl px-3.5 font-extrabold" style={{ border: `2px solid ${INK}`, minHeight: 46, fontSize: "min(1.1rem, 4.4vw)", color: INK, background: "transparent" }}>{TO_HOME}</button>
        </div>
      </div>
    </div>
  );
}
