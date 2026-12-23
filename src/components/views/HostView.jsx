import React, { useState, useEffect, useRef, useReducer } from "react";
import {
  Users, Sparkles, Timer, Trophy, RefreshCw, Home, ArrowLeft, LogOut,
  ChevronLeft, Check, Copy, Stethoscope, DoorOpen, Eye, ExternalLink, Pause, Play, SkipForward, ThumbsUp, QrCode,
} from "lucide-react";
import { COLORS, CATEGORIES, GAME_DEFS, playersNote } from "../../constants/theme";
import { CUBES_MS } from "../../game/newGames";
import { packRoom, decksOf, stateKey, runningGame } from "../../utils/roomWire";
import { createRoomChannel, listenHere, generateRoomCode, normalizeRoomCode, roomReducer, createInitialRoom } from "../../utils/roomSync";
import { Btn, GlassCard, Avatar, Logo, QRCode, TopBar, HostBarContext, openPlayers } from "../common/UIComponents";
import { Podium } from "./Podium";
import PlayersPanel from "../common/PlayersPanel";
import { notifyGameStart, notifyRoomEvening, SUMMARY_WAIT } from "../../utils/notify";
import { gameBegan, eveningPending, markEveningSent } from "../../game/evening";
import { useEndBeep, useBeepWhen } from "../../utils/soloHelpers";
import { useLastTicks } from "../../utils/turnAlert";
import { LEXICON, loadLexicon } from "../../data/lexiconStore";
import { HostImposter, HostBoggle, HostFive } from "./NewGameViews";
import { TEAM_NAMES, activeTeam } from "../../game/aliasTeams";
import { TeamSetup, TeamScores, WhoPlays } from "../common/AliasTeams";
import CharacterPhoto from "../common/CharacterPhoto";
import ScoreButton from "../common/ScoreButton";
import FullscreenButton, { exitFullscreen } from "../common/FullscreenButton";
import Roster from "../common/Roster";
import SkipTurn from "../common/SkipTurn";
import { nextTurnIdx } from "../../game/turnOrder";
import JoinLeaveToasts from "../common/JoinLeaveToasts";
import { trackStart } from "../../utils/stats";
import { EVENT_PACKS } from "../../data/eventPacks";
import { GameTile, GameEdge, CountUp, WaitRoster, Feedback, gameColor } from "../common/GameLook";
import { shrinkHints, shrinkPoints, SHRINK_MAX_CLUES, SHRINK_SCORE_TEXT } from "../../data/shrinkHints";
import { saveNight, loadBoard, clearBoard, shareScores, cheer, saveHost , useScrollTop } from "../../utils/extras";

/* ============================================================================
   HOST — views
============================================================================ */

