import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { INK, MUSTARD, CREAM, PAPER, SAGE, PETROL, CLAY_DARK } from "../../art/people";
import { DISPLAY, Face } from "../warm/Art";
import Phone, { Act, Sheet, Line, Strong, Word, Figure, MaskArt, Waiting } from "../warm/Phone";
import { STICKER, NOTEPAD, MASK, lookOf, clock } from "../warm/Table";
import { CountUp } from "../common/GameLook";
import CharacterPhoto from "../common/CharacterPhoto";
import { BoardGrid, BoggleWords, MyWords, pathStep } from "./NewGameViews";
import { LEXICON } from "../../data/lexiconStore";
import { fiveText } from "../../data/fiveQuestions";
import { useEndBeep, useBeepWhen } from "../../utils/soloHelpers";
import { nextTurnIdx } from "../../game/turnOrder";
import { TEAM_NAMES, members, activeTeam, liveScores } from "../../game/aliasTeams";
import { boggleScores, FIVE_N, BOGGLE_POINTS_TEXT, showHeb } from "../../game/newGames";
import { shrinkHints, shrinkPoints, SHRINK_MAX_CLUES } from "../../data/shrinkHints";
import { useBoggleDict } from "../../data/boggleDict";

/* The seven games on a player's phone. Everything secret lives here: my word, my role, the rule, my answers. */

const nameOf = (room, id) => room.players.find((p) => p.id === id)?.name || "?";
const idxOf = (room, id) => room.players.findIndex((p) => p.id === id);
const scoreOf = (room, id) => `${room.players.find((p) => p.id === id)?.score || 0}\u00A0נק׳`;
const Of = ({ room, id, ...p }) => <Figure player={room.players[idxOf(room, id)]} index={idxOf(room, id)} {...p} />;
const Gain = ({ n, none = "בלי נקודות הפעם" }) => (n ? <div className="salon-pop" style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: "4rem", lineHeight: 1 }}>+<CountUp value={n} /> <span style={{ fontFamily: "Heebo, sans-serif", fontWeight: 800, fontSize: "1.2rem" }}>{n === 1 ? "נקודה" : "נקודות"}</span></div> : <Line>{none}</Line>);

/* ============================ מי אני? ============================ */
export function PlayerWhoAmI({ room, myId, bar }) {
  const w = room.whoami;
  const who = room.players[w.turnIdx];
  const me = who?.id === myId;
  const base = { name: "מי אני?", right: scoreOf(room, myId), bar };
  if (w.phase === "turnEnd") {
    const ok = !!w.last?.ok;
    return (
      <Phone {...base} peak={ok} quiet={!ok} msg={w.last ? (ok ? `ניחוש נכון של ${who.name}!` : `לא הפעם, ${who.name}`) : "התור הסתיים"} art={<Of room={room} id={who.id} pose={ok ? "yes" : "no"} />} note={`בתור הבא: ${room.players[nextTurnIdx(room.players, w)]?.name}`}>
        <Sheet pop>{w.last && <><Line>הדמות הייתה</Line><CharacterPhoto name={w.last.word} skip={(room.event?.words || []).includes(w.last.word)} size="min(38vw, 19dvh)" /><Word max={5.4}>{w.last.word}</Word></>}</Sheet>
      </Phone>
    );
  }
  const ready = w.phase === "ready";
  return (
    <Phone {...base} msg={ready ? (me ? "התור שלך מתחיל עוד רגע" : `התור של ${who.name} מתחיל עוד רגע`) : me ? "התור שלך! מי הדמות?" : `${who.name} בתור לנחש, מתארים`} quiet={ready && !me} art={<Of room={room} id={who.id} over={STICKER} />}>
      {me || ready ? (
        <Sheet><Word>?</Word><Line>{me ? <>כולם רואים את הדמות שלך<br />חוץ ממך</> : <>הדמות תופיע כאן.<br />מתארים בלי לומר את השם</>}</Line></Sheet>
      ) : (
        <Sheet pop><Line>הדמות של {who.name}</Line><Word>{w.deck[w.cursor]}</Word><Line>מתארים בלי לומר את השם</Line></Sheet>
      )}
    </Phone>
  );
}

