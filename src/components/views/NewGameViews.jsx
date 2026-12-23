import React, { useState, useEffect } from "react";
import { Home, ArrowLeft, RefreshCw, SkipForward } from "lucide-react";
import { COLORS } from "../../constants/theme";
import { Btn } from "../common/UIComponents";
import { gameColor } from "../common/GameLook";
import { boggleIndex, wordPoints, showHeb, fiveNextTarget, fiveSkipTarget } from "../../game/newGames";
import { notInDict, maybePrefixed } from "../../data/boggleDict";

/* Screens of the two newer games: "המתחזה" (imposter) and Hebrew Boggle.
   The host screen never shows the secret word or who the imposter is (until the reveal). */

const nameOf = (room, id) => room.players.find((p) => p.id === id)?.name || "?";

/* ============================ BOGGLE ============================ */
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/* One step of building a word on the board.
   tap: pressing the last letter again takes it back; a neighbouring free letter is added.
   slide (finger dragged over the board): a neighbouring free letter is added, sliding back onto the
   letter before the last takes the last one back. */
export function pathStep(path, i, slide) {
  const last = path[path.length - 1];
  if (!slide && last === i) return path.slice(0, -1);
  if (slide && path.length > 1 && path[path.length - 2] === i) return path.slice(0, -1);
  if (!path.includes(i) && (!path.length || adjacent(last, i))) return [...path, i];
  return path;
}

/* Where each cube is while it is shaken: near the middle of the board, turned (x and y in cubes, r in degrees). */
const SHAKEN = [[.5, -.4, 38], [-.6, .2, -52], [.3, .7, 17], [-.2, -.8, -24], [.9, .1, 61], [-.9, -.5, 12], [.1, .3, -41], [.7, -.9, 29], [-.4, .9, -66], [.6, .5, 8], [-1, .4, 47], [.2, -.2, -15], [-.7, -.9, 55], [1, .8, -33], [-.1, .6, 22], [.4, -.6, -58]];
// From its own place to where it is shaken. The board reads from right to left, so the first cube is the rightmost.
const cubeFrom = (i) => {
  const [x, y, r] = SHAKEN[i];
  return { "--x": `${((i % 4) - 1.5 + x) * 104}%`, "--y": `${(1.5 - Math.floor(i / 4) + y) * 104}%`, "--r": `${r}deg` };
};
/* In the display font ס is a box with one round corner, and reads as a final ם. This one has the same top and the same
   weight, and a round bottom and a round opening. Drawn on the font's own grid: 404 wide, 600 high. */
const Letter = ({ l }) => (l === "ס"
  ? <svg aria-hidden="true" viewBox="0 0 404 600" style={{ height: ".6em", width: ".404em", marginTop: ".085em" }}><path fillRule="evenodd" fill="currentColor" d="M42 0H388V318Q388 606 217 606Q46 606 46 318V133H20zM182 133V318Q182 472 217 472Q252 472 252 318V133z" /></svg>
  : l);
export function BoardGrid({ board, size = "min(60vw, 38vh)", onTap, onSlide, onSlideEnd, path = [], dim, tv, mix }) {
  const drag = React.useRef(null);
  // Finger on the board: the cell under the finger (only near its middle, so a diagonal move does not catch a corner).
  const cellAt = (e) => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.("[data-cell]");
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    return Math.hypot(dx, dy) <= r.width * 0.42 ? Number(el.dataset.cell) : null;
  };
  const live = !!onTap;
  const handlers = live ? {
    onPointerDown: (e) => {
      const i = cellAt(e);
      if (i === null) return;
      e.preventDefault();
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* not supported */ }
      drag.current = { last: i, moved: false };
      onTap(i);
    },
    onPointerMove: (e) => {
      const d = drag.current;
      if (!d || !onSlide) return;
      const i = cellAt(e);
      if (i === null || i === d.last) return;
      d.last = i;
      d.moved = true;
      onSlide(i);
    },
    onPointerUp: () => {
      const d = drag.current;
      drag.current = null;
      if (d?.moved && onSlideEnd) onSlideEnd();
    },
    onPointerCancel: () => { drag.current = null; },
  } : {};
  const grid = (
    <div className={`grid shrink-0 grid-cols-4 ${tv ? "gap-2.5" : "gap-1.5"}`} style={{ width: size, height: size, gridTemplateRows: "repeat(4, minmax(0, 1fr))", touchAction: live ? "none" : undefined, userSelect: "none", WebkitUserSelect: "none" }} {...handlers}>
      {board.map((l, i) => {
        const on = path.includes(i);
        return (
          <button
            key={i}
            type="button"
            data-cell={i}
            disabled={!live}
            aria-label={`${l}${on ? ", נבחרה" : ""}`}
            onKeyDown={live ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onTap(i); } } : undefined}
            className={`flex min-h-0 items-center justify-center overflow-hidden font-black ${mix ? "salon-cube" : ""} ${tv ? "rounded-2xl" : "rounded-xl"}`}
            style={{ ...(mix && cubeFrom(i)), ...(tv
              ? { background: "#FFFAEE", color: "#3B2318", fontSize: `calc(${size} / 5)`, fontFamily: "Karantina, Heebo, sans-serif", border: "2px solid #3B2318", boxShadow: `inset 0 calc(${size} / -64) 0 #E3D3AE, 0 calc(${size} / 100) 0 rgba(27,16,10,.35)` }
              : { background: on ? "#E6AC45" : "#FFFAEE", color: "#3B2318", fontSize: `calc(${size} / 5)`, fontFamily: "Karantina, Heebo, sans-serif", opacity: dim ? 0.4 : 1, border: "2px solid #3B2318", boxShadow: `inset 0 -5px 0 ${on ? "#C98F2E" : "#E3D3AE"}` }) }}
          >
            {mix ? <span className="salon-letter"><Letter l={l} /></span> : <Letter l={l} />}
          </button>
        );
      })}
    </div>
  );
  return grid;
}

