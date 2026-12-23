import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import { Timer, Trophy, ThumbsUp, SkipForward, Target, Stethoscope, Lightbulb, Award, Sparkles, Wifi, WifiOff, Pause } from "lucide-react";
import { COLORS } from "../../constants/theme";
import { INK, CREAM, CLAY_DARK } from "../../art/people";
import { armchair } from "../../art/scenes";
import { Scene, Face, Wordmark, WarmBackground, DISPLAY } from "../warm/Art";
import { createRoomChannel, sayHere, generateId, normalizeRoomCode } from "../../utils/roomSync";
import { unpackRoom, missingDeck, roomForHost, syncClock, withClock } from "../../utils/roomWire";
import { Btn, GlassCard, Avatar, Logo, PartyCard, openScores, openPlayers } from "../common/UIComponents";
import { Podium } from "./Podium";
import RemoteControl from "./RemoteControl";
import EveningEnd from "./EveningEnd";
import { PlayerImposter, PlayerBoggle, PlayerFive } from "./NewGameViews";
import { LEXICON, loadLexicon } from "../../data/lexiconStore";
import { useEndBeep, useBeepWhen } from "../../utils/soloHelpers";
import CharacterPhoto from "../common/CharacterPhoto";
import ScoreButton from "../common/ScoreButton";
import { nextTurnIdx } from "../../game/turnOrder";
import { TeamSplit, TeamScores, WhoPlays } from "../common/AliasTeams";
import { TEAM_NAMES, activeTeam } from "../../game/aliasTeams";
import JoinLeaveToasts from "../common/JoinLeaveToasts";
import { shareScores, cheer, buzz, useScrollTop, useWarm } from "../../utils/extras";
import { turnAlert, myTurn } from "../../utils/turnAlert";
import { tabSeat, deviceSeat, saveSeat, forgetSeat } from "../../utils/seat";
import { GameChip, CountUp, WaitRoster, Feedback, gameColor } from "../common/GameLook";
import { shrinkHints, shrinkPoints, SHRINK_MAX_CLUES, SHRINK_SCORE_TEXT } from "../../data/shrinkHints";

/* ============================================================================
   PLAYER — views
============================================================================ */

