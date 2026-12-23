import React, { useState, useEffect, useRef, useCallback } from "react";
import { Sparkles, Wifi, WifiOff, Pause } from "lucide-react";
import { COLORS } from "../../constants/theme";
import { INK, CREAM, CLAY_DARK } from "../../art/people";
import { armchair } from "../../art/scenes";
import { Scene, Face, Wordmark, WarmBackground, DISPLAY } from "../warm/Art";
import { createRoomChannel, sayHere, generateId, normalizeRoomCode } from "../../utils/roomSync";
import { unpackRoom, missingDeck, roomForHost, syncClock, withClock } from "../../utils/roomWire";
import { Btn, Avatar, Logo, openScores, openPlayers } from "../common/UIComponents";
import { Podium } from "./Podium";
import RemoteControl from "./RemoteControl";
import EveningEnd from "./EveningEnd";
import { PlayerWhoAmI, PlayerAlias, PlayerLexicon, PlayerShrink, PlayerImposter, PlayerBoggle, PlayerFive } from "./PhoneGames";
import { loadLexicon } from "../../data/lexiconStore";
import ScoreButton from "../common/ScoreButton";
import JoinLeaveToasts from "../common/JoinLeaveToasts";
import { shareScores, useScrollTop } from "../../utils/extras";
import { turnAlert, myTurn } from "../../utils/turnAlert";
import { tabSeat, deviceSeat, saveSeat, forgetSeat } from "../../utils/seat";
import { GameChip } from "../common/GameLook";
import AskSheet from "../common/AskSheet";
import { TO_HOME } from "../../utils/nav";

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
        <div className="text-sm font-bold leading-tight">{others.length ? "כבר בסלון" : "עוד אין אף אחד אחר בסלון"}, קוד הערב <bdi>{roomCode}</bdi></div>
        <ul className="grid grid-cols-5 gap-x-0.5 gap-y-1.5 pt-1" aria-label="המשתתפים בערב">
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

