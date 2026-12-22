import React from "react";
import { Play, Pause, SkipForward, ThumbsUp, ArrowLeft, Home, Trophy, Sparkles, RefreshCw, Stethoscope, Check } from "lucide-react";
import { COLORS, GAME_DEFS, playersNote } from "../../constants/theme";
import { Btn, Avatar } from "../common/UIComponents";
import PlayersPanel from "../common/PlayersPanel";
import { RemoteNewGame } from "./NewGameViews";
import Roster from "../common/Roster";
import SkipTurn from "../common/SkipTurn";
import { nextTurnIdx } from "../../game/turnOrder";
import { TeamSetup, TeamScores, WhoPlays } from "../common/AliasTeams";
import { TEAM_NAMES, activeTeam } from "../../game/aliasTeams";
import CharacterPhoto from "../common/CharacterPhoto";
import { GameTile, GameEdge, gameColor } from "../common/GameLook";

/* Host remote: lets one phone press the host buttons (start the evening, pick a game, start a turn,
   "got it" / "skip", pause, next turn), so nobody has to walk up to the TV or use its remote.
   It sends the same actions the host screen would. It never shows a secret (no cards, no rules). */

const wrap = "relative z-10 mx-auto flex h-[100dvh] max-w-md flex-col gap-3 overflow-hidden px-5 pb-16 pt-4 landscape:max-w-3xl";

function Title({ children }) {
  return <div className="shrink-0 text-center text-lg font-black" style={{ color: COLORS.text }}>{children}</div>;
}

export default function RemoteControl(props) {
  const { room, dispatch, roomCode } = props;
  const joinUrl = `${window.location.origin}${window.location.pathname}?join=${encodeURIComponent(roomCode || "")}`;
  const turnKey = room.screen === "whoami" || room.screen === "alias" ? room.screen : null;
  const showPanel = ["hub", "whoami", "alias", "lexicon", "shrink", "imposter", "boggle", "five"].includes(room.screen);
  return (
    <>
      <div key={room.screen} className="salon-in"><RemoteInner {...props} /></div>
      {showPanel && <PlayersPanel hideButton room={room} dispatch={dispatch} joinUrl={joinUrl} roomCode={roomCode} gameKey={turnKey} onBack={room.screen === "hub" ? null : () => dispatch({ type: "BACK_TO_HUB" })} />}
    </>
  );
}