export function HostLobby({ room, dispatch, roomCode, onExit, kind = "tv" }) {
  const joinUrl = typeof window !== "undefined" ? `${window.location.origin}${window.location.pathname}?join=${encodeURIComponent(roomCode)}` : roomCode;
  const [copied, setCopied] = useState(false);
  const canStart = room.players.length >= 2;

  return (
    <div className="relative z-10 mx-auto flex h-[100dvh] max-w-md flex-col overflow-hidden px-5 pb-4 pt-4 landscape:max-w-6xl">
      <div className="mb-3 [@media(max-height:600px)]:mb-1 flex shrink-0 items-center justify-between">
        <button onClick={onExit} className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold" style={{ color: COLORS.muted, background: COLORS.surfaceAlt }}>
          <LogOut size={14} /> סגירת חדר
        </button>
        <Logo />
        <div className="flex min-w-[92px] justify-end"><FullscreenButton /></div>
      </div>

      {/* everyone who joined, always in sight: held upright, the list sits above the QR; on a wide screen (TV) it is in the left column */}
      <section className="mb-3 shrink-0 landscape:hidden">
        <RosterTitle n={room.players.length} />
        {room.players.length ? <Roster players={room.players} offline={room.offline} /> : <p className="text-xs" style={{ color: COLORS.muted }}>ממתינים שיצטרפו שחקנים מהטלפונים שלהם...</p>}
      </section>

      {/* on a phone the middle part scrolls; the room at its bottom lets the last card clear the start buttons below */}
      <div className="grid min-h-0 flex-1 grid-cols-1 content-start gap-4 overflow-y-auto pb-6 portrait:[scroll-padding-bottom:1.5rem] landscape:pb-0 landscape:grid-cols-[36fr_64fr] landscape:grid-rows-[minmax(0,1fr)] landscape:content-stretch landscape:overflow-hidden">
        {/* Right side: how to join */}
        <GlassCard className="flex flex-col items-center justify-center gap-2 text-center landscape:min-h-0 landscape:overflow-hidden">
          <QRCode text={joinUrl} size={360} cssSize="clamp(120px, min(44vh, 34vw), 360px)" />
          <div className="flex items-center gap-2">
            <div className="rounded-xl border px-5 py-2 text-3xl font-black tracking-widest" style={{ borderColor: COLORS.border, color: COLORS.text, fontFamily: "Fredoka, Rubik, sans-serif" }}>
              {roomCode}
            </div>
            <button
              onClick={() => { navigator.clipboard?.writeText(roomCode).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
              className="rounded-xl p-2.5"
              style={{ background: COLORS.surfaceAlt, color: COLORS.muted }}
            >
              {copied ? <Check size={18} color={COLORS.emerald} /> : <Copy size={18} />}
            </button>
          </div>
          <p className="text-sm landscape:[@media(max-height:600px)]:hidden" style={{ color: COLORS.muted }}>סרקו את הקוד או הזינו אותו ידנית בטלפון כדי להצטרף</p>
          <p className="max-w-md text-xs leading-relaxed" style={{ color: COLORS.amber }}>
            {kind === "mirror"
              ? "משקפים: את הכפתורים של המנחה לוחצים כאן, במכשיר שמשקף."
              : "דפדפן בטלוויזיה: כדי לא להשתמש בשלט, הצטרפו מהטלפון ולחצו שם על \"שלט מנחה\"."}
          </p>
        </GlassCard>

        {/* Left side: the players (always whole) and the games */}
        <div className="flex flex-col gap-3 landscape:min-h-0 landscape:overflow-hidden">
          <section className="hidden shrink-0 landscape:block">
            <RosterTitle n={room.players.length} />
            {room.players.length ? <Roster tv players={room.players} offline={room.offline} /> : <p className="text-xs" style={{ color: COLORS.muted }}>ממתינים שיצטרפו שחקנים מהטלפונים שלהם...</p>}
          </section>

          {/* on a phone held sideways there is no room for both, and the players' names come first */}
          <section className={`shrink-0 ${room.players.length ? "landscape:[@media(max-height:444px)]:hidden" : ""}`}>
            <div className="mb-2 text-sm font-bold" style={{ color: COLORS.muted }}>המשחקים שישוחקו הערב</div>
            {/* on a wide screen (TV) the games sit four in a row, so the players' names above always have room */}
            <div className="grid gap-2 landscape:grid-cols-4 landscape:gap-1.5">
              {GAME_DEFS.map((g) => {
                const Icon = g.icon;
                return (
                  // the same identity as the big game cards: colour wash, pattern on the edge, tile with the corner sign
                  <div key={g.id} className="relative flex min-w-0 items-center gap-3 overflow-hidden rounded-2xl border-2 py-2 pe-5 ps-3 text-right landscape:gap-2 landscape:py-1 landscape:pe-3 landscape:ps-2" style={{ borderColor: g.color, background: `linear-gradient(${g.color}1f, ${g.color}1f), ${COLORS.surface}` }}>
                    <GameEdge id={g.id} side="left" width={8} />
                    <GameTile id={g.id} size={32} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-bold leading-tight" style={{ color: COLORS.text, fontFamily: "Fredoka, Rubik, sans-serif" }}>{g.title}</span>
                      <span className="block text-xs leading-snug" style={{ color: COLORS.muted }}>{g.desc}</span>
                      <PlayersLine g={g} n={room.players.length} />
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      <div className="mt-3 shrink-0">
        {/* The join link is part of this fixed bar, so the list of players or a small screen never hides it.
            It opens the join screen (code already filled in) in a NEW tab, so this host tab, which holds the room, stays open.
            Going "back" in this same tab would close the room, because the room only lives in this tab.
            Not shown in the TV browser: nobody plays from the TV itself. */}
        <div className={kind === "mirror" ? "landscape:grid landscape:grid-cols-[auto_1fr] landscape:gap-3" : ""}>
          {kind === "mirror" && (
            <a
              href={joinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mb-3 flex items-center justify-center gap-1.5 rounded-2xl px-3 py-2 text-center text-xs font-bold"
              style={{ minHeight: 44, color: COLORS.text, background: COLORS.surfaceAlt, border: `1px solid ${COLORS.border}` }}
            >
              <ExternalLink size={14} className="shrink-0" /> <span>הצטרפות כשחקן מהמכשיר הזה<span className="landscape:[@media(max-height:600px)]:hidden"> (נפתח בלשונית חדשה)</span></span>
            </a>
          )}
          <EventButton room={room} dispatch={dispatch} />
        </div>
        <Btn full variant="primary" disabled={!canStart} onClick={() => dispatch({ type: "START_HUB" })}>
          <Sparkles size={18} /> התחילו את הערב
        </Btn>
        {!canStart && <p className="mt-1 text-center text-[11px]" style={{ color: COLORS.muted }}>נדרשים 2 שחקנים מחוברים לפחות</p>}
      </div>
    </div>
  );
}

function RosterTitle({ n }) {
  return <div className="mb-2 flex items-center gap-2 text-sm font-bold" style={{ color: COLORS.muted }}><Users size={16} /> מי הצטרף עד עכשיו ({n})</div>;
}

function ImposterWordsButton({ room, dispatch }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState((room.impWords || []).join("\n"));
  const n = (room.impWords || []).length;
  return (
    <>
      <Btn full variant="ghost" onClick={() => setOpen(true)}>✍️ מילים משלנו למתחזה{n ? ` (${n})` : ""}</Btn>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 backdrop-blur-sm md:items-center" onClick={() => setOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="flex w-full max-w-md flex-col gap-3 rounded-t-3xl border p-5 md:rounded-3xl" style={{ background: COLORS.surface, borderColor: COLORS.border }}>
            <div className="font-black" style={{ color: COLORS.text }}>מילים משלנו ל"המתחזה"</div>
            <p className="text-xs" style={{ color: COLORS.muted }}>מילה בכל שורה: שמות של חברים, בדיחות פנימיות, מקומות משותפים. צריך לפחות 2. הן ייכנסו לסיבובים בקטגוריה "המילים שלנו".</p>
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} className="w-full rounded-xl border bg-transparent p-3 text-sm outline-none" style={{ borderColor: COLORS.border, color: COLORS.text }} placeholder={"למשל:\nהטיול לאילת\nהחתול של דנה"} />
            <div className="flex gap-2">
              <Btn full variant="primary" onClick={() => { dispatch({ type: "SET_IMP_WORDS", words: text.split("\n") }); setOpen(false); }}>שמירה</Btn>
              <Btn variant="ghost" onClick={() => setOpen(false)}>ביטול</Btn>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* "ערב מיוחד": the host fits the evening to an event. A birthday puts the person celebrating in the spotlight of
   "החמישייה" every round; a company evening or a holiday brings its own questions; the group's own words go into
   Alias, Who Am I and the imposter game, next to the usual words. */
const EVENT_KINDS = [
  { id: "birthday", label: "יום הולדת", icon: "🎂" },
  { id: "company", label: "ערב חברה", icon: "💼" },
  { id: "holiday", label: "חג", icon: "🕯️" },
  { id: "friends", label: "ערב חברים", icon: "🍕" },
];
function eventLine(room) {
  const ev = room.event;
  const pk = EVENT_PACKS.find((p) => p.id === ev?.pack && p.kind === ev?.type);
  const k = EVENT_KINDS.find((x) => x.id === ev?.type);
  const n = (ev?.words || []).length;
  if (!k) return n ? `🎉 ${n} מילים משלכם בערב הזה` : "";
  const who = ev.type === "birthday" ? room.players.find((p) => p.id === ev.honoreeId)?.name : "";
  const name = who ? `${k.label} ${/^[א-ת]/.test(who) ? "ל" : "ל-"}${who}` : ev.label ? `${k.label}: ${ev.label}` : k.label;
  return `${k.icon} ${name}${pk && pk.label !== ev.label ? ` · ${pk.label}` : ""}${n ? ` · ${n} מילים משלכם` : ""}`;
}
function EventButton({ room, dispatch }) {
  const ev = room.event || {};
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState(ev.type || null);
  const [honoree, setHonoree] = useState(ev.honoreeId || null);
  const [label, setLabel] = useState(ev.label || "");
  const [pack, setPack] = useState(ev.pack || null);
  const [text, setText] = useState((ev.words || room.impWords || []).join("\n"));
  const line = eventLine(room);
  const openIt = () => {
    const e = room.event || {};
    setKind(e.type || null); setHonoree(e.honoreeId || null); setLabel(e.label || ""); setPack(e.pack || null); setText((e.words || room.impWords || []).join("\n"));
    setOpen(true);
  };
  const packs = EVENT_PACKS.filter((p) => p.kind === kind);
  const pickKind = (id) => { const next = kind === id ? null : id; setKind(next); if (!EVENT_PACKS.some((p) => p.id === pack && p.kind === next)) setPack(null); };
  const pickPack = (p) => {
    if (pack === p.id) { setPack(null); return; }
    if (p.kind === "holiday" && (!label || EVENT_PACKS.some((x) => x.label === label))) setLabel(p.label);
    setPack(p.id);
  };
  const needHonoree = kind === "birthday" && !room.players.some((p) => p.id === honoree);
  const save = () => { dispatch({ type: "SET_EVENT", kind, honoreeId: honoree, label, pack, words: text.split("\n") }); setOpen(false); };
  const chip = (on) => ({ borderColor: on ? COLORS.amber : COLORS.border, background: on ? COLORS.surfaceAlt : "transparent", color: COLORS.text });
  return (
    <>
      <button onClick={openIt} className="mb-3 flex w-full shrink-0 items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-right transition-all active:scale-[0.98]" style={{ borderColor: line ? COLORS.amber : COLORS.border, background: COLORS.surface }}>
        <span className="text-sm font-bold" style={{ color: COLORS.text }}>{line || "🎉 ערב מיוחד? התאימו את המשחקים לאירוע"}</span>
        <span className="shrink-0 text-xs font-bold" style={{ color: COLORS.amber }}>{line ? "שינוי" : "התאמה"}</span>
      </button>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 backdrop-blur-sm md:items-center" onClick={() => setOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="flex max-h-[92dvh] w-full max-w-md flex-col gap-3 overflow-y-auto rounded-t-3xl border p-5 md:rounded-3xl" style={{ background: COLORS.surface, borderColor: COLORS.border }}>
            <div className="text-lg font-black" style={{ color: COLORS.text }}>ערב מיוחד</div>
            <p className="text-xs" style={{ color: COLORS.muted }}>מה חוגגים הערב? המשחקים יתאימו את עצמם לאירוע.</p>
            <div className="grid grid-cols-2 gap-2">
              {EVENT_KINDS.map((k) => (
                <button key={k.id} onClick={() => pickKind(k.id)} className="rounded-xl border px-3 py-2.5 text-sm font-bold" style={chip(kind === k.id)}>{k.icon} {k.label}</button>
              ))}
            </div>
            {packs.length > 0 && (
              <div className="flex flex-col gap-2">
                <div className="text-sm font-bold" style={{ color: COLORS.text }}>חבילת מילים מוכנה</div>
                <div className="flex flex-wrap gap-2">
                  {packs.map((p) => (
                    <button key={p.id} onClick={() => pickPack(p)} className="rounded-full border px-3 py-1.5 text-sm font-bold" style={chip(pack === p.id)}>{p.icon} {p.label}</button>
                  ))}
                </div>
                <p className="text-xs" style={{ color: COLORS.muted }}>{packs.some((p) => p.who.length) ? "מילים מתאימות לרמזים ולמתחזה, ודמויות למי אני." : "מילים מתאימות לרמזים ולמתחזה."} אפשר גם בלי.</p>
              </div>
            )}
            {kind === "birthday" && (
              <div className="flex flex-col gap-2">
                <div className="text-sm font-bold" style={{ color: COLORS.text }}>מי חוגג?</div>
                <div className="flex flex-wrap gap-2">
                  {room.players.map((p) => (
                    <button key={p.id} onClick={() => setHonoree(p.id)} className="rounded-full border px-3 py-1.5 text-sm font-bold" style={chip(honoree === p.id)}>{p.name}</button>
                  ))}
                </div>
                {room.players.length === 0 && <p className="text-xs font-bold" style={{ color: COLORS.amber }}>עוד אין שחקנים מחוברים. אפשר לבחור את החוגג כשהוא מצטרף.</p>}
                <p className="text-xs" style={{ color: COLORS.muted }}>בחמישייה כל השאלות יהיו על מי שחוגג, וכל השאר ינסו לקלוע לתשובות. החוגג צריך להיות מחובר כשחקן.</p>
              </div>
            )}
            {(kind === "company" || kind === "holiday") && (
              <div className="flex flex-col gap-1">
                <div className="text-sm font-bold" style={{ color: COLORS.text }}>{kind === "company" ? "שם החברה או הצוות (לא חובה)" : "איזה חג? (לא חובה)"}</div>
                <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={30} className="w-full rounded-xl border bg-transparent p-3 text-sm outline-none" style={{ borderColor: COLORS.border, color: COLORS.text }} placeholder={kind === "company" ? "למשל: צוות המכירות" : "למשל: חנוכה"} />
                <p className="text-xs" style={{ color: COLORS.muted }}>{kind === "company" ? "בחמישייה יופיעו קודם שאלות על העבודה ועל הצוות." : "בחמישייה יופיעו קודם שאלות על החג, האוכל והמסורות."}</p>
              </div>
            )}
            <div className="flex flex-col gap-1">
              <div className="text-sm font-bold" style={{ color: COLORS.text }}>מילים משלכם (לא חובה)</div>
              <p className="text-xs" style={{ color: COLORS.muted }}>מילה בכל שורה: שמות של חברים או עובדים, בדיחות פנימיות, מקומות משותפים. הן ייכנסו לרמזים, למי אני ולמתחזה, לצד המילים הרגילות.</p>
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} className="w-full rounded-xl border bg-transparent p-3 text-sm outline-none" style={{ borderColor: COLORS.border, color: COLORS.text }} placeholder={"למשל:\nהטיול לגליל\nהמנגל של אבא\nדנה"} />
            </div>
            <div className="flex gap-2">
              <Btn full variant="primary" disabled={needHonoree} onClick={save}>שמירה</Btn>
              <Btn variant="ghost" onClick={() => setOpen(false)}>ביטול</Btn>
            </div>
            {needHonoree && <p className="-mt-1 text-center text-[11px]" style={{ color: COLORS.muted }}>בחרו מי חוגג</p>}
          </div>
        </div>
      )}
    </>
  );
}

export function HostHub({ room, dispatch, onPodium, onLobby }) {
  const games = GAME_DEFS.filter((g) => room.enabledGames.includes(g.id));
  const anyScore = room.players.some((p) => p.score > 0 || p.correct > 0 || p.skips > 0 || p.diagnosed > 0);
  const [impAsk, setImpAsk] = useState(false);
  return (
    <div className="relative z-10 mx-auto flex h-[100dvh] max-w-md flex-col overflow-hidden px-5 pb-4 pt-4 landscape:max-w-5xl">
      <div className="mb-3 flex shrink-0 items-center justify-between gap-2">
        <button onClick={openPlayers} className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold" style={{ color: COLORS.text, background: COLORS.surfaceAlt }}><QrCode size={16} /> הצג QR לחדר</button>
        <Logo />
        <div className="flex min-w-[92px] justify-end"><FullscreenButton /></div>
      </div>
      <GlassCard className="mb-3 shrink-0 !px-3 !py-2 text-center text-xs font-bold [@media(max-height:600px)]:hidden" style={{ color: COLORS.muted }}>
        {room.players.length} שחקנים מחוברים — המסך הזה הוא מסך המנחה, בלי סודות עליו 🙈
        <Roster className="mt-1.5" players={room.players} offline={room.offline} />
      </GlassCard>
      <EventButton room={room} dispatch={dispatch} />
      <div className="mb-2 shrink-0 text-sm font-bold" style={{ color: COLORS.muted }}>בחרו משחק</div>
      <div className={`grid min-h-0 flex-1 grid-cols-1 content-start gap-3 overflow-y-auto [grid-auto-rows:max-content] landscape:content-stretch landscape:overflow-y-auto landscape:[grid-auto-rows:minmax(6rem,1fr)] ${games.length >= 7 ? "landscape:grid-cols-4" : games.length >= 4 ? "landscape:grid-cols-3" : "landscape:grid-cols-3"}`}>
        {games.map((g) => {
          const Icon = g.icon;
          const need3 = (g.id === "imposter" || g.id === "shrink") && room.players.length < 3;
          return (
            <button
              key={g.id}
              disabled={need3}
              onClick={() => (g.id === "imposter" ? setImpAsk(true) : dispatch({ type: "START_GAME", game: g.id }))}
              className={`relative flex w-full overflow-hidden ${need3 ? "opacity-40" : ""} items-center gap-4 rounded-2xl border-2 p-4 pe-6 text-right landscape:[@media(max-height:600px)]:gap-1 landscape:[@media(max-height:600px)]:py-1 transition-all active:scale-[0.98] landscape:flex-col landscape:justify-center landscape:text-center`}
              style={{ borderColor: g.color, background: COLORS.surface }}
            >
              <GameEdge id={g.id} side="left" />
              <GameTile id={g.id} size={48} />
              <div className="flex-1">
                <div className="text-lg font-bold" style={{ color: COLORS.text, fontFamily: "Fredoka, Rubik, sans-serif" }}>{g.title}</div>
                <div className="text-xs" style={{ color: COLORS.muted }}>{need3 ? "דרושים 3 שחקנים לפחות" : g.desc}</div>
                <PlayersLine g={g} n={room.players.length} />
              </div>
              <ChevronLeft size={20} color={COLORS.muted} className="landscape:hidden" />
            </button>
          );
        })}
      </div>
      {/* "המתחזה" was chosen: start right away, or first add the group's own secret words */}
      {impAsk && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 backdrop-blur-sm md:items-center" onClick={() => setImpAsk(false)}>
          <div onClick={(e) => e.stopPropagation()} className="flex w-full max-w-md flex-col gap-3 rounded-t-3xl border p-5 text-center md:rounded-3xl" style={{ background: COLORS.surface, borderColor: COLORS.border }}>
            <div className="text-lg font-black" style={{ color: COLORS.text }}>המתחזה</div>
            <Btn full variant="primary" onClick={() => { setImpAsk(false); dispatch({ type: "START_GAME", game: "imposter" }); }}><Play size={18} /> מתחילים</Btn>
            <ImposterWordsButton room={room} dispatch={dispatch} />
            <Btn full variant="ghost" onClick={() => setImpAsk(false)}>ביטול</Btn>
          </div>
        </div>
      )}
      {/* side by side on a wide screen, so the names above do not take height from the games */}
      <div className="mt-3 grid shrink-0 gap-2 landscape:grid-cols-2">
        <Btn full variant="gold" disabled={!anyScore} onClick={onPodium}><Trophy size={18} /> לוח התוצאות</Btn>
        <Btn full variant="ghost" onClick={onLobby}>חזרה להגדרות הערב (להוסיף או להסיר משחקים)</Btn>
      </div>
    </div>
  );
}

const DISPLAY = "Fredoka, Rubik, sans-serif";

function PlayersLine({ g, n }) {
  const note = playersNote(g, n);
  return <span className="mt-0.5 block text-xs font-bold leading-snug" style={{ color: note.over ? COLORS.amber : COLORS.muted }}>{note.over ? "⚠ " : "👥 "}{note.text}</span>;
}
/* cream in the dark look, near-white in the light look */
const creamCard = () => (COLORS.ink === "#FFFFFF" ? "#FFFBF3" : "#F6EEDF");

function ScoreSide({ players, turnId }) {
  const list = [...players].sort((a, b) => b.score - a.score);
  return (
    <div className="hidden w-64 shrink-0 flex-col gap-1.5 rounded-3xl p-4 lg:flex" style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}` }}>
      <div className="mb-1 text-sm font-bold" style={{ color: COLORS.muted }}>לוח תוצאות</div>
      {list.map((p) => (
        <div key={p.id} className="flex items-center justify-between gap-2 rounded-2xl px-3 py-2 text-lg font-bold" style={{ background: p.id === turnId ? `${COLORS.purple}33` : "transparent", color: COLORS.text }}>
          <span className="truncate">{p.name}</span>
          <span style={{ fontFamily: DISPLAY }}>{p.score}</span>
        </div>
      ))}
    </div>
  );
}

export function HostTurnGame({ room, dispatch, gameKey, title, color, stampLabel, onBack, helpTitle, helpSteps, readyCopy, playingCopy }) {
  const g = room[gameKey];
  const turnPlayer = room.players[g.turnIdx];
  const nextPlayer = room.players[nextTurnIdx(room.players, g)];
  useEndBeep(g.timeLeft);
  useLastTicks(g.timeLeft, g.phase === "playing" && gameKey !== "whoami");
  const teams = gameKey === "alias" && g.mode === "teams";

  return (
    <div className="relative z-10 mx-auto flex h-[100dvh] max-w-md flex-col overflow-hidden px-5 pb-4 pt-4 md:max-w-xl landscape:max-w-5xl">
      <TopBar game={gameKey} title={`${title} (מסך מנחה)`} onBack={onBack} right={g.phase === "playing" && gameKey !== "whoami" ? `⏱ ${g.timeLeft}` : ""} helpTitle={helpTitle} helpSteps={helpSteps} />
      {teams && g.phase !== "teams" && <TeamScores tv room={room} />}
      {teams && g.phase === "teams" && <TeamSetup tv room={room} dispatch={dispatch} />}

      {g.phase === "ready" && (
        <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center [@media(max-height:600px)]:gap-2">
          <div className={teams ? "[@media(max-height:600px)]:hidden" : ""}><Avatar index={g.turnIdx} name={turnPlayer.name} player={turnPlayer} /></div>
          <div>
            {teams ? <WhoPlays tv room={room} /> : <div className="text-xl font-black" style={{ color: COLORS.text }}>התור של {turnPlayer.name}!</div>}
            <p className="mt-2 text-sm [@media(max-height:600px)]:mt-0" style={{ color: COLORS.muted }}>{readyCopy(turnPlayer.name)}</p>
          </div>
          <Btn variant="primary" onClick={() => dispatch({ type: "START_TURN", game: gameKey })}><Timer size={18} /> {g.carry ? `ממשיכים את התור (נשארו ${g.carry} שניות)` : "התחילו תור"}</Btn>
          <SkipTurn room={room} dispatch={dispatch} gameKey={gameKey} />
        </div>
      )}

      {g.phase === "playing" && (
        <div className="flex min-h-0 flex-1 items-center gap-6">
        <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-3 text-center">
          {room.paused ? (
            <div className="flex w-full flex-col items-center gap-3 rounded-2xl border-2 p-5" style={{ borderColor: COLORS.amber, background: `${COLORS.amber}1a` }}>
              <div className="text-lg font-black" style={{ color: COLORS.amber }}>⏸ המשחק מושהה</div>
              <p className="text-xs" style={{ color: COLORS.muted }}>{gameKey === "whoami" ? "בכל הטלפונים מופיע שהמשחק מושהה." : "בכל הטלפונים מופיע שהמשחק מושהה והשעון עומד."}</p>
              <Btn variant="gold" onClick={() => dispatch({ type: "SET_PAUSED", value: false })}><Play size={18} /> המשך</Btn>
            </div>
          ) : (
            <SkipTurn room={room} dispatch={dispatch} gameKey={gameKey} before={<Btn variant="subtle" className="!py-2.5" onClick={() => dispatch({ type: "SET_PAUSED", value: true })}><Pause size={18} /> השהיה</Btn>} />
          )}
          {gameKey !== "whoami" && (
            <div className="flex w-full items-center justify-center gap-6 text-sm font-bold">
              <span style={{ color: COLORS.emerald }}>נכונות: {g.correct}</span>
              <span style={{ color: COLORS.coral }}>דילוגים: {g.skips}</span>
            </div>
          )}
          {gameKey === "whoami" ? (
            /* big cream card, like the design sketch. The character itself stays hidden on this screen. */
            <div className="flex w-full flex-col items-center gap-3 rounded-[28px] px-6 py-6" style={{ background: creamCard(), border: `1px solid ${COLORS.border}`, boxShadow: "0 6px 0 rgba(0,0,0,0.15)" }}>
              <div className="flex shrink-0 items-center justify-center rounded-full" style={{ width: "min(24vw, 18vh)", height: "min(24vw, 18vh)", background: gameColor("whoami"), color: COLORS.ink, fontSize: "min(14vw, 11vh)", fontFamily: DISPLAY, fontWeight: 600 }}>?</div>
              <div style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: "clamp(26px, 5.5vh, 60px)", lineHeight: 1.1, color: "#1F1613" }}>התור של {turnPlayer.name}</div>
              <div className="text-base font-bold" style={{ color: "#5A4A40" }}>{playingCopy(turnPlayer.name)} הדמות גלויה רק בטלפונים של שאר השחקנים.</div>
            </div>
          ) : (
            <div style={{ background: `${color}22`, borderColor: color }} className="w-full rounded-2xl border-2 border-dashed p-4">
              {teams ? <WhoPlays tv room={room} /> : <div className="text-lg font-black" style={{ color: COLORS.text }}>{playingCopy(turnPlayer.name)}</div>}
            </div>
          )}
          {gameKey === "whoami" && !room.paused && (
            <>
              <div className="grid w-full grid-cols-2 gap-3">
                <Btn variant="danger" onClick={() => dispatch({ type: "RESULT", game: "whoami", result: "skip", cursor: g.cursor })}><SkipForward size={18} /> לא הפעם</Btn>
                <Btn variant="primary" onClick={() => dispatch({ type: "RESULT", game: "whoami", result: "correct", cursor: g.cursor })}><ThumbsUp size={18} /> ניחוש נכון!</Btn>
              </div>
              <Btn variant="ghost" onClick={() => dispatch({ type: "WHO_SWAP", cursor: g.cursor })}><RefreshCw size={16} /> אף אחד לא מכיר את הדמות? החליפו דמות</Btn>
            </>
          )}
          <p className="text-xs" style={{ color: COLORS.muted }}>{stampLabel}</p>
        </div>
        {gameKey === "whoami" && <ScoreSide players={room.players} turnId={turnPlayer.id} />}
        </div>
      )}

      {g.phase === "turnEnd" && (
        <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
          <Trophy size={44} color={COLORS.amber} />
          <div className="text-xl font-black" style={{ color: COLORS.text }}>
            {gameKey === "whoami"
              ? (g.last?.ok ? `ניחוש נכון, ${turnPlayer.name}! נקודה אחת` : `לא הפעם, ${turnPlayer.name}`)
              : gameKey === "alias" && g.mode === "solo"
                ? `${turnPlayer.name}: ${g.correct} מילים נוחשו נכון`
                : `${turnPlayer.name}: ${g.correct} נקודות${teams ? ` ל${TEAM_NAMES[activeTeam(room.players, g)]}` : " בתור הזה"}!`}
          </div>
          {gameKey === "whoami" && g.last && (
            <div className="flex flex-col items-center gap-3 rounded-[28px] px-8 py-5" style={{ background: creamCard(), border: `1px solid ${COLORS.border}`, boxShadow: "0 6px 0 rgba(0,0,0,0.15)" }}>
              <div className="text-sm font-bold" style={{ color: "#5A4A40" }}>הדמות הייתה</div>
              <CharacterPhoto name={g.last.word} skip={(room.event?.words || []).includes(g.last.word)} size="min(36vw, 26vh)" />
              <div style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: "clamp(30px, 6.5vh, 76px)", lineHeight: 1.1, color: "#1F1613" }}>{g.last.word}</div>
            </div>
          )}
          {gameKey === "alias" && g.mode === "solo" && (
            <div className="flex flex-wrap justify-center gap-2 text-sm font-bold" style={{ color: COLORS.amber }}>
              {room.players.filter((p) => g.guessed?.[p.id]).map((p) => <span key={p.id}>{p.name} +{g.guessed[p.id]}</span>)}
            </div>
          )}
          {gameKey !== "whoami" && (
            <div className="flex gap-6">
              <div><div className="text-2xl font-black" style={{ color: COLORS.emerald }}>{g.correct}</div><div className="text-xs" style={{ color: COLORS.muted }}>נכונות</div></div>
              <div><div className="text-2xl font-black" style={{ color: COLORS.coral }}>{g.skips}</div><div className="text-xs" style={{ color: COLORS.muted }}>דילוגים</div></div>
            </div>
          )}
          <Btn variant="primary" onClick={() => dispatch({ type: "NEXT_TURN", game: gameKey })}><ArrowLeft size={18} /> תור הבא: {teams ? `${TEAM_NAMES[g.team[nextPlayer.id]]}, ` : ""}{nextPlayer.name}</Btn>
          <button onClick={onBack} className="text-xs font-bold" style={{ color: COLORS.muted }}>סיום המשחק וחזרה למרכז</button>
        </div>
      )}
    </div>
  );
}

export function HostWhoAmI({ room, dispatch, onBack }) {
  return (
    <HostTurnGame
      room={room}
      dispatch={dispatch}
      gameKey="whoami"
      title="מי אני?"
      color={gameColor("whoami")}
      stampLabel="הכרטיס גלוי עכשיו רק בטלפונים של שאר השחקנים"
      onBack={onBack}
      helpTitle="איך משחקים ב'מי אני?' (מסך מנחה)"
      helpSteps={[
        "בכל תור מנחש שחקן אחד, ועכשיו זה מי שמופיע למעלה.",
        "כשהתור מתחיל, הדמות הסודית מופיעה רק בטלפונים של שאר השחקנים, לא כאן ולא אצל מי שמנחש.",
        "שאר השחקנים מתארים במילים, ומי שמנחש עונה בקול. אין שעון, ויש דמות אחת בלבד בכל תור.",
        "המנחה לוחץ כאן במסך על 'ניחוש נכון!' (נקודה) או 'לא הפעם', והתור עובר לשחקן הבא. הכפתורים נמצאים רק במסך המנחה, לא בטלפונים.",
      ]}
      readyCopy={(name) => `במסך של ${name} לא יופיע כלום. שאר השחקנים יראו את הדמות בטלפונים שלהם ויתארו אותה.`}
      playingCopy={(name) => `ממתינים ש${name} ינחש/תנחש...`}
    />
  );
}

export function HostAlias({ room, dispatch, onBack }) {
  return (
    <HostTurnGame
      room={room}
      dispatch={dispatch}
      gameKey="alias"
      title="רמזים"
      color={gameColor("alias")}
      stampLabel="המילה מוצגת רק בטלפון של מי שמסביר עכשיו"
      onBack={onBack}
      helpTitle="איך משחקים ב'רמזים' (מסך מנחה)"
      helpSteps={[
        "לפני שמתחילים מחלקים את המשתתפים לשתי קבוצות: לחיצה על שם מעבירה אותו לקבוצה השנייה.",
        "הקבוצות משחקות לסירוגין. בכל תור מסביר שחקן אחד מהקבוצה, וכולם בקבוצה מסבירים לפני שמישהו מסביר שוב.",
        "המילה מופיעה רק בטלפון של מי שמסביר. שאר השחקנים רואים כאן ובטלפונים שלהם רק את הזמן והניקוד.",
        "כל מילה שהקבוצה ניחשה היא נקודה לקבוצה. רק כשיש 2 או 3 שחקנים אין קבוצות: מי שמסביר לוחץ בטלפון על שם מי שניחש, ושניהם מקבלים נקודה.",
        "אם לא מצליחים, מי שמסביר לוחץ 'דלג'.",
      ]}
      readyCopy={(name) => room.alias.mode === "teams"
        ? `המילה תופיע רק בטלפון של ${name}, וצריך להסביר אותה בעל פה בלי להגיד אותה. חברי הקבוצה מנחשים בקול, וכל מילה שנוחשה נכון שווה נקודה לקבוצה. יש ${room.alias.carry || 60} שניות.`
        : `המילה תופיע רק בטלפון של ${name}, וצריך להסביר אותה בעל פה בלי להגיד אותה. שאר השחקנים מנחשים בקול, ובטלפון מסמנים מי ניחש. מי שניחש נכון מקבל נקודה, וגם מי שהסביר מקבל נקודה על כל מילה. יש 60 שניות.`}
      playingCopy={(name) => `התור של ${name} להסביר, ושאר השחקנים מנחשים בקול`}
    />
  );
}

export function HostLexicon({ room, dispatch, onBack }) {
  const L = room.lexicon;
  if (L.phase === "level") {
    return (
      <div className="relative z-10 mx-auto flex h-[100dvh] max-w-md flex-col items-center justify-center gap-5 px-5 text-center md:max-w-xl">
        <div className="text-2xl font-black" style={{ color: COLORS.text }}>לקסיקון</div>
        <p className="text-sm" style={{ color: COLORS.muted }}>בחרו רמת קושי</p>
        <Btn full variant="primary" onClick={() => dispatch({ type: "LEX_LEVEL", level: "easy" })}>קל: כל המילים, כולל הקלות</Btn>
        <Btn full variant="gold" onClick={() => dispatch({ type: "LEX_LEVEL", level: "hard" })}>קשה: רק המילים הקשות</Btn>
        <Btn variant="ghost" onClick={onBack}>חזרה למרכז המשחקים</Btn>
      </div>
    );
  }
  return <HostLexiconPlay room={room} dispatch={dispatch} onBack={onBack} />;
}

/* Host screens: one main action, big and alone; the other actions smaller, in one row under it, with a short divider,
   so it is always clear what to press now. Status (who answered) sits above, never between the buttons. */
const PRIMARY = "!px-8 !py-4 !text-lg [@media(max-height:600px)]:!py-2.5";
function HostActions({ primary, secondary, note }) {
  return (
    <div className="flex w-full flex-col items-center gap-2">
      {primary}
      {note && <p className="text-xs" style={{ color: COLORS.muted }}>{note}</p>}
      {secondary && (
        <div className="flex flex-wrap items-center justify-center gap-2 border-t pt-2" style={{ borderColor: COLORS.border }}>
          <span className="text-xs font-bold" style={{ color: COLORS.muted }}>עוד אפשרויות:</span>
          {secondary}
        </div>
      )}
    </div>
  );
}

function HostLexiconPlay({ room, dispatch, onBack }) {
  const L = room.lexicon;
  const entry = LEXICON[L.wordIdx] || { w: "", d: "" };
  const nameOf = (id) => room.players.find((p) => p.id === id)?.name || "?";
  const submitted = room.players.filter((p) => L.defs[p.id]);
  const voted = room.players.filter((p) => L.votes[p.id]);
  useBeepWhen(room.players.length > 0 && voted.length === room.players.length);
  const allSent = room.players.length > 0 && submitted.length === room.players.length;
  useBeepWhen(L.phase === "write" && allSent);
  const compact = L.phase === "vote" || L.phase === "result";
  const cardText = { fontSize: "clamp(0.7rem, min(3.6vw, 2.2vh), 1.05rem)", lineHeight: 1.25 };

  return (
    <div className="relative z-10 mx-auto flex h-[100dvh] max-w-md flex-col overflow-hidden px-5 pb-3 pt-3 md:max-w-xl landscape:max-w-5xl">
      <TopBar
        game="lexicon"
        title="לקסיקון (מסך מנחה)"
        onBack={onBack}
        right=""
        helpTitle="איך משחקים ב'לקסיקון'"
        helpSteps={[
          "מוצגת מילה לועזית. מי שמכיר אותה לוחץ בטלפון על \"מוכרת לי\" והמילה מוחלפת. כשכולם לוחצים \"לא מוכרת לי\", כל שחקן ממציא הגדרה בעברית, בדויה אבל משכנעת.",
          "כשכולם שלחו, מוצגות כל ההגדרות בערבוב, יחד עם ההגדרה האמיתית. כולם מצביעים בטלפון על ההגדרה שנראית להם אמיתית.",
          "מי שמצא את ההגדרה האמיתית מקבל נקודה. מי שההגדרה הבדויה שלו קיבלה קולות מקבל נקודה נוספת על כל קול.",
        ]}
      />

      <div className={`flex min-h-0 flex-1 flex-col items-center text-center ${compact ? "justify-start gap-1.5" : "justify-center gap-3 [@media(max-height:600px)]:gap-1.5"}`}>
        {!compact && <div className="text-xs font-bold" style={{ color: COLORS.sky }}>המילה הלועזית</div>}
        <div className="font-black" style={{ color: COLORS.text, fontFamily: "Fredoka, Rubik, sans-serif", fontSize: compact ? "clamp(1.4rem, min(7vw, 5vh), 2.4rem)" : "clamp(2rem, min(10vw, 12vh), 5rem)" }}>{entry.w}</div>

        {L.notice && L.phase === "check" && (
          <div className="rounded-xl border px-3 py-1.5 text-sm font-bold" style={{ borderColor: COLORS.amber, color: COLORS.amber }}>
            {L.notice.swapped ? `המילה הקודמת (${L.notice.word}) הוחלפה על ידי ${L.notice.by}` : `המילה הקודמת (${L.notice.word}) הייתה מוכרת ל${L.notice.by}, ולכן הוחלפה`}
          </div>
        )}
        {L.phase === "check" && (
          <>
            <p className="text-sm" style={{ color: COLORS.muted }}>מי שהמילה מוכרת לו לוחץ בטלפון על "מוכרת לי", ואז מחליפים מילה. כשכולם לוחצים "לא מוכרת לי", מתחילים.</p>
            <div className="w-full max-w-xl"><WaitRoster players={room.players} isDone={(id) => !!L.seen?.[id]} /></div>
            <HostActions
              primary={<Btn variant="primary" className={PRIMARY} onClick={() => dispatch({ type: "LEX_START_WRITE" })}><ArrowLeft size={20} /> מתחילים בלי לחכות לכולם</Btn>}
              secondary={<>
                <Btn variant="ghost" onClick={() => dispatch({ type: "LEX_SKIP" })}>🔄 החלפת מילה</Btn>
                {L.prev && <Btn variant="ghost" onClick={() => dispatch({ type: "LEX_BACK_WORD" })}>↩ חזרה למילה הקודמת ({LEXICON[L.prev.wordIdx].w})</Btn>}
              </>}
            />
          </>
        )}
        {L.phase === "write" && (
          <>
            <p className="text-sm" style={{ color: COLORS.muted }}>כל אחד כותב בטלפון הגדרה בדויה שנשמעת אמיתית. אפשר לתקן הגדרה שנשלחה עד שחושפים.</p>
            <div className="w-full max-w-xl"><WaitRoster players={room.players} isDone={(id) => !!L.defs[id]} /></div>
            <HostActions
              primary={<Btn variant="primary" className={PRIMARY} disabled={submitted.length < 1} onClick={() => dispatch({ type: "LEX_TO_VOTE" })}><Eye size={20} /> {allSent ? "כולם שלחו ✓ חושפים את ההגדרות" : "לא מחכים לכולם? חושפים את ההגדרות"}</Btn>}
              note={submitted.length < 1 ? "החשיפה נפתחת אחרי שלפחות שחקן אחד שלח הגדרה. אפשר גם להחליף מילה." : null}
              secondary={<Btn variant="ghost" onClick={() => dispatch({ type: "LEX_SKIP" })}>🔄 החלפת מילה</Btn>}
            />
          </>
        )}

        {L.phase === "vote" && (
          <>
            <p className="text-xs" style={{ color: COLORS.muted }}>המנחה מקריא את ההגדרות בקול, ומצביעים בטלפון על המספר ({voted.length} מתוך {room.players.length})</p>
            <div className="flex flex-wrap justify-center gap-1">
              {room.players.map((p, i) => (
                <div key={p.id} className="flex items-center gap-1 rounded-lg border px-1.5 py-0.5 text-[11px] font-bold" style={{ borderColor: L.votes[p.id] ? COLORS.emerald : COLORS.border, color: L.votes[p.id] ? COLORS.emerald : COLORS.muted }}>
                  {p.name} {L.votes[p.id] ? "✓" : ""}
                </div>
              ))}
            </div>
            <div className="grid min-h-0 w-full flex-1 gap-1.5 [grid-auto-rows:minmax(0,1fr)] landscape:grid-flow-col landscape:[grid-template-rows:repeat(var(--rows),minmax(0,1fr))]" style={{ "--rows": Math.ceil(L.options.length / 2) }}>
              {L.options.map((o, i) => (
                <div key={o.id} className="flex min-h-0 items-center gap-2 overflow-hidden rounded-xl border px-2 py-1 text-right font-bold" style={{ borderColor: COLORS.border, background: COLORS.surface, color: COLORS.text }}>
                  <span className="flex h-[1.8em] w-[1.8em] shrink-0 items-center justify-center rounded-full text-sm font-black" style={{ background: `${COLORS.sky}33`, color: COLORS.sky }}>{i + 1}</span>
                  <span className="flex-1" style={cardText}>{o.text}</span>
                </div>
              ))}
            </div>
            <HostActions
              primary={<Btn variant="primary" className={PRIMARY} onClick={() => dispatch({ type: "LEX_REVEAL" })}><Eye size={20} /> חשפו את התשובה</Btn>}
              secondary={<>
                <Btn variant="ghost" onClick={() => dispatch({ type: "LEX_BACK_WRITE" })}>↩ חזרה לכתיבת ההגדרות</Btn>
                <Btn variant="ghost" onClick={() => dispatch({ type: "LEX_SKIP" })}>🔄 החלפת מילה</Btn>
              </>}
            />
          </>
        )}

        {L.phase === "result" && (
          <>
            <div className="grid min-h-0 w-full flex-1 gap-1.5 [grid-auto-rows:minmax(0,1fr)] landscape:grid-flow-col landscape:[grid-template-rows:repeat(var(--rows),minmax(0,1fr))]" style={{ "--rows": Math.ceil(L.options.length / 2) }}>
              {L.options.map((o) => {
                const who = room.players.filter((p) => L.votes[p.id] === o.id).map((p) => p.name);
                const real = o.owner === null;
                return (
                  <div key={o.id} className="flex min-h-0 flex-col justify-center overflow-hidden rounded-xl border px-2 py-1 text-right" style={{ ...cardText, borderColor: real ? COLORS.emerald : COLORS.border, background: real ? `${COLORS.emerald}1a` : COLORS.surface }}>
                    <div className="font-bold" style={{ color: COLORS.text }}>{o.text}</div>
                    <div className="mt-0.5 text-[0.85em]" style={{ color: real ? COLORS.emerald : COLORS.muted }}>
                      {real ? `✓ ההגדרה האמיתית${entry.s === "w" ? " · מוויקימילון (CC BY-SA 4.0)" : ""}` : `הומצאה על ידי ${nameOf(o.owner)}`}{who.length ? ` · הצביעו: ${who.join(", ")}` : ""}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap justify-center gap-2 text-sm font-black" style={{ color: COLORS.amber }}>
              {room.players.filter((p) => L.gains[p.id]).map((p) => <span key={p.id} className="salon-pop rounded-full border px-2.5 py-0.5" style={{ borderColor: COLORS.amber }}>{p.name} +<CountUp value={L.gains[p.id]} /></span>)}
            </div>
            <HostActions primary={<Btn variant="primary" className={PRIMARY} onClick={() => dispatch({ type: "LEX_NEXT" })}><RefreshCw size={20} /> סיבוב נוסף</Btn>} />
          </>
        )}
      </div>
    </div>
  );
}

export function HostShrink({ room, dispatch, onBack }) {
  const s = room.shrink;
  const psych = room.players.find((p) => p.id === s.psychId);
  const others = room.players.filter((p) => p.id !== s.psychId);
  useBeepWhen(!!s.found);

  return (
    <div className="relative z-10 mx-auto flex h-[100dvh] max-w-md flex-col overflow-hidden px-5 pb-4 pt-4 md:max-w-xl landscape:max-w-5xl">
      <TopBar
        game="shrink"
        title="הפסיכולוג (מסך מנחה)"
        onBack={onBack}
        right=""
        helpTitle="איך משחקים ב'הפסיכולוג' (מסך מנחה)"
        helpSteps={[
          "בחרו מתוך רשימת השחקנים מי בתור לאבחן הערב.",
          "לחיצה על 'הקצו כללים' שולחת לכל שאר השחקנים את אותו כלל סודי, ישירות לטלפון שלהם.",
          "הפסיכולוג מקבל בטלפון הודעה שצריך לגלות את הכלל בשאלות לשחקנים, עם כפתורי רמז וגילוי.",
          "כשהפסיכולוג חושב שגילה, הוא לוחץ 'גיליתי!' ואומר את הניחוש. הקבוצה מאשרת בטלפונים אם צדק.",
          "ניקוד: גילוי שווה 3 נקודות. כל רמז מוריד נקודה, ויותר מ-10 שאלות מוריד נקודה. גילוי שווה תמיד לפחות נקודה.",
        ]}
      />

      {s.phase === "select" && (
        <div className="flex min-h-0 flex-1 flex-col gap-3">
          <div className="shrink-0 text-center">
            <Stethoscope size={40} color={COLORS.emerald} className="mx-auto [@media(max-height:600px)]:hidden" />
            <div className="mt-3 text-xl font-black" style={{ color: COLORS.text }}>מי בתור לאבחן הערב?</div>
            <p className="mt-1 text-sm" style={{ color: COLORS.muted }}>הבחירה תישלח ישירות לטלפון של כל אחד — לא צריך להעביר שום דבר.</p>
          </div>
          <div className={`grid min-h-0 flex-1 grid-cols-1 content-start gap-2 overflow-y-auto ${room.players.length > 6 ? "landscape:grid-cols-4" : "landscape:grid-cols-2"}`}>
            {room.players.map((p, i) => (
              <button
                key={p.id}
                onClick={() => dispatch({ type: "SHRINK_SELECT", id: p.id })}
                className="flex w-full items-center gap-3 rounded-2xl border p-3.5 text-right"
                style={{ borderColor: s.psychId === p.id ? COLORS.emerald : COLORS.border, background: s.psychId === p.id ? `${COLORS.emerald}1a` : COLORS.surface }}
              >
                <Avatar index={i} name={p.name} player={p} />
                <span className="flex-1 font-bold" style={{ color: COLORS.text }}>{p.name}</span>
                {s.psychId === p.id && <Check size={18} color={COLORS.emerald} />}
              </button>
            ))}
          </div>
          <Btn variant="primary" className="shrink-0" disabled={!s.psychId} onClick={() => dispatch({ type: "SHRINK_ASSIGN" })}>
            <DoorOpen size={18} /> הקצו כללים סודיים והתחילו
          </Btn>
        </div>
      )}

      {s.phase === "diagnose" && (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 overflow-y-auto text-center">
          <Eye size={40} color={gameColor("shrink")} />
          <div className="text-xl font-black" style={{ color: COLORS.text }}>תור האבחון של {psych?.name}</div>
          {!s.found && <p className="text-sm" style={{ color: COLORS.muted }}>שאר השחקנים ({others.map((p) => p.name).join(", ")}) קיבלו את אותו כלל סודי, ועכשיו צריך לגלות אותו בשאלות.</p>}
          <div className="flex items-center gap-4 text-sm font-bold" style={{ color: COLORS.muted }}>
            <span>רמזים: <bdi dir="ltr">{s.clues || 0}/{SHRINK_MAX_CLUES}</bdi></span>
            <span className="flex items-center gap-1.5">שאלות: <bdi dir="ltr">{s.questions || 0}</bdi>
              {!s.found && <button onClick={() => dispatch({ type: "SHRINK_Q" })} aria-label="עוד שאלה" className="rounded-full border px-2.5 py-0.5 text-sm font-black" style={{ borderColor: COLORS.border, color: COLORS.text }}>+1</button>}
            </span>
            {s.found && <Check size={16} color={COLORS.emerald} />}
          </div>
          {shrinkHints(s.rule).slice(0, s.clues || 0).map((h, i) => (
            <div key={i} className="rounded-xl border px-4 py-1.5 text-sm font-bold" style={{ borderColor: gameColor("shrink"), color: COLORS.text }}>רמז {i + 1}: {h}</div>
          ))}
          {!s.found && s.guess && (
            <div className="w-full max-w-md rounded-2xl border-2 p-3" style={{ borderColor: gameColor("shrink"), background: `${gameColor("shrink")}1a` }}>
              <div className="font-black" style={{ color: COLORS.text }}>{psych?.name} מנחש/ת{s.guess.text ? `: "${s.guess.text}"` : " (בקול)"}</div>
              <div className="mb-2 text-sm" style={{ color: COLORS.muted }}>הקבוצה מאשרת בטלפונים, או כאן:</div>
              <div className="flex justify-center gap-2">
                <Btn variant="danger" onClick={() => dispatch({ type: "SHRINK_JUDGE", ok: false })}>✗ לא צדק</Btn>
                <Btn variant="primary" onClick={() => dispatch({ type: "SHRINK_JUDGE", ok: true })}>✓ צדק</Btn>
              </div>
            </div>
          )}
          {!s.found && !s.guess && (
            <>
              <p className="max-w-md text-xs" style={{ color: COLORS.muted }}>{SHRINK_SCORE_TEXT}</p>
              <HostActions
                primary={<Btn variant="primary" className={PRIMARY} onClick={() => dispatch({ type: "SHRINK_DIAGNOSE" })}><Check size={20} /> הכלל התגלה</Btn>}
                secondary={<>
                  <Btn variant="ghost" onClick={() => dispatch({ type: "SHRINK_REROLL" })}><RefreshCw size={16} /> לא בא לנו על הכלל הזה, החליפו כלל</Btn>
                  <Btn variant="ghost" onClick={() => dispatch({ type: "SHRINK_SKIP", from: s.psychId })}><SkipForward size={16} /> {psych?.name} לא כאן? פסיכולוג אחר, עם כלל חדש</Btn>
                </>}
              />
            </>
          )}
          {s.found && s.rule && (
            <>
              <div className="rounded-2xl border-2 px-6 py-4" style={{ borderColor: COLORS.emerald, background: `${COLORS.emerald}22` }}>
                <div className="text-sm font-bold" style={{ color: COLORS.emerald }}>🎉 כל הכבוד, {psych?.name}! הכלל היה</div>
                <div className="text-2xl font-black" style={{ color: COLORS.text }}>{s.rule}</div>
                <div className="salon-pop mt-1 text-sm font-black" style={{ color: COLORS.amber }}>+<CountUp value={shrinkPoints(s)} /> נקודות</div>
              </div>
              <HostActions primary={<Btn variant="primary" className={PRIMARY} onClick={() => dispatch({ type: "SHRINK_AGAIN" })}><RefreshCw size={20} /> סיבוב נוסף</Btn>} />
            </>
          )}
        </div>
      )}

      {s.phase === "result" && (
        <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
          <Trophy size={48} color={COLORS.amber} />
          <div className="text-xl font-black" style={{ color: COLORS.text }}>{psych?.name}: {s.totalScore} נקודות</div>
          <p className="text-sm" style={{ color: COLORS.muted }}>הכלל היה: {s.rule}</p>
          <Btn variant="primary" onClick={() => dispatch({ type: "SHRINK_NEXT" })}><RefreshCw size={18} /> סבב הבא</Btn>
          <button onClick={onBack} className="text-xs font-bold" style={{ color: COLORS.muted }}>חזרה למרכז המשחקים</button>
        </div>
      )}
    </div>
  );
}

export function BoardButton() {
  const [open, setOpen] = useState(false);
  const [tick, setTick] = useState(0);
  const board = loadBoard();
  const rows = Object.entries(board).map(([name, r]) => ({ name, ...r })).sort((a, b) => b.points - a.points);
  return (
    <>
      <Btn full variant="ghost" onClick={() => setOpen(true)}>📊 כל הערבים</Btn>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 backdrop-blur-sm md:items-center" onClick={() => setOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="flex max-h-[85dvh] w-full max-w-md flex-col gap-2 overflow-y-auto rounded-t-3xl border p-5 md:rounded-3xl" style={{ background: COLORS.surface, borderColor: COLORS.border }} data-tick={tick}>
            <div className="font-black" style={{ color: COLORS.text }}>טבלת כל הערבים (נשמרת במכשיר הזה)</div>
            {rows.length === 0 && <p className="text-sm" style={{ color: COLORS.muted }}>עוד אין ערבים שמורים. הניקוד נשמר כשמגיעים ללוח התוצאות.</p>}
            {rows.map((r, i) => (
              <div key={r.name} className="flex items-center gap-3 rounded-2xl border px-3 py-2" style={{ borderColor: COLORS.border, background: COLORS.surfaceAlt }}>
                <span className="w-5 text-center text-sm font-black" style={{ color: COLORS.muted }}>{i + 1}</span>
                <span className="flex-1 truncate font-bold" style={{ color: COLORS.text }}>{r.name}</span>
                <span className="text-[11px]" style={{ color: COLORS.muted }}>{r.nights} ערבים</span>
                <span className="text-lg font-black" style={{ color: COLORS.amber }}>{r.points}</span>
              </div>
            ))}
            {rows.length > 0 && <button onClick={() => { if (window.confirm("למחוק את כל הטבלה?")) { clearBoard(); setTick(tick + 1); setOpen(false); } }} className="pt-1 text-center text-xs font-bold" style={{ color: COLORS.coral }}>איפוס הטבלה</button>}
          </div>
        </div>
      )}
    </>
  );
}

export function HostPodium({ room, dispatch, onExit }) {
  return (
    <>
    <div className="absolute left-5 top-4 z-20"><FullscreenButton /></div>
    <Podium
      tv
      players={room.players}
      actions={
        <div className="space-y-2.5">
          <Btn full variant="primary" onClick={() => dispatch({ type: "BACK_TO_HUB" })}><ArrowLeft size={18} /> חזרה למשחקים</Btn>
          <div className="grid grid-cols-2 gap-2">
            <Btn full variant="gold" onClick={() => shareScores(room.players)}>📤 שיתוף תמונה</Btn>
            <BoardButton />
          </div>
          <Btn full variant="ghost" onClick={onExit}><LogOut size={18} /> סגירת החדר</Btn>
        </div>
      }
    />
    </>
  );
}

const SETUP = {
  tv: {
    title: "מציגים בדפדפן של הטלוויזיה",
    steps: [
      "ודאו שהאתר פתוח בדפדפן של הטלוויזיה החכמה, בגודל מלא.",
      "בהמשך יופיע על המסך ברקוד (QR) וקוד חדר. כל מי שרוצה לשחק סורק אותו מהטלפון שלו.",
      "בטלוויזיה אפשר ללחוץ על הכפתורים עם השלט, כמו עכבר. נוח יותר: מצטרפים מהטלפון ולוחצים שם על \"שלט מנחה\".",
    ],
  },
  mirror: {
    title: "משקפים את המסך לטלוויזיה",
    steps: [
      "פתחו את האתר במחשב או בטלפון, ושקפו אותו לטלוויזיה בדרך שיש לכם: \u200FChromecast\u200F, \u200FAirPlay\u200F, \u200FMiracast\u200F או כבל \u200FHDMI\u200F.",
      "ודאו שהמסך נראה בטלוויזיה. הכי יפה כשהטלפון מוטה לרוחב.",
      "בהמשך יופיע ברקוד (QR) וקוד חדר. כל מי שרוצה לשחק סורק אותו מהטלפון שלו.",
      "את כפתורי המנחה לוחצים במכשיר שמשקף.",
    ],
  },
};

// A short step before the code appears: the host decides how the main screen is shown.
function HostSetup({ kind, onContinue, onBack }) {
  const info = SETUP[kind] || SETUP.tv;
  return (
    <div className="relative z-10 mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center gap-5 px-6 py-6 landscape:max-w-2xl">
      <div className="flex justify-center"><Logo /></div>
      <div className="text-center text-xl font-black" style={{ color: COLORS.text }}>{info.title}</div>
      <ol className="list-decimal space-y-2 pr-5 text-sm leading-relaxed" style={{ color: COLORS.muted }}>
        {info.steps.map((t) => <li key={t}>{t}</li>)}
      </ol>
      <Btn full variant="primary" onClick={onContinue}><Sparkles size={18} /> הכול מוכן, הציגו את הקוד</Btn>
      <button onClick={onBack} className="text-center text-xs font-bold" style={{ color: COLORS.muted }}>חזרה</button>
    </div>
  );
}

export default function HostApp({ onExit: exitRoom, kind = "tv", resume = null }) {
  const [setupDone, setSetupDone] = useState(!!resume || kind === "tv"); // a phone taking over, and the TV browser (its tips are in the lobby), skip the setup steps
  const [roomCode] = useState(() => resume?.roomCode || generateRoomCode());
  const [room, rawDispatch] = useReducer(roomReducer, null, () => (resume?.room ? { ...resume.room, paused: false } : createInitialRoom()));
  const channelRef = useRef(null);
  const roomRef = useRef(room);
  roomRef.current = room;
  const [, bump] = useState(0);
  // The lexicon loads in the background; a game that needs it waits until it is here.
  const localDispatch = (action) => {
    if (action.type === "START_GAME") trackStart(action.game, "room", roomRef.current.players.length);
    if (action.type === "START_GAME" && action.game === "lexicon" && !LEXICON.length) loadLexicon().then(() => rawDispatch(action)).catch(() => {});
    else rawDispatch(action);
  };
  useEffect(() => { loadLexicon().then(() => bump((n) => n + 1)).catch(() => {}); }, []);

  // `here` tells the phones that this host listens on the separate "I am still here" channel.
  const wireRef = useRef({ key: "", decks: new Set(), asked: null });
  const sendState = () => channelRef.current?.send({ type: "STATE", room: packRoom(roomRef.current), here: 1 });
  const sendDecks = (onlyNew) => {
    const decks = Object.fromEntries(Object.entries(decksOf(roomRef.current)).filter(([id]) => !onlyNew || !wireRef.current.decks.has(id)));
    Object.keys(decks).forEach((id) => wireRef.current.decks.add(id));
    if (Object.keys(decks).length) channelRef.current?.send({ type: "DECKS", decks });
  };

  useEffect(() => {
    const ch = createRoomChannel(normalizeRoomCode(roomCode));
    channelRef.current = ch;
    const unHere = listenHere(normalizeRoomCode(roomCode), (id) => { seenRef.current[id] = Date.now(); });
    const unsub = ch.subscribe((msg) => {
      if (msg.type !== "ACTION") return;
      if (msg.action.id && ["PING", "JOIN", "SYNC"].includes(msg.action.type)) seenRef.current[msg.action.id] = Date.now(); // the phone says it is connected
      if (msg.action.type === "PING") return;
      if (msg.action.type === "DECKS") { // a phone is missing a deck: one answer for everyone who asks at the same time
        if (!wireRef.current.asked) wireRef.current.asked = setTimeout(() => { wireRef.current.asked = null; sendDecks(); }, 600);
        return;
      }
      if (msg.action.type === "SYNC") sendState(); // a phone came back and wants to catch up
      else localDispatch(msg.action);
      if (msg.action.type === "JOIN") {
        setTimeout(sendState, 300);
      }
    });
    return () => { clearTimeout(wireRef.current.asked); wireRef.current.asked = null; unHere(); unsub(); ch.close(); };
  }, [roomCode]); // eslint-disable-line react-hooks/exhaustive-deps

  // Every change goes to the phones at once, except a second passing on the clock (they count by themselves).
  // It is sent again shortly after, once, for a phone that missed it.
  useEffect(() => {
    const key = stateKey(packRoom(room));
    if (key === wireRef.current.key) return;
    wireRef.current.key = key;
    sendState();
    sendDecks(true);
    clearTimeout(wireRef.current.again);
    wireRef.current.again = setTimeout(sendState, 2500);
  }, [room]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => clearTimeout(wireRef.current.again), []);

  // One notification per room, when the first game actually starts (the screen moves into a game).
  // The room remembers it was sent (it is saved with the room), so a refresh, a phone taking over,
  // late joiners and the next games of the evening send nothing more.
  const lastScreen = useRef(room.screen);
  useEffect(() => {
    const was = lastScreen.current;
    lastScreen.current = room.screen;
    const def = GAME_DEFS.find((g) => g.id === room.screen);
    if (!def || was === room.screen || GAME_DEFS.some((g) => g.id === was) || room.alerted) return;
    rawDispatch({ type: "MARK_ALERTED" });
    notifyGameStart({ game: def.title, names: room.players.map((p) => p.name), mode: "room" });
  }, [room.screen]); // eslint-disable-line react-hooks/exhaustive-deps

  // For the summary: which game is really being played, and who is in it.
  const began = gameBegan(room);
  useEffect(() => {
    rawDispatch({ type: "EVENING_NOTE", at: Date.now() });
  }, [room.screen, began, room.players.map((p) => p.name).join("|")]); // eslint-disable-line react-hooks/exhaustive-deps

  // One summary per room, when the evening ends: the room is closed, or the scoreboard of the end of the evening stays
  // on for two minutes (so going back for one more game does not send it too early), or the page is closed from there.
  const sentRef = useRef(false);
  const endRef = useRef(0);
  const sendSummary = () => {
    if (sentRef.current || !eveningPending(roomRef.current)) return;
    sentRef.current = true;
    notifyRoomEvening(roomRef.current.evening, endRef.current || Date.now());
    rawDispatch({ type: "EVENING_SENT" });
  };
  const onExit = () => { sendSummary(); exitRoom(); };
  useEffect(() => {
    if (room.screen !== "podium") return undefined;
    endRef.current = Date.now();
    const t = setTimeout(sendSummary, SUMMARY_WAIT);
    const leaving = () => {
      if (!eveningPending(roomRef.current)) return;
      sendSummary();
      saveHost(roomCode, markEveningSent(roomRef.current), kind); // the page is closing: remember right now that it was sent
    };
    window.addEventListener("pagehide", leaving);
    return () => { endRef.current = 0; clearTimeout(t); window.removeEventListener("pagehide", leaving); };
  }, [room.screen]); // eslint-disable-line react-hooks/exhaustive-deps

  // Which phones stopped answering (locked screen, closed tab, a duplicate left behind): the players panel marks them,
  // so the host can remove a seat nobody uses.
  const seenRef = useRef({});
  useEffect(() => {
    const born = Date.now();
    const t = setInterval(() => {
      const now = Date.now();
      const ids = roomRef.current.players.filter((p) => now - (seenRef.current[p.id] || born) > 45000).map((p) => p.id);
      rawDispatch({ type: "SET_OFFLINE", ids });
    }, 5000);
    return () => clearInterval(t);
  }, []);

  // Heartbeat: repeat the current state every few seconds, so a phone that missed an update catches up by itself.
  useEffect(() => {
    const t = setInterval(sendState, 8000);
    return () => clearInterval(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // The clock depends only on the game that is running, so what the players do (a word in Boggle, a correct guess)
  // does not restart the second that is being counted.
  const running = runningGame(room);
  useEffect(() => {
    if (!running) return undefined;
    const t = setInterval(() => localDispatch(running === "boggle" ? { type: "BOG_TICK" } : { type: "TICK", game: running }), 1000);
    return () => clearInterval(t);
  }, [running]); // eslint-disable-line react-hooks/exhaustive-deps

  // The cubes are shaken for a moment at the start of a round; then the letters are set and the clock starts.
  const mixing = room.screen === "boggle" && !!room.boggle?.mix;
  useEffect(() => {
    if (!mixing) return undefined;
    const t = setTimeout(() => localDispatch({ type: "BOG_SET" }), CUBES_MS);
    return () => clearTimeout(t);
  }, [mixing]); // eslint-disable-line react-hooks/exhaustive-deps

  // Closing the room goes back to the entry screen, which has no such button: leave full screen with it.
  useEffect(() => exitFullscreen, []);

  const backToHub = () => localDispatch({ type: "BACK_TO_HUB" });
  useScrollTop(`${setupDone}|${room.screen}`);

  // Keep the evening on this device, so a refresh or a closed tab brings it back from the same place.
  useEffect(() => {
    if (setupDone && room.players.length > 0) saveHost(roomCode, room, kind);
  }, [room, setupDone]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep the host screen (the TV or the computer) from going dark while the evening is on.
  useEffect(() => {
    let lock = null;
    let gone = false;
    const ask = async () => {
      try { if (!gone && !document.hidden && navigator.wakeLock) lock = await navigator.wakeLock.request("screen"); } catch (e) { /* not allowed right now */ }
    };
    ask();
    const again = () => { if (!document.hidden) ask(); };
    document.addEventListener("visibilitychange", again);
    return () => { gone = true; document.removeEventListener("visibilitychange", again); try { if (lock) lock.release(); } catch (e) { /* already released */ } };
  }, []);

  // The end of the evening: remember the points in the all-evenings scoreboard, and cheer.
  useEffect(() => {
    if (room.screen === "podium") { saveNight(roomCode, room.players); cheer(); }
  }, [room.screen]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!setupDone) return <HostSetup kind={kind} onContinue={() => setSetupDone(true)} onBack={onExit} />;

  const joinUrl = `${window.location.origin}${window.location.pathname}?join=${encodeURIComponent(roomCode)}`;
  const turnKey = room.screen === "whoami" || room.screen === "alias" ? room.screen : null;

  return (
    <HostBarContext.Provider value={true}>
      {/* The host screen is usually a TV, seen from across the room: all sizes follow the screen height. Some TV browsers
          report a small screen (960x540) for a big TV, so there the sizes keep the same proportion instead of stopping at 16px. */}
      <style>{`html { font-size: clamp(16px, 2.3vh, 44px) !important; }
        @media (min-width: 900px) and (min-height: 445px) and (max-height: 695px) { html { font-size: max(10px, 2.3vh) !important; } }`}</style>
      {/* in the lobby the list of players itself shows who came and who left, and nothing covers it */}
      {!["lobby", "hub"].includes(room.screen) && <JoinLeaveToasts players={room.players} />}
      {["hub", "whoami", "alias", "lexicon", "shrink", "imposter", "boggle", "five", "podium"].includes(room.screen) && (
        <PlayersPanel room={room} dispatch={localDispatch} joinUrl={joinUrl} roomCode={roomCode} gameKey={turnKey} onBack={room.screen === "hub" ? null : backToHub} onExit={onExit} hideButton={room.screen !== "podium"} />
      )}
      {["hub", "whoami", "alias", "lexicon", "shrink", "imposter", "boggle", "five"].includes(room.screen) && <ScoreButton hideButton title="לוח התוצאות" rows={room.players.map((p) => ({ name: p.name, score: p.score || 0 }))} />}
      <div key={room.screen} className="salon-in">
      {room.screen === "lobby" && <HostLobby room={room} dispatch={localDispatch} roomCode={roomCode} onExit={onExit} kind={kind} />}
      {room.screen === "hub" && <HostHub room={room} dispatch={localDispatch} onPodium={() => localDispatch({ type: "GO_PODIUM" })} onLobby={() => localDispatch({ type: "BACK_TO_LOBBY" })} />}
      {room.screen === "whoami" && <HostWhoAmI room={room} dispatch={localDispatch} onBack={backToHub} />}
      {room.screen === "imposter" && <HostImposter room={room} dispatch={localDispatch} onBack={backToHub} />}
      {room.screen === "boggle" && <HostBoggle room={room} dispatch={localDispatch} onBack={backToHub} />}
      {room.screen === "five" && <HostFive room={room} dispatch={localDispatch} onBack={backToHub} />}
      {room.screen === "lexicon" && <HostLexicon room={room} dispatch={localDispatch} onBack={backToHub} />}
      {room.screen === "shrink" && <HostShrink room={room} dispatch={localDispatch} onBack={backToHub} />}
      {room.screen === "alias" && <HostAlias room={room} dispatch={localDispatch} onBack={backToHub} />}
      {room.screen === "podium" && <HostPodium room={room} dispatch={localDispatch} onExit={onExit} />}
      </div>
    </HostBarContext.Provider>
  );
}