/* A player's words after the round, in two groups: the words that gave points (✓ and the points) and the ones that
   did not (✗, faded, with the reason). A sign and a heading, not only a colour. `onToggle` lets the host delete or
   restore a word by pressing it. */
export function BoggleWords({ words, B, dict, onToggle, big }) {
  const idx = boggleIndex(B);
  const sorted = [...words].sort((a, b) => [...b].length - [...a].length || a.localeCompare(b, "he"));
  const shared = (w) => (idx[w] || []).length > 1;
  const dead = (w) => shared(w) || B.removed.includes(w);
  const counted = sorted.filter((w) => !dead(w));
  const not = sorted.filter(dead);
  const total = counted.reduce((sum, w) => sum + wordPoints(w), 0);
  const cls = `inline-flex items-center gap-1.5 rounded-lg border-2 font-bold ${big ? "px-3 py-1 text-[length:var(--words,1.1rem)] leading-tight" : "px-2 py-0.5 text-base"}`;
  const chip = (w) => {
    const off = dead(w);
    const flag = off ? null : notInDict(dict, w) ? "לא במילון" : maybePrefixed(dict, w) ? "אולי תחילית" : null;
    const body = (
      <>
        <span aria-hidden="true" className="font-black" style={{ color: off ? COLORS.coral : COLORS.emerald }}>{off ? "✗" : "✓"}</span>
        <span style={{ textDecoration: off ? "line-through" : "none" }}>{showHeb(w)}</span>
        {off ? <span className="text-[.75em]">{shared(w) ? "כפולה" : "נמחקה"}</span> : <bdi dir="ltr" className="font-black" style={{ color: COLORS.emerald }}>+{wordPoints(w)}</bdi>}
        {flag && <span className="text-[.75em]" style={{ color: COLORS.amber }}>{flag}</span>}
      </>
    );
    const style = { borderColor: off ? COLORS.border : flag ? COLORS.amber : COLORS.emerald, borderStyle: flag ? "dashed" : "solid", background: off ? "transparent" : `${COLORS.emerald}1a`, color: off ? COLORS.muted : COLORS.text, opacity: off ? 0.7 : 1 };
    return onToggle
      ? <button key={w} data-word={w} data-counted={!off} disabled={shared(w)} onClick={() => onToggle(w)} className={cls} style={style}>{body}</button>
      : <span key={w} data-word={w} data-counted={!off} className={cls} style={style}>{body}</span>;
  };
  if (!sorted.length) return <span className="m-auto text-sm" style={{ color: COLORS.muted }}>אין מילים</span>;
  return (
    <div className="flex w-full shrink-0 flex-col gap-2 text-center">
      <div className={`font-black ${big ? "text-[length:var(--words,1rem)]" : "text-base"}`} style={{ color: COLORS.emerald }}>✓ נספרו: {counted.length === 1 ? "מילה אחת" : `${counted.length} מילים`}, {total} נק'</div>
      {counted.length > 0 && <div className="flex flex-wrap justify-center gap-2">{counted.map(chip)}</div>}
      {not.length > 0 && (
        <>
          <div className={`border-t pt-2 font-black ${big ? "text-[length:var(--words,1rem)]" : "text-base"}`} style={{ color: COLORS.coral, borderColor: COLORS.border }}>✗ לא נספרו: {not.length}</div>
          <div className="flex flex-wrap justify-center gap-1.5">{not.map(chip)}</div>
        </>
      )}
    </div>
  );
}