/* ============================ רמזים ============================ */
function Teams({ room }) {
  const g = room.alias;
  const on = activeTeam(room.players, g);
  const s = liveScores(room.players, g);
  const live = g.phase === "ready" || g.phase === "playing";
  return (
    <div className="grid shrink-0 grid-cols-2 gap-2">
      {[0, 1].map((t) => <div key={t} data-score={t} className="rounded-2xl px-2 py-1.5 text-center" style={{ background: live && t === on ? MUSTARD : "#D9CDB4", color: INK }}><div className="text-base font-extrabold">{TEAM_NAMES[t]}</div><div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: "2.8rem", lineHeight: 0.95 }}>{s[t]}</div>{live && <div className="text-xs font-bold">{t === on ? "משחקת עכשיו" : "מחכה לתורה"}</div>}</div>)}
    </div>
  );
}
export function PlayerAlias({ room, dispatch, myId, bar }) {
  const a = room.alias;
  const who = room.players[a.turnIdx];
  const me = who?.id === myId;
  useEndBeep(a.timeLeft, me);
  const [dragX, setDragX] = useState(0);
  const solo = a.mode !== "teams";
  const mine = solo ? null : a.team?.[myId] ?? 0;
  const ours = !solo && mine === activeTeam(room.players, a);
  const time = <span dir="ltr" className={a.phase === "playing" && a.timeLeft <= 10 && !room.paused ? "salon-urgent" : ""} style={{ color: a.phase === "playing" && a.timeLeft <= 10 ? CLAY_DARK : INK }}>{clock(a.phase === "ready" ? a.carry || 60 : a.timeLeft)}</span>;
  const base = { name: "רמזים", bar };
  if (a.phase === "teams") return (
    <Phone {...base} right={TEAM_NAMES[mine]} msg={`אתם ב${TEAM_NAMES[mine]}`} art={<Of room={room} id={myId} />} note="המנחה מחלק לקבוצות. רוצים לעבור? בקשו ממנו.">
      {[0, 1].map((t) => <Sheet key={t} bg={t ? SAGE : MUSTARD}><Strong z="1.25rem">{TEAM_NAMES[t]}</Strong><Line>{members(room.players, a, t).map((p) => p.name).join(", ") || "אין שחקנים"}</Line></Sheet>)}
    </Phone>
  );
  if (a.phase === "ready") return (
    <Phone {...base} clock right={time} quiet={!me} msg={me ? "התור שלך להסביר, עוד רגע מתחילים" : ours ? "הקבוצה שלכם משחקת, מתכוננים לנחש" : solo ? `${who.name} בתור להסביר, מתכוננים לנחש` : `אתם ב${TEAM_NAMES[mine]}, עכשיו תור הקבוצה השנייה`} art={<Of room={room} id={who.id} />}>
      {!solo && <Teams room={room} />}
      <Sheet>{!me && <Strong>{who.name} בהסבר</Strong>}<Line>{me ? (solo ? "תופיע כאן מילה. מסבירים אותה בלי לומר אותה, ולוחצים על השם של מי שניחש: נקודה לו ונקודה לך." : "תופיע כאן מילה. מסבירים אותה בלי לומר אותה. ניחשו? לוחצים ״ניחשו!״. לא הולך? ״דלג״.") : !solo && !ours ? "מקשיבים ומחכים לתור שלכם." : "צועקים תשובות בקול."}</Line></Sheet>
    </Phone>
  );
  if (a.phase === "turnEnd") {
    const next = room.players[nextTurnIdx(room.players, a)];
    return (
      <Phone {...base} right={solo ? scoreOf(room, myId) : TEAM_NAMES[mine]} peak={a.correct > 0} quiet={!a.correct} msg="הזמן נגמר!" art={<Of room={room} id={who.id} pose={a.correct ? "yes" : ""} />} note={`בתור הבא: ${solo ? "" : `${TEAM_NAMES[a.team[next?.id]]}, `}${next?.name}`}>
        {!solo && <Teams room={room} />}
        <Sheet pop><Line>{who.name} בהסבר</Line><Word max={5}>{a.correct === 1 ? "מילה אחת" : `${a.correct} מילים`}</Word>{solo && a.guessed?.[myId] > 0 && <Strong z="1.1rem">ניחשת {a.guessed[myId]}</Strong>}</Sheet>
      </Phone>
    );
  }
  if (me) {
    const go = (ok) => { dispatch({ type: "RESULT", game: "alias", result: ok ? "correct" : "skip", cursor: a.cursor }); setDragX(0); };
    return (
      <Phone {...base} clock right={time} msg="מסבירים בלי לומר את המילה" art={<Of room={room} id={myId} pose="talk" />}
        main={solo ? null : <><Act grow={2} onClick={() => go(false)}>דלג</Act><Act dark grow={3} onClick={() => go(true)}>ניחשו!</Act></>}>
        <motion.div className="flex flex-1 flex-col" drag="x" dragConstraints={{ left: 0, right: 0 }} onDrag={(_, i) => setDragX(i.offset.x)} animate={{ x: 0, rotate: dragX / 20 }} style={{ x: dragX }}
          onDragEnd={(_, i) => { if (i.offset.x > 100 && !solo) go(true); else if (i.offset.x < -100) go(false); else setDragX(0); }}>
          <Sheet key={a.cursor} pop><Word>{a.deck[a.cursor]}</Word><Line key={a.correct}>{a.correct === 1 ? "מילה אחת" : `${a.correct} מילים`} בתור הזה</Line></Sheet>
        </motion.div>
        {solo && (
          <div className="shrink-0">
            <div className="mb-1.5 rounded-xl py-1 text-center text-base font-extrabold" style={{ background: CREAM }}>מי ניחש? לוחצים על השם</div>
            <div className="flex gap-2">{room.players.filter((p) => p.id !== myId).map((p) => <Act key={p.id} dark onClick={() => { dispatch({ type: "ALIAS_GUESS", cursor: a.cursor, guesserId: p.id }); setDragX(0); }} style={{ borderColor: CREAM }}>{p.name}{a.guessed?.[p.id] ? ` (${a.guessed[p.id]})` : ""}</Act>)}</div>
            <Act className="mt-2 w-full" style={{ background: CREAM }} onClick={() => go(false)}>דלג, אף אחד לא ניחש</Act>
          </div>
        )}
      </Phone>
    );
  }
  return (
    <Phone {...base} clock right={time} quiet={!solo && !ours} msg={solo || ours ? "מנחשים בקול!" : "הקבוצה השנייה מנחשת, מקשיבים"} art={<Of room={room} id={who.id} pose="talk" />}>
      {!solo && <Teams room={room} />}
      <Sheet><Line>{who.name} בהסבר</Line><div key={a.correct} className={a.correct ? "salon-pop" : ""} style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: "4.6rem", lineHeight: 1 }}>{a.correct}</div><Line>ניחושים נכונים בתור הזה</Line></Sheet>
    </Phone>
  );
}

