import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { INK, CLAY, CLAY_DARK, MUSTARD, CREAM, PAPER, SAGE } from "../../art/people";
import Table, { Paper, Big, Sm, OnCloth, TableBtn, CardBack, BigMask, STICKER, NOTEPAD, MASK, fit, fitText, u, lookOf, clock, useTall, useMoment, colors } from "../warm/Table";
import { Face, DISPLAY, at } from "../warm/Art";
import { openPlayers } from "../common/UIComponents";
import CharacterPhoto from "../common/CharacterPhoto";
import { BoardGrid, BoggleWords } from "./NewGameViews";
import { computeBadges } from "./Podium";
import { useEndBeep, useBeepWhen } from "../../utils/soloHelpers";
import { useLastTicks } from "../../utils/turnAlert";
import { loadBoard, clearBoard, shareScores, isLight } from "../../utils/extras";
import { nextTurnIdx, skipTurnIdx } from "../../game/turnOrder";
import { TEAM_NAMES, members, canBegin, activeTeam, liveScores } from "../../game/aliasTeams";
import { imposterTally, boggleScores, fiveNextTarget, fiveSkipTarget } from "../../game/newGames";
import { LEXICON } from "../../data/lexiconStore";
import { fiveText } from "../../data/fiveQuestions";
import { shrinkHints, shrinkPoints, SHRINK_MAX_CLUES, SHRINK_SCORE_TEXT } from "../../data/shrinkHints";
import { useBoggleDict, DICT_CREDIT } from "../../data/boggleDict";
import { count } from "../../utils/words";

/* The seven games on the main screen, and the end of the evening. Each one says what is on the table, what every
   player does on the sofa, and what the host can press; components/warm/Table.jsx draws it.
   Nothing here shows a secret: a word, a role or a rule appears only after the round reveals it. */