export const adjacent = (a, b) => a !== b && Math.abs((a % 4) - (b % 4)) <= 1 && Math.abs(Math.floor(a / 4) - Math.floor(b / 4)) <= 1;

/* My words during the round (in the room game and in practice). Pressing a word asks, and a second press deletes it;
   the question goes away by itself after a few seconds, or when a new word is started on the board (`busy`).
   `unknown` marks a word that is not in the word list (practice checks this during the round). */
export function MyWords({ words, onDelete, busy = false, unknown = () => false }) {
  const [del, setDel] = useState(null);
  useEffect(() => { if (busy) setDel(null); }, [busy]);
  useEffect(() => {
    if (!del) return undefined;
    const t = setTimeout(() => setDel(null), 4000);
    return () => clearTimeout(t);
  }, [del]);
  if (!words.length) return <span className="m-auto text-center text-base font-bold" style={{ color: COLORS.muted }}>המילים שלך יופיעו כאן. לחיצה על מילה מוחקת אותה</span>;
  return words.map((w) => {
    const asks = del === w;
    const odd = unknown(w);
    return (
      <button key={w} type="button" data-mine={w} onClick={() => { if (asks) { setDel(null); onDelete(w); } else setDel(w); }} aria-label={asks ? `למחוק את ${showHeb(w)}? לחיצה נוספת מוחקת` : `${showHeb(w)}, לחיצה למחיקה`} className="rounded-lg border-2 px-2 text-base font-extrabold" style={{ minHeight: 34, borderColor: asks ? COLORS.coral : odd ? COLORS.amber : COLORS.text, borderStyle: odd && !asks ? "dashed" : "solid", background: asks ? COLORS.coral : "transparent", color: asks ? COLORS.ink : odd ? COLORS.muted : COLORS.text }}>
        {asks ? <>למחוק את {showHeb(w)}?</> : <>{showHeb(w)} <span aria-hidden="true" style={{ color: COLORS.muted }}>×</span></>}
      </button>
    );
  });
}