/* ============================ לקסיקון ============================ */
const LexWord = ({ w }) => <div className="flex min-h-[4.2rem] items-center justify-center px-4 py-1 text-center" style={{ fontWeight: 800, fontSize: w.replace(/[\u0591-\u05c7]/g, "").length > 11 ? "2.1rem" : "3rem", lineHeight: 1.2, overflowWrap: "anywhere" }}>{w}</div>;
export function PlayerLexicon({ room, dispatch, myId, bar }) {
  const L = room.lexicon;
  const entry = LEXICON[L.wordIdx] || { w: "", d: "" };
  const mine = L.defs?.[myId];
  const [text, setText] = useState(mine || "");
  useEffect(() => { setText(L.defs?.[myId] || ""); }, [L.cursor]); // eslint-disable-line react-hooks/exhaustive-deps -- a phone that reconnects gets its sent definition back
  const base = { name: "לקסיקון", right: scoreOf(room, myId), bar };
  const word = <div className="shrink-0"><LexWord w={entry.w} /></div>;
  if (L.phase === "level") return <Phone {...base} quiet msg="עוד רגע מתחילים" art={<Of room={room} id={myId} />}><Sheet><Strong>המנחה בוחר רמת קושי</Strong><Line>תופיע מילה לועזית, וכל אחד ימציא לה הגדרה</Line></Sheet></Phone>;
  if (L.phase === "check") {
    const answered = !!L.seen?.[myId];
    return (
      <Phone {...base} quiet={answered} msg={answered ? "מחכים לשאר" : "המילה מוכרת לך?"} artText art={word} note={L.notice ? (L.notice.swapped ? `המילה הקודמת (${L.notice.word}) הוחלפה על ידי ${L.notice.by}` : `המילה הקודמת (${L.notice.word}) הייתה מוכרת ל${L.notice.by}, ולכן הוחלפה`) : null}
        main={<><Act grow={2} onClick={() => dispatch({ type: "LEX_KNOW", id: myId, known: true })}>מוכרת לי</Act><Act dark grow={3} disabled={answered} onClick={() => dispatch({ type: "LEX_KNOW", id: myId, known: false })}>לא מוכרת לי</Act></>}>
        {answered ? <Waiting players={room.players} myId={myId} isDone={(id) => !!L.seen?.[id]}>כשכולם יענו, כל אחד ממציא הגדרה למילה</Waiting> : <Sheet><Strong>מכירים אותה באמת?</Strong><Line>אם מישהו מכיר, מחליפים מילה</Line></Sheet>}
      </Phone>
    );
  }
  if (L.phase === "write") {
    const same = !!mine && text.trim() === mine;
    return (
      <Phone {...base} quiet={same} msg={same ? "ההגדרה נשלחה ✓" : "ממציאים הגדרה שנשמעת אמיתית"} artText art={word} note={same ? "אפשר לתקן עד שחושפים את ההגדרות" : mine ? "שינית את הנוסח, צריך לשלוח שוב" : "הגדרה טובה נשמעת כמו מילון: קצרה, רצינית ובלי בדיחות"}
        main={<Act dark disabled={!text.trim() || same} onClick={() => dispatch({ type: "LEX_SUBMIT", id: myId, text })}>{mine ? "שליחת התיקון" : "שליחה"}</Act>}>
        <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={120} placeholder="כותבים כאן את ההגדרה" aria-label="ההגדרה שלך" className="w-full resize-none rounded-2xl p-4 text-xl font-extrabold leading-snug outline-none" style={{ flex: "1 0 auto", minHeight: mine ? "6.5rem" : "9rem", border: `2px solid ${INK}`, background: PAPER, color: INK }} />
        {mine && <Waiting players={room.players} myId={myId} isDone={(id) => !!L.defs?.[id]} />}
      </Phone>
    );
  }
  const vote = L.votes?.[myId];
  if (L.phase === "vote") return (
    <Phone {...base} wide quiet={!!vote} msg={vote ? "ההצבעה נקלטה ✓ אפשר לשנות" : "איזו הגדרה אמיתית?"} artText art={word} note={vote ? `הצביעו ${room.players.filter((p) => L.votes?.[p.id]).length} מתוך ${room.players.length}` : "לוחצים על ההגדרה שנשמעת אמיתית"}>
      {L.options.map((o, i) => {
        const own = o.owner === myId;
        const on = vote === o.id;
        return (
          <button key={o.id} disabled={own} aria-pressed={on} aria-label={`הגדרה ${i + 1}${own ? " (שלך)" : ""}`} onClick={() => dispatch({ type: "LEX_VOTE", id: myId, option: o.id })} className="flex items-center gap-3 rounded-xl px-3 py-1.5 text-right text-lg font-bold leading-snug" style={{ minHeight: 48, background: on ? MUSTARD : own ? "#CFC3AB" : PAPER, color: INK }}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-extrabold" style={{ background: on ? CLAY_DARK : PETROL, color: CREAM }}>{i + 1}</span>
            <span className="min-w-0 flex-1" style={{ overflowWrap: "anywhere" }}>{o.text}{own && " (שלך)"}</span>
          </button>
        );
      })}
    </Phone>
  );
  const gain = L.gains?.[myId] || 0;
  const opt = L.options.find((o) => o.id === vote);
  const ok = vote === "real";
  return (
    <Phone {...base} peak={ok} quiet={!ok} msg={!vote ? "ההגדרה נחשפה" : ok ? "בחרת בהגדרה האמיתית!" : `בחרת בהגדרה של ${opt ? nameOf(room, opt.owner) : "מישהו אחר"}`} artText art={word} main={<Act dark onClick={() => dispatch({ type: "LEX_NEXT" })}>סיבוב נוסף</Act>}>
      <Sheet pop><Line>ההגדרה האמיתית</Line><Strong z={entry.d.length > 60 ? "1.3rem" : "1.7rem"}>{entry.d}</Strong>{entry.s === "w" && <Line z=".75rem">מוויקימילון, ברישיון CC BY-SA 4.0</Line>}</Sheet>
      <Sheet grow={false} bg={gain ? MUSTARD : "#D9CDB4"}><Gain n={gain} /></Sheet>
    </Phone>
  );
}

