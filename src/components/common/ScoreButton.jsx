import React, { useState } from "react";
import { Trophy, X, Settings, Sun, Moon, Type, Volume2, VolumeX } from "lucide-react";
import { COLORS } from "../../constants/theme";
import { CountUp } from "./GameLook";
import { ntfyLog, notifyTest } from "../../utils/notify";

/* A "ניקוד" button that floats on every screen and opens the current scores. */
export default function ScoreButton({ rows, title = "הניקוד עכשיו", className = "", hideButton = false }) {
  const [open, setOpen] = useState(false);
  // On the host screen the button lives in the top bar, which opens this list with an event.
  React.useEffect(() => {
    if (!hideButton) return undefined;
    const h = () => setOpen(true);
    window.addEventListener("salon-open-scores", h);
    return () => window.removeEventListener("salon-open-scores", h);
  }, [hideButton]);
  const sorted = [...rows].sort((a, b) => b.score - a.score);
  return (
    <>
      {!hideButton && (
        <button
          onClick={() => setOpen(true)}
          className={`fixed left-1/2 z-[66] flex -translate-x-1/2 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold ${className}`}
          style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 12px)", minHeight: 44, borderColor: COLORS.amber, background: COLORS.surface, color: COLORS.amber }}
        >
          <Trophy size={14} /> ניקוד
        </button>
      )}
      {open && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 backdrop-blur-sm md:items-center" onClick={() => setOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="flex max-h-[85dvh] w-full max-w-md flex-col gap-3 overflow-y-auto rounded-t-3xl border p-5 md:rounded-3xl" style={{ background: COLORS.surface, borderColor: COLORS.border }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-black" style={{ color: COLORS.text }}><Trophy size={18} color={COLORS.amber} /> {title}</div>
              <button onClick={() => setOpen(false)} aria-label="סגירה" className="flex h-11 w-11 items-center justify-center rounded-full" style={{ background: COLORS.surfaceAlt, color: COLORS.muted }}><X size={16} /></button>
            </div>
            {sorted.length === 0 && <p className="text-sm" style={{ color: COLORS.muted }}>עוד אין ניקוד.</p>}
            {sorted.map((r, i) => (
              <div key={r.name + i} className="flex items-center gap-3 rounded-2xl border px-3 py-2" style={{ borderColor: i === 0 && r.score > 0 ? COLORS.amber : COLORS.border, background: COLORS.surfaceAlt }}>
                <span className="w-5 text-center text-sm font-black" style={{ color: COLORS.muted }}>{i + 1}</span>
                <span className="flex-1 truncate font-bold" style={{ color: COLORS.text }}>{r.name}</span>
                <span dir="ltr" className="text-lg font-black" style={{ color: COLORS.amber, unicodeBidi: "isolate" }}><CountUp value={r.score} /></span>
              </div>
            ))}
            <button onClick={() => { setOpen(false); window.dispatchEvent(new Event("salon-settings")); }} className="flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold" style={{ color: COLORS.muted, background: COLORS.surfaceAlt }}>
              <Settings size={13} /> הגדרות תצוגה (מצב בהיר, אותיות גדולות, צלילים)
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/* Look settings: light / dark, large text, sound. */
export function SettingsButton({ prefs, onChange, showGear, onStats }) {
  const [open, setOpen] = useState(false);
  React.useEffect(() => {
    const h = () => setOpen(true);
    window.addEventListener("salon-settings", h);
    return () => window.removeEventListener("salon-settings", h);
  }, []);
  const Row = ({ icon: Icon, label, on, k }) => (
    <button onClick={() => onChange(k, !on)} className="flex w-full items-center gap-3 rounded-2xl border px-3 py-3 text-right" style={{ borderColor: on ? COLORS.purple : COLORS.border, background: on ? `${COLORS.purple}22` : COLORS.surfaceAlt, color: COLORS.text }}>
      <Icon size={18} /> <span className="flex-1 text-sm font-bold">{label}</span> <span className="text-xs font-black">{on ? "פועל" : "כבוי"}</span>
    </button>
  );
  return (
    <>
      {showGear && <button onClick={() => setOpen(true)} aria-label="הגדרות תצוגה" className="fixed bottom-3 right-3 z-[85] rounded-full border p-1.5" style={{ borderColor: COLORS.border, background: COLORS.surface, color: COLORS.muted }}>
        <Settings size={15} />
      </button>}
      {open && (
        <div className="fixed inset-0 z-[95] flex items-end justify-center bg-black/70 backdrop-blur-sm md:items-center" onClick={() => setOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="flex w-full max-w-md flex-col gap-2 rounded-t-3xl border p-5 md:rounded-3xl" style={{ background: COLORS.surface, borderColor: COLORS.border }}>
            <div className="mb-1 flex items-center justify-between">
              <div className="font-black" style={{ color: COLORS.text }}>הגדרות תצוגה</div>
              <button onClick={() => setOpen(false)} aria-label="סגירה" className="flex h-11 w-11 items-center justify-center rounded-full" style={{ background: COLORS.surfaceAlt, color: COLORS.muted }}><X size={16} /></button>
            </div>
            <Row icon={prefs.light ? Sun : Moon} label="מצב בהיר" on={prefs.light} k="light" />
            <Row icon={Type} label="אותיות גדולות" on={prefs.large} k="large" />
            <Row icon={prefs.sound ? Volume2 : VolumeX} label="צלילים ורטט" on={prefs.sound} k="sound" />
            <NtfyCheck />
            {onStats && <button onClick={() => { setOpen(false); onStats(); }} className="mt-1 rounded-xl py-2 text-xs font-bold" style={{ color: COLORS.muted, background: COLORS.surfaceAlt }}>סטטיסטיקת משחקים (לבעלת האתר)</button>}
          </div>
        </div>
      )}
    </>
  );
}

/* Temporary diagnostics for the phone notifications: the last attempts on this device and their result,
   and a button that sends a test message. Sending never affects a game. */
function NtfyCheck() {
  const [log, setLog] = useState(() => ntfyLog());
  const [busy, setBusy] = useState(false);
  React.useEffect(() => {
    const h = () => setLog(ntfyLog());
    window.addEventListener("salon-ntfy-log", h);
    return () => window.removeEventListener("salon-ntfy-log", h);
  }, []);
  return (
    <div className="mt-1 rounded-2xl border p-3 text-right" style={{ borderColor: COLORS.border, background: COLORS.surfaceAlt }}>
      <div className="mb-1 text-xs font-black" style={{ color: COLORS.text }}>בדיקת התראות (זמני)</div>
      {log.length ? (
        <ul className="mb-2 space-y-0.5 text-[11px]" style={{ color: COLORS.muted }}>
          {log.map((x, i) => <li key={i}><bdi dir="ltr">{x.t}</bdi> · {x.kind}: <b style={{ color: COLORS.text }}>{x.result}</b></li>)}
        </ul>
      ) : <p className="mb-2 text-[11px]" style={{ color: COLORS.muted }}>עוד לא היה ניסיון שליחה מהמכשיר הזה.</p>}
      <button disabled={busy} onClick={() => { setBusy(true); notifyTest().finally(() => setBusy(false)); }} className="w-full rounded-xl py-2 text-xs font-bold" style={{ minHeight: 44, color: COLORS.text, background: COLORS.surface, border: `1px solid ${COLORS.border}` }}>
        {busy ? "שולחים..." : "שליחת התראת בדיקה"}
      </button>
    </div>
  );
}
