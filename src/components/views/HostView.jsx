import React, { useState, useEffect, useRef, useReducer } from "react";
import { Sparkles } from "lucide-react";
import { COLORS, GAME_DEFS } from "../../constants/theme";
import { CUBES_MS } from "../../game/newGames";
import { packRoom, decksOf, stateKey, runningGame } from "../../utils/roomWire";
import { createRoomChannel, listenHere, generateRoomCode, normalizeRoomCode, roomReducer, createInitialRoom } from "../../utils/roomSync";
import { Btn, Logo, HostBarContext } from "../common/UIComponents";
import PlayersPanel from "../common/PlayersPanel";
import { notifyGameStart, notifyRoomEvening, SUMMARY_WAIT } from "../../utils/notify";
import { gameBegan, eveningPending, markEveningSent } from "../../game/evening";
import { LEXICON, loadLexicon } from "../../data/lexiconStore";
import Lobby from "./Lobby";
import { WarmBackground } from "../warm/Art";
import { HostWhoAmI, HostAlias, HostLexicon, HostShrink, HostImposter, HostBoggle, HostFive, HostPodium } from "./HostGames";
import ScoreButton from "../common/ScoreButton";
import { exitFullscreen } from "../common/FullscreenButton";
import JoinLeaveToasts from "../common/JoinLeaveToasts";
import { trackStart } from "../../utils/stats";
import { saveNight, cheer, saveHost, useScrollTop } from "../../utils/extras";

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
      <WarmBackground />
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

export default function HostApp({ onExit: exitRoom, kind = "tv", resume = null, light = false }) {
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
      {["lobby", "hub", "whoami", "alias", "lexicon", "shrink", "imposter", "boggle", "five", "podium"].includes(room.screen) && (
        <PlayersPanel room={room} dispatch={localDispatch} joinUrl={joinUrl} roomCode={roomCode} gameKey={turnKey} onBack={["lobby", "hub"].includes(room.screen) ? null : backToHub} onExit={onExit} hideButton />
      )}
      {["hub", "whoami", "alias", "lexicon", "shrink", "imposter", "boggle", "five"].includes(room.screen) && <ScoreButton hideButton title="לוח התוצאות" rows={room.players.map((p) => ({ name: p.name, score: p.score || 0 }))} />}
      <div key={room.screen === "lobby" ? "hub" : room.screen} className="salon-in">
      {["lobby", "hub"].includes(room.screen) && <Lobby room={room} dispatch={localDispatch} roomCode={roomCode} joinUrl={joinUrl} onExit={onExit} kind={kind} light={light} />}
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
