import React, { useState, useEffect, useRef } from "react";
import { Home, ArrowLeft, Trophy, Eye, EyeOff, RefreshCw, Play, Check, SkipForward } from "lucide-react";
import { COLORS } from "../../constants/theme";
import { Btn, Avatar, TopBar } from "../common/UIComponents";
import { CountUp, WaitRoster, Feedback, gameColor } from "../common/GameLook";
import { useBeepWhen } from "../../utils/soloHelpers";
import { useLastTicks } from "../../utils/turnAlert";
import { imposterTally, boggleIndex, boggleScores, wordPoints, BOGGLE_SECONDS, BOGGLE_POINTS_TEXT, FIVE_N, showHeb, fiveNextTarget, fiveSkipTarget } from "../../game/newGames";
import { fiveText } from "../../data/fiveQuestions";
import { useBoggleDict, notInDict, maybePrefixed, DICT_CREDIT } from "../../data/boggleDict";

/* Screens of the two newer games: "המתחזה" (imposter) and Hebrew Boggle.
   The host screen never shows the secret word or who the imposter is (until the reveal). */

const hostWrap = "relative z-10 mx-auto flex h-[100dvh] max-w-md flex-col overflow-hidden px-5 pb-12 pt-3 md:max-w-xl landscape:max-w-5xl";
const phoneWrap = "relative z-10 mx-auto flex h-[100dvh] max-w-md flex-col gap-3 overflow-hidden px-5 pb-14 pt-10 landscape:max-w-3xl";
const nameOf = (room, id) => room.players.find((p) => p.id === id)?.name || "?";

function Chips({ room, done }) {
  return (
    <div className="flex flex-wrap justify-center gap-1.5">
      {room.players.map((p) => (
        <div key={p.id} className="rounded-lg border px-2 py-0.5 text-xs font-bold" style={{ borderColor: done(p.id) ? COLORS.emerald : COLORS.border, color: done(p.id) ? COLORS.emerald : COLORS.muted }}>
          {p.name} {done(p.id) ? "✓" : ""}
        </div>
      ))}
    </div>
  );
}

/* ============================ IMPOSTER ============================ */
export function HostImposter({ room, dispatch, onBack }) {
  const I = room.imposter;
  const seenN = Object.keys(I.seen).length;
  const votedN = Object.keys(I.votes).length;
  useBeepWhen(room.players.length > 0 && votedN === room.players.length);
  const tally = imposterTally(room.players, I.votes);
  return (
    <div className={hostWrap}>
      <TopBar
        game="imposter"
        title={`המתחזה, סבב ${I.round}`}
        onBack={onBack}
        right=""
        helpTitle="איך משחקים ב'המתחזה'"
        helpSteps={[
          "כל השחקנים מקבלים בטלפון את אותה מילה סודית, חוץ משחקן אחד, המתחזה, שיודע רק את הקטגוריה.",
          "כל אחד בתורו אומר מילה או משפט קצר שקשורים למילה, בלי להגיד אותה. המתחזה מנסה להישמע כאילו הוא יודע.",
          "אחרי שיחה חופשית כולם מצביעים בטלפון מי המתחזה.",
          "אם המתחזה נתפס, הוא יכול עוד לנסות לנחש את המילה.",
        ]}
      />
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-center">
        {I.phase === "reveal" && (
          <>
            <div className="text-2xl font-black" style={{ color: COLORS.text }}>הקטגוריה: {I.cat}</div>
            <p className="text-sm" style={{ color: COLORS.muted }}>כולם מציצים בטלפון בסתר. מי שקיבל מילה זוכר אותה, ומי שקיבל את תפקיד המתחזה שומר את הסוד</p>
            <div className="text-lg font-black" style={{ color: gameColor("imposter") }}>{seenN} מתוך {room.players.length} ראו</div>
            <Chips room={room} done={(id) => I.seen[id]} />
            <Btn variant="ghost" onClick={() => dispatch({ type: "IMP_TO_TALK" })}>מתחילים בלי לחכות לכולם</Btn>
          </>
        )}
        {I.phase === "talk" && (
          <>
            <div className="text-2xl font-black" style={{ color: COLORS.text }}>הקטגוריה: {I.cat}</div>
            <p className="text-sm" style={{ color: COLORS.muted }}>כל אחד בתורו אומר מילה או משפט קצר שקשורים למילה הסודית. אחר כך דיון חופשי.</p>
            <ol className="flex flex-wrap justify-center gap-2">
              {I.order.map((id, i) => (
                <li key={id}><button onClick={() => dispatch({ type: "IMP_LATER", pid: id })} className="rounded-xl border px-3 py-1.5 text-base font-black" style={{ borderColor: COLORS.border, color: COLORS.text }}>{i + 1}. {nameOf(room, id)}</button></li>
              ))}
            </ol>
            <p className="text-xs" style={{ color: COLORS.muted }}>מישהו לא כאן כשתורו? לחיצה על השם מעבירה אותו לסוף הסדר.</p>
            <Btn variant="primary" onClick={() => dispatch({ type: "IMP_TO_VOTE" })}><ArrowLeft size={18} /> עוברים להצבעה</Btn>
          </>
        )}
        {I.phase === "vote" && (
          <>
            <div className="text-2xl font-black" style={{ color: COLORS.text }}>מי המתחזה?</div>
            <p className="text-sm" style={{ color: COLORS.muted }}>מצביעים בטלפון ({votedN} מתוך {room.players.length})</p>
            <Chips room={room} done={(id) => I.votes[id]} />
            <Btn variant="ghost" onClick={() => dispatch({ type: "IMP_REVEAL" })}>חשפו את התוצאה</Btn>
          </>
        )}
        {I.phase === "guess" && (
          <>
            <div className="text-2xl font-black" style={{ color: COLORS.coral }}>המתחזה נתפס: {nameOf(room, I.imposterId)}!</div>
            <p className="text-sm" style={{ color: COLORS.muted }}>הזדמנות אחרונה: המתחזה מנסה לנחש את המילה בטלפון שלו</p>
            <Btn variant="ghost" onClick={() => dispatch({ type: "IMP_SKIP_GUESS" })}>בלי ניחוש</Btn>
          </>
        )}
        {I.phase === "result" && (
          <>
            <div className="text-xl font-black" style={{ color: I.caught ? COLORS.emerald : COLORS.coral }}>
              {I.caught ? "המתחזה נתפס!" : "המתחזה ברח!"}
            </div>
            <div className="text-2xl font-black" style={{ color: COLORS.text }}>המתחזה: {nameOf(room, I.imposterId)}</div>
            <div className="text-lg font-bold" style={{ color: gameColor("imposter") }}>המילה הייתה: {I.word}</div>
            {I.caught && <div className="text-sm" style={{ color: COLORS.muted }}>{I.guess ? `המתחזה ניחש: ${I.guess} ${I.guess === I.word ? "✓" : "✗"}` : "המתחזה לא ניחש"}</div>}
            <div className="flex flex-wrap justify-center gap-2">
              {room.players.map((p) => (
                <div key={p.id} className="rounded-xl border px-3 py-1.5 text-sm font-bold" style={{ borderColor: COLORS.border, color: COLORS.text }}>
                  {p.name}: {tally[p.id]} קולות {I.gains[p.id] ? <span style={{ color: COLORS.emerald }}>+{I.gains[p.id]}</span> : null}
                </div>
              ))}
            </div>
            <Btn variant="primary" onClick={() => dispatch({ type: "IMP_NEXT" })}><RefreshCw size={18} /> סבב הבא</Btn>
          </>
        )}
      </div>
    </div>
  );
}