export default function PlayerApp({ roomCode, name, traits, onExit, onHome, onTakeover }) {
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
  const [ended, setEnded] = useState(false);
  useEffect(() => { if (ended) forgetSeat(); }, [ended]);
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
        if (msg.type === "ENDED") setEnded(true); // the host ended the evening: say so, instead of looking for a host that left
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


  if (ended) {
    return (
      <div className="relative z-10 mx-auto flex h-[100dvh] max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
        <WarmBackground />
        <Logo />
        <div style={{ color: COLORS.text, fontFamily: DISPLAY, fontWeight: 700, fontSize: "3.4rem", lineHeight: 1 }}>הערב הסתיים</div>
        <p className="text-base font-bold" style={{ color: COLORS.text }}>תודה ששיחקתם. קוד הערב {roomCode} נסגר.</p>
        <Btn variant="primary" onClick={onExit}>{TO_HOME}</Btn>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="relative z-10 mx-auto flex h-[100dvh] max-w-md landscape:max-w-3xl flex-col items-center justify-center overflow-hidden py-3 gap-4 landscape:gap-2 px-6 text-center">
        <WarmBackground />
        <Logo />
        {connecting ? (
          <>
            <Wifi size={32} color={COLORS.purple} />
            <div className="text-sm font-bold" style={{ color: COLORS.text }}>מתחברים לערב {roomCode}...</div>
          </>
        ) : (
          <>
            <WifiOff size={32} color={COLORS.coral} />
            <div className="text-sm font-bold" style={{ color: COLORS.text }}>לא הצלחנו להתחבר</div>
            <p className="text-xs" style={{ color: COLORS.muted }}>
              ודאו שקוד הערב נכון, שמסך המנחה פתוח ושהאינטרנט עובד, ונסו שוב.
            </p>
            <Btn variant="ghost" onClick={onExit}>{TO_HOME}</Btn>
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
        <p className="text-sm" style={{ color: COLORS.muted }}>המנחה הוציא אותך מהערב, או שהתחברת מחדש ממסך אחר באותו שם. אפשר להצטרף מחדש בסריקת ה-QR.</p>
        <Btn variant="ghost" onClick={onExit}>{TO_HOME}</Btn>
      </div>
    );
  }

  if (clash && !room.players.some((p) => p.id === myId) && !watching) {
    return <NameClash taken={clash} onMe={() => rejoin(clash, true)} onOther={(n) => rejoin(n, false)} onExit={() => { forgetSeat(); onExit(); }} />;
  }

  const inGame = ["hub", "whoami", "alias", "lexicon", "shrink", "imposter", "boggle", "five"].includes(room.screen);
  const hostGone = !offline && silentFor >= 25;
  // In a game this row is the last part of the page, under the game's buttons, so it never covers anything.
  const barInPage = room.screen in GAME_NAMES && !remote && !watching;
  const small = { minHeight: 46, border: `2px solid ${COLORS.text}`, background: COLORS.bg, color: COLORS.text };
  const cls = "pointer-events-auto min-w-0 flex-1 rounded-xl px-2 py-1 text-base font-extrabold leading-tight";
  const bar = (
    <div className="mx-auto flex w-full max-w-lg shrink-0 items-stretch gap-2.5">
      {inGame && <button onClick={openScores} className={cls} style={small}>ניקוד</button>}
      <button onClick={() => setRemote(!remote)} className={cls} style={remote ? { ...small, background: COLORS.text, color: COLORS.bg } : small}>{remote ? "המסך שלי" : "שלט מנחה"}</button>
      {remote && room.screen !== "podium" && <button onClick={openPlayers} className={cls} style={small}>שחקנים וקוד</button>}
    </div>
  );
  return (
    <div className="salon-chrome relative">
      <ScrollTop k={`${room.screen}|${remote}|${room[room.screen]?.phase || ""}`} />
      {/* in the lobby the list of players itself shows who came and who left, and nothing covers it */}
      {!["lobby", "hub"].includes(room.screen) && <JoinLeaveToasts players={room.players} />}
      {/* which game is on, at the top of every phone screen (its icon, sign and pattern, not only its colour) */}
      {inGame && room.screen !== "hub" && !barInPage && (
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
              className="rounded-full px-3 py-1 text-[11px] font-black" style={{ background: COLORS.surface, color: COLORS.coral }}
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
        aria-label={TO_HOME}
        className="z-[70] rounded-xl px-2.5 text-sm font-extrabold"
        style={{ position: barInPage ? "absolute" : "fixed", left: 14, top: `calc(env(safe-area-inset-top, 0px) + ${offline || silentFor >= 12 ? (hostGone ? 70 : 40) : 10}px)`, minHeight: 44, border: `2px solid ${COLORS.text}`, background: COLORS.bg, color: COLORS.text }}
      >
        {TO_HOME}
      </button>
      {ask === "leave" && (
        <AskSheet
          title="לצאת לדף הבית?"
          text="המקום והניקוד שלך נשמרים, וכל השאר ממשיכים. בדף הבית לוחצים על ״חזרה לערב״ כדי לחזור."
          calm
          yes={TO_HOME}
          other={{ label: "יציאה מהערב, הניקוד שלי נמחק", go: () => { setAsk(null); leave(); } }}
          no="להישאר כאן"
          onYes={() => { setAsk(null); onHome(); }}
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

const GAME_NAMES = { whoami: "מי אני?", alias: "רמזים", boggle: "קוביות", podium: "סוף הערב", imposter: "המתחזה", shrink: "הפסיכולוג", lexicon: "לקסיקון", five: "החמישייה" };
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
      <div className="text-lg font-black" style={{ color: COLORS.text }}>כבר יש הערב שחקן בשם "{taken}"</div>
      <Btn full variant="primary" onClick={onMe}>זה אני, אני חוזר/ת מטלפון אחר</Btn>
      <p className="text-xs" style={{ color: COLORS.muted }}>הטלפון הזה ייקח את המקום, הניקוד והדמות של "{taken}".</p>
      <div className="w-full space-y-2 rounded-2xl border p-3" style={{ borderColor: COLORS.border }}>
        <label htmlFor="other-name" className="block text-sm font-bold" style={{ color: COLORS.text }}>זה לא אני. השם שלי:</label>
        <input id="other-name" value={other} onChange={(e) => setOther(e.target.value)} maxLength={16} placeholder="שם אחר" className="w-full rounded-xl border-2 bg-transparent px-3 py-2.5 text-center text-lg font-black outline-none" style={{ borderColor: COLORS.purple, color: COLORS.text }} />
        <Btn full variant="gold" disabled={!other.trim() || other.trim() === taken} onClick={() => onOther(other)}>הצטרפות בשם הזה</Btn>
      </div>
      <button onClick={onExit} className="text-xs font-bold" style={{ color: COLORS.muted }}>{TO_HOME}</button>
    </div>
  );
}

function ScrollTop({ k }) {
  useScrollTop(k);
  return null;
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
      <div style={{ color: COLORS.amber, fontFamily: DISPLAY, fontWeight: 700, fontSize: "4rem", lineHeight: 1 }}>המשחק מושהה</div>
      <p className="text-lg font-bold" style={{ color: COLORS.text }}>השעון עומד. ממתינים שהמנחה ימשיך.</p>
    </div>
  );
}

function PlayerScreen({ room, dispatch, myId, name, roomCode, bar }) {
  if (room.screen === "lobby") return <PlayerWaiting room={room} myName={name} myId={myId} dispatch={dispatch} roomCode={roomCode} label="בוחרים משחק על המסך הגדול" />;
  if (room.screen === "hub") return <PlayerWaiting room={room} myName={name} myId={myId} dispatch={dispatch} roomCode={roomCode} label="בוחרים משחק על המסך הגדול" />;
  if (room.screen === "whoami") return <PlayerWhoAmI room={room} dispatch={dispatch} myId={myId} bar={bar} />;
  if (room.screen === "lexicon") return <PlayerLexicon room={room} dispatch={dispatch} myId={myId} bar={bar} />;
  if (room.screen === "imposter") return <PlayerImposter room={room} dispatch={dispatch} myId={myId} bar={bar} />;
  if (room.screen === "boggle") return <PlayerBoggle room={room} dispatch={dispatch} myId={myId} bar={bar} />;
  if (room.screen === "five") return <PlayerFive room={room} dispatch={dispatch} myId={myId} bar={bar} />;
  if (room.screen === "shrink") return <PlayerShrink room={room} dispatch={dispatch} myId={myId} bar={bar} />;
  if (room.screen === "alias") return <PlayerAlias room={room} dispatch={dispatch} myId={myId} bar={bar} />;
  if (room.screen === "podium") return <Podium players={room.players} bar={bar} actions={<div className="space-y-3"><Btn full variant="gold" onClick={() => shareScores(room.players)}>שיתוף תמונה של הניקוד</Btn><EveningEnd roomCode={roomCode} /><p className="text-center text-xs" style={{ color: COLORS.muted }}>ממתינים שהמנחה יחליט מה הלאה...</p></div>} />;
  return null;
}