function RemoteInner({ room, dispatch, onClose }) {
  const screen = room.screen;
  const back = () => dispatch({ type: "BACK_TO_HUB" });
  const header = (
    <div className="flex shrink-0 items-center justify-between">
      <div className="text-xs font-bold" style={{ color: COLORS.amber }}>🎛 שלט מנחה</div>
      <div className="text-xs" style={{ color: COLORS.muted }}>{room.players.length} שחקנים</div>
    </div>
  );

  if (screen === "lobby") {
    const can = room.players.length >= 2;
    return (
      <div className={wrap}>
        {header}
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <Sparkles size={40} color={COLORS.purple} />
          <Title>מתחילים את הערב</Title>
          <p className="text-sm" style={{ color: COLORS.muted }}>{can ? "כולם הצטרפו? אפשר להתחיל." : "נדרשים 2 שחקנים לפחות."}</p>
          <Roster players={room.players} offline={room.offline} />
          <Btn full variant="primary" disabled={!can} onClick={() => dispatch({ type: "START_HUB" })}><Sparkles size={18} /> התחילו את הערב</Btn>
        </div>
      </div>
    );
  }

  if (screen === "hub") {
    const anyScore = room.players.some((p) => p.score > 0 || p.correct > 0 || p.skips > 0 || p.diagnosed > 0);
    return (
      <div className={wrap}>
        {header}
        <Roster players={room.players} offline={room.offline} className="shrink-0" />
        <Title>בחרו משחק</Title>
        <div className="flex min-h-0 flex-1 flex-col justify-center gap-3">
          {GAME_DEFS.filter((g) => room.enabledGames.includes(g.id)).map((g) => { const need3 = (g.id === "imposter" || g.id === "shrink") && room.players.length < 3; return (
            <button key={g.id} disabled={need3} onClick={() => dispatch({ type: "START_GAME", game: g.id })} className={`relative flex items-center gap-3 overflow-hidden rounded-2xl border-2 p-4 pe-6 text-right ${need3 ? "opacity-40" : ""}`} style={{ borderColor: g.color, background: `${g.color}1a` }}>
              <GameEdge id={g.id} side="left" />
              <GameTile id={g.id} size={44} />
              <div className="flex-1">
                <div className="font-black" style={{ color: COLORS.text }}>{g.title}</div>
                <div className="text-xs" style={{ color: COLORS.muted }}>{need3 ? "דרושים 3 שחקנים לפחות" : g.desc}</div>
                {(() => { const note = playersNote(g, room.players.length); return <div className="mt-0.5 text-xs font-bold" style={{ color: note.over ? COLORS.amber : COLORS.muted }}>{note.over ? "⚠ " : "👥 "}{note.text}</div>; })()}
              </div>
            </button>
          ); })}
        </div>
        <Btn full variant="gold" disabled={!anyScore} onClick={() => dispatch({ type: "GO_PODIUM" })}><Trophy size={18} /> לוח התוצאות</Btn>
      </div>
    );
  }

  if (screen === "whoami" || screen === "alias") {
    const g = room[screen];
    const turnPlayer = room.players[g.turnIdx];
    const nextPlayer = room.players[nextTurnIdx(room.players, g)];
    const title = screen === "whoami" ? "מי אני?" : "אליאס";
    const teams = screen === "alias" && g.mode === "teams";
    if (teams && g.phase === "teams") {
      return (
        <div className={wrap}>
          {header}
          <TeamSetup room={room} dispatch={dispatch} />
          <Btn full variant="ghost" className="shrink-0" onClick={back}><Home size={18} /> מרכז המשחקים</Btn>
        </div>
      );
    }
    return (
      <div className={wrap}>
        {header}
        {teams ? <><TeamScores room={room} />{g.phase !== "turnEnd" && <WhoPlays room={room} />}</> : <Title>{title}: התור של {turnPlayer.name}</Title>}
        {g.phase === "ready" && (
          <div className="flex flex-1 flex-col items-center justify-center gap-4">
            <Btn full variant="primary" onClick={() => dispatch({ type: "START_TURN", game: screen })}>{g.carry ? `ממשיכים את התור (נשארו ${g.carry} שניות)` : "התחילו תור"}</Btn>
            <SkipTurn full room={room} dispatch={dispatch} gameKey={screen} />
          </div>
        )}
        {g.phase === "playing" && (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3">
            {screen !== "whoami" && (
              <>
                <div className="text-4xl font-black" style={{ color: gameColor("alias") }}>⏱ <bdi dir="ltr">{g.timeLeft}</bdi></div>
                <div className="flex gap-6 text-sm font-bold">
                  <span style={{ color: COLORS.emerald }}>נכונות: {g.correct}</span>
                  <span style={{ color: COLORS.coral }}>דילוגים: {g.skips}</span>
                </div>
              </>
            )}
            {room.paused ? (
              <Btn full variant="gold" onClick={() => dispatch({ type: "SET_PAUSED", value: false })}><Play size={18} /> המשך</Btn>
            ) : (
              <>
                {screen === "whoami" ? (
                  <div className="grid w-full flex-1 grid-cols-2 gap-3">
                    <Btn variant="danger" className="!text-lg" onClick={() => dispatch({ type: "RESULT", game: "whoami", result: "skip", cursor: g.cursor })}><SkipForward size={20} /> לא הפעם</Btn>
                    <Btn variant="primary" className="!text-lg" onClick={() => dispatch({ type: "RESULT", game: "whoami", result: "correct", cursor: g.cursor })}><ThumbsUp size={20} /> ניחוש נכון!</Btn>
                  </div>
                ) : (
                  <p className="text-center text-xs" style={{ color: COLORS.muted }}>{teams ? "המסביר מסמן בטלפון שלו כל מילה שנוחשה (\"דלג\" למילה אחרת)." : "באליאס המסביר מסמן בטלפון שלו מי ניחש (\"דלג\" למילה אחרת)."}</p>
                )}
                {screen === "whoami" && <Btn full variant="ghost" onClick={() => dispatch({ type: "WHO_SWAP", cursor: g.cursor })}>🔄 החלפת דמות (אף אחד לא מכיר)</Btn>}
                <Btn full variant="subtle" onClick={() => dispatch({ type: "SET_PAUSED", value: true })}><Pause size={18} /> השהיה</Btn>
              </>
            )}
            <SkipTurn full room={room} dispatch={dispatch} gameKey={screen} />
          </div>
        )}
        {g.phase === "turnEnd" && (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
            <Trophy size={36} color={COLORS.amber} />
            <div className="font-black" style={{ color: COLORS.text }}>{screen === "whoami" && g.last ? `${g.last.ok ? "ניחוש נכון" : "לא הפעם"}, ${turnPlayer.name}. הדמות: ${g.last.word}` : `${turnPlayer.name}: ${g.correct} נקודות ${teams ? `ל${TEAM_NAMES[activeTeam(room.players, g)]}` : "בתור הזה"}`}</div>
            {screen === "whoami" && g.last && <CharacterPhoto name={g.last.word} skip={(room.event?.words || []).includes(g.last.word)} size="min(50vw, 28vh)" />}
            <Btn full variant="primary" onClick={() => dispatch({ type: "NEXT_TURN", game: screen })}><ArrowLeft size={18} /> תור הבא: {teams ? `${TEAM_NAMES[g.team[nextPlayer.id]]}, ` : ""}{nextPlayer.name}</Btn>
          </div>
        )}
        <Btn full variant="ghost" className="shrink-0" onClick={back}><Home size={18} /> מרכז המשחקים</Btn>
      </div>
    );
  }

  if (screen === "imposter" || screen === "boggle" || screen === "five") return <RemoteNewGame room={room} dispatch={dispatch} screen={screen} back={back} wrap={wrap} header={header} Title={Title} />;

  if (screen === "lexicon") {
    const L = room.lexicon;
    return (
      <div className={wrap}>
        {header}
        <Title>לקסיקון</Title>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          {L.phase === "level" && (
            <>
              <p className="text-sm" style={{ color: COLORS.muted }}>בחרו רמת קושי</p>
              <Btn full variant="primary" onClick={() => dispatch({ type: "LEX_LEVEL", level: "easy" })}>קל (כל המילים, כולל קלות)</Btn>
              <Btn full variant="gold" onClick={() => dispatch({ type: "LEX_LEVEL", level: "hard" })}>קשה (בלי הקלות)</Btn>
            </>
          )}
          {L.phase === "check" && (
            <>
              <p className="text-sm" style={{ color: COLORS.muted }}>{Object.keys(L.seen || {}).length} מתוך {room.players.length} ענו "לא מוכרת לי"</p>
              <Btn full variant="primary" onClick={() => dispatch({ type: "LEX_START_WRITE" })}>מתחילים בלי לחכות לכולם</Btn>
              {L.prev && <Btn full variant="ghost" onClick={() => dispatch({ type: "LEX_BACK_WORD" })}>↩ חזרה למילה הקודמת</Btn>}
            </>
          )}
          {L.phase === "write" && (
            <>
              <p className="text-sm" style={{ color: COLORS.muted }}>{Object.keys(L.defs).length} מתוך {room.players.length} שלחו הגדרה</p>
              <Btn full variant="primary" disabled={Object.keys(L.defs).length < 1} onClick={() => dispatch({ type: "LEX_TO_VOTE" })}>חושפים את ההגדרות</Btn>
              {Object.keys(L.defs).length < 1 && <p className="text-xs" style={{ color: COLORS.muted }}>החשיפה נפתחת אחרי שלפחות שחקן אחד שלח הגדרה. אפשר גם להחליף מילה.</p>}
            </>
          )}
          {L.phase === "vote" && (
            <>
              <p className="text-sm" style={{ color: COLORS.muted }}>{Object.keys(L.votes).length} מתוך {room.players.length} הצביעו</p>
              <Btn full variant="primary" onClick={() => dispatch({ type: "LEX_REVEAL" })}>חשפו את התשובה</Btn>
              <Btn full variant="ghost" onClick={() => dispatch({ type: "LEX_BACK_WRITE" })}>↩ חזרה לכתיבת ההגדרות</Btn>
            </>
          )}
          {["check", "write", "vote"].includes(L.phase) && <Btn full variant="ghost" onClick={() => dispatch({ type: "LEX_SKIP" })}>🔄 החלפת מילה</Btn>}
          {L.phase === "result" && <Btn full variant="primary" onClick={() => dispatch({ type: "LEX_NEXT" })}>סיבוב נוסף</Btn>}
        </div>
        <Btn full variant="ghost" className="shrink-0" onClick={back}><Home size={18} /> מרכז המשחקים</Btn>
      </div>
    );
  }

  if (screen === "shrink") {
    const s = room.shrink;
    return (
      <div className={wrap}>
        {header}
        <Title>הפסיכולוג</Title>
        {s.phase === "select" && (
          <>
            <p className="shrink-0 text-center text-sm" style={{ color: COLORS.muted }}>מי בתור לאבחן?</p>
            <div className="grid min-h-0 flex-1 content-start gap-2 overflow-y-auto">
              {room.players.map((p, i) => (
                <button key={p.id} onClick={() => dispatch({ type: "SHRINK_SELECT", id: p.id })} className="flex items-center gap-3 rounded-2xl border p-3 text-right" style={{ borderColor: s.psychId === p.id ? COLORS.emerald : COLORS.border, background: s.psychId === p.id ? `${COLORS.emerald}1a` : COLORS.surface }}>
                  <Avatar index={i} name={p.name} player={p} />
                  <span className="flex-1 font-bold" style={{ color: COLORS.text }}>{p.name}</span>
                </button>
              ))}
            </div>
            <Btn full variant="primary" disabled={!s.psychId} onClick={() => dispatch({ type: "SHRINK_ASSIGN" })}><Stethoscope size={18} /> הקצו כלל סודי והתחילו</Btn>
          </>
        )}
        {s.phase === "diagnose" && (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
            <p className="text-sm" style={{ color: COLORS.muted }}>הפסיכולוג מנסה לגלות את הכלל. רמזים: <bdi dir="ltr">{s.clues || 0}</bdi>, שאלות: <bdi dir="ltr">{s.questions || 0}</bdi></p>
            {!s.found && s.guess && (
              <>
                <p className="text-base font-black" style={{ color: COLORS.text }}>הפסיכולוג מנחש{s.guess.text ? `: "${s.guess.text}"` : " (בקול)"}. צדק?</p>
                <div className="grid w-full grid-cols-2 gap-2">
                  <Btn variant="danger" onClick={() => dispatch({ type: "SHRINK_JUDGE", ok: false })}>✗ לא צדק</Btn>
                  <Btn variant="primary" onClick={() => dispatch({ type: "SHRINK_JUDGE", ok: true })}>✓ צדק</Btn>
                </div>
              </>
            )}
            {!s.found && !s.guess && (
              <>
                <Btn full variant="primary" onClick={() => dispatch({ type: "SHRINK_DIAGNOSE" })}><Check size={18} /> הכלל התגלה</Btn>
                <Btn full variant="subtle" onClick={() => dispatch({ type: "SHRINK_REROLL" })}><RefreshCw size={18} /> לא בא לנו על הכלל, החליפו</Btn>
                <Btn full variant="ghost" onClick={() => dispatch({ type: "SHRINK_SKIP", from: s.psychId })}><SkipForward size={18} /> פסיכולוג אחר, עם כלל חדש</Btn>
                <Btn full variant="ghost" onClick={() => dispatch({ type: "SHRINK_FINISH" })}><Trophy size={18} /> סיום הסיבוב בלי גילוי</Btn>
              </>
            )}
            {s.found && (
              <>
                <p className="text-sm font-bold" style={{ color: COLORS.emerald }}>🎉 הכלל התגלה ומוצג על המסך: {s.rule}</p>
                <Btn full variant="primary" onClick={() => dispatch({ type: "SHRINK_AGAIN" })}><RefreshCw size={18} /> סיבוב נוסף</Btn>
              </>
            )}
          </div>
        )}
        {s.phase === "result" && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <Trophy size={36} color={COLORS.amber} />
            <div className="font-black" style={{ color: COLORS.text }}>הסיבוב נגמר: {s.totalScore} נקודות</div>
            <p className="text-sm" style={{ color: COLORS.muted }}>הכלל היה: {s.rule}</p>
            <Btn full variant="primary" onClick={() => dispatch({ type: "SHRINK_NEXT" })}><RefreshCw size={18} /> סבב הבא</Btn>
          </div>
        )}
        <Btn full variant="ghost" className="shrink-0" onClick={back}><Home size={18} /> מרכז המשחקים</Btn>
      </div>
    );
  }

  if (screen === "podium") {
    return (
      <div className={wrap}>
        {header}
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <Trophy size={40} color={COLORS.amber} />
          <Title>לוח התוצאות</Title>
          <Btn full variant="primary" onClick={() => dispatch({ type: "PLAY_AGAIN" })}><RefreshCw size={18} /> סיבוב נוסף</Btn>
        </div>
      </div>
    );
  }
  return null;
}