const DIM = "#D9CDB4";
const QUIET = "#E3D8C2";
const points = (n) => (n === 1 ? "נקודה אחת" : `${n} נקודות`);
const pts = (p) => `${p.score || 0} נק׳`;
const nameOf = (room, id) => room.players.find((p) => p.id === id)?.name || "?";
const list = (names) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} ו${/^[א-ת]/.test(names[names.length - 1]) ? "" : "-"}${names[names.length - 1]}`);
// What every player shows, from one function: seats(room, (p) => ({...})).
const seatsOf = (room, f) => Object.fromEntries(room.players.map((p) => [p.id, { off: room.offline?.includes(p.id), ...f(p) }]));
const waiting = (done, yes) => (done ? { lit: true, sub: `✓ ${yes}` } : { sub: "עוד רגע" });

/* The player whose turn it is stepped out: the turn passes on, or goes to anyone from the players list. */
function skipItems(room, dispatch, key) {
  const g = room[key];
  const now = room.players[g.turnIdx];
  const next = room.players[skipTurnIdx(room.players, g)];
  if (!now || !next || room.players.length < 2) return [];
  const mid = g.phase === "playing";
  const teams = g.mode === "teams";
  const same = teams && g.team[next.id] === g.team[now.id];
  const note = [
    mid && key === "whoami" && "הדמות כבר נחשפה, אז התור הבא מתחיל עם דמות חדשה.",
    teams && !same && "אין בקבוצה מסביר אחר, אז התור עובר לקבוצה השנייה.",
    teams && same && "התור נשאר באותה קבוצה.",
    mid && key === "alias" && (same ? "הנקודות נשמרות, והמסביר הבא ממשיך בזמן שנשאר." : "הנקודות שנצברו בתור נשמרות."),
    "מי שדילגו עליו נשאר במשחק וישחק בתור הבא שלו.",
  ].filter(Boolean).join(" ");
  return [
    { label: `${now.name} לא כאן? דילוג ל${next.name}`, note, go: () => dispatch({ type: "SKIP_TURN", game: key, from: now.id }) },
    { label: "התור עובר לשחקן אחר", note: "בוחרים ברשימת השחקנים.", go: openPlayers },
  ];
}

/* ============================ מי אני? ============================ */
export function HostWhoAmI({ room, dispatch, onBack }) {
  const g = room.whoami;
  const who = room.players[g.turnIdx];
  const next = room.players[nextTurnIdx(room.players, g)];
  const ready = g.phase === "ready", play = g.phase === "playing", end = g.phase === "turnEnd";
  const won = end && !!g.last?.ok;
  const send = (result) => dispatch({ type: "RESULT", game: "whoami", result, cursor: g.cursor });
  const base = {
    game: "whoami", name: "מי אני?", status: "בלי שעון", onBack, players: room.players, turn: who.id,
    help: [
      "בכל תור מנחש שחקן אחד, זה שיושב מול הקשת האדומה.",
      "כשהתור מתחיל, הדמות הסודית מופיעה רק בטלפונים של שאר השחקנים, לא כאן ולא אצל מי שמנחש.",
      "שאר השחקנים מתארים במילים, ומי שמנחש עונה בקול. אין שעון, ויש דמות אחת בלבד בכל תור.",
      "לוחצים כאן, או בשלט המנחה, על ״ניחוש נכון!״ (נקודה) או ״לא הפעם״, והתור עובר לשחקן הבא.",
    ],
    seats: seatsOf(room, (p) => ({ sub: pts(p), ...(p.id === who.id ? { lit: true, ...(end ? { pose: won ? "yes" : "no", jump: won } : { over: STICKER }) } : {}) })),
  };
  if (room.paused) return <Table {...base} msg="המשחק מושהה" act={{ label: "ממשיכים", go: () => dispatch({ type: "SET_PAUSED", value: false }) }}><OnCloth z={64}>בכל הטלפונים מופיע שהמשחק מושהה</OnCloth></Table>;
  if (ready) return (
    <Table {...base} msg={`התור של ${who.name} לנחש`} act={{ label: "התחילו תור", go: () => dispatch({ type: "START_TURN", game: "whoami" }) }} more={skipItems(room, dispatch, "whoami")}>
      <OnCloth w={640}>אצל {who.name} לא יופיע כלום</OnCloth><CardBack /><OnCloth w={640}>כל השאר יראו את הדמות בטלפון ויתארו אותה</OnCloth>
    </Table>
  );
  if (play) return (
    <Table {...base} msg={`${who.name} בתור לנחש, כולם מתארים`} act={{ label: "ניחוש נכון!", go: () => send("correct") }} acts={[{ label: "לא הפעם", go: () => send("skip") }]}
      more={[{ label: "אף אחד לא מכיר את הדמות? מחליפים", note: "דמות חדשה, אותו תור, בלי לאבד נקודות.", go: () => dispatch({ type: "WHO_SWAP", cursor: g.cursor }) }, { label: "השהיה", go: () => dispatch({ type: "SET_PAUSED", value: true }) }, ...skipItems(room, dispatch, "whoami")]}>
      <OnCloth w={640}>הדמות של {who.name}<br />הפוכה על השולחן</OnCloth><CardBack /><OnCloth w={640}>כל השאר רואים<br />אותה בטלפון</OnCloth>
    </Table>
  );
  return (
    <Table {...base} peak={won} msg={won ? `ניחוש נכון של ${who.name}!` : `לא הפעם, ${who.name}`} act={{ label: `התור הבא: ${next.name}`, go: () => dispatch({ type: "NEXT_TURN", game: "whoami" }) }}>
      {g.last && <Paper w={1200} h={300} pop style={{ flexDirection: "row", gap: u(36) }}>
        <CharacterPhoto name={g.last.word} skip={(room.event?.words || []).includes(g.last.word)} size={u(260)} />
        <div style={{ minWidth: 0 }}><Sm>הדמות הייתה</Sm><Big z={fit(g.last.word, 800, 190, 210)}>{g.last.word}</Big></div>
      </Paper>}
    </Table>
  );
}

/* ============================ רמזים ============================ */
const TeamCard = ({ t, n, bg, sub, h = 280 }) => <Paper w={390} h={h} bg={bg} data-score={t}><Sm z={42}>{TEAM_NAMES[t]}</Sm><Big z={sub ? 160 : 200} key={n} style={{}}>{n}</Big>{sub && <Sm z={34}>{sub}</Sm>}</Paper>;

export function HostAlias({ room, dispatch, onBack }) {
  const g = room.alias;
  const teams = g.mode === "teams";
  const who = room.players[g.turnIdx];
  const next = room.players[nextTurnIdx(room.players, g)];
  const play = g.phase === "playing" && !room.paused;
  useEndBeep(g.timeLeft);
  useLastTicks(g.timeLeft, g.phase === "playing");
  // The word that was just guessed comes up on the table for a moment; before that it is only on the explainer's phone.
  const hit = useMoment(g.phase === "playing" ? g.correct : 0, () => ({ word: g.deck[(g.cursor - 1 + g.deck.length) % g.deck.length], turn: who?.id }));
  const cheer = play && hit && hit.what.turn === who?.id && hit.n === g.correct ? hit.what.word : null;
  // The teams sit together: א on the right of the sofa, ב on the left.
  const seated = teams ? [...members(room.players, g, 0), ...members(room.players, g, 1)] : room.players;
  const base = {
    game: "alias", name: "רמזים", onBack, players: seated,
    help: [
      "לפני שמתחילים מחלקים את המשתתפים לשתי קבוצות: לחיצה על שם מעבירה אותו לקבוצה השנייה.",
      "הקבוצות משחקות לסירוגין. בכל תור מסביר שחקן אחד מהקבוצה, וכולם בקבוצה מסבירים לפני שמישהו מסביר שוב.",
      "המילה מופיעה רק בטלפון של מי שמסביר. כאן היא מופיעה לרגע רק אחרי שניחשו אותה.",
      "כל מילה שהקבוצה ניחשה היא נקודה לקבוצה. רק כשיש 2 או 3 שחקנים אין קבוצות: מי שמסביר לוחץ בטלפון על שם מי שניחש, ושניהם מקבלים נקודה.",
      "אם לא מצליחים, מי שמסביר לוחץ ״דלג״.",
    ],
  };
  if (g.phase === "teams") {
    const can = canBegin(room.players, g);
    const alone = can && [0, 1].some((t) => members(room.players, g, t).length === 1);
    return (
      <Table {...base} msg={!can ? "קבוצה ריקה, העבירו אליה לפחות שחקן אחד" : alone ? "כדאי לפחות שניים בכל קבוצה" : "מחלקים לשתי קבוצות"} act={{ label: "הקבוצות מוכנות, מתחילים", disabled: !can, go: () => dispatch({ type: "ALIAS_BEGIN" }) }}
        pick={(id) => dispatch({ type: "ALIAS_TEAM", pid: id, to: 1 - g.team[id] })} pickLabel={(p) => `${p.name}, ${TEAM_NAMES[g.team[p.id]]}. לחיצה מעבירה ל${TEAM_NAMES[1 - g.team[p.id]]}`}
        seats={seatsOf(room, (p) => ({ bg: g.team[p.id] === 0 ? MUSTARD : SAGE, data: { "data-team": g.team[p.id] } }))}>
        <Paper w={430} bg={MUSTARD}><Sm z={44}>{TEAM_NAMES[0]}</Sm><Big z={200}>{members(room.players, g, 0).length}</Big></Paper>
        <OnCloth w={800} z={52}>לוחצים על שם בשורה למטה כדי להעביר לקבוצה השנייה</OnCloth>
        <Paper w={430} bg={SAGE}><Sm z={44}>{TEAM_NAMES[1]}</Sm><Big z={200}>{members(room.players, g, 1).length}</Big></Paper>
      </Table>
    );
  }
  const t = teams ? activeTeam(room.players, g) : 0;
  const mine = (p) => !teams || g.team[p.id] === t;
  const scores = teams ? liveScores(room.players, g) : null;
  const end = g.phase === "turnEnd";
  const seats = seatsOf(room, (p) => {
    const me = p.id === who.id;
    const s = { lit: me, dim: !mine(p), sub: teams ? null : `${pts(p)}${g.guessed?.[p.id] && g.phase !== "ready" ? ` +${g.guessed[p.id]}` : ""}` };
    if (cheer) return { ...s, pose: mine(p) ? "yes" : "no", jump: mine(p) };
    if (play && me) return { ...s, pose: "talk" };
    if (end && g.correct > 0 && mine(p) && (teams || me || g.guessed?.[p.id])) return { ...s, pose: "yes", jump: true };
    return s;
  });
  const card = (k) => teams && <TeamCard t={k} n={scores[k]} bg={k === t ? MUSTARD : DIM} sub={k === t && !end ? "משחקת עכשיו" : null} />;
  const middle = (inner) => (teams ? <Sides a={card(0)} b={card(1)}>{inner}</Sides> : <>{inner}{g.phase !== "ready" && <Paper w={390} bg={MUSTARD}><Sm z={42}>ניחשו בתור</Sm><Big z={200}>{g.correct}</Big></Paper>}</>);
  const common = { ...base, seats, turn: who.id, time: end ? undefined : g.phase === "ready" ? g.carry || 60 : g.timeLeft, urgent: play && g.timeLeft <= 10 };
  if (room.paused) return <Table {...common} urgent={false} msg="המשחק מושהה, השעון עומד" act={{ label: "ממשיכים", go: () => dispatch({ type: "SET_PAUSED", value: false }) }}>{middle(<Dashed>הפסקה קצרה</Dashed>)}</Table>;
  if (g.phase === "ready") {
    const rest = teams ? members(room.players, g, t).filter((p) => p.id !== who.id).map((p) => p.name) : [];
    const [skip, other] = skipItems(room, dispatch, "alias");
    return (
      <Table {...common} msg={teams ? `${who.name} בתור להסביר, ${TEAM_NAMES[t]} מנחשת` : `${who.name} בתור להסביר, השאר מנחשים`} act={{ label: g.carry ? `ממשיכים את התור, נשארו ${g.carry} שניות` : "התחילו תור", go: () => dispatch({ type: "START_TURN", game: "alias" }) }} more={[skip, other]}>
        {middle(<Dashed>{teams && rest.length > 0 && rest.length < 5 ? <>מנחשים: {list(rest)}<br /></> : null}מסבירים בלי לומר את המילה, {g.carry || 60} שניות</Dashed>)}
      </Table>
    );
  }
  if (end) return (
    <Table {...common} peak={g.correct > 0} msg={g.correct > 0 ? `הזמן נגמר! ${g.correct === 1 ? "מילה אחת" : `${g.correct} מילים`}` : "הזמן נגמר"} act={{ label: `התור הבא: ${teams ? `${TEAM_NAMES[g.team[next.id]]}, ` : ""}${next.name}`, go: () => dispatch({ type: "NEXT_TURN", game: "alias" }) }}>
      {teams ? middle(<Paper w={860} pop><Sm z={42}>{who.name} בהסבר, {TEAM_NAMES[t]} בניחוש</Sm><Big z={150}>{g.correct === 1 ? "מילה אחת" : `${g.correct} מילים`}</Big><Sm z={34}>דילוגים: {g.skips}</Sm></Paper>)
        : <Paper w={1100} pop><Sm z={42}>{who.name} בהסבר</Sm><Big z={150}>{g.correct === 1 ? "מילה אחת" : `${g.correct} מילים`}</Big><Sm z={38}>{room.players.filter((p) => g.guessed?.[p.id]).map((p) => `${p.name} +${g.guessed[p.id]}`).join(", ") || `דילוגים: ${g.skips}`}</Sm></Paper>}
    </Table>
  );
  return (
    <Table {...common} peak={!!cheer} pillows={!!cheer} msg={cheer ? "ניחשו!" : teams ? `${who.name} בתור להסביר, ${TEAM_NAMES[t]} מנחשת` : `${who.name} בתור להסביר, השאר מנחשים`} acts={[{ label: "השהיה", go: () => dispatch({ type: "SET_PAUSED", value: true }) }]} more={skipItems(room, dispatch, "alias")}>
      {middle(cheer ? <Paper key={hit.n} w={860} h={290} pop><Big z={fit(cheer, 780, 250, 250)}>{cheer}</Big></Paper> : <Dashed>המילה אצל {who.name}<br />בטלפון</Dashed>)}
    </Table>
  );
}
// The two teams on both sides of the table; on an upright screen they share one row.
function Sides({ a, b, children }) {
  return useTall() ? <><div style={{ width: "100%", display: "flex", gap: u(24) }}><div style={{ flex: 1 }}>{a}</div><div style={{ flex: 1 }}>{b}</div></div>{children}</> : <>{a}{children}{b}</>;
}
function Dashed({ children }) {
  const tall = useTall();
  const lightCloth = isLight();
  return <div style={{ boxSizing: "border-box", flex: "0 1 auto", width: tall ? "100%" : u(860), minHeight: u(280), border: `${u(5)} dashed ${lightCloth ? CLAY_DARK : MUSTARD}`, borderRadius: u(18), display: "flex", alignItems: "center", justifyContent: "center", padding: u(20) }}><OnCloth z={54}>{children}</OnCloth></div>;
}

/* ============================ לקסיקון ============================ */
const Word = ({ children, z, w = 840 }) => <div data-word-title="" style={{ fontWeight: 800, fontSize: u(z || Math.min(110, Math.floor(w / (0.5 * Math.max(4, children.replace(/[\u0591-\u05c7]/g, "").length))))), lineHeight: 1.15 }}>{children}</div>;

export function HostLexicon({ room, dispatch, onBack }) {
  const L = room.lexicon;
  const entry = LEXICON[L.wordIdx] || { w: "", d: "" };
  const n = room.players.length;
  const sent = room.players.filter((p) => L.defs?.[p.id]).length;
  const voted = room.players.filter((p) => L.votes?.[p.id]).length;
  useBeepWhen(L.phase === "vote" && n > 0 && voted === n);
  const all = n > 0 && sent === n;
  useBeepWhen(L.phase === "write" && all);
  const base = {
    game: "lexicon", name: "לקסיקון", onBack, players: room.players,
    help: [
      "מוצגת מילה לועזית. מי שמכיר אותה לוחץ בטלפון על ״מוכרת לי״ והמילה מוחלפת. כשכולם לוחצים ״לא מוכרת לי״, כל שחקן ממציא הגדרה בעברית, בדויה אבל משכנעת.",
      "כשכולם שלחו, מוצגות כל ההגדרות בערבוב, יחד עם ההגדרה האמיתית. כולם מצביעים בטלפון על ההגדרה שנראית להם אמיתית.",
      "מי שמצא את ההגדרה האמיתית מקבל נקודה. מי שההגדרה הבדויה שלו קיבלה קולות מקבל נקודה נוספת על כל קול.",
    ],
  };
  const swap = { label: "החלפת מילה", note: "מתחילים את הסיבוב מחדש עם מילה אחרת.", go: () => dispatch({ type: "LEX_SKIP" }) };
  if (L.phase === "level") return (
    <Table {...base} msg="בוחרים רמת קושי" seats={seatsOf(room, (p) => ({ sub: pts(p) }))}>
      <LevelCard title="קל" text="כל המילים, כולל הקלות" bg={SAGE} go={() => dispatch({ type: "LEX_LEVEL", level: "easy" })} />
      <LevelCard title="קשה" text="רק המילים הקשות" bg={MUSTARD} go={() => dispatch({ type: "LEX_LEVEL", level: "hard" })} />
    </Table>
  );
  if (L.phase === "check") return (
    <Table {...base} msg={L.notice ? (L.notice.swapped ? `המילה הקודמת הוחלפה על ידי ${L.notice.by}` : `המילה הקודמת הייתה מוכרת ל${L.notice.by}`) : "מישהו מכיר את המילה?"} act={{ label: "מתחילים בלי לחכות לכולם", go: () => dispatch({ type: "LEX_START_WRITE" }) }}
      more={[swap, L.prev && { label: `חזרה למילה הקודמת (${LEXICON[L.prev.wordIdx].w})`, go: () => dispatch({ type: "LEX_BACK_WORD" }) }]} seats={seatsOf(room, (p) => waiting(L.seen?.[p.id], "תשובה"))}>
      <Paper w={1000}><Sm>המילה הלועזית</Sm><Word>{entry.w}</Word></Paper>
      <OnCloth w={680}>מוכרת לכם? לוחצים בטלפון ״מוכרת לי״ והיא מוחלפת</OnCloth>
    </Table>
  );
  if (L.phase === "write") return (
    <Table {...base} msg={all ? "כולם שלחו, חושפים את ההגדרות" : "ממציאים הגדרה שנשמעת אמיתית"} act={{ label: all ? "חושפים את ההגדרות" : "חושפים בלי לחכות לכולם", disabled: sent < 1, go: () => dispatch({ type: "LEX_TO_VOTE" }) }} more={[swap]} seats={seatsOf(room, (p) => waiting(L.defs[p.id], "נשלח"))}>
      <Paper w={1000}><Sm>המילה הלועזית</Sm><Word>{entry.w}</Word></Paper>
      <OnCloth w={680}>כותבים בטלפון. אפשר לתקן עד החשיפה</OnCloth>
    </Table>
  );
  const end = L.phase === "result";
  const found = room.players.filter((p) => L.votes[p.id] === "real").map((p) => p.name);
  const best = Math.max(0, ...room.players.map((p) => L.gains?.[p.id] || 0));
  const votes = (id) => room.players.filter((p) => L.votes[p.id] === id).map((p) => p.name);
  return (
    <Table {...base} deep peak={end && found.length > 0} msg={!end ? "איזו הגדרה אמיתית? מצביעים בטלפון" : !found.length ? "אף אחד לא מצא את ההגדרה" : found.length > 3 ? `${found.length} מצאו את האמיתית!` : `מצאו: ${list(found)}`}
      act={end ? { label: "סיבוב נוסף", go: () => dispatch({ type: "LEX_NEXT" }) } : { label: "חושפים את התשובה", go: () => dispatch({ type: "LEX_REVEAL" }) }} more={end ? [] : [{ label: "חזרה לכתיבת ההגדרות", go: () => dispatch({ type: "LEX_BACK_WRITE" }) }, swap]}
      seats={seatsOf(room, (p) => (end ? { sub: L.gains[p.id] ? `+${L.gains[p.id]}` : "0", lit: L.votes[p.id] === "real", pose: L.votes[p.id] === "real" ? "yes" : "table", jump: L.votes[p.id] === "real", ...(best > 0 && L.gains[p.id] === best ? { pose: "yes", jump: true, lit: true } : {}) } : waiting(L.votes[p.id], "הצבעה")))}>
      <Definitions word={entry.w} options={L.options} end={end} wiki={entry.s === "w"} by={(o) => nameOf(room, o.owner)} votes={votes} />
    </Table>
  );
}
const LevelCard = ({ title, text, bg, go }) => {
  const tall = useTall();
  return <button onClick={go} style={{ width: tall ? "100%" : u(620), minHeight: u(280), border: `${u(5)} solid ${INK}`, borderRadius: u(18), background: bg, color: INK, cursor: "pointer", padding: u(16) }}><Big z={150}>{title}</Big><Sm z={44}>{text}</Sm></button>;
};
function Definitions({ word, options, end, wiki, by, votes }) {
  const tall = useTall();
  const cells = options.length + 1;
  const cols = tall ? 1 : cells > 12 ? 3 : 2;
  const rows = Math.ceil(cells / cols);
  const H = Math.min(120, Math.floor((420 - (rows - 1) * 10) / rows));
  const W = Math.floor(1740 / cols) - 10;
  const num = Math.min(58, H - 14);
  return (
    <div style={{ width: "100%", display: "grid", gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: `${u(10)} ${u(20)}` }}>
      <div style={{ minHeight: u(H), display: "flex", alignItems: "center", justifyContent: "center", color: isLight() ? INK : MUSTARD }}><Word z={Math.min(H * 0.78, Math.floor(W / (0.55 * word.length)))}>{word}</Word></div>
      {options.map((o, i) => {
        const real = o.owner === null;
        const v = end ? votes(o.id) : [];
        const extra = !end ? null : `${real ? `ההגדרה האמיתית${wiki ? ", מוויקימילון (CC BY-SA 4.0)" : ""}` : `מאת ${by(o)}`}${v.length ? `. ${v.length === 1 ? "קול אחד" : `${v.length} קולות`}: ${v.join(", ")}` : ""}`;
        const sub = extra ? Math.min(30, H * 0.32, Math.max(17, Math.floor((W - num - 60) / (0.52 * extra.length)))) : 0;
        const z = tall ? 40 : fitText(o.text, W - num - 64, H - 10 - sub * 1.2, end ? 40 : 48, H < 80 ? 13 : 18);
        return (
          <div key={o.id} data-def={i + 1} style={{ minHeight: u(H), boxSizing: "border-box", borderRadius: u(14), background: end ? (real ? MUSTARD : QUIET) : PAPER, color: INK, display: "flex", alignItems: "center", gap: u(18), padding: `${u(3)} ${u(18)}`, textAlign: "right", overflow: "hidden" }}>
            <span style={{ flex: "none", width: u(num), height: u(num), borderRadius: "50%", background: end && real ? CLAY_DARK : "#1F4F55", color: CREAM, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: u(num * 0.62) }}>{i + 1}</span>
            <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>
              <span style={{ display: "block", fontWeight: 800, fontSize: u(z), lineHeight: 1.15 }}>{o.text}</span>
              {extra && <span style={{ display: "block", fontWeight: 700, fontSize: u(tall ? 30 : sub), lineHeight: 1.2 }}>{extra}</span>}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ============================ הפסיכולוג ============================ */
export function HostShrink({ room, dispatch, onBack }) {
  const s = room.shrink;
  const psych = room.players.find((p) => p.id === s.psychId);
  useBeepWhen(!!s.found);
  const base = {
    game: "shrink", name: "הפסיכולוג", onBack, players: room.players, turn: psych?.id,
    help: [
      "בוחרים מי בתור לאבחן.",
      "כל שאר השחקנים מקבלים את אותו כלל סודי, ישירות לטלפון שלהם.",
      "הפסיכולוג צריך לגלות את הכלל בשאלות לשחקנים, ויש לו בטלפון כפתורי רמז וגילוי.",
      "כשהפסיכולוג חושב שגילה, הוא לוחץ ״גיליתי!״ ואומר את הניחוש. הקבוצה מאשרת בטלפונים אם צדק.",
      SHRINK_SCORE_TEXT,
    ],
  };
  if (s.phase === "select") return (
    <Table {...base} msg="מי בתור לאבחן?" act={{ label: "הקצו כלל סודי והתחילו", disabled: !s.psychId, go: () => dispatch({ type: "SHRINK_ASSIGN" }) }}
      pick={(id) => dispatch({ type: "SHRINK_SELECT", id })} pickLabel={(p) => `${p.name}, בתור לאבחן`} seats={seatsOf(room, (p) => ({ sub: pts(p), lit: p.id === s.psychId, over: p.id === s.psychId ? NOTEPAD : null }))}>
      {psych ? <Paper w={760}><Sm>בתור לאבחן</Sm><Big z={fit(psych.name, 700, 180, 180)}>{psych.name}</Big></Paper> : null}
      <OnCloth w={860} z={50}>לוחצים על שם בשורה למטה כדי לבחור. כל השאר יקבלו כלל סודי בטלפון</OnCloth>
    </Table>
  );
  if (s.found || s.phase === "result") return (
    <Table {...base} peak msg={`הכלל התגלה! כל הכבוד, ${psych?.name}`} act={{ label: "סיבוב נוסף", go: () => dispatch({ type: s.phase === "result" ? "SHRINK_NEXT" : "SHRINK_AGAIN" }) }}
      seats={seatsOf(room, (p) => ({ sub: pts(p), lit: p.id === psych?.id, ...(p.id === psych?.id ? { pose: "yes", jump: true } : {}) }))}>
      <Paper w={1240} h={292} pop><Sm>הכלל היה</Sm><div style={{ fontWeight: 800, fontSize: u(fitText(s.rule, 1180, 200, 74, 40)), lineHeight: 1.15 }}>{s.rule}</div></Paper>
      <Paper w={330} h={292} bg={SAGE}><Sm z={36}>{psych?.name}</Sm><Big z={170}><bdi dir="ltr">+{s.phase === "result" ? s.totalScore : shrinkPoints(s)}</bdi></Big></Paper>
    </Table>
  );
  const hints = shrinkHints(s.rule).slice(0, s.clues || 0);
  const now = shrinkPoints({ ...s, found: true });
  return (
    <Table {...base} msg={s.guess ? `יש ניחוש של ${psych?.name}, צדק?` : `${psych?.name} בתור לשאול, כולם עונים לפי הכלל`} act={s.guess ? null : { label: "הכלל התגלה", go: () => dispatch({ type: "SHRINK_DIAGNOSE" }) }}
      more={[{ label: "החלפת הכלל", note: "לא בא לכם על הכלל הזה? כולם יקבלו כלל חדש.", go: () => dispatch({ type: "SHRINK_REROLL" }) }, { label: `${psych?.name} לא כאן? פסיכולוג אחר, עם כלל חדש`, go: () => dispatch({ type: "SHRINK_SKIP", from: s.psychId }) }]}
      seats={seatsOf(room, (p) => ({ sub: pts(p), lit: p.id === psych?.id, over: p.id === psych?.id ? NOTEPAD : null }))}>
      {s.guess ? (
        <Paper w={1300} bg={PAPER} pop>
          <Sm>{s.guess.text ? "הניחוש" : "הניחוש נאמר בקול"}</Sm>
          {s.guess.text && <div style={{ fontWeight: 800, fontSize: u(fitText(s.guess.text, 1230, 110, 60, 32)), lineHeight: 1.15 }}>{s.guess.text}</div>}
          <div style={{ display: "flex", gap: u(20), marginTop: u(16), alignItems: "center" }}>
            <TableBtn dark onClick={() => dispatch({ type: "SHRINK_JUDGE", ok: true })}>✓ צדק</TableBtn><TableBtn onClick={() => dispatch({ type: "SHRINK_JUDGE", ok: false })}>✗ לא צדק</TableBtn>
          </div>
        </Paper>
      ) : (
        <>
          <Paper w={390}><Big z={180}><bdi dir="ltr">{s.questions || 0}</bdi></Big><div style={{ display: "flex", alignItems: "center", gap: u(16) }}><Sm>שאלות</Sm><TableBtn z={36} aria-label="עוד שאלה" style={{ padding: `${u(2)} ${u(22)}`, minHeight: 0 }} onClick={() => dispatch({ type: "SHRINK_Q" })}>+1</TableBtn></div></Paper>
          <Paper w={900}>{hints.length ? hints.map((h, i) => <div key={i} style={{ marginTop: i ? u(10) : 0 }}><Sm z={hints.length > 1 ? 30 : 40}>רמז {i + 1} מתוך {SHRINK_MAX_CLUES}</Sm><div style={{ fontWeight: 800, fontSize: u(fitText(h, 840, hints.length > 1 ? 84 : 180, hints.length > 1 ? 42 : 60, 30)), lineHeight: 1.15 }}>{h}</div></div>) : <Sm z={48}>עוד לא ביקשו רמז.<br />כל רמז מוריד נקודה</Sm>}</Paper>
          <Paper w={320} bg={SAGE}><Sm z={36}>גילוי עכשיו</Sm><Big z={150}>{now}</Big><Sm z={36}>{now === 1 ? "נקודה" : "נקודות"}</Sm></Paper>
        </>
      )}
    </Table>
  );
}

/* ============================ המתחזה ============================ */
export function HostImposter({ room, dispatch, onBack }) {
  const I = room.imposter;
  const n = room.players.length;
  const seen = room.players.filter((p) => I.seen[p.id]).length;
  const voted = room.players.filter((p) => I.votes[p.id]).length;
  useBeepWhen(n > 0 && voted === n);
  const tally = imposterTally(room.players, I.votes);
  const him = I.imposterId;
  const base = {
    game: "imposter", name: "המתחזה", status: `סבב ${I.round}`, onBack, players: room.players,
    help: [
      "כל השחקנים מקבלים בטלפון את אותה מילה סודית, חוץ משחקן אחד, המתחזה, שיודע רק את הקטגוריה.",
      "כל אחד בתורו אומר מילה או משפט קצר שקשורים למילה, בלי להגיד אותה. המתחזה מנסה להישמע כאילו הוא יודע.",
      "אחרי שיחה חופשית כולם מצביעים בטלפון מי המתחזה.",
      "אם המתחזה נתפס, הוא יכול עוד לנסות לנחש את המילה.",
    ],
  };
  const cat = <Paper w={520}><Sm>הקטגוריה</Sm><Big z={fit(I.cat, 470, 160, 200)}>{I.cat}</Big></Paper>;
  const count = (label, k) => <Paper w={520} bg={SAGE}><Sm>{label}</Sm><Big z={150}><bdi>{k}</bdi> מתוך <bdi>{n}</bdi></Big></Paper>;
  if (I.phase === "reveal") return (
    <Table {...base} msg="מציצים בטלפון, בסתר" act={{ label: "מתחילים בלי לחכות לכולם", go: () => dispatch({ type: "IMP_TO_TALK" }) }} seats={seatsOf(room, (p) => waiting(I.seen[p.id], "מוכן"))}>{cat}<BigMask size={420} />{count("כבר הציצו", seen)}</Table>
  );
  if (I.phase === "talk") {
    const order = I.order.map((id) => room.players.find((p) => p.id === id)).filter(Boolean);
    return (
      <Table {...base} players={order} msg="כל אחד בתורו רומז על המילה" act={{ label: "עוברים להצבעה", go: () => dispatch({ type: "IMP_TO_VOTE" }) }}
        pick={(id) => dispatch({ type: "IMP_LATER", pid: id })} pickLabel={(p) => `${p.name}, מקום ${I.order.indexOf(p.id) + 1}. לחיצה מעבירה לסוף הסדר`} seats={seatsOf(room, (p) => ({ sub: `מקום ${I.order.indexOf(p.id) + 1}` }))}>
        {cat}<OnCloth w={1100} z={50}>מילה או משפט קצר, מימין לשמאל, ואז מדברים חופשי.<br /><span style={{ fontSize: u(38) }}>מישהו לא כאן? לחיצה על השם מעבירה אותו לסוף</span></OnCloth>
      </Table>
    );
  }
  if (I.phase === "vote") return (
    <Table {...base} msg="מי המתחזה? מצביעים בטלפון" act={{ label: "חושפים את התוצאה", go: () => dispatch({ type: "IMP_REVEAL" }) }} seats={seatsOf(room, (p) => waiting(I.votes[p.id], "הצבעה"))}>{cat}<BigMask size={420} />{count("הצביעו", voted)}</Table>
  );
  if (I.phase === "guess") return (
    <Table {...base} peak msg={`המתחזה נתפס: ${nameOf(room, him)}!`} turn={him} act={{ label: "בלי ניחוש", go: () => dispatch({ type: "IMP_SKIP_GUESS" }) }} seats={seatsOf(room, (p) => (p.id === him ? { pose: "no", over: MASK, lit: true, sub: `${tally[p.id]} קולות` } : { sub: pts(p) }))}>
      <BigMask size={420} /><OnCloth w={1100} z={56}>הזדמנות אחרונה: {nameOf(room, him)} מנסה לנחש את המילה בטלפון</OnCloth>
    </Table>
  );
  const right = I.guess && I.guess === I.word;
  return (
    <Table {...base} peak msg={I.caught ? `המתחזה נתפס: ${nameOf(room, him)}!` : `המתחזה ברח: ${nameOf(room, him)}!`} turn={him} act={{ label: "סבב הבא", go: () => dispatch({ type: "IMP_NEXT" }) }}
      seats={seatsOf(room, (p) => {
        const mine = p.id === him;
        const good = I.gains[p.id] > 0;
        return { over: mine ? MASK : null, lit: mine, sub: mine ? `${tally[p.id]} קולות${good ? ` +${I.gains[p.id]}` : ""}` : good ? `+${I.gains[p.id]}` : "0", pose: good ? "yes" : mine ? "no" : "table", jump: good };
      })}>
      <Paper w={700} pop><Sm>המילה הייתה</Sm><Big z={fit(I.word, 640, 170, 200)}>{I.word}</Big></Paper>
      {I.caught && <Paper w={640} bg={SAGE}><Sm>{I.guess ? `הניחוש של ${nameOf(room, him)}` : nameOf(room, him)}</Sm><Big z={fit(I.guess || "בלי ניחוש", 580, 130, 150)}>{I.guess || "בלי ניחוש"}</Big>{I.guess && <Sm z={36}>{right ? "נכון!" : "לא נכון"}</Sm>}</Paper>}
    </Table>
  );
}

/* ============================ קוביות ============================ */
export function HostBoggle({ room, dispatch, onBack }) {
  const B = room.boggle;
  useLastTicks(B.timeLeft, B.phase === "play");
  const dict = useBoggleDict();
  const gains = boggleScores(B);
  const shown = room.players.find((p) => p.id === B.show);
  const base = {
    game: "boggle", name: "קוביות", status: `סבב ${B.round}`, onBack, players: room.players, plain: B.phase !== "result",
    help: [
      "בלוח 16 אותיות. בטלפון מחליקים או מקישים על אותיות סמוכות (גם באלכסון), בלי להשתמש באותה קובייה פעמיים, כדי ליצור מילה של 3 אותיות לפחות.",
      "יש 90 שניות. מילה שמצאו שני שחקנים או יותר נמחקת לכולם.",
      "בסוף המנחה עובר על המילים ויכול למחוק מילה מפוקפקת בלחיצה עליה.",
      "ניקוד: 3-4 אותיות נקודה, 5 שתיים, 6 שלוש, 7 חמש, 8 ומעלה 11.",
      "מילה שלא נמצאה ברשימת המילים מסומנת ״לא במילון״. היא לא נמחקת לבד, והקבוצה מחליטה אם להשאיר אותה.",
      "אסור להוסיף תחילית (א, ה, ו, י, ב, כ, ל, מ) למילה אחרת. מילה שאולי בנויה כך מסומנת ״אולי תחילית״, והקבוצה מחליטה.",
      DICT_CREDIT,
    ],
  };
  if (B.phase === "result") {
    const best = Math.max(0, ...room.players.map((p) => B.gains[p.id] || 0));
    const win = best ? room.players.filter((p) => B.gains[p.id] === best) : [];
    return (
      <Table {...base} peak={win.length > 0} pillows={win.length > 0} turn={win.length === 1 ? win[0].id : null} msg={win.length ? (win.length > 3 ? `תיקו: ${points(best)}` : `הכי הרבה נקודות בסבב: ${list(win.map((p) => p.name))}`) : "הפעם בלי נקודות"} act={{ label: "סבב חדש", go: () => dispatch({ type: "BOG_NEXT" }) }}
        seats={seatsOf(room, (p) => { const w = win.includes(p); return { sub: `+${B.gains[p.id] || 0}`, lit: w, pose: w ? "yes" : "table", jump: w }; })}>
        <Paper w={900} h={290} pop><Sm>{win.length === 1 ? win[0].name : win.length ? "בראש הסבב" : "סוף הסבב"}</Sm><Big z={190}>{win.length ? points(best) : "אין נקודות"}</Big></Paper>
      </Table>
    );
  }
  const ready = B.phase === "ready", review = B.phase === "review";
  return (
    <Table {...base} peak={!!B.mix} msg={ready ? "מתכוננים, מיד מערבבים" : B.mix ? "מערבבים, השעון עוד לא רץ" : review ? "עוברים יחד על המילים" : room.paused ? "המשחק מושהה, השעון עומד" : "מוצאים כמה שיותר מילים"}
      act={ready ? { label: "התחלה", go: () => dispatch({ type: "BOG_BEGIN" }) } : review ? { label: "סיום וחישוב ניקוד", go: () => dispatch({ type: "BOG_FINISH" }) } : room.paused ? { label: "ממשיכים", go: () => dispatch({ type: "SET_PAUSED", value: false }) } : null}
      acts={[B.phase === "play" && !room.paused && { label: "סיום מוקדם", go: () => dispatch({ type: "BOG_END" }) }]}>
      <CubesTable room={room} B={B} dict={dict} gains={gains} shown={shown} ready={ready} review={review} dispatch={dispatch} />
    </Table>
  );
}
function CubesTable({ room, B, dict, gains, shown, ready, review, dispatch }) {
  const tall = useTall();
  const c = colors();
  const n = room.players.length;
  const rowH = Math.min(120, Math.floor(806 / Math.max(1, n)) - 10);
  const z = Math.min(46, rowH * 0.42);
  const who = room.players.map((p, i) => {
    const words = (B.words[p.id] || []).length;
    const on = review && B.show === p.id;
    const sub = review ? `${count(words, "word")}, ${gains[p.id] || 0} נק׳` : null;
    const Tag = review ? "button" : "div";
    return (
      <Tag key={p.id} data-name={p.name} data-pid={p.id} aria-pressed={review ? on : undefined} onClick={review ? () => dispatch({ type: "BOG_SHOW", id: p.id }) : undefined}
        style={{ boxSizing: "border-box", width: "100%", height: tall ? undefined : rowH, minHeight: tall ? 50 : undefined, border: `${tall ? 2 : 4}px solid ${INK}`, borderRadius: 12, background: on ? MUSTARD : CREAM, color: INK, display: "flex", alignItems: "center", gap: tall ? 8 : 16, padding: 0, overflow: "hidden", textAlign: "right", cursor: review ? "pointer" : undefined }}>
        <span style={{ width: tall ? 46 : Math.min(112, rowH - 8), height: "100%", flex: "none", background: i % 2 ? MUSTARD : SAGE, display: "flex", alignItems: "center" }}><Face look={lookOf(p, i)} /></span>
        <span style={{ flex: 1, minWidth: 0, fontWeight: 800, fontSize: tall ? "1rem" : Math.min(review ? z * 0.95 : z, Math.floor(230 / (0.56 * Math.max(4, p.name.length)))), lineHeight: 1.1, overflowWrap: "anywhere" }}>{p.name}{sub && <span style={{ display: "block", fontWeight: 700, fontSize: tall ? ".85rem" : Math.min(28, rowH * 0.36) }}>{sub}</span>}</span>
        {!review && !ready && <span data-count="" style={{ flex: "none", paddingLeft: tall ? 10 : 18, fontFamily: DISPLAY, fontWeight: 700, fontSize: tall ? "1.8rem" : Math.min(80, rowH * 0.8), lineHeight: 1 }}>{words}</span>}
      </Tag>
    );
  });
  const board = (size) => <BoardGrid board={ready ? Array(16).fill("") : B.board} tv mix={B.mix} size={size} />;
  const frame = { background: c.cloth, border: `${tall ? 6 : 18}px solid ${c.wood}`, borderRadius: tall ? 18 : 34, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center" };
  const words = (
    <div data-review="" style={{ background: PAPER, color: INK, border: `4px solid ${INK}`, borderRadius: 14, boxSizing: "border-box", padding: tall ? 10 : 22, overflowY: "auto", ...(tall ? { width: "100%", minHeight: 120 } : { width: "100%", height: "100%" }), "--words": tall ? "1.05rem" : "36px" }}>
      {shown ? (
        <>
          <div style={{ fontWeight: 800, fontSize: tall ? "1.2rem" : 44, lineHeight: 1.15 }}>המילים של {shown.name}</div>
          <div style={{ fontWeight: 700, fontSize: tall ? ".9rem" : 26, lineHeight: 1.3, margin: "4px 0 14px" }}>מילה לא תקינה? לחיצה מוחקת, ועוד לחיצה מחזירה. מילה כפולה נמחקת לבד.</div>
          <BoggleWords big words={B.words[shown.id] || []} B={B} dict={dict} onToggle={(w) => dispatch({ type: "BOG_TOGGLE", word: w })} />
        </>
      ) : <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", fontWeight: 800, fontSize: tall ? "1.1rem" : 48, lineHeight: 1.3 }}>לוחצים על שם, מקריאים בקול את המילים, ומחליטים יחד מה לא תקין</div>}
    </div>
  );
  const rules = <div style={{ fontWeight: 800, fontSize: tall ? "1.05rem" : 44, lineHeight: 1.3, textAlign: "center" }}>3 אותיות לפחות<br />מילה כפולה נמחקת</div>;
  const time = (z0) => <div data-clock="" dir="ltr" className={B.timeLeft <= 10 && !ready ? "salon-urgent" : ""} style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: z0, lineHeight: 0.95, color: B.timeLeft <= 10 && !ready ? CLAY_DARK : INK }}>{clock(ready ? 90 : B.timeLeft)}</div>;
  if (tall) return (
    <>
      {!review && <div className="flex w-full items-center justify-around">{time("5rem")}{rules}</div>}
      <div style={{ ...frame, padding: 8 }}>{board("min(80vw, 46dvh)")}</div>
      {review && words}
      <div className="grid w-full grid-cols-2 gap-2 pb-3">{who}</div>
    </>
  );
  const names = <div style={{ ...at(60, 250, 424, 810), display: "flex", flexDirection: "column", gap: 10 }}>{who}</div>;
  if (review) return <>{names}<div style={at(514, 250, 800, 802)}>{words}</div><div style={{ ...at(1344, 250, 520, 520), ...frame }}>{board("456px")}</div></>;
  return (
    <>
      {names}
      <div style={{ ...at(532, 236, 840, 816), ...frame }}>{board("746px")}</div>
      <div style={{ ...at(1420, 250, 440, 330), borderRadius: 18, background: PAPER, boxShadow: "0 8px 0 rgba(27,16,10,.35)", display: "flex", alignItems: "center", justifyContent: "center" }}>{time(250)}</div>
      <div style={{ ...at(1420, 620, 440), color: INK }}>{rules}</div>
    </>
  );
}

/* ============================ החמישייה ============================ */
export const FIVE_HELP = [
  "בכל סבב שחקן אחד במרכז. על המסך מופיעה שאלה עליו, למשל: אילו 5 פריטים יש בתיק הים של דנה?",
  "השחקן שבמרכז כותב בטלפון, בסוד, 5 תשובות אמיתיות. כל השאר כותבים 5 ניחושים למה שהוא כתב.",
  "אחרי שכולם שלחו, השחקן שבמרכז רואה את כל הניחושים ומסמן אילו מתאימים לתשובות שלו. הוא מחליט אם ״מגבת״ ו״מגבת חוף״ זה אותו דבר.",
  "כל ניחוש שסומן שווה נקודה למי שניחש. אחר כך התור עובר לשחקן הבא.",
];
export function HostFive({ room, dispatch, onBack }) {
  const F = room.five;
  const name = nameOf(room, F.targetId);
  const n = room.players.length;
  const done = room.players.filter((p) => F.lists[p.id]).length;
  const [stuck, setStuck] = useState(false);
  useBeepWhen(F.phase === "write" && n > 0 && done === n);
  const answers = F.lists[F.targetId] || [];
  const ready = !!F.lists[F.targetId];
  const next = room.players.find((p) => p.id === fiveNextTarget(room));
  const skipTo = nameOf(room, fiveSkipTarget(room));
  const base = { game: "five", name: "החמישייה", onBack, players: room.players, help: FIVE_HELP, turn: F.targetId };
  const q = fiveText(F.qIdx, name, false);
  const question = (z = 64) => <OnCloth z={fitText(q, 1700, 84, z, 34)}>{q}</OnCloth>;
  const column = { width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", gap: u(10) };
  if (F.phase === "write") {
    const wait = stuck && !ready;
    const skip = { label: `${name} לא כאן? התור עובר ל${skipTo}`, note: "עם שאלה חדשה.", go: () => { setStuck(false); dispatch({ type: "FIVE_SKIP", from: F.targetId }); } };
    const swap = { label: "שאלה אחרת", go: () => { setStuck(false); dispatch({ type: "FIVE_SWAP" }); } };
    return (
      <Table {...base} status={`נשלחו ${done} מתוך ${n}`} msg={wait ? `אי אפשר לסמן לפני שמגיעות 5 התשובות של ${name}` : done === n ? "כולם שלחו" : `${name} במרכז, כל השאר מנחשים`} act={wait ? { ...skip, label: `דילוג ל${skipTo}` } : { label: done === n ? "לסימון" : "לסימון בלי לחכות", go: () => (ready ? dispatch({ type: "FIVE_TO_MATCH" }) : setStuck(true)) }}
        more={wait ? [swap] : [swap, skip]} seats={seatsOf(room, (p) => waiting(F.lists[p.id], "נשלח"))}>
        <div style={column}>{question()}<Fifth items={[1, 2, 3, 4, 5]} closed /></div>
      </Table>
    );
  }
  if (F.phase === "match") {
    const rows = room.players.filter((p) => p.id !== F.targetId);
    return (
      <Table {...base} deep msg={`${name} בסימון הניחושים שקלעו`} act={{ label: "סיום הסימון", go: () => dispatch({ type: "FIVE_REVEAL", host: true }) }}
        seats={seatsOf(room, (p) => { const k = Object.values(F.hits[p.id] || {}).filter(Boolean).length; return p.id === F.targetId ? { sub: "במרכז" } : { sub: F.lists[p.id] ? `${k} קלעו` : "לא נשלח", lit: k > 0 }; })}>
        <Guesses answers={answers} name={name} rows={rows} F={F} hit={(pid, i) => dispatch({ type: "FIVE_HIT", host: true, pid, i })} />
      </Table>
    );
  }
  const best = Math.max(0, ...Object.values(F.gains));
  const win = best ? room.players.filter((p) => F.gains[p.id] === best) : [];
  return (
    <Table {...base} peak={best > 0} msg={!best ? "הפעם אף אחד לא קלע" : win.length > 2 ? `${win.length} שחקנים קלעו ${best} מתוך 5!` : `${best} מתוך 5 ל${list(win.map((p) => p.name))}!`} act={{ label: `סבב הבא: ${next?.name}`, go: () => dispatch({ type: "FIVE_NEXT" }) }}
      seats={seatsOf(room, (p) => { const w = win.includes(p); return p.id === F.targetId ? { sub: "במרכז" } : { sub: `+${F.gains[p.id] || 0}`, lit: w, pose: w ? "yes" : "table", jump: w }; })}>
      <div style={column}>{question()}<Fifth items={answers} /></div>
    </Table>
  );
}
function Fifth({ items, closed }) {
  const tall = useTall();
  return (
    <ol style={{ listStyle: "none", margin: 0, padding: 0, width: "100%", display: "flex", flexDirection: tall ? "column" : "row", justifyContent: "center", gap: u(20) }}>
      {items.map((a, i) => (
        <li key={i} className={closed ? undefined : "salon-pop"} style={{ animationDelay: `${i * 0.18}s`, flex: tall ? "none" : `0 1 ${u(332)}`, minHeight: u(closed && tall ? 90 : tall ? 110 : 208), boxSizing: "border-box", borderRadius: u(18), background: closed ? [MUSTARD, SAGE, CLAY, SAGE, MUSTARD][i] : PAPER, color: INK, boxShadow: `0 ${u(8)} 0 rgba(27,16,10,.35)`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: u(12), overflowWrap: "anywhere" }}>
          {closed ? <Big z={tall ? 80 : 150}>{a}</Big> : <><span style={{ fontWeight: 700, fontSize: u(34), lineHeight: 1.1 }}>{i + 1}</span><span style={{ fontWeight: 800, lineHeight: 1.1, fontSize: u(tall ? 44 : fitText(a, 300, 150, a.trim().split(/\s+/).some((x) => x.length > 8) ? 42 : 58, 26)) }}>{a}</span></>}
        </li>
      ))}
    </ol>
  );
}
// Everyone's guesses against the answers. Pressing one marks it (when the player in the middle stepped out, the host does it here).
function Guesses({ answers, name, rows, F, hit }) {
  const tall = useTall();
  const cols = tall || rows.length < 6 ? 1 : 2;
  const lines = Math.ceil(rows.length / cols);
  const H = Math.min(76, Math.floor((292 - (lines - 1) * 8) / lines));
  const W = cols === 1 ? 1740 : 860;
  const nm = cols === 1 ? 250 : 170;
  const cell = (W - nm) / 5 - 24;
  return (
    <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: u(12) }}>
      <OnCloth z={fitText(answers.join(", ") + name, 1660, 72, 46, 26)}>התשובות של {name}: {answers.join(", ")}</OnCloth>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: `${u(8)} ${u(20)}` }}>
        {rows.map((p) => {
          const mine = F.lists[p.id];
          return (
            <div key={p.id} style={{ display: "flex", flexWrap: tall ? "wrap" : "nowrap", alignItems: "center", gap: u(8), minHeight: u(H), background: PAPER, color: INK, borderRadius: u(12), padding: `${u(tall ? 12 : 4)} ${u(12)}`, boxSizing: "border-box" }}>
              <span style={{ flex: tall ? "1 0 100%" : `0 0 ${u(nm - 20)}`, fontWeight: 800, fontSize: u(tall ? 40 : Math.min(36, H * 0.5, (nm - 20) / (0.56 * p.name.length))), lineHeight: 1 }}>{p.name}</span>
              {mine ? mine.map((g, i) => {
                const on = !!F.hits[p.id]?.[i];
                return <button key={i} aria-pressed={on} data-hit={on} onClick={() => hit(p.id, i)} style={{ flex: tall ? "0 1 auto" : "1 1 0", minWidth: 0, minHeight: tall ? 40 : u(H - 10), border: `${u(3)} solid ${INK}`, borderRadius: u(10), background: on ? MUSTARD : "transparent", color: INK, fontWeight: 800, fontSize: u(tall ? 38 : fitText(g, cell, H - 8, Math.min(34, Math.floor(H * 0.56)), 15)), lineHeight: 1.05, padding: `0 ${u(8)}`, cursor: "pointer", overflow: "hidden", overflowWrap: "anywhere" }}>{on ? "✓ " : ""}{g}</button>;
              }) : <span style={{ fontWeight: 700, fontSize: u(30) }}>לא נשלחו ניחושים</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================ סוף הערב ============================ */
export function HostPodium({ room, dispatch, onEnd }) {
  const sorted = useMemo(() => [...room.players].sort((a, b) => b.score - a.score), [room.players]);
  const top = sorted[0]?.score || 0;
  const win = sorted.filter((p) => p.score === top && top > 0);
  const badges = computeBadges(room.players);
  const lines = Object.entries(badges).flatMap(([id, l]) => l.filter((b) => !b.includes("נקודות")).map((b) => `${b.replace(/[^\u0590-\u05ff ]/g, "").trim()}: ${nameOf(room, id)}`));
  const place = (p) => 1 + sorted.filter((x) => x.score > p.score).length;
  const [board, setBoard] = useState(false);
  return (
    <>
      <Table game="podium" name="סוף הערב" players={sorted} nav={false} peak={win.length > 0} pillows={win.length > 0} turn={win.length === 1 ? win[0].id : null}
        msg={win.length === 1 ? `מקום ראשון: ${win[0].name}!` : win.length > 3 ? "תיקו במקום הראשון!" : win.length ? `מקום ראשון: ${list(win.map((p) => p.name))}!` : "ערב נעים, בלי נקודות"}
        act={{ label: "ללובי החברה", go: () => dispatch({ type: "BACK_TO_HUB" }) }} acts={[{ label: "שיתוף תמונה", go: () => shareScores(room.players) }, { label: "סיום הערב", go: onEnd }]} more={[{ label: "כל הערבים", go: () => setBoard(true) }]}
        seats={seatsOf(room, (p) => { const w = win.includes(p); return { sub: pts(p), lit: w, pose: w ? "yes" : "table", jump: w }; })}>
        <Winners three={sorted.slice(0, 3)} place={place} lines={lines} />
      </Table>
      {board && <AllEvenings onClose={() => setBoard(false)} />}
    </>
  );
}
function Winners({ three, place, lines }) {
  const tall = useTall();
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", alignItems: "center", gap: u(12) }}>
      <div style={{ width: "100%", display: "flex", flexDirection: tall ? "column" : "row", justifyContent: "center", gap: u(28) }}>
        {three.map((p) => (
          <Paper key={p.id} w={540} h={lines.length ? 226 : 280} pop bg={[MUSTARD, SAGE, PAPER][Math.min(3, place(p)) - 1]} style={{ flexDirection: "row", justifyContent: "space-between", gap: u(16) }}>
            <Big z={170}>{place(p)}</Big>
            <div style={{ minWidth: 0, flex: 1 }}><div style={{ fontWeight: 800, fontSize: u(fitText(p.name, 330, 110, 56, 30)), lineHeight: 1.1, overflowWrap: "anywhere" }}>{p.name}</div><Sm z={42}>{points(p.score || 0)}</Sm></div>
          </Paper>
        ))}
      </div>
      {lines.length > 0 && <OnCloth z={fitText(lines.join(", "), 1700, 70, 40, 26)}>{lines.join(", ")}</OnCloth>}
    </div>
  );
}
function AllEvenings({ onClose }) {
  const rows = Object.entries(loadBoard()).map(([name, r]) => ({ name, ...r })).sort((a, b) => b.points - a.points);
  return createPortal(
    <div dir="rtl" className="salon-warm fixed inset-0 z-[90] flex items-end justify-center p-3 md:items-center" style={{ background: "rgba(43,24,16,.6)", fontFamily: "Heebo, sans-serif", color: INK }} onClick={onClose}>
      <div role="dialog" aria-label="כל הערבים" onClick={(e) => e.stopPropagation()} className="flex max-h-[88dvh] w-full max-w-lg flex-col gap-2 overflow-y-auto rounded-2xl p-5" style={{ background: PAPER, border: `4px solid ${INK}` }}>
        <h2 style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 700, fontSize: "2.6rem", lineHeight: 1 }}>כל הערבים</h2>
        <p className="text-sm font-bold">הטבלה נשמרת במכשיר הזה.</p>
        {!rows.length && <p className="font-bold">עוד אין ערבים שמורים. הניקוד נשמר כשמגיעים ללוח התוצאות.</p>}
        {rows.map((r, i) => (
          <div key={r.name} className="flex items-center gap-3 rounded-xl px-3 py-2 font-extrabold" style={{ background: i ? CREAM : MUSTARD }}>
            <span className="w-6">{i + 1}</span><span className="min-w-0 flex-1" style={{ overflowWrap: "anywhere" }}>{r.name}</span><span className="text-sm font-bold">{r.nights === 1 ? "ערב אחד" : `${r.nights} ערבים`}</span><span style={{ fontFamily: DISPLAY, fontSize: "2rem", lineHeight: 1 }}>{r.points}</span>
          </div>
        ))}
        <div className="flex gap-2 pt-2">
          <button onClick={onClose} className="flex-1 rounded-xl py-3 text-lg font-extrabold" style={{ background: INK, color: CREAM }}>סגירה</button>
          {rows.length > 0 && <button onClick={() => { if (window.confirm("למחוק את כל הטבלה?")) { clearBoard(); onClose(); } }} className="rounded-xl px-4 text-base font-extrabold" style={{ border: `2px solid ${INK}` }}>איפוס הטבלה</button>}
        </div>
      </div>
    </div>, document.body);
}