export function PlayerImposter({ room, dispatch, myId }) {
  const I = room.imposter;
  const [show, setShow] = useState(true);
  useEffect(() => { setShow(true); }, [I.round]);
  const me = I.imposterId === myId;
  const card = (
    <div className="rounded-3xl border-2 p-5 text-center" style={{ borderColor: me ? COLORS.coral : COLORS.emerald, background: COLORS.surface }}>
      <div className="text-xs font-bold" style={{ color: COLORS.muted }}>הקטגוריה: {I.cat}</div>
      {show ? (
        me ? (
          <div className="mt-2 text-3xl font-black" style={{ color: COLORS.coral }}>אתה המתחזה!</div>
        ) : (
          <>
            <div className="mt-2 text-xs font-bold" style={{ color: COLORS.muted }}>המילה הסודית</div>
            <div className="text-4xl font-black" style={{ color: COLORS.emerald, fontFamily: "Fredoka, Rubik, sans-serif" }}>{I.word}</div>
          </>
        )
      ) : (
        <div className="mt-3 text-2xl font-black" style={{ color: COLORS.muted }}>מוסתר</div>
      )}
      {me && show && <p className="mt-2 text-sm" style={{ color: COLORS.muted }}>המילה לא אצלך. הקשיבו לאחרים ונסו להישמע כאילו כן.</p>}
    </div>
  );
  const toggle = (
    <Btn full variant="ghost" onClick={() => setShow(!show)}>{show ? <><EyeOff size={18} /> הסתרה</> : <><Eye size={18} /> הצגה</>}</Btn>
  );

  if (I.phase === "reveal") {
    const seen = !!I.seen[myId];
    return (
      <div className={phoneWrap}>
        <div className="min-h-0 flex-1 content-center">{card}</div>
        {toggle}
        <Btn full variant="primary" disabled={seen} onClick={() => dispatch({ type: "IMP_SEEN", id: myId })}>{seen ? "ראיתי ✓ מחכים לשאר" : "ראיתי, אפשר להמשיך"}</Btn>
        {seen && <WaitRoster players={room.players} myId={myId} isDone={(id) => !!I.seen[id]} next="כשכולם יראו, כל אחד בתורו אומר מילה או משפט קצר על המילה." tip="אל תגלו את המילה, אבל גם אל תהיו מעורפלים מדי: המתחזה מקשיב." />}
      </div>
    );
  }
  if (I.phase === "talk") {
    const pos = I.order.indexOf(myId) + 1;
    return (
      <div className={phoneWrap}>
        <div className="shrink-0 text-center text-sm font-bold" style={{ color: gameColor("imposter") }}>המקום שלך בסדר הרמזים: {pos}. אומרים מילה או משפט קצר, ואז דיון.</div>
        <div className="min-h-0 flex-1 content-center">{card}</div>
        {toggle}
      </div>
    );
  }
  if (I.phase === "vote") {
    const mine = I.votes[myId];
    return (
      <div className={phoneWrap}>
        <div className="shrink-0 text-center text-lg font-black" style={{ color: COLORS.text }}>מי המתחזה?</div>
        <div className="grid min-h-0 flex-1 content-start gap-2 overflow-y-auto">
          {room.players.filter((p) => p.id !== myId).map((p) => {
            const idx = room.players.findIndex((x) => x.id === p.id);
            return (
              <button key={p.id} onClick={() => dispatch({ type: "IMP_VOTE", id: myId, target: p.id })} className="flex items-center gap-3 rounded-2xl border p-3 text-right" style={{ borderColor: mine === p.id ? COLORS.coral : COLORS.border, background: mine === p.id ? `${COLORS.coral}22` : COLORS.surface }}>
                <Avatar index={idx} name={p.name} player={p} />
                <span className="flex-1 font-bold" style={{ color: COLORS.text }}>{p.name}</span>
                {mine === p.id && <Check size={18} color={COLORS.coral} />}
              </button>
            );
          })}
        </div>
        {mine && <p className="shrink-0 text-center text-xs" style={{ color: COLORS.emerald }}>הצבעת ✓ אפשר לשנות עד שכולם מצביעים</p>}
        {mine && <WaitRoster players={room.players} myId={myId} isDone={(id) => !!I.votes[id]} next="כשכולם יצביעו, מתגלה מי המתחזה." />}
      </div>
    );
  }
  if (I.phase === "guess") {
    return (
      <div className={phoneWrap}>
        {me ? (
          <>
            <div className="shrink-0 text-center text-lg font-black" style={{ color: COLORS.coral }}>נתפסת! נחשו את המילה ותנצחו בכל זאת</div>
            <div className="grid min-h-0 flex-1 grid-cols-2 content-center gap-2 overflow-y-auto">
              {I.options.map((w) => (
                <button key={w} onClick={() => dispatch({ type: "IMP_GUESS", id: myId, word: w })} className="rounded-2xl border p-3 text-base font-black" style={{ borderColor: COLORS.border, background: COLORS.surface, color: COLORS.text }}>{w}</button>
              ))}
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <div className="text-xl font-black" style={{ color: COLORS.text }}>תפסתם את המתחזה!</div>
            <p className="text-sm" style={{ color: COLORS.muted }}>עכשיו המתחזה מנסה לנחש את המילה</p>
          </div>
        )}
      </div>
    );
  }
  // result
  const gain = I.gains[myId] || 0;
  return (
    <div className={phoneWrap}>
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <Trophy size={40} color={COLORS.amber} />
        <Feedback kind={I.caught ? "ok" : "bad"}>{I.caught ? "המתחזה נתפס!" : "המתחזה ברח!"}</Feedback>
        <div className="text-lg font-bold" style={{ color: COLORS.text }}>המתחזה: {nameOf(room, I.imposterId)}</div>
        <div className="font-bold" style={{ color: gameColor("imposter") }}>המילה: {I.word}</div>
        <div className={`text-2xl font-black ${gain ? "salon-pop" : ""}`} style={{ color: gain ? COLORS.emerald : COLORS.muted }}>{gain ? <>+<CountUp value={gain} /> נקודות</> : "בלי נקודות הפעם"}</div>
      </div>
    </div>
  );
}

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
              ? { background: "#FFFFFF", color: "#1F1613", fontSize: `calc(${size} / 6.5)`, fontFamily: "Fredoka, Rubik, sans-serif", boxShadow: "0 4px 0 #D9CAB0" }
              : { background: on ? COLORS.emerald : COLORS.surfaceAlt, color: on ? COLORS.ink : COLORS.text, fontSize: `calc(${size} / 6)`, fontFamily: "Fredoka, Rubik, sans-serif", opacity: dim ? 0.4 : 1, border: `1px solid ${COLORS.border}` }) }}
          >
            {mix ? <span className="salon-letter">{l}</span> : l}
          </button>
        );
      })}
    </div>
  );
  if (!tv) return grid;
  /* TV look from the design sketch: white letter cubes on a cream board */
  return (
    <div className="shrink-0 rounded-[28px]" style={{ background: COLORS.ink === "#FFFFFF" ? "#EDE2CF" : "#F6EEDF", padding: `calc(${size} / 24)` }}>
      {grid}
    </div>
  );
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
  const cls = `inline-flex items-center gap-1.5 rounded-lg border-2 font-bold ${big ? "px-3 py-1 text-lg" : "px-2 py-0.5 text-sm"}`;
  const chip = (w) => {
    const off = dead(w);
    const flag = off ? null : notInDict(dict, w) ? "לא במילון" : maybePrefixed(dict, w) ? "אולי תחילית" : null;
    const body = (
      <>
        <span aria-hidden="true" className="font-black" style={{ color: off ? COLORS.coral : COLORS.emerald }}>{off ? "✗" : "✓"}</span>
        <span style={{ textDecoration: off ? "line-through" : "none" }}>{showHeb(w)}</span>
        {off ? <span className="text-xs">{shared(w) ? "כפולה" : "נמחקה"}</span> : <bdi dir="ltr" className="font-black" style={{ color: COLORS.emerald }}>+{wordPoints(w)}</bdi>}
        {flag && <span className="text-xs" style={{ color: COLORS.amber }}>{flag}</span>}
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
      <div className={`font-black ${big ? "text-base" : "text-sm"}`} style={{ color: COLORS.emerald }}>✓ נספרו: {counted.length === 1 ? "מילה אחת" : `${counted.length} מילים`}, {total} נק'</div>
      {counted.length > 0 && <div className="flex flex-wrap justify-center gap-1.5">{counted.map(chip)}</div>}
      {not.length > 0 && (
        <>
          <div className={`border-t pt-2 font-black ${big ? "text-base" : "text-sm"}`} style={{ color: COLORS.coral, borderColor: COLORS.border }}>✗ לא נספרו: {not.length}</div>
          <div className="flex flex-wrap justify-center gap-1.5">{not.map(chip)}</div>
        </>
      )}
    </div>
  );
}