/* ============================ הפסיכולוג ============================ */
export function PlayerShrink({ room, dispatch, myId, bar }) {
  const s = room.shrink;
  const me = s.psychId === myId;
  const psych = room.players.find((p) => p.id === s.psychId);
  const [guessing, setGuessing] = useState(false);
  const [text, setText] = useState("");
  const [show, setShow] = useState(true);
  useEffect(() => { setShow(true); }, [s.rule]);
  useBeepWhen(me && !!s.found);
  const base = { name: "הפסיכולוג", right: scoreOf(room, myId), bar };
  if (s.phase === "select") return <Phone {...base} quiet msg="עוד רגע מתחילים" art={<Of room={room} id={myId} />}><Sheet><Strong>המנחה בוחר מי בתור לאבחן</Strong><Line>כל השאר יקבלו כאן כלל סודי</Line></Sheet></Phone>;
  const pic = (pose = "") => <Of room={room} id={s.psychId} pose={pose} over={pose ? "" : NOTEPAD} />;
  if (s.found || s.phase === "result") {
    const p = s.phase === "result" ? s.totalScore : shrinkPoints(s);
    return (
      <Phone {...base} peak msg={me ? "גילית את הכלל!" : `הכלל התגלה! כל הכבוד, ${psych?.name}`} art={pic("yes")} main={me && s.phase === "diagnose" ? <Act dark onClick={() => dispatch({ type: "SHRINK_FINISH" })}>סיום הסיבוב</Act> : null} note={s.phase === "result" ? "המנחה מתחיל סיבוב נוסף או חוזר ללובי" : null}>
        <Sheet pop><Line>הכלל היה</Line><Strong z={s.rule.length > 60 ? "1.3rem" : "1.7rem"}>{s.rule}</Strong></Sheet>
        <Sheet grow={false} bg={MUSTARD}><Gain n={p} />{!me && <Line z=".95rem">ל{psych?.name}</Line>}</Sheet>
      </Phone>
    );
  }
  if (me) {
    const now = shrinkPoints({ ...s, found: true });
    const used = (s.clues || 0) >= SHRINK_MAX_CLUES;
    const hints = shrinkHints(s.rule).slice(0, s.clues || 0);
    if (s.guess) return <Phone {...base} quiet msg="מחכים שהקבוצה תאשר" art={pic()}><Sheet><Line>הניחוש שלך</Line><Strong z="1.6rem">{s.guess.text || "נאמר בקול"}</Strong></Sheet></Phone>;
    if (guessing) return (
      <Phone {...base} msg="מה הכלל?" art={pic()} main={<><Act grow={2} onClick={() => setGuessing(false)}>ביטול</Act><Act dark grow={3} onClick={() => { dispatch({ type: "SHRINK_GUESS", id: myId, text }); setGuessing(false); setText(""); }}>שליחת הניחוש</Act></>} note="אומרים את הניחוש בקול, או כותבים אותו. הקבוצה תאשר.">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={120} placeholder="הניחוש שלי (לא חובה)" aria-label="הניחוש שלי" className="w-full rounded-2xl px-4 py-5 text-xl font-extrabold outline-none" style={{ border: `2px solid ${INK}`, background: PAPER, color: INK }} />
      </Phone>
    );
    return (
      <Phone {...base} msg={(s.misses || 0) > 0 ? <span key={s.misses} className="salon-shake">זה לא הכלל, ממשיכים לשאול</span> : "שואלים ומגלים את הכלל"} art={pic()} note={`גילוי עכשיו שווה ${now === 1 ? "נקודה אחת" : `${now} נקודות`}`}
        main={<><Act grow={2} disabled={used} onClick={() => dispatch({ type: "SHRINK_CLUE" })} className="!text-base">{used ? "אין עוד רמזים" : "רמז, יורדת נקודה"}</Act><Act dark grow={3} onClick={() => setGuessing(true)}>גיליתי!</Act></>}>
        <Sheet className="!flex-row !justify-between"><Line z="1.2rem">שאלות ששאלת</Line><span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: "4.4rem", lineHeight: 1 }}><bdi>{s.questions || 0}</bdi></span><button onClick={() => dispatch({ type: "SHRINK_Q" })} aria-label="עוד שאלה" className="h-14 w-14 shrink-0 rounded-full text-3xl font-extrabold leading-none" style={{ background: INK, color: CREAM }}>+</button></Sheet>
        {hints.map((h, i) => <Sheet key={i} pop bg={SAGE}><Line z="1rem">רמז {i + 1} מתוך {SHRINK_MAX_CLUES}</Line><Strong z="1.3rem">{h}</Strong></Sheet>)}
      </Phone>
    );
  }
  if (s.guess) return (
    <Phone {...base} peak msg={`יש ניחוש של ${psych?.name}. צדק?`} art={pic()} main={<><Act onClick={() => dispatch({ type: "SHRINK_JUDGE", id: myId, ok: false })}>✗ לא צדק</Act><Act dark onClick={() => dispatch({ type: "SHRINK_JUDGE", id: myId, ok: true })}>✓ צדק</Act></>}>
      <Sheet pop><Line>הניחוש</Line><Strong z="1.6rem">{s.guess.text || "נאמר בקול"}</Strong></Sheet>
      <Sheet bg={SAGE}><Line z="1rem">הכלל הסודי</Line><Strong z="1.2rem">{s.rule}</Strong></Sheet>
    </Phone>
  );
  return (
    <Phone {...base} msg={`${psych?.name} בתור לשאול, עונים לפי הכלל`} art={pic()} main={<Act onClick={() => setShow(!show)}>{show ? "הסתרה" : "הצגת הכלל"}</Act>}>
      <Sheet><Line>הכלל הסודי</Line><Strong z={show && s.rule.length > 60 ? "1.5rem" : "2rem"}>{show ? s.rule || "עוד רגע" : "מוסתר"}</Strong></Sheet>
    </Phone>
  );
}

