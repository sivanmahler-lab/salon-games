import React, { useState } from "react";
import { COLORS } from "../../constants/theme";
import { Btn } from "../common/UIComponents";
import { notifyFeedback } from "../../utils/notify";

/* Shown on each player's phone at the end of the evening: a one-tap "how was it?" (sent to Sivan's phone
   notifications, with no name), and an invitation to host an evening of their own. */
const RATINGS = [
  { emoji: "😍", label: "מעולה" },
  { emoji: "🙂", label: "טוב" },
  { emoji: "😐", label: "ככה ככה" },
  { emoji: "🙁", label: "לא משהו" },
];

export default function EveningEnd({ roomCode }) {
  const key = `salon-feedback-${roomCode}`;
  const [sent, setSent] = useState(() => { try { return !!sessionStorage.getItem(key); } catch { return false; } });
  const [rating, setRating] = useState(null);
  const [note, setNote] = useState("");
  const [host, setHost] = useState(false);
  const site = `${window.location.origin}${window.location.pathname}`;
  const send = () => {
    notifyFeedback(roomCode, `${rating.emoji} ${rating.label}`, note);
    try { sessionStorage.setItem(key, "1"); } catch { /* private mode */ }
    setSent(true);
  };
  const shareText = `משחקי חברה לערב בסלון: כולם משחקים מהטלפונים, והטלוויזיה היא הלוח. בלי התקנות ובחינם 🎉\n${site}`;
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const box = { borderColor: COLORS.border, background: COLORS.surface };

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border p-3 text-center" style={box}>
        {sent ? (
          <div className="text-sm font-bold" style={{ color: COLORS.text }}>תודה! זה עוזר לשפר את המשחק 💛</div>
        ) : (
          <>
            <div className="mb-2 text-sm font-bold" style={{ color: COLORS.text }}>איך היה הערב?</div>
            <div className="flex justify-center gap-2">
              {RATINGS.map((r) => (
                <button key={r.label} onClick={() => setRating(r)} aria-label={r.label} className="flex flex-col items-center rounded-xl border px-2.5 py-1.5 text-2xl" style={{ borderColor: rating === r ? COLORS.amber : COLORS.border, background: rating === r ? COLORS.surfaceAlt : "transparent" }}>
                  {r.emoji}
                  <span className="text-[10px] font-bold" style={{ color: COLORS.muted }}>{r.label}</span>
                </button>
              ))}
            </div>
            {rating && (
              <div className="mt-2 space-y-2">
                <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} rows={2} className="w-full rounded-xl border bg-transparent p-2 text-sm outline-none" style={{ borderColor: COLORS.border, color: COLORS.text }} placeholder="מה הכי אהבתם, ומה כדאי לשפר? (לא חובה)" />
                <Btn full variant="primary" onClick={send}>שליחה</Btn>
              </div>
            )}
          </>
        )}
      </div>

      <Btn full variant="ghost" onClick={() => setHost(true)}>🎉 רוצים לארח ערב משלכם?</Btn>

      {host && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 backdrop-blur-sm md:items-center" onClick={() => setHost(false)}>
          <div onClick={(e) => e.stopPropagation()} className="flex w-full max-w-md flex-col gap-3 rounded-t-3xl border p-5 text-right md:rounded-3xl" style={{ background: COLORS.surface, borderColor: COLORS.border }}>
            <div className="text-lg font-black" style={{ color: COLORS.text }}>מארחים ערב משלכם</div>
            <ol className="list-decimal space-y-1.5 pr-5 text-sm" style={{ color: COLORS.text }}>
              <li>פותחים את האתר בדפדפן של הטלוויזיה, או במחשב שמשקף לטלוויזיה.</li>
              <li>על המסך מופיעים ברקוד וקוד חדר.</li>
              <li>האורחים סורקים מהטלפון ומצטרפים, ומתחילים לשחק. בלי התקנות ובלי הרשמה.</li>
            </ol>
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center rounded-2xl px-4 py-3 text-sm font-black" style={{ background: "#25D366", color: "#0b1f12" }}>
              שליחת הקישור בוואטסאפ
            </a>
            <p className="text-center text-xs" style={{ color: COLORS.muted }}>אפשר לשלוח לעצמכם, כדי שיהיה בהישג יד בערב הבא.</p>
            <Btn variant="ghost" onClick={() => setHost(false)}>סגירה</Btn>
          </div>
        </div>
      )}
    </div>
  );
}
