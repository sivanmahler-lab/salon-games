import React from "react";
import { SkipForward, Users } from "lucide-react";
import { COLORS } from "../../constants/theme";
import { Btn, openPlayers } from "./UIComponents";
import { skipTurnIdx } from "../../game/turnOrder";

/* For the host, in the games with turns: the player whose turn it is stepped out. "דילוג" passes the turn to the next
   player; `before` is a button that shares the row (the pause). "שחקן אחר" opens the players list, where the turn goes to anyone. The skipped player stays in the game. */
export default function SkipTurn({ room, dispatch, gameKey, full, before = null }) {
  const g = room[gameKey];
  const now = room.players[g.turnIdx];
  const next = room.players[skipTurnIdx(room.players, g)];
  if (!now || !next || room.players.length < 2) return before;
  const mid = g.phase === "playing";
  const teams = g.mode === "teams";
  const same = teams && g.team[next.id] === g.team[now.id];
  return (
    <div className="flex w-full flex-col items-center gap-1.5">
      <div className={`flex w-full flex-wrap items-center justify-center gap-2 ${full ? "flex-col" : ""}`}>
        {before}
        <Btn full={full} variant="ghost" className="!py-2.5" onClick={() => dispatch({ type: "SKIP_TURN", game: gameKey, from: now.id })}><SkipForward size={16} /> {now.name} לא כאן? דילוג ל{next.name}</Btn>
        <Btn full={full} variant="ghost" className="!py-2.5" onClick={openPlayers}><Users size={16} /> שחקן אחר</Btn>
      </div>
      <p className="text-center text-xs [@media(max-height:760px)]:hidden" style={{ color: COLORS.muted }}>
        {mid && gameKey === "whoami" ? "הדמות כבר נחשפה, אז התור הבא מתחיל עם דמות חדשה. " : ""}
        {teams && !same ? "אין בקבוצה מסביר אחר, אז התור עובר לקבוצה השנייה. " : teams ? "התור נשאר באותה קבוצה. " : ""}
        {mid && gameKey === "alias" ? (same ? "הנקודות נשמרות, והמסביר הבא ממשיך בזמן שנשאר. " : "הנקודות שנצברו בתור נשמרות. ") : ""}
        מי שדילגו עליו נשאר במשחק וישחק בתור הבא שלו.
      </p>
    </div>
  );
}