/* ============================ המתחזה ============================ */
export function PlayerImposter({ room, dispatch, myId, bar }) {
  const I = room.imposter;
  const [show, setShow] = useState(true);
  useEffect(() => { setShow(true); }, [I.round]);
  const me = I.imposterId === myId;
  const base = { name: "המתחזה", right: <span className="block text-sm">הקטגוריה<br />{I.cat}</span>, bar };
  const card = (
    <Sheet>
      {!show ? <Word max={7}>מוסתר</Word> : me ? <><Line>התפקיד הסודי</Line><Word max={7}>המתחזה</Word><Line>המילה לא אצלך. נשמעים כאילו כן</Line></> : <><Line>המילה הסודית</Line><Word max={7}>{I.word}</Word><Line>רומזים בלי לומר אותה</Line></>}
    </Sheet>
  );
  const hide = <Act grow={2} onClick={() => setShow(!show)}>{show ? "הסתרה" : "הצגה"}</Act>;
  if (I.phase === "reveal") {
    const seen = !!I.seen[myId];
    return (
      <Phone {...base} quiet={seen} msg={seen ? "מחכים לשאר" : "מציצים לבד, ולא מגלים"} art={seen ? null : <MaskArt />} main={<>{hide}<Act dark grow={3} disabled={seen} onClick={() => dispatch({ type: "IMP_SEEN", id: myId })}>{seen ? "ראיתי ✓" : "ראיתי"}</Act></>}>
        {card}{seen && <Waiting players={room.players} myId={myId} isDone={(id) => !!I.seen[id]}>אל תגלו את המילה, אבל גם אל תהיו מעורפלים מדי</Waiting>}
      </Phone>
    );
  }
  if (I.phase === "talk") return <Phone {...base} msg={`המקום שלך בסדר הרמזים: ${I.order.indexOf(myId) + 1}`} art={<MaskArt />} main={hide} note="אומרים מילה או משפט קצר, ואז מדברים חופשי">{card}</Phone>;
  if (I.phase === "vote") {
    const mine = I.votes[myId];
    return (
      <Phone {...base} wide quiet={!!mine} msg={mine ? "ההצבעה נקלטה ✓ אפשר לשנות" : "מי המתחזה?"} art={mine ? <Of room={room} id={mine} /> : <MaskArt />} note={mine ? `הצביעו ${Object.keys(I.votes).length} מתוך ${room.players.length}` : "לוחצים על מי שנראה לכם חשוד"}>
        <div className="grid grid-cols-4 gap-2">
          {room.players.map((p, i) => p.id !== myId && (
            <button key={p.id} aria-pressed={mine === p.id} onClick={() => dispatch({ type: "IMP_VOTE", id: myId, target: p.id })} className="flex min-w-0 flex-col items-center justify-end rounded-xl px-1 pb-1 pt-1 text-base font-extrabold leading-tight" style={{ minHeight: 100, background: mine === p.id ? MUSTARD : PAPER, color: INK }}>
              <span className="block w-full max-w-[72px] flex-1"><Face look={lookOf(p, i)} /></span><span className="w-full" style={{ overflowWrap: "anywhere", fontSize: p.name.length > 8 ? ".8rem" : undefined }}>{p.name}</span>
            </button>
          ))}
        </div>
      </Phone>
    );
  }
  const pic = (pose) => <Of room={room} id={I.imposterId} pose={pose} over={MASK} />;
  if (I.phase === "guess") return me ? (
    <Phone {...base} peak msg="נתפסת! מה הייתה המילה?" art={pic("no")} note="ניחוש נכון מנצח בכל זאת">
      <div className="grid grid-cols-2 gap-2">{I.options.map((w) => <button key={w} onClick={() => dispatch({ type: "IMP_GUESS", id: myId, word: w })} className="rounded-xl px-2 py-3 text-xl font-extrabold leading-tight" style={{ minHeight: 58, background: PAPER, color: INK, overflowWrap: "anywhere" }}>{w}</button>)}</div>
    </Phone>
  ) : <Phone {...base} peak msg="תפסתם את המתחזה!" art={pic("no")}><Sheet><Strong>{nameOf(room, I.imposterId)}</Strong><Line>עוד הזדמנות אחת: ניסיון לנחש את המילה</Line></Sheet></Phone>;
  const gain = I.gains[myId] || 0;
  return (
    <Phone {...base} right={scoreOf(room, myId)} peak msg={I.caught ? "המתחזה נתפס!" : "המתחזה ברח!"} art={pic(I.gains[I.imposterId] ? "yes" : "no")}>
      <Sheet pop><Line>{nameOf(room, I.imposterId)} בתפקיד המתחזה. המילה הייתה</Line><Word max={6}>{I.word}</Word></Sheet>
      <Sheet grow={false} bg={gain ? MUSTARD : "#D9CDB4"}><Gain n={gain} /></Sheet>
    </Phone>
  );
}