// The lobby on the phone: my character in the armchair, and everyone who is already here.
export function PlayerWaiting({ room, myName, label, myId, dispatch, roomCode }) {
  const idx = room.players.findIndex((p) => p.id === myId);
  const me = room.players[idx];
  const look = Number.isInteger(me?.look) ? me.look : Math.max(0, idx);
  const others = room.players.filter((p) => p.id !== myId);
  // The more people, the smaller the armchair: everyone in the room is seen without scrolling.
  const many = others.length;
  const chair = many > 10 ? "clamp(130px, 25dvh, 300px)" : many > 5 ? "clamp(150px, 31dvh, 340px)" : "clamp(190px, 40dvh, 400px)";
  return (
    <div className="salon-warm relative z-10 flex min-h-[100dvh] flex-col" style={{ color: INK, paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 62px)" }}>
      <WarmBackground />
      <div className="relative w-full overflow-hidden" style={{ height: chair }}>
        <Scene art={armchair} me={look} viewBox="0 74 390 372" preserveAspectRatio="xMidYMax meet" style={{ overflow: "visible", position: "absolute", inset: 0, width: "100%", height: "100%" }} />
        <div className="absolute w-20" style={{ right: 16, top: "calc(env(safe-area-inset-top, 0px) + 10px)" }}><Wordmark hole={CREAM} /></div>
      </div>
      <div className="relative mx-auto flex w-full max-w-md flex-col gap-1.5 px-4 pt-2">
        <div className="flex items-center justify-between gap-3">
          <h1 className="min-w-0" style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 700, fontSize: myName.length > 9 ? "2.2rem" : "3rem", lineHeight: 1, overflowWrap: "anywhere" }}>{myName}</h1>
          {me && dispatch && <button onClick={() => dispatch({ type: "SET_LOOK", id: myId })} className="shrink-0 rounded-xl px-4 text-base font-extrabold" style={{ border: `2px solid ${INK}`, minHeight: 46 }}>להחליף דמות</button>}
        </div>
        <p className="text-base font-extrabold leading-tight" style={{ color: CLAY_DARK }}>{label}</p>
        <div className="text-sm font-bold leading-tight">{others.length ? "כבר בסלון" : "הגעת ראשונים לסלון"}, חדר <bdi>{roomCode}</bdi></div>
        <ul className="grid grid-cols-5 gap-x-0.5 gap-y-1.5 pt-1" aria-label="המשתתפים בחדר">
          {others.map((p) => {
            const off = room.offline?.includes(p.id);
            return (
              <li key={p.id} data-roster={p.name} className="salon-pop min-w-0 text-center" style={{ opacity: off ? 0.55 : 1 }}>
                <span className={`mx-auto block ${many > 5 ? "w-11" : "w-14"}`}><Face look={Number.isInteger(p.look) ? p.look : room.players.indexOf(p)} /></span>
                <span className="block text-xs font-extrabold leading-tight" style={{ overflowWrap: "anywhere" }}>{p.name}</span>
                {off && <span className="block text-xs font-bold leading-tight">לא מחובר</span>}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

export function PlayerWhoAmI({ room, dispatch, myId }) {
  const w = room.whoami;
  const turnPlayer = room.players[w.turnIdx];
  const isGuesser = turnPlayer?.id === myId;

  if (w.phase === "ready") {
    return (
      <div className="relative z-10 mx-auto flex h-[100dvh] max-w-md landscape:max-w-3xl flex-col items-center justify-center overflow-hidden py-3 gap-4 landscape:gap-2 px-6 text-center">
        <Timer size={36} color={COLORS.purple} />
        <div className="text-lg font-black" style={{ color: COLORS.text }}>
          {isGuesser ? "התור שלך מתחיל עוד רגע!" : `התור של ${turnPlayer.name} מתחיל עוד רגע`}
        </div>
        <p className="text-sm" style={{ color: COLORS.muted }}>{isGuesser ? "אתם לא תראו כלום — כולם סביבכם יתארו." : "התכוננו לתאר בלי להגיד את המילים על הכרטיס."}</p>
      </div>
    );
  }

  if (w.phase === "turnEnd") {
    return (
      <div className="relative z-10 mx-auto flex h-[100dvh] max-w-md landscape:max-w-3xl flex-col items-center justify-center overflow-hidden py-3 gap-4 landscape:gap-2 px-6 text-center">
        <Trophy size={36} color={COLORS.amber} />
        {w.last ? <Feedback kind={w.last.ok ? "ok" : "bad"}>{w.last.ok ? `ניחוש נכון, ${turnPlayer.name}! +1` : `לא הפעם, ${turnPlayer.name}`}</Feedback> : <div className="text-lg font-black" style={{ color: COLORS.text }}>הסיבוב הזה הסתיים!</div>}
        {w.last && <div className="text-base font-bold" style={{ color: COLORS.amber }}>הדמות הייתה: {w.last.word}</div>}
        {w.last && <CharacterPhoto name={w.last.word} skip={(room.event?.words || []).includes(w.last.word)} size="min(50vw, 28vh)" />}
        <p className="text-sm" style={{ color: COLORS.muted }}>ממתינים שהמנחה יתחיל את התור הבא: {room.players[nextTurnIdx(room.players, w)]?.name}</p>
      </div>
    );
  }

  // playing
  if (isGuesser) {
    return (
      <div className="relative z-10 mx-auto flex h-[100dvh] max-w-md landscape:max-w-3xl flex-col items-center justify-center overflow-hidden py-3 gap-6 landscape:gap-2 px-6 text-center">
        <div className="rounded-3xl border-2 border-dashed p-8" style={{ borderColor: COLORS.purple, background: `${COLORS.purple}1a` }}>
          <div className="text-lg font-black leading-relaxed" style={{ color: COLORS.text }}>
            כולם רואים את הדמות שלך חוץ ממך - התחל לנחש!
          </div>
        </div>
        <p className="text-sm" style={{ color: COLORS.muted }}>אין שעון. דמות אחת, עד שמנחשים.</p>
      </div>
    );
  }

  return (
    <div className="relative z-10 mx-auto flex h-[100dvh] max-w-md landscape:max-w-3xl flex-col items-center justify-center overflow-hidden py-3 gap-6 landscape:gap-2 px-6">
      <PartyCard big stampColor={gameColor("whoami")} stampLabel="מי אני?">{w.deck[w.cursor]}</PartyCard>
    </div>
  );
}

export function PlayerAlias({ room, dispatch, myId }) {
  const a = room.alias;
  const turnPlayer = room.players[a.turnIdx];
  const isDescriber = turnPlayer?.id === myId;
  useEndBeep(a.timeLeft, isDescriber);
  const [dragX, setDragX] = useState(0);
  const solo = a.mode !== "teams";
  const mine = solo ? null : a.team?.[myId]; // my team
  const myTeamPlays = !solo && mine === activeTeam(room.players, a);

  if (a.phase === "teams") {
    return (
      <div className="relative z-10 mx-auto flex h-[100dvh] max-w-md landscape:max-w-3xl flex-col items-center justify-center overflow-hidden py-3 gap-4 landscape:gap-2 px-4 text-center">
        <div className="text-lg font-black" style={{ color: COLORS.text }}>אתם ב{TEAM_NAMES[mine ?? 0]}</div>
        <TeamSplit room={room} myId={myId} />
        <p className="text-sm" style={{ color: COLORS.muted }}>המנחה מחלק לקבוצות. רוצים לעבור? בקשו ממנו.</p>
      </div>
    );
  }

  if (a.phase === "ready") {
    return (
      <div className="relative z-10 mx-auto flex h-[100dvh] max-w-md landscape:max-w-3xl flex-col items-center justify-center overflow-hidden py-3 gap-4 landscape:gap-2 px-6 text-center">
        {solo ? <Timer size={36} color={gameColor("alias")} /> : <><TeamScores room={room} /><WhoPlays room={room} /></>}
        <div className="text-lg font-black" style={{ color: COLORS.text }}>
          {isDescriber ? "התור שלך להסביר מתחיל עוד רגע!" : !solo ? (myTeamPlays ? "הקבוצה שלכם משחקת. מתכוננים לנחש!" : `אתם ב${TEAM_NAMES[mine ?? 0]}. עכשיו תור הקבוצה השנייה`) : `התור של ${turnPlayer.name} להסביר מתחיל עוד רגע`}
        </div>
        <p className="max-w-xs text-sm leading-relaxed" style={{ color: COLORS.muted }}>
          {isDescriber
            ? "תראו מילה על המסך. הסבירו אותה בעל פה בלי להגיד אותה, כדי שהאחרים ינחשו. ויש " + (a.carry || 60) + " שניות. " + (a.mode === "teams" ? "כשחברי הקבוצה ניחשו נכון לחצו \"נכון\" (הנקודה לקבוצה), ואם אין מושג \"דלג\"." : "כשמישהו ניחש נכון לחצו על השם שלו (נקודה לו ונקודה לך), ואם אין מושג \"דלג\".")
            : !solo && !myTeamPlays ? "הקבוצה השנייה מנחשת עכשיו. מקשיבים ומחכים לתור שלכם." : "אתם מנחשים! מי שבתור מתאר מילה בלי להגיד אותה. צעקו תשובות בקול, וכשתנחשו זה יסומן."}
        </p>
      </div>
    );
  }

  if (a.phase === "turnEnd") {
    return (
      <div className="relative z-10 mx-auto flex h-[100dvh] max-w-md landscape:max-w-3xl flex-col items-center justify-center overflow-hidden py-3 gap-4 landscape:gap-2 px-6 text-center">
        <Trophy size={36} color={COLORS.amber} />
        <Feedback kind="time">הזמן נגמר!</Feedback>
        <div className="text-lg font-black" style={{ color: COLORS.text }}>{turnPlayer?.name}: <CountUp value={a.correct} /> מילים נוחשו</div>
        {!solo && <TeamScores room={room} />}
        <p className="text-sm" style={{ color: COLORS.muted }}>ממתינים שהמנחה יתחיל את התור הבא: {solo ? "" : `${TEAM_NAMES[a.team[room.players[nextTurnIdx(room.players, a)]?.id]]}, `}{room.players[nextTurnIdx(room.players, a)]?.name}</p>
      </div>
    );
  }

  if (isDescriber) {
    const advance = (isCorrect) => {
      dispatch({ type: "RESULT", game: "alias", result: isCorrect ? "correct" : "skip", cursor: a.cursor });
      setDragX(0);
    };
    return (
      <div className="relative z-10 mx-auto flex h-[100dvh] max-w-md landscape:max-w-3xl flex-col items-center justify-center overflow-hidden py-3 gap-6 landscape:gap-2 px-6">
        <div key={a.correct} className={`text-center text-2xl font-black ${a.correct ? "salon-pop" : ""}`} style={{ color: COLORS.emerald }}><bdi dir="ltr">{a.correct}</bdi></div>
        <motion.div
          className="w-full"
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          onDrag={(_, info) => setDragX(info.offset.x)}
          onDragEnd={(_, info) => {
            if (info.offset.x > 100 && !solo) advance(true);
            else if (info.offset.x < -100) advance(false);
            else setDragX(0);
          }}
          animate={{ x: 0, rotate: dragX / 20 }}
          style={{ x: dragX }}
        >
          <PartyCard big stampColor={gameColor("alias")} stampLabel="רמזים">{a.deck[a.cursor]}</PartyCard>
        </motion.div>
        {solo ? (
          <div className="w-full">
            <p className="mb-2 text-center text-xs font-bold" style={{ color: COLORS.muted }}>מי ניחש נכון? לחצו על השם:</p>
            <div className="grid w-full grid-cols-2 gap-2">
              {room.players.filter((p) => p.id !== myId).map((p) => (
                <Btn key={p.id} variant="primary" className="!py-2 !text-sm" onClick={() => { dispatch({ type: "ALIAS_GUESS", cursor: a.cursor, guesserId: p.id }); setDragX(0); }}>
                  {p.name}{a.guessed?.[p.id] ? ` (${a.guessed[p.id]})` : ""}
                </Btn>
              ))}
            </div>
            <Btn full variant="subtle" className="mt-2" onClick={() => advance(false)}><SkipForward size={18} /> דלג (אף אחד לא ניחש)</Btn>
          </div>
        ) : (
          <div className="grid w-full grid-cols-2 gap-3">
            <Btn variant="subtle" onClick={() => advance(false)}><SkipForward size={18} /> דלג</Btn>
            <Btn variant="primary" onClick={() => advance(true)}><Target size={18} /> נכון! (+1)</Btn>
          </div>
        )}
        <p className="text-center text-xs leading-relaxed" style={{ color: COLORS.muted }}>{solo ? "הסבירו את המילה בקול בלי להגיד אותה, ואז סמנו מי ניחש." : "הסבירו את המילה בקול בלי להגיד אותה. ניחשו נכון: \"נכון\". לא מצליחים: \"דלג\". אפשר גם להחליק ימינה (נכון) או שמאלה (דלג)."}</p>
      </div>
    );
  }

  return (
    <div className="relative z-10 mx-auto flex h-[100dvh] max-w-md landscape:max-w-3xl flex-col items-center justify-center overflow-hidden py-3 gap-5 landscape:gap-2 px-6 text-center">
      <div className="text-3xl font-black" style={{ color: a.timeLeft <= 10 ? COLORS.coral : gameColor("alias") }}><span className={a.timeLeft <= 10 && !room.paused ? "salon-urgent" : ""}>⏱ <bdi dir="ltr">{a.timeLeft}</bdi></span></div>
      {!solo && <><TeamScores room={room} /><WhoPlays room={room} /></>}
      <div className="text-lg font-black" style={{ color: COLORS.text }}>{solo ? `${turnPlayer.name} בתור להסביר. נחשו בקול מה המילה!` : myTeamPlays ? "הקבוצה שלכם משחקת. נחשו בקול מה המילה!" : "עכשיו מנחשת הקבוצה השנייה. מקשיבים בלי לגלות."}</div>
      <div className="flex gap-6 text-sm font-bold">
        <span style={{ color: COLORS.emerald }}>✓ {a.correct} נכונות בתור הזה</span>
      </div>
    </div>
  );
}

export function PlayerLexicon({ room, dispatch, myId }) {
  const L = room.lexicon;
  const entry = LEXICON[L.wordIdx] || { w: "", d: "" };
  const [text, setText] = useState(() => L.defs?.[myId] || "");
  const mine = L.defs?.[myId];
  const myVote = L.votes?.[myId];
  const gain = L.gains?.[myId] || 0;
  const roundKey = `${L.cursor}`;
  useEffect(() => { setText(L.defs?.[myId] || ""); }, [roundKey]); // a phone that reconnects gets its sent definition back, ready to fix

  const head = (
    <div className="shrink-0 text-center">
      <div className="text-xs font-bold" style={{ color: COLORS.sky }}>המילה הלועזית</div>
      <div className="font-black" style={{ color: COLORS.text, fontFamily: "Fredoka, Rubik, sans-serif", fontSize: "clamp(1.8rem, min(10vw, 9vh), 3rem)" }}>{entry.w}</div>
    </div>
  );
  const wrapCls = "relative z-10 mx-auto flex h-[100dvh] max-w-md flex-col gap-3 overflow-hidden px-5 py-4 landscape:max-w-3xl";

  if (L.phase === "level") {
    return (
      <div className={wrapCls}>
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-center">
          <p className="text-lg font-black" style={{ color: COLORS.text }}>המנחה בוחר רמת קושי...</p>
        </div>
      </div>
    );
  }

  if (L.phase === "check") {
    const answered = !!L.seen?.[myId];
    return (
      <div className={wrapCls}>
        {head}
        {L.notice && (
          <div className="shrink-0 rounded-xl border px-3 py-2 text-center text-sm font-bold" style={{ borderColor: COLORS.amber, color: COLORS.amber }}>
            {L.notice.swapped ? `המילה הקודמת (${L.notice.word}) הוחלפה על ידי ${L.notice.by}` : `המילה הקודמת (${L.notice.word}) הייתה מוכרת ל${L.notice.by}, ולכן הוחלפה`}
          </div>
        )}
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 text-center">
          <p className="text-lg font-black" style={{ color: COLORS.text }}>המילה מוכרת לך?</p>
          {answered ? (
            <>
              <Feedback kind="ok">ענית: "לא מוכרת לי"</Feedback>
              <WaitRoster players={room.players} myId={myId} isDone={(id) => !!L.seen?.[id]} next="כשכולם יענו, כל אחד ממציא הגדרה למילה." tip="מישהו מכיר את המילה? הוא לוחץ 'מוכרת לי' והמילה מתחלפת." />
            </>
          ) : (
            <p className="text-sm" style={{ color: COLORS.muted }}>אם מישהו מכיר, המילה מוחלפת</p>
          )}
        </div>
        <Btn full variant="primary" disabled={answered} onClick={() => dispatch({ type: "LEX_KNOW", id: myId, known: false })}>לא מוכרת לי</Btn>
        <Btn full variant="ghost" onClick={() => dispatch({ type: "LEX_KNOW", id: myId, known: true })}>מוכרת לי</Btn>
      </div>
    );
  }

  if (L.phase === "write") {
    return (
      <div className={wrapCls}>
        {head}
        <p className="shrink-0 text-center text-sm" style={{ color: COLORS.muted }}>המציאו הגדרה בעברית שנשמעת אמיתית. האחרים ינסו לנחש מה האמיתי.</p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={120}
          placeholder="הכתבו כאן את ההגדרה"
          aria-label="ההגדרה שלך"
          className="min-h-0 flex-1 resize-none rounded-2xl border-2 bg-transparent p-3 text-lg font-bold outline-none focus:border-[#F2A93B]"
          style={{ borderColor: mine ? COLORS.emerald : gameColor("lexicon"), color: COLORS.text }}
        />
        {mine && (
          <p className="shrink-0 text-center text-sm font-bold" style={{ color: text.trim() === mine ? COLORS.emerald : COLORS.amber }}>
            {text.trim() === mine ? "ההגדרה נשלחה ✓ אפשר לתקן אותה כאן עד שהמנחה חושף את ההגדרות" : "שינית את הנוסח. לחצו על 'שליחת התיקון' כדי לעדכן"}
          </p>
        )}
        <Btn full variant="primary" disabled={!text.trim() || text.trim() === mine} onClick={() => dispatch({ type: "LEX_SUBMIT", id: myId, text })}>{mine ? "שליחת התיקון" : "שליחה"}</Btn>
        {mine && <WaitRoster players={room.players} myId={myId} isDone={(id) => !!L.defs?.[id]} next="כשהמנחה יחשוף את ההגדרות, מצביעים איזו אמיתית." tip="הגדרה טובה נשמעת כמו מילון: קצרה, רצינית ובלי בדיחות." />}
      </div>
    );
  }

  if (L.phase === "vote") {
    return (
      <div className={wrapCls}>
        {head}
        <p className="shrink-0 text-center text-sm" style={{ color: COLORS.muted }}>איזו הגדרה נראית לכם אמיתית? הקישו עליה</p>
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
          {L.options.map((o, i) => {
            const own = o.owner === myId;
            const chosen = myVote === o.id;
            return (
              <button
                key={o.id}
                disabled={own}
                aria-label={`הגדרה ${i + 1}${own ? " (שלך)" : ""}`}
                onClick={() => dispatch({ type: "LEX_VOTE", id: myId, option: o.id })}
                className="flex items-center gap-3 rounded-2xl border-2 p-3 text-right disabled:opacity-40"
                style={{ borderColor: chosen ? COLORS.sky : COLORS.border, background: chosen ? `${COLORS.sky}33` : COLORS.surface, color: COLORS.text }}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-black" style={{ background: `${COLORS.sky}33`, color: COLORS.sky }}>{i + 1}</span>
                <span className="flex-1 text-base font-bold">{o.text}{own && <span className="mr-2 text-xs" style={{ color: COLORS.muted }}> (שלך)</span>}</span>
              </button>
            );
          })}
        </div>
        <p className="shrink-0 text-center text-xs" style={{ color: myVote ? COLORS.emerald : COLORS.muted }}>{myVote ? "ההצבעה נקלטה ✓ אפשר לשנות" : "עוד לא הצבעת"}</p>
        {myVote && <WaitRoster players={room.players} myId={myId} isDone={(id) => !!L.votes?.[id] || !L.options.some((o) => o.owner !== id)} next="כשכולם יצביעו, ההגדרה האמיתית נחשפת והנקודות מתחלקות." />}
      </div>
    );
  }

  return (
    <div className={wrapCls}>
      {head}
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-center">
        <div className="text-xs font-bold" style={{ color: COLORS.emerald }}>ההגדרה האמיתית</div>
        <div className="rounded-2xl border-2 p-4 text-base font-black" style={{ borderColor: COLORS.emerald, background: `${COLORS.emerald}1a`, color: COLORS.text }}>{entry.d}</div>
        {entry.s === "w" && <div className="text-[11px]" style={{ color: COLORS.muted }}>ההגדרה מוויקימילון, ברישיון CC BY-SA 4.0</div>}
        {myVote && (() => {
          const opt = L.options.find((o) => o.id === myVote);
          const ok = myVote === "real";
          const owner = room.players.find((p) => p.id === opt?.owner);
          return <Feedback kind={ok ? "ok" : "bad"}>{ok ? "בחרת בהגדרה האמיתית" : `בחרת בהגדרה ש${owner ? `${owner.name} המציא/ה` : "מישהו המציא"}`}</Feedback>;
        })()}
        <div className={`text-lg font-black ${gain ? "salon-pop" : ""}`} style={{ color: gain ? COLORS.amber : COLORS.muted }}>{gain ? <>קיבלת +<CountUp value={gain} /> {gain === 1 ? "נקודה" : "נקודות"}</> : "הפעם בלי נקודות"}</div>
      </div>
      <Btn full variant="primary" onClick={() => dispatch({ type: "LEX_NEXT" })}>סיבוב נוסף</Btn>
    </div>
  );
}

export function PlayerShrink({ room, dispatch, myId }) {
  const s = room.shrink;
  const isPsych = s.psychId === myId;
  const psych = room.players.find((p) => p.id === s.psychId);
  const [guessing, setGuessing] = useState(false);
  const [guessText, setGuessText] = useState("");
  useBeepWhen(isPsych && !!s.found);
  const hints = shrinkHints(s.rule).slice(0, s.clues || 0);
  const wrap = "relative z-10 mx-auto flex h-[100dvh] max-w-md landscape:max-w-3xl flex-col items-center justify-center overflow-hidden py-3 gap-4 landscape:gap-2 px-6 text-center";

  if (s.phase === "select") {
    return (
      <div className={wrap}>
        <Stethoscope size={36} color={COLORS.emerald} />
        <div className="text-lg font-black" style={{ color: COLORS.text }}>המנחה בוחר מי בתור לאבחן...</div>
      </div>
    );
  }

  if (isPsych) {
    if (s.phase === "diagnose") {
      const pts = shrinkPoints({ ...s, found: true });
      return (
        <div className={wrap}>
          <Stethoscope size={36} color={COLORS.emerald} />
          <div className="text-xl font-black leading-relaxed" style={{ color: COLORS.text }}>
            {s.found ? "גילית את הכלל!" : "התור שלך! עליך לגלות את הכלל"}
          </div>
          {!s.found && (
            <p className="text-sm leading-relaxed" style={{ color: COLORS.muted }}>
              שאלו שאלות את מי שתרצו משאר השחקנים. כולם מתנהגים לפי אותו כלל סודי, ואתם צריכים לנחש מה הוא.
            </p>
          )}
          {s.found && s.rule && (
            <div className="w-full rounded-2xl border-2 px-4 py-3" style={{ borderColor: COLORS.emerald, background: `${COLORS.emerald}22` }}>
              <div className="text-xs font-bold" style={{ color: COLORS.emerald }}>🎉 הכלל היה</div>
              <div className="text-lg font-black" style={{ color: COLORS.text }}>{s.rule}</div>
              <div className="salon-pop mt-1 text-sm font-black" style={{ color: COLORS.amber }}>+<CountUp value={shrinkPoints(s)} /> נקודות</div>
            </div>
          )}
          {hints.length > 0 && (
            <div className="w-full space-y-2 text-right">
              {hints.map((h, i) => (
                <div key={i} className="rounded-2xl border px-3 py-2" style={{ borderColor: gameColor("shrink"), background: `${gameColor("shrink")}1a` }}>
                  <div className="text-[11px] font-black" style={{ color: gameColor("shrink") }}>רמז {i + 1}</div>
                  <div className="text-base font-bold" style={{ color: COLORS.text }}>{h}</div>
                </div>
              ))}
            </div>
          )}
          {!s.found && s.guess && (
            <div className="w-full rounded-2xl border-2 px-4 py-3 text-sm font-bold" style={{ borderColor: gameColor("shrink"), color: COLORS.text }}>
              {s.guess.text ? <>הניחוש שלך: <span className="font-black">{s.guess.text}</span><br /></> : null}
              מחכים שהקבוצה תאשר אם צדקת...
            </div>
          )}
          {!s.found && !s.guess && guessing && (
            <div className="w-full space-y-2">
              <p className="text-sm font-bold" style={{ color: COLORS.text }}>אמרו את הניחוש בקול, או כתבו אותו כאן. הקבוצה תאשר אם צדקתם.</p>
              <input value={guessText} onChange={(e) => setGuessText(e.target.value)} maxLength={120} placeholder="הניחוש שלי (לא חובה)" aria-label="הניחוש שלי" className="w-full rounded-2xl border-2 bg-transparent px-3 py-3 text-base font-bold outline-none" style={{ borderColor: COLORS.sky, color: COLORS.text }} />
              <div className="grid grid-cols-2 gap-2">
                <Btn variant="ghost" onClick={() => setGuessing(false)}>ביטול</Btn>
                <Btn variant="primary" onClick={() => { dispatch({ type: "SHRINK_GUESS", id: myId, text: guessText }); setGuessing(false); setGuessText(""); }}>שליחת הניחוש</Btn>
              </div>
            </div>
          )}
          {!s.found && !s.guess && !guessing && (
            <>
              {(s.misses || 0) > 0 && <Feedback key={s.misses} kind="bad">הקבוצה אמרה שזה לא הכלל. ממשיכים לשאול.</Feedback>}
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold" style={{ color: COLORS.muted }}>שאלות ששאלת: <bdi dir="ltr">{s.questions || 0}</bdi></span>
                <button onClick={() => dispatch({ type: "SHRINK_Q" })} aria-label="עוד שאלה" className="rounded-full border px-3 py-1 text-sm font-black" style={{ borderColor: COLORS.border, color: COLORS.text }}>+1</button>
              </div>
              <div className="grid w-full grid-cols-2 gap-3">
                <Btn variant="subtle" disabled={(s.clues || 0) >= SHRINK_MAX_CLUES} onClick={() => dispatch({ type: "SHRINK_CLUE" })}><Lightbulb size={16} /> {(s.clues || 0) >= SHRINK_MAX_CLUES ? "אין עוד רמזים" : "רמז (מוריד נקודה)"}</Btn>
                <Btn variant="primary" onClick={() => setGuessing(true)}><Award size={16} /> גיליתי!</Btn>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: COLORS.muted }}>{SHRINK_SCORE_TEXT} אם תגלו עכשיו: <bdi dir="ltr">{pts}</bdi> {pts === 1 ? "נקודה" : "נקודות"}.</p>
            </>
          )}
          {s.found && <Btn full variant="primary" onClick={() => dispatch({ type: "SHRINK_FINISH" })}><Trophy size={18} /> סיום הסיבוב</Btn>}
        </div>
      );
    }
    if (s.phase === "result") {
      return (
        <div className={wrap}>
          <Trophy size={44} color={COLORS.amber} />
          <div className="text-lg font-black" style={{ color: COLORS.text }}>סיימת עם <bdi dir="ltr">{s.totalScore}</bdi> נקודות!</div>
          <p className="text-sm" style={{ color: COLORS.muted }}>הכלל היה: {s.rule}</p>
          <p className="text-sm" style={{ color: COLORS.muted }}>ממתינים שהמנחה יתחיל סבב נוסף או יחזור למרכז המשחקים...</p>
        </div>
      );
    }
  }

  // everyone else follows the same rule
  return (
    <div className="relative z-10 mx-auto flex h-[100dvh] max-w-md landscape:max-w-3xl flex-col items-center justify-center overflow-hidden py-3 gap-5 landscape:gap-2 px-6">
      <div className="text-center text-sm font-bold" style={{ color: COLORS.muted }}>הכלל הסודי של כולם. אל תגלו אותו, תנו לפסיכולוג לנחש</div>
      <PartyCard stampColor={gameColor("shrink")} stampLabel="הכלל הסודי">{s.rule || "מחכים שהמנחה יתחיל..."}</PartyCard>
      {s.phase === "diagnose" && s.guess && !s.found && (
        <div className="w-full rounded-2xl border-2 p-3 text-center" style={{ borderColor: gameColor("shrink"), background: `${gameColor("shrink")}1a` }}>
          <div className="text-base font-black" style={{ color: COLORS.text }}>{psych?.name} חושב/ת שגילה את הכלל{s.guess.text ? ":" : "!"}</div>
          {s.guess.text && <div className="my-1 text-lg font-black" style={{ color: gameColor("shrink") }}>"{s.guess.text}"</div>}
          <div className="mb-2 text-sm" style={{ color: COLORS.muted }}>{s.guess.text ? "צדק?" : "שמעתם את הניחוש בקול. צדק?"}</div>
          <div className="grid grid-cols-2 gap-2">
            <Btn variant="danger" onClick={() => dispatch({ type: "SHRINK_JUDGE", id: myId, ok: false })}>✗ לא צדק</Btn>
            <Btn variant="primary" onClick={() => dispatch({ type: "SHRINK_JUDGE", id: myId, ok: true })}>✓ צדק</Btn>
          </div>
        </div>
      )}
      {s.phase === "diagnose" && s.found && <Feedback kind="ok">{psych?.name} גילה/תה את הכלל!</Feedback>}
      {s.phase === "result" && <p className="text-sm font-bold" style={{ color: COLORS.muted }}>הסיבוב נגמר: {psych?.name} קיבל/ה <bdi dir="ltr">{s.totalScore}</bdi> נקודות</p>}
      {!(s.phase === "diagnose" && s.guess) && <p className="text-xs text-center" style={{ color: COLORS.muted }}>כשהפסיכולוג שואל אתכם שאלה, ענו לפי הכלל הזה בלי לחשוף אותו</p>}
    </div>
  );
}


export default function PlayerApp({ roomCode, name, traits, onExit, onTakeover }) {
  // The phone remembers who it is in this room, so a refresh, a locked screen or a new QR scan returns to the
  // same seat (same name, character and score) instead of adding a second player.
  const code = normalizeRoomCode(roomCode);
  const [{ myId, reclaim }] = useState(() => {
    const mine = (x) => x && x.code === code && x.name === name;
    const t = tabSeat();
    const d = deviceSeat();
    const id = mine(t) ? t.id : generateId();
    // Same name this phone used before in this room (closed tab, new QR scan): take that seat back, no "name taken" question.
    return { myId: id, reclaim: !mine(t) && mine(d) };
  });
  const [myName, setMyName] = useState(name);
  const nameRef = useRef(name);
  nameRef.current = myName;
  useEffect(() => { saveSeat({ code, name: myName, id: myId }); }, [code, myName, myId]);
  const [sent, setSent] = useState(null); // the room as the host last sent it
  const decksRef = useRef({}); // the decks this phone received, see utils/roomWire
  const clockRef = useRef(null);
  const [now, setNow] = useState(() => Date.now());
  const room = sent && withClock(unpackRoom(sent, decksRef.current), clockRef.current, now);
  useEffect(() => {
    if (!clockRef.current) return undefined;
    const t = setInterval(() => setNow((was) => { // a new picture only when the second changes
      const { at } = clockRef.current || { at: 0 };
      return Math.floor((Date.now() - at) / 1000) === Math.floor((was - at) / 1000) ? was : Date.now();
    }), 200);
    return () => clearInterval(t);
  }, [!!clockRef.current]); // eslint-disable-line react-hooks/exhaustive-deps
  const [connecting, setConnecting] = useState(true);
  const [remote, setRemote] = useState(false);
  const [ask, setAsk] = useState(null); // an in-page confirmation: "leave" | "takeover"
  const [offline, setOffline] = useState(typeof navigator !== "undefined" && navigator.onLine === false);
  const [silentFor, setSilentFor] = useState(0); // seconds since the host last said anything
  const channelRef = useRef(null);
  const roomRef = useRef(null);
  roomRef.current = room;
  const [, bump] = useState(0);
  useEffect(() => { loadLexicon().then(() => bump((n) => n + 1)).catch(() => {}); }, []);

  useEffect(() => {
    let alive = true;
    let unsub = () => {};
    let lastSeen = Date.now();
    let lastState = Date.now();
    let hereWorks = false; // the host listens on the separate channel (a host page opened before this version does not)
    let latest = null;

    // (Re)connect to the room and ask the host for the current state.
    const connect = () => {
      unsub();
      channelRef.current?.close();
      const ch = createRoomChannel(normalizeRoomCode(roomCode));
      channelRef.current = ch;
      unsub = ch.subscribe((msg) => {
        if (msg.type === "STATE") {
          lastSeen = Date.now();
          lastState = Date.now();
          hereWorks = !!msg.here;
          latest = msg.room;
          clockRef.current = syncClock(clockRef.current, msg.room, Date.now());
          setNow(Date.now());
          setSent(msg.room);
          setConnecting(false);
        }
        if (msg.type === "DECKS") { decksRef.current = { ...decksRef.current, ...msg.decks }; bump((n) => n + 1); }
      });
      ch.send({ type: "ACTION", action: { type: "JOIN", id: myId, name: nameRef.current, traits, reclaim } });
      ch.send({ type: "ACTION", action: { type: "SYNC", id: myId } });
    };
    connect();

    // A phone that went to the background (another tab, locked screen) may have missed updates or lost its
    // connection. When it comes back, or when the host has been silent too long, reconnect and catch up.
    const wake = () => { if (alive && !document.hidden) connect(); };
    const goOff = () => setOffline(true);
    const goOn = () => setOffline(false);
    window.addEventListener("offline", goOff);
    window.addEventListener("online", goOn);
    const silence = setInterval(() => setSilentFor(Math.round((Date.now() - lastState) / 1000)), 2000);
    // "I am still here": lets the host see which phones dropped off (shown in the players panel).
    const pingInRoom = () => { if (alive) channelRef.current?.send({ type: "ACTION", action: { type: "PING", id: myId } }); };
    const ping = setInterval(async () => {
      if (!alive) return;
      if (!hereWorks || !(await sayHere(normalizeRoomCode(roomCode), myId))) pingInRoom();
    }, 15000);
    const deckCheck = setInterval(() => {
      if (alive && !document.hidden && latest && missingDeck(latest, decksRef.current)) channelRef.current?.send({ type: "ACTION", action: { type: "DECKS", id: myId } });
    }, 5000);
    const watchdog = setInterval(() => { if (alive && !document.hidden && Date.now() - lastSeen > 20000) { lastSeen = Date.now(); connect(); } }, 4000);
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("pageshow", wake);
    window.addEventListener("online", wake);

    const timeout = setTimeout(() => setConnecting(false), 6000);
    return () => {
      alive = false;
      unsub();
      channelRef.current?.close();
      clearInterval(watchdog);
      clearInterval(ping);
      clearInterval(deckCheck);
      clearInterval(silence);
      window.removeEventListener("offline", goOff);
      window.removeEventListener("online", goOn);
      clearTimeout(timeout);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("pageshow", wake);
      window.removeEventListener("online", wake);
    };
  }, [roomCode]);

  const dispatch = useCallback((action) => channelRef.current?.send({ type: "ACTION", action }), []);
  // Name already taken in the room: either it is me (from another phone), or I pick another name.
  const rejoin = (newName, reclaim) => {
    const n = String(newName || "").trim().slice(0, 16);
    if (!n) return;
    setMyName(n);
    nameRef.current = n;
    dispatch({ type: "JOIN", id: myId, name: n, traits, reclaim: !!reclaim });
  };
  const leave = () => { forgetSeat(); channelRef.current?.send({ type: "ACTION", action: { type: "LEAVE", id: myId } }); setTimeout(onExit, 150); };

  // Someone who left (or was removed) starts fresh the next time they join.
  const gone = !!room?.left?.includes(myId);
  const clash = room?.clash?.[myId];
  const watching = !!room?.waiting?.some((p) => p.id === myId);
  useEffect(() => { if (gone) forgetSeat(); }, [gone]);

  // Keep the phone screen on during the evening, so it does not go dark and disconnect. Does nothing where unsupported.
  useEffect(() => {
    let lock = null;
    const keep = async () => {
      try { if (!document.hidden && navigator.wakeLock) lock = await navigator.wakeLock.request("screen"); } catch (e) { /* not allowed right now */ }
    };
    keep();
    document.addEventListener("visibilitychange", keep);
    return () => {
      document.removeEventListener("visibilitychange", keep);
      try { lock?.release(); } catch (e) { /* already released */ }
    };
  }, []);

  // the look of the home page and the lobby, until a game starts
  useWarm(!room || !room.players.some((p) => p.id === myId) && !room.waiting?.some((p) => p.id === myId) || ["lobby", "hub"].includes(room.screen));

  if (!room) {
    return (
      <div className="relative z-10 mx-auto flex h-[100dvh] max-w-md landscape:max-w-3xl flex-col items-center justify-center overflow-hidden py-3 gap-4 landscape:gap-2 px-6 text-center">
        <WarmBackground />
        <Logo />
        {connecting ? (
          <>
            <Wifi size={32} color={COLORS.purple} />
            <div className="text-sm font-bold" style={{ color: COLORS.text }}>מתחברים לחדר {roomCode}...</div>
          </>
        ) : (
          <>
            <WifiOff size={32} color={COLORS.coral} />
            <div className="text-sm font-bold" style={{ color: COLORS.text }}>לא הצלחנו להתחבר</div>
            <p className="text-xs" style={{ color: COLORS.muted }}>
              ודאו שקוד החדר נכון, שמסך המנחה פתוח ושהאינטרנט עובד, ונסו שוב.
            </p>
            <Btn variant="ghost" onClick={onExit}>חזרה</Btn>
          </>
        )}
      </div>
    );
  }

  if (room.left?.includes(myId)) {
    return (
      <div className="relative z-10 mx-auto flex h-[100dvh] max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
        <Logo />
        <div className="text-lg font-black" style={{ color: COLORS.text }}>יצאת מהמשחק</div>
        <p className="text-sm" style={{ color: COLORS.muted }}>המנחה הוציא אותך מהחדר, או שהתחברת מחדש ממסך אחר באותו שם. אפשר להצטרף מחדש בסריקת ה-QR.</p>
        <Btn variant="ghost" onClick={onExit}>חזרה</Btn>
      </div>
    );
  }

  if (clash && !room.players.some((p) => p.id === myId) && !watching) {
    return <NameClash taken={clash} onMe={() => rejoin(clash, true)} onOther={(n) => rejoin(n, false)} onExit={() => { forgetSeat(); onExit(); }} />;
  }

  const inGame = ["hub", "whoami", "alias", "lexicon", "shrink", "imposter", "boggle", "five"].includes(room.screen);
  const hostGone = !offline && silentFor >= 25;
  // In Boggle every bit of the phone is in use, so there this row is part of the page, under "הוסף", and not over it.
  const barInPage = room.screen === "boggle" && !remote && !watching;
  const bar = (
    <div className="flex shrink-0 items-end justify-between gap-2">
      <button
        onClick={() => setRemote(!remote)}
        className="pointer-events-auto min-w-0 max-w-[38%] rounded-full border px-3 py-1 text-[11px] font-bold leading-tight"
        style={{ minHeight: 44, borderColor: remote ? COLORS.amber : COLORS.border, background: remote ? COLORS.amber : COLORS.surface, color: remote ? COLORS.ink : COLORS.muted }}
      >
        {remote ? "↩ המסך שלי" : "🎛 שלט מנחה"}
      </button>
      {inGame && (
        <button onClick={openScores} className="pointer-events-auto flex min-w-0 shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold" style={{ minHeight: 44, borderColor: COLORS.amber, background: COLORS.surface, color: COLORS.amber }}>
          <Trophy size={14} /> ניקוד
        </button>
      )}
      {remote && room.screen !== "podium" ? (
        <button onClick={openPlayers} className="pointer-events-auto min-w-0 max-w-[38%] rounded-full border px-3 py-1 text-[11px] font-bold leading-tight" style={{ minHeight: 44, borderColor: COLORS.border, background: COLORS.surface, color: COLORS.text }}>
          שחקנים / QR
        </button>
      ) : <span className="w-px" />}
    </div>
  );
  return (
    <div className="salon-chrome">
      <ScrollTop k={`${room.screen}|${remote}|${room[room.screen]?.phase || ""}`} />
      {/* in the lobby the list of players itself shows who came and who left, and nothing covers it */}
      {!["lobby", "hub"].includes(room.screen) && <JoinLeaveToasts players={room.players} />}
      {/* which game is on, at the top of every phone screen (its icon, sign and pattern, not only its colour) */}
      {inGame && room.screen !== "hub" && (
        <div className="pointer-events-none fixed z-[69]" style={{ right: 8, top: "calc(env(safe-area-inset-top, 0px) + 12px)", maxWidth: "calc(100vw - 150px)" }}>
          <GameChip id={room.screen} small />
        </div>
      )}
      {(offline || silentFor >= 12) && (
        <div role="alert" className="fixed inset-x-0 top-0 z-[88] flex flex-col items-center gap-1 px-3 py-2 text-center text-xs font-bold" style={{ background: COLORS.coral, color: COLORS.ink, paddingTop: "calc(env(safe-area-inset-top, 0px) + 8px)" }}>
          <div className="flex items-center gap-1.5"><WifiOff size={14} /> {offline ? "אין חיבור לאינטרנט בטלפון הזה. מנסים להתחבר מחדש..." : "המנחה לא עונה כרגע. מנסים להתחבר מחדש..."}</div>
          {hostGone && onTakeover && (
            <button
              onClick={() => setAsk("takeover")}
              className="rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#fff", color: COLORS.coral }}
            >
              לקחת את הניהול על הטלפון שלי
            </button>
          )}
        </div>
      )}
      {inGame && <ScoreButton hideButton rows={room.players.map((p) => ({ name: p.name, score: p.score || 0 }))} />}
      {remote ? (
        <RemoteControl room={room} dispatch={dispatch} roomCode={roomCode} />
      ) : (
        <>
          {/* a soft fade when the screen changes (none for someone who asked for less motion) */}
          <div key={`${watching}|${room.screen}`} className="salon-in">
            {watching ? <Spectator room={room} name={myName} /> : <PlayerScreen room={room} dispatch={dispatch} myId={myId} name={myName} roomCode={code} bar={bar} />}
          </div>
          <TurnFlash room={room} myId={myId} />
          {room.paused && <PausedOverlay />}
        </>
      )}
      {/* The buttons at the bottom of the phone sit in one row that shares the width, so they never cover each other
          (also on a narrow phone with large text). "שלט מנחה" turns this phone into the host's remote and back. */}
      {!barInPage && <div className="pointer-events-none fixed inset-x-0 z-[70] px-3" style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 12px)" }}>{bar}</div>}
      <button
        onClick={() => setAsk("leave")}
        className="fixed z-[70] rounded-full border px-3 py-1 text-[11px] font-bold"
        style={{ left: 8, top: "calc(env(safe-area-inset-top, 0px) + 8px)", minHeight: 44, borderColor: COLORS.border, background: COLORS.surface, color: COLORS.coral }}
      >
        יציאה מהמשחק
      </button>
      {ask === "leave" && (
        <AskSheet
          title="לצאת מהמשחק?"
          text="היציאה מוציאה אותך מהחדר, והניקוד שלך נמחק. אם רק צריך לסגור את הטלפון לרגע, אין צורך לצאת: כשחוזרים לאתר מתחברים לבד לאותו מקום."
          yes="כן, לצאת מהחדר"
          no="להישאר במשחק"
          onYes={() => { setAsk(null); leave(); }}
          onNo={() => setAsk(null)}
        />
      )}
      {ask === "takeover" && (
        <AskSheet
          title="לקחת את הניהול?"
          text="המנחה לא עונה. הטלפון הזה יהפוך למסך המנחה, והערב ימשיך מהמקום שבו נעצר."
          yes="כן, לנהל מהטלפון שלי"
          no="ביטול"
          onYes={() => { setAsk(null); onTakeover({ roomCode, room: roomForHost(roomRef.current) }); }}
          onNo={() => setAsk(null)}
        />
      )}
    </div>
  );
}

const GAME_NAMES = { imposter: "המתחזה", shrink: "הפסיכולוג", lexicon: "לקסיקון", five: "החמישייה" };
// Joined in the middle of a round with secrets: watch until the next round starts.
function Spectator({ room, name }) {
  return (
    <div className="relative z-10 mx-auto flex h-[100dvh] max-w-md flex-col items-center justify-center gap-4 overflow-hidden px-6 py-3 text-center">
      <Logo />
      <Sparkles size={36} color={COLORS.purple} />
      <div className="text-lg font-black" style={{ color: COLORS.text }}>היי {name}, הצטרפת באמצע סיבוב</div>
      <p className="text-sm leading-relaxed" style={{ color: COLORS.muted }}>
        עכשיו משחקים ב"{GAME_NAMES[room.screen] || "משחק"}", ויש בסיבוב הזה מידע סודי. אפשר לצפות ולצחוק עם כולם, והטלפון יצטרף לבד מהסיבוב הבא.
      </p>
    </div>
  );
}

function NameClash({ taken, onMe, onOther, onExit }) {
  const [other, setOther] = useState("");
  return (
    <div className="relative z-10 mx-auto flex min-h-[100dvh] max-w-md flex-col items-center justify-center gap-4 px-6 py-6 text-center">
      <Logo />
      <div className="text-lg font-black" style={{ color: COLORS.text }}>כבר יש בחדר שחקן בשם "{taken}"</div>
      <Btn full variant="primary" onClick={onMe}>זה אני, אני חוזר/ת מטלפון אחר</Btn>
      <p className="text-xs" style={{ color: COLORS.muted }}>הטלפון הזה ייקח את המקום, הניקוד והדמות של "{taken}".</p>
      <div className="w-full space-y-2 rounded-2xl border p-3" style={{ borderColor: COLORS.border }}>
        <label htmlFor="other-name" className="block text-sm font-bold" style={{ color: COLORS.text }}>זה לא אני. השם שלי:</label>
        <input id="other-name" value={other} onChange={(e) => setOther(e.target.value)} maxLength={16} placeholder="שם אחר" className="w-full rounded-xl border-2 bg-transparent px-3 py-2.5 text-center text-lg font-black outline-none" style={{ borderColor: COLORS.purple, color: COLORS.text }} />
        <Btn full variant="gold" disabled={!other.trim() || other.trim() === taken} onClick={() => onOther(other)}>הצטרפות בשם הזה</Btn>
      </div>
      <button onClick={onExit} className="text-xs font-bold" style={{ color: COLORS.muted }}>חזרה</button>
    </div>
  );
}

function ScrollTop({ k }) {
  useScrollTop(k);
  return null;
}

// A confirmation inside the page (window.confirm is silently blocked in some phone browsers and background tabs).
export function AskSheet({ title, text, yes, no, onYes, onNo }) {
  return (
    <div className="fixed inset-0 z-[96] flex items-end justify-center bg-black/70 backdrop-blur-sm md:items-center" onClick={onNo}>
      <div role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()} className="flex w-full max-w-md flex-col gap-3 rounded-t-3xl border p-5 text-center md:rounded-3xl" style={{ background: COLORS.surface, borderColor: COLORS.border, paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 20px)" }}>
        <div className="text-lg font-black" style={{ color: COLORS.text }}>{title}</div>
        {text && <p className="text-sm leading-relaxed" style={{ color: COLORS.muted }}>{text}</p>}
        <Btn full variant="danger" onClick={onYes}>{yes}</Btn>
        <Btn full variant="ghost" onClick={onNo}>{no}</Btn>
      </div>
    </div>
  );
}

// When a turn passes to this phone: a chime, a short vibration and a flash, so a phone lying on the table gets noticed.
function TurnFlash({ room, myId }) {
  const turn = myTurn(room, myId);
  const me = room.players.find((p) => p.id === myId);
  const key = turn?.key || null;
  const last = useRef(key);
  const [shown, setShown] = useState(null);
  useEffect(() => {
    if (key && key !== last.current) {
      turnAlert();
      setShown(turn.text);
    }
    last.current = key;
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  // The flash always goes away by itself (it used to stay on screen when the turn changed within those 2 seconds).
  useEffect(() => {
    if (!shown) return undefined;
    const t = setTimeout(() => setShown(null), 2200);
    return () => clearTimeout(t);
  }, [shown]);
  if (!shown) return null;
  return (
    <div role="alert" className="pointer-events-none fixed inset-0 z-[65] flex items-center justify-center px-6" style={{ background: `${COLORS.amber}33`, animation: "salonTurnFlash 0.55s ease-in-out 3" }}>
      <style>{"@keyframes salonTurnFlash{0%,100%{opacity:1}50%{opacity:.35}}"}</style>
      <div className="flex flex-col items-center gap-3 rounded-3xl border-4 px-6 py-5 text-center text-3xl font-black shadow-2xl" style={{ borderColor: COLORS.amber, background: COLORS.surface, color: COLORS.amber }}>
        {me && Number.isInteger(me.look) && <Avatar player={me} big />}
        {shown}
      </div>
    </div>
  );
}

// Covers the whole screen on every phone while the host has pressed PAUSE.
export function PausedOverlay() {
  return (
    <div
      role="alert"
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-4 px-6 text-center"
      style={{ background: COLORS.bg }}
    >
      <Pause size={56} color={COLORS.amber} />
      <div className="text-2xl font-black" style={{ color: COLORS.amber }}>המשחק מושהה</div>
      <p className="text-sm" style={{ color: COLORS.muted }}>המשחק מושהה והשעון עומד. ממתינים שהמנחה ימשיך.</p>
    </div>
  );
}

function PlayerScreen({ room, dispatch, myId, name, roomCode, bar }) {
  if (room.screen === "lobby") return <PlayerWaiting room={room} myName={name} myId={myId} dispatch={dispatch} roomCode={roomCode} label="בוחרים משחק על המסך הגדול" />;
  if (room.screen === "hub") return <PlayerWaiting room={room} myName={name} myId={myId} dispatch={dispatch} roomCode={roomCode} label="בוחרים משחק על המסך הגדול" />;
  if (room.screen === "whoami") return <PlayerWhoAmI room={room} dispatch={dispatch} myId={myId} />;
  if (room.screen === "lexicon") return <PlayerLexicon room={room} dispatch={dispatch} myId={myId} />;
  if (room.screen === "imposter") return <PlayerImposter room={room} dispatch={dispatch} myId={myId} />;
  if (room.screen === "boggle") return <PlayerBoggle room={room} dispatch={dispatch} myId={myId} bar={bar} />;
  if (room.screen === "five") return <PlayerFive room={room} dispatch={dispatch} myId={myId} />;
  if (room.screen === "shrink") return <PlayerShrink room={room} dispatch={dispatch} myId={myId} />;
  if (room.screen === "alias") return <PlayerAlias room={room} dispatch={dispatch} myId={myId} />;
  if (room.screen === "podium") return <Podium players={room.players} actions={<div className="space-y-3"><Btn full variant="gold" onClick={() => shareScores(room.players)}>📤 שיתוף תמונה של הניקוד</Btn><EveningEnd roomCode={roomCode} /><p className="text-center text-xs" style={{ color: COLORS.muted }}>ממתינים שהמנחה יחליט מה הלאה...</p></div>} />;
  return null;
}
