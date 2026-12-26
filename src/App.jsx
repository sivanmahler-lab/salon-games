import React, { useState, useEffect, useRef } from "react";
import { COLORS } from "./constants/theme";
import {} from "./components/common/UIComponents";
import EntryScreen from "./components/views/EntryScreen";
import HostApp from "./components/views/HostView";
import PlayerApp from "./components/views/PlayerView";
import SoloApp from "./components/solo/SoloApp";
import PartyFloor from "./components/views/PartyFloor";
import { savedLevel, saveLevel } from "./components/calm/room";
import CalmLobby from "./components/calm/CalmLobby";
import CompleteGame from "./components/calm/CompleteGame";
import Kitchen from "./components/kitchen/Kitchen";
import Washroom, { WASHROOM_LINK } from "./components/washroom/Washroom";
import Storeroom from "./components/storeroom/Storeroom";
import StoreGuard from "./components/storeroom/StoreGuard";
import { useStoreroom, STORE_LINK } from "./utils/storeroom";
import { useRiddle } from "./utils/riddle";
import AskSheet from "./components/common/AskSheet";
import { NavContext, TO_WASHROOM } from "./utils/nav";
import StatsScreen from "./components/views/StatsScreen";
import { SettingsButton } from "./components/common/ScoreButton";
import { Fabrics, WarmStyle } from "./components/warm/Art";
import { loadPrefs, savePref, applyLook, setSoundOn, loadHost, clearHost, takeAbandonedHost, useScrollTop } from "./utils/extras";
import { notifyRoomEvening } from "./utils/notify";
import { eveningPending } from "./game/evening";
import { lsGet, lsSet } from "./utils/soloHelpers";
import { tabSeat, deviceSeat, forgetTabSeat, restingSeat, restSeat } from "./utils/seat";
import { normalizeRoomCode } from "./utils/roomSync";

// A player's tab that was refreshed (or reopened by the phone after a locked screen) goes straight back into its room.
function resumeSeat() {
  if (typeof window === "undefined") return null;
  const seat = tabSeat();
  if (!seat || seat.resting) return null;
  const join = new URLSearchParams(window.location.search).get("join");
  if (join && normalizeRoomCode(join) !== seat.code) return null; // a QR of a different room was scanned
  return { roomCode: seat.code, name: seat.name, traits: [] };
}

// The summary of an evening that was left without closing the room: sent late, from the device that hosted it.
const sendLateSummary = (d) => { if (d && eveningPending(d.room)) notifyRoomEvening(d.room.evening, d.at, true); };