function TimerRing({ left, total }) {
  const r = 44;
  const c = 2 * Math.PI * r;
  const frac = total ? Math.max(0, Math.min(1, left / total)) : 0;
  const col = left <= 10 ? COLORS.coral : gameColor("boggle");
  const box = "min(30vw, 26vh)";
  return (
    <div className="relative shrink-0" style={{ width: box, height: box }}>
      <svg viewBox="0 0 100 100" className="h-full w-full" style={{ transform: "rotate(-90deg)" }}>
        <circle cx="50" cy="50" r={r} fill="none" stroke={COLORS.surfaceAlt} strokeWidth="8" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={col} strokeWidth="8" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} style={{ transition: "stroke-dashoffset 1s linear" }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`font-black leading-none ${left <= 10 && left > 0 ? "salon-urgent" : ""}`} dir="ltr" style={{ fontSize: `calc(${box} / 3.6)`, color: col === COLORS.coral ? COLORS.coral : COLORS.text, fontFamily: "Fredoka, Rubik, sans-serif" }}>{fmt(left)}</span>
        <span className="mt-1 text-xs font-bold" style={{ color: COLORS.muted }}>נשאר לסבב</span>
      </div>
    </div>
  );
}

export function HostBoggle({ room, dispatch, onBack }) {
  const B = room.boggle;
  useLastTicks(B.timeLeft, B.phase === "play");
  const dict = useBoggleDict();
  const gains = boggleScores(B);
  const shown = room.players.find((p) => p.id === B.show);
  return (
    <div className={hostWrap}>
      <TopBar
        game="boggle"
        title={`קוביות, סבב ${B.round}`}
        onBack={onBack}
        right=""
        helpTitle="איך משחקים בקוביות"
        helpSteps={[
          "בלוח 16 אותיות. בטלפון מקישים על אותיות סמוכות (גם באלכסון), בלי להשתמש באותה משבצת פעמיים, כדי ליצור מילה של 3 אותיות לפחות.",
          "יש 90 שניות. מילה שמצאו שני שחקנים או יותר נמחקת לכולם.",
          "בסוף המנחה עובר על המילים ויכול למחוק מילה מפוקפקת בלחיצה עליה.",
          "ניקוד: 3-4 אותיות נקודה, 5 שתיים, 6 שלוש, 7 חמש, 8 ומעלה 11.",
          "מילה שלא נמצאה ברשימת המילים מסומנת 'לא במילון'. היא לא נמחקת לבד, והקבוצה מחליטה אם להשאיר אותה.",
          "אסור להוסיף תחילית (א, ה, ו, י, ב, כ, ל, מ) למילה אחרת. מילה שאולי בנויה כך מסומנת 'אולי תחילית', והקבוצה מחליטה.",
          DICT_CREDIT,
        ]}
      />
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-center">
        {B.phase === "ready" && (
          <>
            <div className="text-2xl font-black" style={{ color: COLORS.text }}>מוכנים? 90 שניות</div>
            <p className="text-sm" style={{ color: COLORS.muted }}>הלוח יופיע בטלפונים ובמסך הזה בלחיצה. מילים של 3 אותיות לפחות.</p>
            <Btn variant="primary" onClick={() => dispatch({ type: "BOG_BEGIN" })}><Play size={18} /> התחלה</Btn>
          </>
        )}
        {B.phase === "play" && (
          <div className="flex min-h-0 w-full flex-1 items-center justify-center gap-10 portrait:flex-col portrait:gap-4">
            <BoardGrid board={B.board} tv mix={B.mix} size="min(70vw, 58vh)" />
            <div className="flex max-w-sm flex-col items-center gap-3">
              <TimerRing left={B.timeLeft} total={BOGGLE_SECONDS} />
              <div className="text-lg font-bold" style={{ color: COLORS.text }}>כותבים מילים בטלפון</div>
              <div className="flex flex-wrap justify-center gap-2">
                {room.players.map((p) => (
                  <span key={p.id} className="flex items-center gap-2 rounded-full px-3 py-1 text-sm font-bold" style={{ background: COLORS.surface, color: COLORS.text }}>
                    <span className="h-2 w-2 rounded-full" style={{ background: COLORS.lime }} />
                    {p.name}: {(B.words[p.id] || []).length}
                  </span>
                ))}
              </div>
              <Btn variant="ghost" onClick={() => dispatch({ type: "BOG_END" })}>סיום מוקדם</Btn>
            </div>
          </div>
        )}
        {B.phase === "review" && (
          <>
            <div className="shrink-0 text-lg font-black" style={{ color: COLORS.text }}>עוברים על המילים</div>
            <p className="shrink-0 text-sm font-bold" style={{ color: COLORS.amber }}>לחצו על שם של שחקן, ומקריאים בקול את המילים שלו. אם כולם מסכימים שמילה לא קבילה, מוחקים אותה.</p>
            <div className="flex shrink-0 flex-wrap justify-center gap-2">
              {room.players.map((p) => (
                <button key={p.id} onClick={() => dispatch({ type: "BOG_SHOW", id: p.id })} className="rounded-xl border-2 px-4 py-2 font-black" style={{ borderColor: B.show === p.id ? COLORS.amber : COLORS.border, background: B.show === p.id ? `${COLORS.amber}22` : COLORS.surface, color: COLORS.text }}>
                  {p.name} <span className="text-sm" style={{ color: COLORS.muted }}>({(B.words[p.id] || []).length} מילים, {gains[p.id] || 0} נק')</span>
                </button>
              ))}
            </div>
            {/* the 16 letters stay on screen during the review, next to the words being discussed */}
            <div className="flex min-h-0 w-full flex-1 items-stretch gap-3 portrait:flex-col portrait:items-center">
            <div className="flex shrink-0 items-center justify-center"><BoardGrid board={B.board} tv size="min(32vw, 40vh)" /></div>
            <div className="flex min-h-0 w-full flex-1 flex-col gap-2 overflow-y-auto rounded-xl border p-2" style={{ borderColor: COLORS.border, background: COLORS.surface }}>
              {!shown && <span className="m-auto text-sm" style={{ color: COLORS.muted }}>עוברים שחקן אחרי שחקן ודנים במילים שלו</span>}
              {shown && (
                <>
                  <div className="shrink-0 text-xs" style={{ color: COLORS.muted }}>המילים של {shown.name}. מילה כפולה נמחקת אוטומטית. מילה לא תקינה? לחצו עליה כדי למחוק אותה (ושוב כדי להחזיר).{dict ? " מילה שמסומנת 'לא במילון' לא נמצאה ברשימת המילים, ואתם מחליטים אם להשאיר אותה." : ""}</div>
                  <BoggleWords big words={B.words[shown.id] || []} B={B} dict={dict} onToggle={(w) => dispatch({ type: "BOG_TOGGLE", word: w })} />
                </>
              )}
            </div>
            </div>
            <Btn variant="primary" onClick={() => dispatch({ type: "BOG_FINISH" })}><Trophy size={18} /> סיום וחישוב ניקוד</Btn>
          </>
        )}
        {B.phase === "result" && (
          <>
            <Trophy size={36} color={COLORS.amber} />
            <div className="text-xl font-black" style={{ color: COLORS.text }}>תוצאות הסבב</div>
            <div className="flex flex-wrap justify-center gap-2">
              {[...room.players].sort((a, b) => (B.gains[b.id] || 0) - (B.gains[a.id] || 0)).map((p) => (
                <div key={p.id} className="rounded-xl border px-3 py-1.5 text-sm font-bold" style={{ borderColor: COLORS.border, color: COLORS.text }}>{p.name} <span style={{ color: COLORS.emerald }}>+{B.gains[p.id] || 0}</span></div>
              ))}
            </div>
            <Btn variant="primary" onClick={() => dispatch({ type: "BOG_NEXT" })}><RefreshCw size={18} /> סבב חדש</Btn>
          </>
        )}
      </div>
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
  if (!words.length) return <span className="m-auto text-center text-xs font-bold" style={{ color: COLORS.muted }}>המילים שתוסיפו יופיעו כאן. לחיצה על מילה מוחקת אותה</span>;
  return words.map((w) => {
    const asks = del === w;
    const odd = unknown(w);
    return (
      <button key={w} type="button" data-mine={w} onClick={() => { if (asks) { setDel(null); onDelete(w); } else setDel(w); }} aria-label={asks ? `למחוק את ${showHeb(w)}? לחיצה נוספת מוחקת` : `${showHeb(w)}, לחיצה למחיקה`} className="rounded-lg border px-2 text-sm font-bold" style={{ minHeight: 34, borderColor: asks ? COLORS.coral : odd ? COLORS.amber : COLORS.border, borderStyle: odd && !asks ? "dashed" : "solid", background: asks ? COLORS.coral : "transparent", color: asks ? COLORS.ink : odd ? COLORS.muted : COLORS.text }}>
        {asks ? <>למחוק את {showHeb(w)}?</> : <>{showHeb(w)} <span aria-hidden="true" style={{ color: COLORS.muted }}>×</span></>}
      </button>
    );
  });
}

/* The phone's Boggle screens carry the "שלט מנחה" and "ניקוד" buttons (`bar`) as their own last row, under the game's
   buttons, instead of floating over the page. So nothing can cover "הוסף", on a narrow phone or with large text. */
const bogWrap = "relative z-10 mx-auto flex min-h-[100dvh] max-w-md flex-col gap-2 px-4 landscape:max-w-3xl";
const bogPad = { paddingTop: "calc(env(safe-area-inset-top, 0px) + 60px)", paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 8px)" };

export function PlayerBoggle({ room, dispatch, myId, bar = null }) {
  const B = room.boggle;
  const dict = useBoggleDict();
  const [path, setPath] = useState([]);
  const [mine, setMine] = useState(() => B.words[myId] || []);
  const [msg, setMsg] = useState("");
  useEffect(() => { setPath([]); setMine(B.words[myId] || []); setMsg(""); }, [B.round]);
  const pathRef = useRef(path);
  pathRef.current = path;
  const word = path.map((i) => B.board[i]).join("");

  const tap = (i) => { setMsg(""); setPath((p) => pathStep(p, i, false)); };
  const remove = (w) => {
    const next = mine.filter((x) => x !== w);
    setMine(next);
    setMsg(`"${showHeb(w)}" נמחקה`);
    dispatch({ type: "BOG_WORDS", id: myId, words: next });
  };
  const slide = (i) => setPath((p) => { const n = pathStep(p, i, true); pathRef.current = n; return n; });
  const add = (p = pathRef.current) => {
    const w = p.map((i) => B.board[i]).join("");
    setPath([]); // the board is always cleared, also after a word that does not count
    if ([...w].length < 3) { setMsg("מילה של 3 אותיות לפחות"); return; }
    if (mine.includes(w)) { setMsg(`"${showHeb(w)}" כבר ברשימה`); return; }
    const next = [w, ...mine];
    setMine(next);
    setMsg(`✓ ${showHeb(w)}`);
    dispatch({ type: "BOG_WORDS", id: myId, words: next });
  };

  if (B.phase === "ready") {
    return (
      <div className={bogWrap} style={bogPad}>
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <div className="text-xl font-black" style={{ color: COLORS.text }}>קוביות</div>
          <p className="text-sm" style={{ color: COLORS.muted }}>ממתינים שהמנחה יתחיל. מחליקים אצבע (או מקישים) על אותיות סמוכות כדי ליצור מילים. לחיצה חוזרת על האות האחרונה מבטלת אותה.</p>
          <p className="text-xs font-bold" style={{ color: COLORS.muted }}>{BOGGLE_POINTS_TEXT}</p>
        </div>
        {bar}
      </div>
    );
  }
  if (B.phase === "play") {
    return (
      <div className={bogWrap} style={bogPad}>
        {/* the clock and my words (newest first) share one row above the board; the words take whatever height is left */}
        <div className="flex min-h-[4rem] flex-1 gap-2">
          <div className="flex shrink-0 flex-col items-center justify-center" style={{ minWidth: "3.6rem" }}>
            <div className="text-2xl font-black leading-tight" dir="ltr" style={{ color: B.timeLeft <= 10 ? COLORS.coral : gameColor("boggle") }}><span className={B.timeLeft <= 10 && !room.paused ? "salon-urgent" : ""}>{fmt(B.timeLeft)}</span></div>
            <div className="text-xs font-bold" style={{ color: COLORS.muted }}>{mine.length} מילים</div>
          </div>
          <div className="relative min-w-0 flex-1 rounded-xl border" style={{ borderColor: COLORS.border }}>
            <div className="absolute inset-0 flex flex-wrap content-start gap-1.5 overflow-y-auto p-1.5" aria-label="המילים שלי">
              <MyWords words={mine} onDelete={remove} busy={path.length > 0} />
            </div>
          </div>
        </div>
        <div className="flex w-full shrink-0 items-center justify-center"><BoardGrid board={B.board} mix={B.mix} size="min(78vw, 42dvh)" onTap={B.mix ? undefined : tap} onSlide={slide} onSlideEnd={() => add()} path={path} /></div>
        <div className="flex h-10 shrink-0 items-center justify-center text-center text-3xl font-black leading-tight" style={{ color: COLORS.text, fontFamily: "Fredoka, Rubik, sans-serif" }}>{showHeb(word) || <span key={msg} className={`text-sm font-bold leading-tight ${msg.startsWith("✓") ? "salon-pop" : msg && !msg.endsWith("נמחקה") ? "salon-shake" : ""}`} style={{ color: msg.startsWith("✓") ? COLORS.emerald : msg && !msg.endsWith("נמחקה") ? COLORS.coral : COLORS.muted }}>{msg || "מחליקים אצבע על אותיות סמוכות, או מקישים"}</span>}</div>
        <div className="flex shrink-0 gap-2">
          <Btn full variant="ghost" className="!py-2.5" onClick={() => { setPath([]); setMsg(""); }}>נקה</Btn>
          <Btn full variant="primary" className="!py-2.5" disabled={!word} onClick={() => add(path)}>הוסף</Btn>
        </div>
        {bar}
      </div>
    );
  }
  const list = B.words[myId] || mine;
  const gain = B.phase === "result" ? B.gains[myId] || 0 : boggleScores(B)[myId] || 0;
  return (
    <div className={bogWrap} style={bogPad}>
      <div className="flex shrink-0 justify-center"><Feedback kind={B.phase === "result" ? "ok" : "time"}>{B.phase === "result" ? "הסבב נגמר" : "הזמן נגמר! המנחה עובר על המילים"}</Feedback></div>
      {B.phase === "review" && <div className="flex shrink-0 justify-center"><BoardGrid board={B.board} size="min(62vw, 30vh)" /></div>}
      <div className="flex flex-1 flex-col"><BoggleWords words={list} B={B} dict={dict} /></div>
      <div key={B.phase} className="salon-pop shrink-0 text-center text-2xl font-black" style={{ color: COLORS.emerald }}><CountUp value={gain} /> נקודות</div>
      {B.phase === "result" && <Btn full variant="primary" onClick={() => dispatch({ type: "BOG_NEXT" })}>סבב חדש</Btn>}
      {bar}
    </div>
  );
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
        <Btn full variant="ghost" className="shrink-0" onClick={back}><Home size={18} /> מרכז המשחקים</Btn>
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
        <Btn full variant="ghost" className="shrink-0" onClick={back}><Home size={18} /> מרכז המשחקים</Btn>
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
        {B.phase === "play" && (<><div className="text-3xl font-black" style={{ color: gameColor("boggle") }}>{fmt(B.timeLeft)}</div><Btn full variant="ghost" onClick={() => dispatch({ type: "BOG_END" })}>סיום מוקדם</Btn></>)}
        {B.phase === "review" && (<><p className="text-sm" style={{ color: COLORS.muted }}>בחרו שחקן כדי להציג את המילים שלו במסך הראשי. מילים לא תקינות מוחקים שם.</p><div className="flex flex-wrap justify-center gap-2">{room.players.map((p) => <Btn key={p.id} variant={B.show === p.id ? "gold" : "ghost"} onClick={() => dispatch({ type: "BOG_SHOW", id: p.id })}>{p.name}</Btn>)}</div><Btn full variant="primary" onClick={() => dispatch({ type: "BOG_FINISH" })}>סיום וחישוב ניקוד</Btn></>)}
        {B.phase === "result" && <Btn full variant="primary" onClick={() => dispatch({ type: "BOG_NEXT" })}>סבב חדש</Btn>}
      </div>
      <Btn full variant="ghost" className="shrink-0" onClick={back}><Home size={18} /> מרכז המשחקים</Btn>
    </div>
  );
}

/* ============================ "החמישייה" ============================ */
const FIVE_HELP = [
  "בכל סבב שחקן אחד במרכז. על המסך מופיעה שאלה עליו, למשל: אילו 5 פריטים יש בתיק הים של דנה?",
  "השחקן שבמרכז כותב בטלפון, בסוד, 5 תשובות אמיתיות. כל השאר כותבים 5 ניחושים למה שהוא כתב.",
  "אחרי שכולם שלחו, השחקן שבמרכז רואה את כל הניחושים ומסמן אילו מתאימים לתשובות שלו. הוא מחליט אם \"מגבת\" ו\"מגבת חוף\" זה אותו דבר.",
  "כל ניחוש שסומן שווה נקודה למי שניחש. אחר כך התור עובר לשחקן הבא.",
];
const fiveName = (room, F) => nameOf(room, F.targetId);

function FiveAnswers({ items, big }) {
  return (
    <ol className="flex flex-wrap justify-center gap-2">
      {items.map((w, i) => (
        <li key={i} className={`rounded-xl border px-3 py-1.5 font-black ${big ? "text-lg" : "text-sm"}`} style={{ borderColor: gameColor("five"), color: COLORS.text, background: `${gameColor("five")}1a` }}>{i + 1}. {w}</li>
      ))}
    </ol>
  );
}

// One row per guesser: their guesses, the matching ones in green. `onHit` makes them tappable.
function FiveGuessRows({ room, F, onHit }) {
  return (
    <div className="flex w-full flex-col gap-2">
      {room.players.filter((p) => p.id !== F.targetId).map((p) => {
        const list = F.lists[p.id];
        const hits = F.hits[p.id] || {};
        const n = Object.values(hits).filter(Boolean).length;
        return (
          <div key={p.id} className="rounded-2xl border p-2.5 text-right" style={{ borderColor: COLORS.border, background: COLORS.surface }}>
            <div className="mb-1.5 flex items-center justify-between text-sm font-black" style={{ color: COLORS.text }}>
              <span>{p.name}</span>
              {list ? <span style={{ color: n ? COLORS.emerald : COLORS.muted }}>{n} התאמות</span> : <span style={{ color: COLORS.muted }}>לא נשלח</span>}
            </div>
            {list && (
              <div className="flex flex-wrap gap-1.5">
                {list.map((w, i) => {
                  const on = !!hits[i];
                  const style = { borderColor: on ? COLORS.emerald : COLORS.border, background: on ? `${COLORS.emerald}2a` : "transparent", color: on ? COLORS.emerald : COLORS.text };
                  return onHit ? (
                    <button key={i} onClick={() => onHit(p.id, i)} className="rounded-xl border-2 px-3 py-1.5 text-base font-bold" style={style}>{on ? "✓ " : ""}{w}</button>
                  ) : (
                    <span key={i} className="rounded-xl border-2 px-3 py-1 text-base font-bold" style={style}>{on ? "✓ " : ""}{w}</span>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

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

export function HostFive({ room, dispatch, onBack }) {
  const F = room.five;
  const tName = fiveName(room, F);
  const doneN = room.players.filter((p) => F.lists[p.id]).length;
  useBeepWhen(F.phase === "write" && room.players.length > 0 && doneN === room.players.length);
  const answers = F.lists[F.targetId] || [];
  const next = room.players.find((p) => p.id === fiveNextTarget(room));
  return (
    <div className={hostWrap}>
      <TopBar game="five" title={`החמישייה של ${tName}`} onBack={onBack} right="" helpTitle="איך משחקים ב'החמישייה'" helpSteps={FIVE_HELP} />
      <div className="flex min-h-0 flex-1 flex-col items-center gap-3 overflow-y-auto py-2 text-center">
        <div className="text-2xl font-black leading-snug md:text-3xl" style={{ color: COLORS.text }}>{fiveText(F.qIdx, tName, false)}</div>
        {F.phase === "write" && (
          <>
            <p className="text-sm" style={{ color: COLORS.muted }}>בתור של {tName}: 5 תשובות אמיתיות בטלפון, וכל השאר כותבים 5 ניחושים</p>
            <div className="text-lg font-black" style={{ color: gameColor("five") }}>{doneN} מתוך {room.players.length} שלחו</div>
            <Chips room={room} done={(id) => F.lists[id]} />
            <div className="flex flex-wrap justify-center gap-2">
              <Btn variant="ghost" onClick={() => dispatch({ type: "FIVE_SWAP" })}><RefreshCw size={18} /> שאלה אחרת</Btn>
              <FiveToMatch room={room} F={F} dispatch={dispatch} />
            </div>
            <Btn variant="ghost" onClick={() => dispatch({ type: "FIVE_SKIP", from: F.targetId })}><SkipForward size={16} /> {tName} לא כאן? התור עובר ל{nameOf(room, fiveSkipTarget(room))}, עם שאלה חדשה</Btn>
          </>
        )}
        {F.phase === "match" && (
          <>
            <div className="text-sm font-bold" style={{ color: COLORS.muted }}>התשובות של {tName}:</div>
            <FiveAnswers items={answers} big />
            <p className="text-sm" style={{ color: COLORS.muted }}>בודקים את הניחושים מול התשובות של {tName}. {tName} לא כאן? התשובות כבר נחשפו, אז לא מדלגים: המנחה מסמן כאן במקומו/ה.</p>
            <FiveGuessRows room={room} F={F} onHit={(pid, i) => dispatch({ type: "FIVE_HIT", host: true, pid, i })} />
            <Btn variant="ghost" onClick={() => dispatch({ type: "FIVE_REVEAL", host: true })}>סיום הסימון</Btn>
          </>
        )}
        {F.phase === "result" && (
          <>
            <FiveAnswers items={answers} big />
            <div className="flex flex-wrap justify-center gap-2">
              {room.players.filter((p) => p.id !== F.targetId).map((p) => (
                <div key={p.id} className="rounded-xl border px-3 py-1.5 text-base font-bold" style={{ borderColor: COLORS.border, color: COLORS.text }}>
                  {p.name}: <span style={{ color: F.gains[p.id] ? COLORS.emerald : COLORS.muted }}>{F.gains[p.id] ? `+${F.gains[p.id]}` : "0"}</span>
                </div>
              ))}
            </div>
            <Btn variant="primary" onClick={() => dispatch({ type: "FIVE_NEXT" })}><ArrowLeft size={18} /> סבב הבא: {next?.name}</Btn>
          </>
        )}
      </div>
    </div>
  );
}

export function PlayerFive({ room, dispatch, myId }) {
  const F = room.five;
  const me = F.targetId === myId;
  const tName = fiveName(room, F);
  const mine = F.lists[myId];
  const blank = () => Array.from({ length: FIVE_N }, () => "");
  const [items, setItems] = useState(blank);
  const [editing, setEditing] = useState(!mine);
  useEffect(() => { setItems(mine ? [...mine, ...blank()].slice(0, FIVE_N) : blank()); setEditing(!mine); }, [F.round, F.qIdx]); // eslint-disable-line react-hooks/exhaustive-deps
  const question = (
    <div className="shrink-0 rounded-3xl border-2 p-4 text-center" style={{ borderColor: me ? gameColor("five") : COLORS.border, background: COLORS.surface }}>
      <div className="text-xs font-bold" style={{ color: me ? gameColor("five") : COLORS.muted }}>{me ? "הפעם החמישייה שלך!" : `החמישייה של ${tName}`}</div>
      <div className="mt-1 text-xl font-black leading-snug" style={{ color: COLORS.text }}>{fiveText(F.qIdx, tName, me)}</div>
    </div>
  );

  if (F.phase === "write") {
    const filled = items.filter((x) => x.trim()).length;
    return (
      <div className={phoneWrap}>
        {question}
        <p className="shrink-0 text-center text-sm" style={{ color: COLORS.muted }}>
          {me ? "כתבו 5 תשובות אמיתיות, בסוד. השאר מנסים לנחש אותן." : `כתבו 5 ניחושים: מה ${tName} היה/הייתה עונה?`}
        </p>
        {editing ? (
          <>
            <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
              {items.map((v, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-5 shrink-0 text-center font-black" style={{ color: gameColor("five") }}>{i + 1}</span>
                  <input
                    value={v}
                    maxLength={40}
                    onChange={(e) => setItems(items.map((x, j) => (j === i ? e.target.value : x)))}
                    className="min-w-0 flex-1 rounded-xl border px-3 py-2.5 text-base outline-none"
                    style={{ borderColor: COLORS.border, background: COLORS.surfaceAlt, color: COLORS.text }}
                  />
                </div>
              ))}
            </div>
            <Btn full variant="primary" disabled={!filled} onClick={() => { dispatch({ type: "FIVE_SUBMIT", id: myId, items }); setEditing(false); }}>
              <Check size={18} /> {filled < FIVE_N ? `שליחה (${filled} מתוך 5)` : "שליחה"}
            </Btn>
          </>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-center">
            <FiveAnswers items={mine || items.filter((x) => x.trim())} />
            <Feedback kind="ok">נשלח</Feedback>
            <Btn variant="ghost" onClick={() => setEditing(true)}>עריכה</Btn>
            <WaitRoster players={room.players} myId={myId} isDone={(id) => !!F.lists[id]} next={`כשכולם ישלחו, ${tName} מסמן/ת אילו ניחושים קלעו. כל ניחוש שקלע שווה נקודה.`} tip="אפשר לערוך את הרשימה עד שהסימון מתחיל." />
          </div>
        )}
      </div>
    );
  }

  if (F.phase === "match") {
    if (me) {
      return (
        <div className={phoneWrap}>
          <div className="shrink-0 text-center text-lg font-black" style={{ color: COLORS.text }}>סמנו ניחושים שמתאימים לתשובות שלך</div>
          <FiveAnswers items={F.lists[myId] || []} />
          <div className="min-h-0 flex-1 overflow-y-auto">
            <FiveGuessRows room={room} F={F} onHit={(pid, i) => dispatch({ type: "FIVE_HIT", id: myId, pid, i })} />
          </div>
          <Btn full variant="primary" onClick={() => dispatch({ type: "FIVE_REVEAL", id: myId })}><Check size={18} /> סיימתי לסמן</Btn>
        </div>
      );
    }
    const hits = F.hits[myId] || {};
    return (
      <div className={phoneWrap}>
        {question}
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-center">
          <div className="text-base font-bold" style={{ color: COLORS.muted }}>בודקים עכשיו את הניחושים מול התשובות של {tName}</div>
          <div className="flex flex-wrap justify-center gap-1.5">
            {(mine || []).map((w, i) => (
              <span key={i} className="rounded-xl border-2 px-3 py-1 text-base font-bold" style={{ borderColor: hits[i] ? COLORS.emerald : COLORS.border, color: hits[i] ? COLORS.emerald : COLORS.text }}>{hits[i] ? "✓ " : ""}{w}</span>
            ))}
          </div>
          {!mine && <p className="text-sm" style={{ color: COLORS.muted }}>לא שלחת ניחושים בסבב הזה</p>}
        </div>
      </div>
    );
  }

  // result
  const gain = F.gains[myId] || 0;
  return (
    <div className={phoneWrap}>
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <Trophy size={40} color={COLORS.amber} />
        <div className="text-lg font-bold" style={{ color: COLORS.text }}>{me ? "התשובות שלך:" : `התשובות של ${tName}:`}</div>
        <FiveAnswers items={F.lists[F.targetId] || []} />
        {!me && <div className={`text-2xl font-black ${gain ? "salon-pop" : ""}`} style={{ color: gain ? COLORS.emerald : COLORS.muted }}>{gain ? <>✓ +<CountUp value={gain} /> נקודות</> : "בלי נקודות הפעם"}</div>}
      </div>
    </div>
  );
}