/* ============================ קוביות ============================ */
export function PlayerBoggle({ room, dispatch, myId, bar }) {
  const B = room.boggle;
  const dict = useBoggleDict();
  const [path, setPath] = useState([]);
  const [mine, setMine] = useState(() => B.words[myId] || []);
  const [msg, setMsg] = useState("");
  useEffect(() => { setPath([]); setMine(B.words[myId] || []); setMsg(""); }, [B.round]); // eslint-disable-line react-hooks/exhaustive-deps
  const pathRef = useRef(path);
  pathRef.current = path;
  const word = path.map((i) => B.board[i]).join("");
  const tap = (i) => { setMsg(""); setPath((p) => pathStep(p, i, false)); };
  const slide = (i) => setPath((p) => { const n = pathStep(p, i, true); pathRef.current = n; return n; });
  const save = (next) => { setMine(next); dispatch({ type: "BOG_WORDS", id: myId, words: next }); };
  const remove = (w) => { save(mine.filter((x) => x !== w)); setMsg(`״${showHeb(w)}״ נמחקה`); };
  const add = (p = pathRef.current) => {
    const w = p.map((i) => B.board[i]).join("");
    setPath([]); // the board is always cleared, also after a word that does not count
    if ([...w].length < 3) { setMsg("מילה של 3 אותיות לפחות"); return; }
    if (mine.includes(w)) { setMsg(`״${showHeb(w)}״ כבר ברשימה`); return; }
    save([w, ...mine]);
    setMsg(`✓ ${showHeb(w)}`);
  };
  const base = { name: "קוביות", bar };
  if (B.phase === "ready") return (
    <Phone {...base} right={scoreOf(room, myId)} quiet msg="עוד רגע מערבבים" art={<Of room={room} id={myId} />} note={BOGGLE_POINTS_TEXT}>
      <Sheet><Strong>מחליקים אצבע על אותיות סמוכות</Strong><Line>אפשר גם להקיש. לחיצה חוזרת על האות האחרונה מבטלת אותה. 90 שניות.</Line></Sheet>
    </Phone>
  );
  if (B.phase === "play") {
    const good = msg.startsWith("✓"), gone = msg.endsWith("נמחקה");
    const low = B.timeLeft <= 10;
    return (
      <Phone {...base} artMin={48} clock right={<span dir="ltr" data-clock="" className={low && !room.paused ? "salon-urgent" : ""} style={{ color: low ? CLAY_DARK : INK }}>{clock(B.timeLeft)}</span>} peak={!!B.mix} msg={B.mix ? "מערבבים, השעון עוד לא רץ" : word ? <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: "2.3rem", lineHeight: 1 }}>{showHeb(word)}</span> : <span key={msg} className={good ? "salon-pop" : msg && !gone ? "salon-shake" : ""}>{msg || "מחליקים על אותיות סמוכות"}</span>}
        art={<div className="absolute inset-x-4 inset-y-1.5 flex flex-wrap content-start justify-center gap-1.5 overflow-y-auto" aria-label="המילים שלי"><MyWords words={mine} onDelete={remove} busy={path.length > 0} /></div>}
        main={<><Act grow={2} onClick={() => { setPath([]); setMsg(""); }}>ניקוי</Act><Act dark grow={3} disabled={!word} onClick={() => add(path)}>הוספה</Act></>}>
        <div className="flex justify-center"><BoardGrid board={B.board} mix={B.mix} size="min(82vw, 42dvh, 24rem)" onTap={B.mix ? undefined : tap} onSlide={slide} onSlideEnd={() => add()} path={path} /></div>
      </Phone>
    );
  }
  const end = B.phase === "result";
  const gain = end ? B.gains[myId] || 0 : boggleScores(B)[myId] || 0;
  return (
    <Phone {...base} right={scoreOf(room, myId)} wide quiet={!end} peak={end} msg={end ? "הסבב נגמר" : "הזמן נגמר, עוברים על המילים"} main={end ? <Act dark onClick={() => dispatch({ type: "BOG_NEXT" })}>סבב חדש</Act> : null}>
      {!end && <div className="flex justify-center"><BoardGrid board={B.board} size="min(58vw, 27dvh)" /></div>}
      <Sheet className="!items-stretch"><BoggleWords words={B.words[myId] || mine} B={B} dict={dict} /></Sheet>
      <Sheet grow={false} bg={gain ? MUSTARD : "#D9CDB4"}><Gain key={B.phase} n={gain} none="עוד אין נקודות" /></Sheet>
    </Phone>
  );
}

