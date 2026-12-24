import React, { useState, useRef, useEffect, useContext } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { HelpCircle, Home, LogOut } from "lucide-react";
import { COLORS, AVATAR_COLORS } from "../../constants/theme";
import { lookColor } from "../../constants/looks";
import { Face, Wordmark } from "../warm/Art";
import { GameChip } from "./GameLook";
import { useNav, TO_LOBBY, TO_HOME } from "../../utils/nav";

export function Btn({ children, onClick, variant = "primary", disabled, className = "", full }) {
  const tv = useContext(HostBarContext); // on the host screen the text grows with the screen, to be read from the sofa
  const base = "inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3.5 font-bold transition-all active:scale-95 disabled:opacity-40 disabled:active:scale-100";
  const style =
    variant === "primary"
      ? { background: COLORS.amber, color: COLORS.ink }
      : variant === "gold"
      ? { background: COLORS.text, color: COLORS.bg }
      : variant === "danger"
      ? { background: COLORS.coral, color: COLORS.ink }
      : variant === "success"
      ? { background: COLORS.emerald, color: COLORS.ink }
      : variant === "ghost"
      ? { background: "transparent", border: `2px solid ${COLORS.text}`, color: COLORS.text }
      : { background: COLORS.surfaceAlt, color: COLORS.text };
  return (
    <button onClick={onClick} disabled={disabled} style={style} className={`${full ? "w-full" : ""} ${tv ? "text-[0.9375rem]" : "text-[15px]"} ${base} ${className}`}>
      {children}
    </button>
  );
}

export function Chip({ label, active, onClick, color = COLORS.amber, big }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={!!active}
      className={`rounded-full border font-semibold transition-all active:scale-95 ${big ? "min-h-[44px] px-4 py-2 text-sm" : "px-3.5 py-1.5 text-xs"}`}
      style={{ borderColor: active ? color : COLORS.border, background: active ? `${color}22` : "transparent", color: active ? color : COLORS.muted }}
    >
      {label}
    </button>
  );
}

export function GlassCard({ children, className = "" }) {
  return (
    <div className={`rounded-3xl border p-5 ${className}`} style={{ background: COLORS.surface, borderColor: COLORS.border }}>
      {children}
    </div>
  );
}

export function PartyCard({ children, stampColor = COLORS.amber, stampLabel, big }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, rotate: 0 }}
      animate={{ opacity: 1, y: 0, rotate: -1.5 }}
      transition={{ type: "spring", stiffness: 260, damping: 22 }}
      className={`relative w-full rounded-2xl border-4 ${big ? "p-4" : "p-6"}`}
      style={{ background: COLORS.surface, borderColor: COLORS.text, color: COLORS.text }}
    >
      {stampLabel && (
        <div className="absolute -top-3 right-4 rotate-[6deg] rounded-md px-2 py-0.5 text-[11px] font-black tracking-wide shadow" style={{ background: stampColor, color: COLORS.ink }}>
          {stampLabel}
        </div>
      )}
      <div
        className={`text-center font-black leading-snug ${big ? "" : "text-4xl md:text-5xl"}`}
        style={{ fontFamily: "Karantina, Heebo, sans-serif", ...(big ? { fontSize: "clamp(2.6rem, min(15vw, 17vh), 7rem)" } : {}) }}
      >
        {children}
      </div>
    </motion.div>
  );
}

