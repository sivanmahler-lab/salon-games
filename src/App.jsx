import React, { useState, useEffect } from "react";
import { COLORS } from "./constants/theme";
import { GlowBG } from "./components/common/UIComponents";
import EntryScreen from "./components/views/EntryScreen";
import HostApp from "./components/views/HostView";
import PlayerApp from "./components/views/PlayerView";
import SoloApp from "./components/solo/SoloApp";
import GuideScreen from "./components/views/GuideScreen";
import StatsScreen from "./components/views/StatsScreen";
import { SettingsButton } from "./components/common/ScoreButton";
import { loadPrefs, savePref, applyLook, setSoundOn, loadHost, clearHost } from "./utils/extras";
import { lsGet, lsSet } from "./utils/soloHelpers";

export default function App() {
  const [mode, setMode] = useState("entry"); // entry | host | player | solo
  const [joinInfo, setJoinInfo] = useState(null);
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
  const [next, setNext] = useState(null); // the mode chosen on the first screen, shown after the optional guide
  const goNext = () => {
    if (next?.type === "solo") setMode("solo");
    else { setHostKind(next?.kind || "tv"); setMode("host"); }
    setNext(null);
  };
  const [saved, setSaved] = useState(() => loadHost()); // an evening this device was hosting and did not close
  const exitToEntry = () => {
    if (mode === "host") { clearHost(); setSaved(null); } // closing the room on purpose ends the saved evening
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
        @import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Rubik:wght@500;700;800;900&family=Heebo:wght@400;500;600;700&display=swap');
        * { -webkit-tap-highlight-color: transparent; }
        body { background: ${COLORS.bg}; }
      `}</style>
      <GlowBG />

      {showStats && <StatsScreen onBack={() => { setShowStats(false); window.history.replaceState(null, "", window.location.pathname); }} />}
      {!showStats && mode === "entry" && (
        <EntryScreen
          prefillCode={prefillCode}
          saved={saved}
          onResume={() => { setResume({ roomCode: saved.roomCode, room: saved.room }); setHostKind(saved.kind || "tv"); setMode("host"); }}
          onForget={() => { clearHost(); setSaved(null); }}
          onHost={(kind) => { setHostKind(kind || "tv"); setMode("host"); }}
          onSolo={() => { setNext({ type: "solo" }); setMode("guide"); }}
          onJoin={(info) => {
            setJoinInfo(info);
            setMode("player");
          }}
        />
      )}
      {mode === "guide" && <GuideScreen onDone={goNext} onSkip={goNext} onBack={() => { setNext(null); setMode("entry"); }} />}
      {mode === "host" && <HostApp onExit={exitToEntry} kind={hostKind} resume={resume} />}
      <SettingsButton prefs={prefs} onChange={changePref} showGear={mode === "entry" || mode === "guide"} onStats={isOwner ? () => setShowStats(true) : undefined} />
      {mode === "solo" && <SoloApp onExit={exitToEntry} />}
      {mode === "player" && joinInfo && <PlayerApp {...joinInfo} onExit={exitToEntry} onTakeover={(r) => { setResume(r); setJoinInfo(null); setMode("host"); }} />}
    </div>
  );
}