/* ============================ החמישייה ============================ */
const Row = ({ n, children, on, dim, as: Tag = "div", ...p }) => (
  <Tag {...p} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-1 text-right text-lg font-bold leading-snug" style={{ minHeight: 48, background: on ? MUSTARD : dim ? "#DDD0B6" : PAPER, color: INK }}>
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-extrabold" style={{ background: PETROL, color: CREAM }}>{n}</span>{children}
  </Tag>
);
export function PlayerFive({ room, dispatch, myId, bar }) {
  const F = room.five;
  const me = F.targetId === myId;
  const name = nameOf(room, F.targetId);
  const mine = F.lists[myId];
  const blank = () => Array.from({ length: FIVE_N }, () => "");
  const [items, setItems] = useState(blank);
  const [editing, setEditing] = useState(!mine);
  const [at, setAt] = useState(0);
  useEffect(() => { setItems(mine ? [...mine, ...blank()].slice(0, FIVE_N) : blank()); setEditing(!mine); setAt(0); }, [F.round, F.qIdx]); // eslint-disable-line react-hooks/exhaustive-deps
  const q = <div className="flex min-h-[5.2rem] items-center justify-center px-4 py-1.5 text-center"><Strong z="1.5rem">{fiveText(F.qIdx, name, me)}</Strong></div>;
  const base = { name: "החמישייה", right: scoreOf(room, myId), bar };
  if (F.phase === "write") {
    const filled = items.filter((x) => x.trim()).length;
    if (!editing) return (
      <Phone {...base} quiet msg="נשלח ✓ מחכים לשאר" artText art={q} main={<Act onClick={() => setEditing(true)}>עריכה</Act>} note="אפשר לערוך עד שהסימון מתחיל">
        <Sheet grow={false}><Strong z="1.15rem">{(mine || items.filter((x) => x.trim())).join(", ")}</Strong></Sheet>
        <Waiting players={room.players} myId={myId} isDone={(id) => !!F.lists[id]}>{me ? "כשכולם ישלחו, מסמנים כאן אילו ניחושים קלעו" : `כשכולם ישלחו, יסומן מה קלע לתשובות של ${name}`}</Waiting>
      </Phone>
    );
    return (
      <Phone {...base} wide msg={me ? "החמישייה שלך! 5 תשובות אמיתיות" : "כותבים 5 ניחושים"} artText art={q} note={me ? "כותבים בסוד. כל השאר מנסים לנחש." : `מה היו התשובות של ${name}?`}
        main={<Act dark disabled={!filled} onClick={() => { dispatch({ type: "FIVE_SUBMIT", id: myId, items }); setEditing(false); }}>{filled < FIVE_N ? `שליחה, ${filled} מתוך 5` : "שליחה"}</Act>}>
        {items.map((v, i) => <Row key={i} n={i + 1} as="label"><input value={v} maxLength={40} aria-label={`${me ? "תשובה" : "ניחוש"} ${i + 1}`} onChange={(e) => setItems(items.map((x, j) => (j === i ? e.target.value : x)))} className="min-w-0 flex-1 bg-transparent py-2 text-lg font-bold outline-none" style={{ color: INK }} /></Row>)}
      </Phone>
    );
  }
  if (F.phase === "match") {
    if (me) {
      const others = room.players.filter((p) => p.id !== myId && F.lists[p.id]);
      const k = Math.min(at, Math.max(0, others.length - 1));
      const p = others[k];
      const next = others[k + 1];
      const finish = () => dispatch({ type: "FIVE_REVEAL", id: myId });
      return (
        <Phone {...base} wide msg="מה מתאים לתשובות שלך?" artText art={<div className="flex min-h-[5.6rem] flex-col justify-center gap-1 px-4 py-1.5"><div className="rounded-xl px-3 py-1.5 text-center text-base font-extrabold leading-snug" style={{ border: `2px solid ${INK}` }}>{(mine || []).join(", ")}</div></div>}
          note={others.length ? `${k + 1} מתוך ${others.length}. לחיצה מסמנת, ועוד לחיצה מבטלת` : null}
          main={<>{k > 0 && <Act grow={2} onClick={() => setAt(k - 1)}>חזרה</Act>}{next ? <Act dark grow={3} onClick={() => setAt(k + 1)}>הבא: {next.name}</Act> : <Act dark grow={3} onClick={finish}>סיימתי לסמן</Act>}</>}>
          {p ? <>
            <div className="flex items-center gap-2 rounded-xl px-3 text-lg font-extrabold" style={{ background: SAGE }}><span className="w-12"><Face look={lookOf(p, idxOf(room, p.id))} /></span>הניחושים של {p.name}</div>
            {F.lists[p.id].map((w, i) => { const on = !!F.hits[p.id]?.[i]; return <Row key={i} n={i + 1} on={on} as="button" aria-pressed={on} onClick={() => dispatch({ type: "FIVE_HIT", id: myId, pid: p.id, i })}><span className="min-w-0 flex-1" style={{ overflowWrap: "anywhere" }}>{w}</span><span className="shrink-0 text-base font-extrabold">{on ? "✓ מתאים" : ""}</span></Row>; })}
          </> : <Sheet><Strong>אף אחד לא שלח ניחושים</Strong></Sheet>}
        </Phone>
      );
    }
    const hits = F.hits[myId] || {};
    return <Phone {...base} wide quiet msg={`בודקים מול התשובות של ${name}`} artText art={q}>{mine ? mine.map((w, i) => <Row key={i} n={i + 1} on={!!hits[i]}><span className="min-w-0 flex-1" style={{ overflowWrap: "anywhere" }}>{w}</span>{hits[i] && <span className="salon-pop shrink-0 text-base font-extrabold">✓ קלע</span>}</Row>) : <Sheet><Line>לא נשלחו ניחושים מהטלפון הזה בסבב הזה</Line></Sheet>}</Phone>;
  }
  const gain = F.gains[myId] || 0;
  return (
    <Phone {...base} wide peak={!!gain} quiet={!gain} msg={me ? "התשובות שלך נחשפו" : `התשובות של ${name}`} artText art={q}>
      {(F.lists[F.targetId] || []).map((w, i) => <Row key={i} n={i + 1}><span className="min-w-0 flex-1" style={{ overflowWrap: "anywhere" }}>{w}</span></Row>)}
      {!me && <Sheet grow={false} bg={gain ? MUSTARD : "#D9CDB4"}><Gain n={gain} /></Sheet>}
    </Phone>
  );
}
