import React, { useState, useEffect } from "react";
import { COLORS } from "./constants/theme";
import { GlowBG } from "./components/common/UIComponents";
import EntryScreen from "./components/views/EntryScreen";
import HostApp from "./components/views/HostView";
import PlayerApp from "./components/views/PlayerView";
import SoloApp from "./components/solo/SoloApp";
import StatsScreen from "./components/views/StatsScreen";
import { SettingsButton } from "./components/common/ScoreButton";
import { Fabrics, WarmStyle } from "./components/warm/Art";
import { loadPrefs, savePref, applyLook, setSoundOn, loadHost, clearHost, takeAbandonedHost, markSavedHost, useScrollTop } from "./utils/extras";
import { notifyRoomEvening } from "./utils/notify";
import { eveningPending, markEveningSent } from "./game/evening";
import { lsGet, lsSet } from "./utils/soloHelpers";
import { tabSeat, deviceSeat, forgetTabSeat } from "./utils/seat";
import { normalizeRoomCode } from "./utils/roomSync";

// A player's tab that was refreshed (or reopened by the phone after a locked screen) goes straight back into its room.
function resumeSeat() {
  if (typeof window === "undefined") return null;
  const seat = tabSeat();
  if (!seat) return null;
  const join = new URLSearchParams(window.location.search).get("join");
  if (join && normalizeRoomCode(join) !== seat.code) return null; // a QR of a different room was scanned
  return { roomCode: seat.code, name: seat.name, traits: [] };
}

// The summary of an evening that was left without closing the room: sent late, from the device that hosted it.
const sendLateSummary = (d) => { if (d && eveningPending(d.room)) notifyRoomEvening(d.room.evening, d.at, true); };

export default function App() {
  useEffect(() => sendLateSummary(takeAbandonedHost()), []);
  const [joinInfo, setJoinInfo] = useState(resumeSeat);
  const [mode, setMode] = useState(() => (joinInfo ? "player" : "entry")); // entry | host | player | solo
  const [hostKind, setHostKind] = useState("tv"); // tv | mirror
  const [resume, setResume] = useState(null); // a phone that takes over as host: { roomCode, room }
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
  const [prefillCode] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("join") || "";
  });

  const [showStats, setShowStats] = useState(() => typeof window !== "undefined" && new URLSearchParams(window.location.search).has("stats"));
  // The stats button shows only on the owner's devices: a device becomes "hers" once the stats link (?stats) is opened on it.
  const [isOwner] = useState(() => {
    if (typeof window === "undefined") return false;
    if (new URLSearchParams(window.location.search).has("stats")) { lsSet("salon-owner", "1"); return true; }
    return lsGet("salon-owner") === "1";
  });
  const [saved, setSaved] = useState(() => loadHost());
  // Every move to another screen starts at the top of the page, never half-scrolled.
  useScrollTop(`${mode}|${showStats}`); // an evening this device was hosting and did not close
  const exitToEntry = () => {
    if (mode === "host") { clearHost(); setSaved(null); } // closing the room on purpose ends the saved evening
    if (mode === "player") forgetTabSeat(); // back on the entry screen: a refresh should not jump into that room again
    setMode("entry");
    setJoinInfo(null);
    setResume(null);
  };

  return (
    <div
      dir="rtl"
      lang="he"
      className="min-h-screen w-full"
      style={{ background: COLORS.bg, fontFamily: "Heebo, Rubik, sans-serif" }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Rubik:wght@500;700;800;900&family=Heebo:wght@400;500;600;700;800;900&family=Karantina:wght@700&display=swap');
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
      <GlowBG />

      {showStats && <StatsScreen onBack={() => { setShowStats(false); window.history.replaceState(null, "", window.location.pathname); }} />}
      {!showStats && mode === "entry" && (
        <EntryScreen
          light={prefs.light}
          prefillCode={prefillCode}
          prefillName={(() => { const d = deviceSeat(); return d && prefillCode && normalizeRoomCode(prefillCode) === d.code ? d.name : ""; })()}
          saved={saved}
          onResume={() => { setResume({ roomCode: saved.roomCode, room: saved.room }); setHostKind(saved.kind || "tv"); setMode("host"); }}
          onForget={() => { sendLateSummary(saved); clearHost(); setSaved(null); }}
          onHost={(kind) => { if (saved && eveningPending(saved.room)) { const room = markEveningSent(saved.room); sendLateSummary(saved); markSavedHost(room); setSaved({ ...saved, room }); } setHostKind(kind || "tv"); setMode("host"); }}
          onSolo={() => setMode("solo")}
          onPractice={() => setMode("practice")}
          onJoin={(info) => {
            setJoinInfo(info);
            setMode("player");
          }}
        />
      )}
      {mode === "host" && <HostApp light={prefs.light} onExit={exitToEntry} kind={hostKind} resume={resume} />}
      <SettingsButton prefs={prefs} onChange={changePref} showGear={false} onStats={isOwner ? () => setShowStats(true) : undefined} />
      {mode === "solo" && <SoloApp onExit={exitToEntry} />}
      {mode === "practice" && <SoloApp practice onExit={exitToEntry} />}
      {mode === "player" && joinInfo && <PlayerApp {...joinInfo} onExit={exitToEntry} onTakeover={(r) => { setResume(r); setJoinInfo(null); setMode("host"); }} />}
    </div>
  );
}