/* ============================ HOST REMOTE ============================ */
export function RemoteNewGame({ room, dispatch, screen, back, wrap, header, Title }) {
  if (screen === "imposter") {
    const I = room.imposter;
    return (
      <div className={wrap}>
        {header}
        <Title>המתחזה</Title>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          {I.phase === "reveal" && (<><p className="text-sm" style={{ color: COLORS.muted }}>{Object.keys(I.seen).length} מתוך {room.players.length} ראו את התפקיד</p><Btn full variant="primary" onClick={() => dispatch({ type: "IMP_TO_TALK" })}>מתחילים בלי לחכות</Btn></>)}
          {I.phase === "talk" && (<><p className="text-sm" style={{ color: COLORS.muted }}>סדר הרמזים. מישהו לא כאן כשתורו? לחיצה על השם מעבירה אותו לסוף.</p><div className="flex flex-wrap justify-center gap-2">{I.order.map((id, i) => <Btn key={id} variant="ghost" className="!px-3 !py-2" onClick={() => dispatch({ type: "IMP_LATER", pid: id })}>{i + 1}. {nameOf(room, id)}</Btn>)}</div><Btn full variant="primary" onClick={() => dispatch({ type: "IMP_TO_VOTE" })}>עוברים להצבעה</Btn></>)}
          {I.phase === "vote" && (<><p className="text-sm" style={{ color: COLORS.muted }}>{Object.keys(I.votes).length} מתוך {room.players.length} הצביעו</p><Btn full variant="primary" onClick={() => dispatch({ type: "IMP_REVEAL" })}>חשפו את התוצאה</Btn></>)}
          {I.phase === "guess" && <Btn full variant="primary" onClick={() => dispatch({ type: "IMP_SKIP_GUESS" })}>בלי ניחוש</Btn>}
          {I.phase === "result" && <Btn full variant="primary" onClick={() => dispatch({ type: "IMP_NEXT" })}>סבב הבא</Btn>}
        </div>
        <Btn full variant="ghost" className="shrink-0" onClick={back}><Home size={18} /> ללובי החברה</Btn>
      </div>
    );
  }
  if (screen === "five") {
    const F = room.five;
    const next = room.players.find((p) => p.id === fiveNextTarget(room));
    const skipTo = nameOf(room, fiveSkipTarget(room));
    return (
      <div className={wrap}>
        {header}
        <Title>החמישייה של {nameOf(room, F.targetId)}</Title>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          {F.phase === "write" && (<><p className="text-sm" style={{ color: COLORS.muted }}>{Object.keys(F.lists).length} מתוך {room.players.length} שלחו</p><Btn full variant="ghost" onClick={() => dispatch({ type: "FIVE_SWAP" })}>שאלה אחרת</Btn><FiveToMatch room={room} F={F} dispatch={dispatch} full /><Btn full variant="ghost" onClick={() => dispatch({ type: "FIVE_SKIP", from: F.targetId })}><SkipForward size={16} /> דילוג: התור עובר ל{skipTo}</Btn></>)}
          {F.phase === "match" && <Btn full variant="primary" onClick={() => dispatch({ type: "FIVE_REVEAL", host: true })}>סיום הסימון</Btn>}
          {F.phase === "result" && <Btn full variant="primary" onClick={() => dispatch({ type: "FIVE_NEXT" })}>סבב הבא: {next?.name}</Btn>}
        </div>
        <Btn full variant="ghost" className="shrink-0" onClick={back}><Home size={18} /> ללובי החברה</Btn>
      </div>
    );
  }
  const B = room.boggle;
  return (
    <div className={wrap}>
      {header}
      <Title>קוביות</Title>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        {B.phase === "ready" && <Btn full variant="primary" onClick={() => dispatch({ type: "BOG_BEGIN" })}>התחלה</Btn>}
        {B.phase === "play" && (<><div className="text-3xl font-black" style={{ color: gameColor("boggle") }}>{fmt(B.timeLeft)}</div>{room.paused ? <Btn full variant="gold" onClick={() => dispatch({ type: "SET_PAUSED", value: false })}>המשך</Btn> : <Btn full variant="ghost" onClick={() => dispatch({ type: "BOG_END" })}>סיום מוקדם</Btn>}</>)}
        {B.phase === "review" && (<><p className="text-sm" style={{ color: COLORS.muted }}>בחרו שחקן כדי להציג את המילים שלו במסך הראשי. מילים לא תקינות מוחקים שם.</p><div className="flex flex-wrap justify-center gap-2">{room.players.map((p) => <Btn key={p.id} variant={B.show === p.id ? "gold" : "ghost"} onClick={() => dispatch({ type: "BOG_SHOW", id: p.id })}>{p.name}</Btn>)}</div><Btn full variant="primary" onClick={() => dispatch({ type: "BOG_FINISH" })}>סיום וחישוב ניקוד</Btn></>)}
        {B.phase === "result" && <Btn full variant="primary" onClick={() => dispatch({ type: "BOG_NEXT" })}>סבב חדש</Btn>}
      </div>
      <Btn full variant="ghost" className="shrink-0" onClick={back}><Home size={18} /> ללובי החברה</Btn>
    </div>
  );
}

/* ============================ "החמישייה" ============================ */
/* "לסימון בלי לחכות לכולם" always answers: when the player in the spotlight has not sent their 5 answers yet,
   there is nothing to mark against, so it says so and offers a different question or skipping that player. */
function FiveToMatch({ room, F, dispatch, full }) {
  const [stuck, setStuck] = useState(false);
  const ready = !!F.lists[F.targetId];
  useEffect(() => { if (ready) setStuck(false); }, [ready]);
  const tName = nameOf(room, F.targetId);
  const nextName = nameOf(room, fiveSkipTarget(room));
  if (stuck && !ready) {
    return (
      <div className="w-full max-w-md rounded-2xl border-2 p-3 text-center" style={{ borderColor: COLORS.amber, background: `${COLORS.amber}14` }}>
        <p className="mb-2 text-sm font-bold" style={{ color: COLORS.text }}>{tName} עוד לא שלח/ה את 5 התשובות, ובלעדיהן אין מול מה לסמן. אפשר לחכות, להחליף שאלה, או לדלג.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Btn variant="ghost" onClick={() => { setStuck(false); dispatch({ type: "FIVE_SWAP" }); }}><RefreshCw size={16} /> שאלה אחרת ל{tName}</Btn>
          <Btn variant="primary" onClick={() => { setStuck(false); dispatch({ type: "FIVE_SKIP", from: F.targetId }); }}><ArrowLeft size={16} /> דילוג: התור עובר ל{nextName}</Btn>
          <Btn variant="subtle" onClick={() => setStuck(false)}>נחכה</Btn>
        </div>
      </div>
    );
  }
  return <Btn full={full} variant="primary" onClick={() => (ready ? dispatch({ type: "FIVE_TO_MATCH" }) : setStuck(true))}><ArrowLeft size={18} /> לסימון בלי לחכות לכולם</Btn>;
}