export default function App() {
  useEffect(() => sendLateSummary(takeAbandonedHost()), []);
  const [joinInfo, setJoinInfo] = useState(resumeSeat);
  const [mode, setMode] = useState(() => (joinInfo ? "player" : new URLSearchParams(window.location.search).has("kitchen") ? "kitchen" : new URLSearchParams(window.location.search).has(WASHROOM_LINK) ? "washroom" : new URLSearchParams(window.location.search).has(STORE_LINK) ? "store" : "entry")); // entry (the home page) | party (the party floor on a phone) | host | player | solo | calm (סלון רגוע: its lobby, or one of its games) | kitchen (the riddle of the day) | store (המחסן: games for one evening) | washroom (השירותים: games to play alone)
  const daily = useRiddle();
  const store = useStoreroom();
  // The evening this device runs: { key, kind: "tv" | "mirror", resume: { roomCode, room } | null, pick }. It goes on
  // while the home page (or anything else) is on the screen; only "סיום הערב" ends it.
  const [host, setHost] = useState(null);
  const [solo, setSolo] = useState(null); // which one-phone or practice game
  const [alone, setAlone] = useState(false); // the solo or calm game was opened from the washroom, and goes back there
  const [calmGame, setCalmGame] = useState(null); // which game of סלון רגוע; null: its lobby
  const [calmLevel, setCalmLevel] = useState(savedLevel); // regular | hard, for all of them
  const [floorGame, setFloorGame] = useState(null); // the room that is open on the party floor
  const [askEnd, setAskEnd] = useState(false);
  const [ending, setEnding] = useState(false);
  const [prefs, setPrefs] = useState(() => { const p = loadPrefs(); applyLook(p.light); setSoundOn(p.sound); return p; });
  const changePref = (k, on) => {
    savePref(k, on);
    if (k === "sound") setSoundOn(on);
    if (k === "light") applyLook(on);
    setPrefs((p) => ({ ...p, [k]: on }));
  };
  // Large text scales the whole page; the host (TV) screen sizes itself by its own rule.
  useEffect(() => {
    if (mode === "host") return undefined;
    document.documentElement.style.fontSize = prefs.large ? "125%" : "";
    return () => { document.documentElement.style.fontSize = ""; };
  }, [prefs.large, mode]);
  // The code of a QR that was scanned. Used once: whoever joined and then went to the home page sees the home page.
  const [prefillCode, setPrefillCode] = useState(() => {
    if (typeof window === "undefined" || restingSeat()) return "";
    return new URLSearchParams(window.location.search).get("join") || "";
  });

  const [showStats, setShowStats] = useState(() => typeof window !== "undefined" && new URLSearchParams(window.location.search).has("stats"));
  // The stats button shows only on the owner's devices: a device becomes "hers" once the stats link (?stats) is opened on it.
  const [isOwner] = useState(() => {
    if (typeof window === "undefined") return false;
    if (new URLSearchParams(window.location.search).has("stats")) { lsSet("salon-owner", "1"); return true; }
    return lsGet("salon-owner") === "1";
  });
  const [saved, setSaved] = useState(() => loadHost()); // an evening this device was hosting before the page was closed or refreshed
  // Every move to another screen starts at the top of the page, never half-scrolled.
  useScrollTop(`${mode}|${showStats}`);
  const toHome = () => {
    const link = new URLSearchParams(window.location.search);
    if (link.has("kitchen") || link.has(WASHROOM_LINK) || link.has(STORE_LINK)) window.history.replaceState(null, "", window.location.pathname); // the link of a shared result, or of the way back from the cards, was used
    setFloorGame(null); setAlone(false); setMode("entry");
  };
  const toWashroom = () => { setAlone(false); setCalmGame(null); setMode("washroom"); };
  const pickLevel = (l) => { setCalmLevel(l); saveLevel(l); };
  const openEvening = (kind, pick, resume = null) => { setSaved(null); setHost({ key: Date.now(), kind, pick, resume }); setMode("host"); };
  // Into the party floor: an open evening is returned to. A TV or a computer opens one at once, with its code;
  // a phone first shows the rooms.
  const toParty = () => {
    if (host) setMode("host");
    else if (saved) openEvening(saved.kind || "tv", null, { roomCode: saved.roomCode, room: saved.room });
    else if (window.innerWidth > window.innerHeight && window.innerHeight >= 480) openEvening("tv");
    else setMode("party");
  };
  const evening = useRef(null); // lets the home page end the evening with everything that belongs to it (the summary)
  const endEvening = () => {
    setAskEnd(false);
    const close = () => { clearHost(); setHost(null); setSaved(null); setEnding(false); };
    if (host) { // a moment for the goodbye to reach the phones
      setEnding(true);
      evening.current?.end();
      setTimeout(close, 400);
    } else { sendLateSummary(saved); close(); }
    toHome();
  };
  const leavePlayer = () => { setPrefillCode(""); forgetTabSeat(); setJoinInfo(null); toHome(); };
  const seat = mode === "entry" ? restingSeat() : null;
  const hosting = !ending && !!(host || saved);
  const open = seat ? { host: false } : hosting ? { host: true } : null; // a player's seat first: it belongs to this very tab

  return (
    <div
      dir="rtl"
      lang="he"
      className="min-h-screen w-full"
      style={{ background: COLORS.bg, fontFamily: "Heebo, sans-serif" }}
    >
      <style>{`
        * { -webkit-tap-highlight-color: transparent; }
        input::placeholder, textarea::placeholder { color: ${COLORS.muted}; opacity: 0.85; }
        /* Keyboard focus is always visible (TV remotes and keyboards move a focus ring, not a mouse). */
        :focus-visible { outline: 3px solid ${COLORS.amber}; outline-offset: 2px; }
        /* Short, light motion for feedback. Only opacity and transform, so nothing in the layout jumps,
           and nothing ever covers a button or waits for the animation to end. */
        @keyframes salonIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes salonPop { 0% { transform: scale(.85); opacity: 0 } 60% { transform: scale(1.06); opacity: 1 } 100% { transform: scale(1) } }
        @keyframes salonShake { 0%,100% { transform: translateX(0) } 20%,60% { transform: translateX(-5px) } 40%,80% { transform: translateX(5px) } }
        @keyframes salonUrgent { 0%,100% { transform: scale(1) } 50% { transform: scale(1.07) } }
        /* "קוביות": the cubes rattle together, then each one lands in its place and its letter shows. */
        @keyframes salonCube {
          0%, 60% { transform: translate(var(--x), var(--y)) rotate(var(--r)) }
          12% { transform: translate(calc(var(--x) + 14%), calc(var(--y) - 22%)) rotate(calc(var(--r) + 34deg)) }
          24% { transform: translate(calc(var(--x) - 16%), calc(var(--y) + 12%)) rotate(calc(var(--r) - 28deg)) }
          36% { transform: translate(calc(var(--x) + 12%), calc(var(--y) - 14%)) rotate(calc(var(--r) + 40deg)) }
          48% { transform: translate(calc(var(--x) - 8%), calc(var(--y) + 6%)) rotate(calc(var(--r) - 14deg)) }
          100% { transform: none }
        }
        @keyframes salonLetter { 0%, 70% { opacity: 0 } 100% { opacity: 1 } }
        .salon-cube { animation: salonCube 1.5s cubic-bezier(.3,.1,.3,1) both; }
        .salon-letter { animation: salonLetter 1.5s linear both; }
        .salon-in { animation: salonIn .2s ease-out both; }
        .salon-pop { animation: salonPop .38s ease-out both; }
        .salon-shake { animation: salonShake .4s ease-in-out; }
        .salon-urgent { animation: salonUrgent 1s ease-in-out infinite; display: inline-block; }
        @media (prefers-reduced-motion: reduce) {
          .salon-in, .salon-pop, .salon-shake, .salon-urgent, .salon-cube, .salon-letter { animation: none !important; }
        }
        body { background: ${COLORS.bg}; }
        /* Phone screens of a player (and the host remote) sit between a fixed button at the top ("יציאה")
           and a row of fixed buttons at the bottom ("ניקוד", "שלט מנחה", "שחקנים / QR"). Instead of a fixed
           height that hides whatever does not fit, these screens grow and scroll, with room kept free under
           and above the fixed buttons (including the phone's own notch / home bar). */
        .salon-chrome .h-\\[100dvh\\] {
          height: auto !important;
          min-height: 100dvh;
          overflow: visible !important;
          padding-top: calc(env(safe-area-inset-top, 0px) + 60px) !important;
          padding-bottom: calc(env(safe-area-inset-bottom, 0px) + 72px) !important;
        }
      `}</style>
      <WarmStyle />
      <Fabrics />

      {showStats && <StatsScreen onBack={() => { setShowStats(false); window.history.replaceState(null, "", window.location.pathname); }} />}
      {!showStats && mode === "entry" && (
        <EntryScreen
          light={prefs.light}
          prefillCode={prefillCode}
          prefillName={(() => { const d = deviceSeat(); return d && prefillCode && normalizeRoomCode(prefillCode) === d.code ? d.name : ""; })()}
          open={open}
          onParty={toParty}
          onCalm={() => { setCalmGame(null); setMode("calm"); }}
          onWashroom={() => setMode("washroom")}
          riddle={daily.riddle}
          onKitchen={() => setMode("kitchen")}
          store={store}
          onStore={() => setMode("store")}
          onBackIn={() => { if (!seat) toParty(); else { setJoinInfo({ roomCode: seat.code, name: seat.name, traits: [] }); setMode("player"); } }}
          onEnd={() => setAskEnd(true)}
          onJoin={(info) => {
            setPrefillCode("");
            setJoinInfo(info);
            setMode("player");
          }}
        />
      )}
      {mode === "party" && !showStats && <PartyFloor game={floorGame} setGame={setFloorGame} onHome={toHome} onOpen={(pick) => openEvening("mirror", pick)} onSolo={(id) => { setSolo(id); setMode("solo"); }} />}
      {host && (
        <HostApp key={host.key} ref={evening} light={prefs.light} away={mode !== "host"} kind={host.kind} setKind={(kind) => setHost((x) => ({ ...x, kind }))} resume={host.resume} pick={host.pick}
          onHome={toHome} onEnd={() => setAskEnd(true)} onAlone={(id) => { setSolo(id); setMode("solo"); }} />
      )}
      <SettingsButton prefs={prefs} onChange={changePref} showGear={false} onStats={isOwner ? () => setShowStats(true) : undefined} />
      {mode === "solo" && <NavContext.Provider value={alone ? { toLobby: toWashroom, lobbyName: TO_WASHROOM, toHome } : { toLobby: toParty, toHome }}><SoloApp game={solo} /></NavContext.Provider>}
      {mode === "calm" && !showStats && (calmGame
        ? <CompleteGame game={calmGame} level={calmLevel} light={prefs.light} onLobby={alone ? toWashroom : () => setCalmGame(null)} lobbyName={alone ? TO_WASHROOM : undefined} onHome={toHome} />
        : <CalmLobby level={calmLevel} onLevel={pickLevel} light={prefs.light} onGame={setCalmGame} onHome={toHome} />)}
      {mode === "kitchen" && !showStats && <Kitchen {...daily} onHome={toHome} />}
      {mode === "washroom" && !showStats && (
        <Washroom light={prefs.light} level={calmLevel} onLevel={pickLevel} onHome={toHome}
          onSolo={(id) => { setAlone(true); setSolo(id); setMode("solo"); }} onCalm={(id) => { setAlone(true); setCalmGame(id); setMode("calm"); }} />
      )}
      {mode === "store" && !showStats && <StoreGuard onHome={toHome}><Storeroom {...store} light={prefs.light} onHome={toHome} /></StoreGuard>}
      {mode === "player" && joinInfo && <PlayerApp {...joinInfo} onExit={leavePlayer} onHome={() => { setPrefillCode(""); restSeat(); setJoinInfo(null); toHome(); }} onTakeover={(r) => { setJoinInfo(null); openEvening("tv", null, r); }} />}
      {askEnd && (
        <AskSheet
          title="לסיים את הערב?"
          text="הקוד ייסגר, ומי שמחובר מהטלפון יתנתק. כדי לצאת רק לרגע אפשר ללחוץ על ״לדף הבית״, והערב נשאר פתוח."
          yes="סיום הערב"
          no="הערב ממשיך"
          onYes={endEvening}
          onNo={() => setAskEnd(false)}
        />
      )}
    </div>
  );
}
