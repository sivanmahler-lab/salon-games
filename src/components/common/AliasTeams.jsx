import React, { useEffect, useRef } from "react";
import { ArrowLeftRight, Play } from "lucide-react";
import { COLORS } from "../../constants/theme";
import { Btn } from "./UIComponents";
import { lookColor } from "../../constants/looks";
import { Face as PersonFace } from "../warm/Art";
import { TEAM_NAMES, members, canBegin, activeTeam, liveScores } from "../../game/aliasTeams";

/* Alias in two teams: the split before the game, and the line that says which team plays now and who explains.
   Shared by the host screen, the host remote and the players' phones. */
const teamColor = (t) => (t === 0 ? COLORS.sky : COLORS.coral);

function Face({ p }) {
  const has = Number.isInteger(p.look);
  return (
    <span aria-hidden="true" className="flex shrink-0 items-center justify-center overflow-hidden rounded-lg font-black" style={{ width: "1.7em", height: "1.7em", background: has ? lookColor(p.look) : COLORS.purple, color: "#3B2318" }}>
      {has ? <PersonFace look={p.look} /> : (p.name || "?").trim()[0]}
    </span>
  );
}

// `dispatch` is given only to the host (screen or remote): there a press on a name moves the player to the other team.
export function TeamSplit({ room, dispatch, myId, tv = false }) {
  const g = room.alias;
  const box = useRef(null);
  const moved = useRef(null); // the name that was just moved keeps the focus, for a keyboard and a TV remote
  useEffect(() => {
    if (!moved.current) return;
    const el = [...(box.current?.querySelectorAll("[data-pid]") || [])].find((x) => x.dataset.pid === moved.current);
    moved.current = null;
    el?.focus({ preventScroll: true });
  }, [g.team]);
  const crowded = room.players.length > 8;
  return (
    <div ref={box} className="grid w-full grid-cols-2 gap-2.5 text-center">
      {[0, 1].map((t) => {
        const list = members(room.players, g, t);
        return (
          <section key={t} aria-label={TEAM_NAMES[t]} data-team={t} className="flex min-w-0 flex-col gap-2 rounded-2xl border-2 p-2.5" style={{ borderColor: teamColor(t), background: COLORS.surface }}>
            <div className={`font-black ${tv ? "text-xl" : "text-base"}`} style={{ color: teamColor(t) }}>{TEAM_NAMES[t]} ({list.length})</div>
            <div className={`flex flex-wrap content-start justify-center ${crowded ? "gap-1.5" : "gap-2"}`} style={{ fontSize: tv ? (crowded ? "1rem" : "1.2rem") : crowded ? "0.8rem" : "0.95rem" }}>
              {list.map((p) => {
                const inner = <><Face p={p} /><span className="min-w-0 leading-tight" style={{ overflowWrap: "anywhere" }}>{p.name}</span></>;
                const cls = "flex max-w-full items-center gap-1.5 rounded-xl border px-2 py-1 font-bold";
                const style = { borderColor: p.id === myId ? COLORS.amber : COLORS.border, background: COLORS.surfaceAlt, color: COLORS.text };
                return dispatch ? (
                  <button key={p.id} type="button" data-pid={p.id} className={cls} style={{ ...style, minHeight: 44 }} aria-label={`${p.name}, ${TEAM_NAMES[t]}. לחיצה מעבירה ל${TEAM_NAMES[1 - t]}`}
                    onClick={(e) => { if (document.activeElement === e.currentTarget) moved.current = p.id; dispatch({ type: "ALIAS_TEAM", pid: p.id, to: 1 - t }); }}>
                    {inner}{tv && <ArrowLeftRight size={14} className="shrink-0" style={{ color: COLORS.muted }} />}
                  </button>
                ) : <span key={p.id} className={cls} style={style}>{inner}</span>;
              })}
              {!list.length && <span className="py-2 text-sm font-bold" style={{ color: COLORS.muted }}>אין שחקנים</span>}
            </div>
          </section>
        );
      })}
    </div>
  );
}