export function Avatar({ index, name, player, big = false }) {
  const look = player && Number.isInteger(player.look) ? player.look : null;
  if (look !== null) {
    return (
      <div role="img" aria-label={name || player?.name ? `הדמות של ${name || player.name}` : "דמות"} className={`relative flex shrink-0 items-center justify-center overflow-hidden ${big ? "h-20 w-20 rounded-3xl" : "h-11 w-11 rounded-2xl"}`} style={{ background: lookColor(look) }}>
        <Face look={look} />
      </div>
    );
  }
  const color = AVATAR_COLORS[(index || 0) % AVATAR_COLORS.length];
  return (
    <div role="img" aria-label={(name || "").trim() ? `הדמות של ${name.trim()}` : `שחקן ${(index || 0) + 1}`} className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-black text-[#3B2318]" style={{ background: color }}>
      {(name || "").trim() ? name.trim()[0] : index + 1}
    </div>
  );
}

const PAPERS = ["#C65A3E", "#E6AC45", "#A9BF9A", "#1F4F55"];
export function Confetti({ burstKey }) {
  if (!burstKey) return null;
  return (
    // Behind the screen's content (negative layer), and only in the lower part of the screen: it rises from the
    // bottom and fades out by mid-height, so it never passes over a title, and buttons stay on top of it.
    <div className="pointer-events-none fixed inset-0 overflow-hidden" style={{ zIndex: -1 }} aria-hidden="true">
      {Array.from({ length: 20 }).map((_, i) => (
        <motion.div
          key={`${burstKey}-${i}`}
          initial={{ opacity: 1, top: "102%", left: `${Math.random() * 100}%`, scale: 0.6 }}
          animate={{ opacity: 0, top: "58%", scale: 1.2, rotate: Math.random() * 180 }}
          transition={{ duration: 1.4, delay: Math.random() * 0.3, ease: "easeOut" }}
          className="absolute"
          style={{ width: 22, height: 22, borderRadius: i % 3 ? 4 : "50%", background: PAPERS[i % 4] }}
        />
      ))}
    </div>
  );
}

export function HelpModal({ title, steps, onClose }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#2B1810]/60 md:items-center"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl border p-6 md:rounded-3xl"
        style={{ background: COLORS.surface, borderColor: COLORS.border }}
      >
        <div className="mb-4 flex items-center gap-2">
          <HelpCircle size={20} color={COLORS.purple} />
          <div className="text-lg font-black" style={{ color: COLORS.text }}>{title}</div>
        </div>
        <ol className="space-y-2.5">
          {steps.map((s, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm" style={{ color: COLORS.text }}>
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-black" style={{ background: `${COLORS.purple}33`, color: COLORS.purple }}>
                {i + 1}
              </span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
        <Btn full variant="primary" className="mt-5" onClick={onClose}>הבנתי, בואו נשחק</Btn>
      </motion.div>
    </motion.div>
  );
}

// True on the host (TV) screen.
export const HostBarContext = React.createContext(false);
export const openScores = () => window.dispatchEvent(new Event("salon-open-scores"));
export const openPlayers = () => window.dispatchEvent(new Event("salon-open-players"));

/* The top of the one-phone and practice games: the game's name, and the two ways out by their full names. */
export function TopBar({ title, right, helpTitle, helpSteps, game }) {
  const [helpOpen, setHelpOpen] = useState(false);
  const nav = useNav();
  const out = { border: `2px solid ${COLORS.text}`, color: COLORS.text, minHeight: 44, whiteSpace: "nowrap" };
  return (
    <div className="mb-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {game ? <GameChip id={game} small label={title} /> : <div className="text-sm font-bold" style={{ color: COLORS.text }}>{title}</div>}
          {helpSteps && (
            <button onClick={() => setHelpOpen(true)} aria-label="איך משחקים" className="flex h-11 w-11 items-center justify-center rounded-full" style={{ background: COLORS.surfaceAlt, color: COLORS.purple }}>
              <HelpCircle size={14} />
            </button>
          )}
        </div>
        <div className="flex gap-2 text-sm font-extrabold">
          {nav.toLobby && <button onClick={nav.toLobby} className="rounded-xl px-2.5" style={out}>{nav.lobbyName || TO_LOBBY}</button>}
          {nav.toHome && <button onClick={nav.toHome} className="rounded-xl px-2.5" style={out}>{TO_HOME}</button>}
        </div>
      </div>
      {right && <div className="mt-2 flex justify-end text-sm font-bold" style={{ color: COLORS.amber }}>{right}</div>}
      <AnimatePresence>
        {helpOpen && helpSteps && <HelpModal title={helpTitle} steps={helpSteps} onClose={() => setHelpOpen(false)} />}
      </AnimatePresence>
    </div>
  );
}

export function Logo() {
  return <Wordmark hole={COLORS.bg} style={{ width: "7rem" }} />;
}

// Renders a REAL, scannable QR code (via the `qrcode` package — client-side,
// no network call at runtime). Requires: npm install qrcode
// `plain`: on a card that already leaves a quiet white edge around it.
export function QRCode({ text, size = 160, cssSize, plain = false }) {
  const canvasRef = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!text) return;
    import("qrcode")
      .then((QRCodeLib) => {
        if (cancelled || !canvasRef.current) return;
        return QRCodeLib.toCanvas(canvasRef.current, text, {
          width: size,
          margin: plain ? 2 : 1,
          color: plain ? { dark: "#3B2318", light: "#FFFAEE" } : { dark: "#3B2318", light: "#ffffff" },
        }).then(() => {
          // the library writes its own pixel size on the canvas; put back the size that fits the screen
          if (canvasRef.current) {
            canvasRef.current.style.width = cssSize || `${size}px`;
            canvasRef.current.style.height = cssSize || `${size}px`;
          }
        });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => { cancelled = true; };
  }, [text, size, cssSize, plain]);

  if (failed) {
    return (
      <div
        className="flex items-center justify-center rounded-lg bg-white p-3 text-center text-[11px] font-bold text-[#3B2318]"
        style={{ width: cssSize || size, height: cssSize || size }}
      >
        לא ניתן להציג QR — התקינו את החבילה "qrcode" (npm install qrcode)
      </div>
    );
  }

  return <canvas ref={canvasRef} className={plain ? "" : "rounded-lg bg-white p-3"} style={{ width: cssSize || size, height: cssSize || size }} />;
}

/* Victory banner for Who Am I: shows the character that was just guessed, for a few seconds. */
export function WinBanner({ won }) {
  const [shown, setShown] = useState(false);
  const n = won?.n;
  useEffect(() => {
    if (!won) { setShown(false); return undefined; }
    setShown(true);
    try { if (navigator.vibrate && !window.__salonMute) navigator.vibrate([60, 40, 120]); } catch (e) { /* no vibration */ }
    const t = setTimeout(() => setShown(false), 4500);
    return () => clearTimeout(t);
  }, [n]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <AnimatePresence>
      {shown && won && (
        <motion.div key={n} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}
          className="w-full rounded-2xl border-2 px-4 py-3 text-center" style={{ borderColor: COLORS.emerald, background: `${COLORS.emerald}22` }}>
          <div className="text-xs font-bold" style={{ color: COLORS.emerald }}>נכון! הדמות הייתה</div>
          <div className="text-xl font-black" style={{ color: COLORS.text }}>{won.word}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