// The host's part of the split screen: the two teams, what is missing, and the start button.
export function TeamSetup({ room, dispatch, tv = false }) {
  const g = room.alias;
  const can = canBegin(room.players, g);
  const alone = can && [0, 1].some((t) => members(room.players, g, t).length === 1);
  return (
    <div className={`flex w-full flex-1 flex-col items-center justify-center gap-3 text-center ${tv ? "min-h-0 pt-2" : ""}`}>
      <div className="shrink-0">
        <div className={`font-black ${tv ? "text-2xl" : "text-lg"}`} style={{ color: COLORS.text }}>מחלקים לשתי קבוצות</div>
        <p className="text-sm" style={{ color: COLORS.muted }}>לחיצה על שם מעבירה את השחקן לקבוצה השנייה.</p>
      </div>
      {/* the names scroll if they must; the start button is always in sight */}
      <div className={tv ? "min-h-0 w-full overflow-y-auto" : "w-full"}><TeamSplit room={room} dispatch={dispatch} tv={tv} /></div>
      {!can && <p role="status" className="text-sm font-bold" style={{ color: COLORS.coral }}>אי אפשר להתחיל כשקבוצה ריקה. העבירו אליה לפחות שחקן אחד.</p>}
      {alone && <p role="status" className="text-sm font-bold" style={{ color: COLORS.amber }}>בקבוצה של שחקן אחד אין מי שינחש. כדאי לפחות שניים בכל קבוצה.</p>}
      <Btn full={!tv} variant="primary" className={tv ? "shrink-0 !px-8 !py-3.5 !text-lg" : ""} disabled={!can} onClick={() => dispatch({ type: "ALIAS_BEGIN" })}><Play size={18} /> הקבוצות מוכנות, מתחילים</Btn>
    </div>
  );
}

// The two teams' points, with the team that plays now marked by a sign and words, not only by a colour.
export function TeamScores({ room, tv = false }) {
  const g = room.alias;
  const on = activeTeam(room.players, g);
  const scores = liveScores(room.players, g);
  const live = g.phase === "ready" || g.phase === "playing";
  return (
    <div className={`grid w-full shrink-0 grid-cols-2 gap-2.5 text-center ${tv ? "pt-1" : ""}`}>
      {[0, 1].map((t) => {
        const me = live && t === on;
        return (
          <div key={t} data-score={t} className="rounded-2xl border-2 px-2 py-1" style={{ borderColor: me ? teamColor(t) : COLORS.border, background: me ? `${teamColor(t)}26` : "transparent" }}>
            <div className={`font-black ${tv ? "text-xl" : "text-base"}`} style={{ color: me ? teamColor(t) : COLORS.muted }}>{TEAM_NAMES[t]}: <bdi dir="ltr">{scores[t]}</bdi></div>
            <div className="text-xs font-bold" style={{ color: me ? COLORS.text : COLORS.muted }}>{me ? "▶ משחקת עכשיו" : live ? "ממתינה לתורה" : "נקודות"}</div>
          </div>
        );
      })}
    </div>
  );
}

// "קבוצה א׳ משחקת, דנה מסביר/ה", and who guesses.
export function WhoPlays({ room, tv = false }) {
  const g = room.alias;
  const t = activeTeam(room.players, g);
  const who = room.players[g.turnIdx];
  const rest = members(room.players, g, t).filter((p) => p.id !== who?.id);
  return (
    <div className="w-full text-center">
      <div className={`font-black ${tv ? "text-3xl [@media(max-height:600px)]:text-2xl" : "text-xl"}`} style={{ color: teamColor(t) }}>{TEAM_NAMES[t]} משחקת</div>
      <div className={`font-black ${tv ? "text-2xl [@media(max-height:600px)]:text-xl" : "text-lg"}`} style={{ color: COLORS.text }}>מסביר/ה: {who?.name}</div>
      {rest.length > 0 && <div className={`font-bold ${tv ? "text-base" : "text-sm"}`} style={{ color: COLORS.muted }}>מנחשים: {rest.map((p) => p.name).join(", ")}</div>}
    </div>
  );
}
