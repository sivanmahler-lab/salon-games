import React, { useState } from "react";
import { Tv, Cast, Smartphone, Wifi, HelpCircle, Target, Settings } from "lucide-react";
import { useScrollTop } from "../../utils/extras";
import { COLORS } from "../../constants/theme";
import { Logo, GlassCard, Btn } from "../common/UIComponents";
import HowToPlay from "../common/HowToPlay";

export default function EntryScreen({ onHost, onJoin, onSolo, onPractice, prefillCode, prefillName = "", saved, onResume, onForget }) {
  const [sub, setSub] = useState(prefillCode ? "join" : "choose");
  const [code, setCode] = useState(prefillCode || "");
  const [name, setName] = useState(prefillName); // the name this phone used last time in this room (same seat back)
  const [help, setHelp] = useState(false);
  // On a phone most visitors are guests who came to join, so joining comes first there. TVs and computers keep the host options first.
  const [phone] = useState(() => {
    try { return window.matchMedia("(pointer: coarse) and (max-width: 820px)").matches; } catch (e) { return false; }
  });

  const canJoin = code.trim().length > 0 && name.trim().length > 0;
  useScrollTop(sub);
  // The look settings button sits in the page itself (not floating), so it never covers another button.
  const gear = (
    <button onClick={() => window.dispatchEvent(new Event("salon-settings"))} aria-label="הגדרות תצוגה" className="flex shrink-0 items-center justify-center rounded-2xl border px-3 py-3" style={{ borderColor: COLORS.border, background: COLORS.surface, color: COLORS.muted }}>
      <Settings size={18} />
    </button>
  );

  if (sub === "join") {
    return (
      <div className="relative z-10 mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center px-6 py-4">
        <div className="mb-4 flex justify-center"><Logo size="text-3xl" /></div>
        <GlassCard className="space-y-4">
          <div className="text-center text-lg font-black" style={{ color: COLORS.text }}>הצטרפות מהטלפון שלכם</div>
          <div>
            <label htmlFor="player-name" className="mb-2 block text-center text-lg font-black" style={{ color: COLORS.text }}>
              מה השם שלכם?
            </label>
            <input
              id="player-name"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="כתבו כאן את השם"
              maxLength={16}
              className="w-full rounded-2xl border-2 bg-transparent px-4 py-4 text-center text-2xl font-black outline-none focus:border-[#F2A93B]"
              style={{ borderColor: name.trim() ? COLORS.emerald : COLORS.purple, color: COLORS.text, boxShadow: `0 0 0 4px ${COLORS.purple}33` }}
            />
          </div>
          <div>
            <div className="mb-1.5 text-xs font-bold" style={{ color: COLORS.muted }}>קוד החדר</div>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="לדוגמה: 48273"
              inputMode="numeric"
              className="w-full rounded-xl border bg-transparent px-3.5 py-3 text-center text-lg font-black tracking-widest outline-none focus:border-[#F2A93B]"
              style={{ borderColor: COLORS.border, color: COLORS.text }}
            />
          </div>
          {prefillName && name.trim() === prefillName && <p className="text-center text-xs font-bold" style={{ color: COLORS.emerald }}>הטלפון הזה כבר שיחק בחדר בשם הזה. ההצטרפות תחזיר אותך לאותו מקום עם הניקוד.</p>}
          <Btn full variant="primary" disabled={!canJoin} onClick={() => onJoin({ roomCode: code.trim(), name: name.trim(), traits: [] })}>
            <Wifi size={18} /> הצטרפות לחדר
          </Btn>
          <button onClick={() => setSub("choose")} className="w-full text-center text-xs font-bold" style={{ color: COLORS.muted }}>חזרה</button>
        </GlassCard>
        <div className="mt-3 flex justify-center">{gear}</div>
      </div>
    );
  }

  return (
    <div className={`relative z-10 mx-auto flex min-h-[100dvh] max-w-md flex-col items-center gap-3 px-6 py-3 text-center landscape:max-w-3xl ${phone ? "justify-start" : "justify-center"}`} style={phone ? { paddingTop: "max(16px, env(safe-area-inset-top))" } : undefined}>
      <Logo size="text-4xl" />
      <div className="space-y-2">
        <p className="text-lg font-black" style={{ color: COLORS.text }}>משחקי חברה לערב בסלון</p>
        <p className="text-sm leading-relaxed [@media(max-height:760px)]:hidden" style={{ color: COLORS.muted }}>
          מי אני, הפסיכולוג, רמזים, לקסיקון, המתחזה, קוביות והחמישייה. בוחרים איך להציג את המסך הראשי, וכל השחקנים מצטרפים מהטלפונים שלהם. בלי התקנות.
        </p>
      </div>
      {saved && (
        <div className="w-full rounded-2xl border p-3 text-right" style={{ borderColor: COLORS.emerald, background: `${COLORS.emerald}1a` }}>
          <div className="text-sm font-black" style={{ color: COLORS.text }}>יש ערב שלא נסגר ({saved.room.players.length} שחקנים)</div>
          <div className="mb-2 text-xs" style={{ color: COLORS.muted }}>אפשר להמשיך מאיפה שעצרתם. השחקנים מתחברים מחדש לבד.</div>
          <div className="flex gap-2">
            <Btn full variant="primary" onClick={onResume}>המשך את הערב</Btn>
            <Btn variant="ghost" onClick={() => { if (window.confirm("למחוק את הערב השמור?")) onForget(); }}>מחיקה</Btn>
          </div>
        </div>
      )}
      {phone && (
        <div className="w-full space-y-1.5 pb-1">
          <div className="text-sm font-black" style={{ color: COLORS.text }}>הוזמנתם לערב? הצטרפו עם הקוד שעל המסך</div>
          <Btn full variant="gold" onClick={() => setSub("join")}><Wifi size={20} /> הצטרפות למשחק</Btn>
          <div className="text-xs" style={{ color: COLORS.muted }}>אפשר גם לסרוק במצלמה את ה-QR שעל המסך של המארחים</div>
        </div>
      )}
      <div className="w-full">
        <div className="mb-2 text-sm font-black" style={{ color: COLORS.text }}>{phone ? "או שאתם מארחים? איך רוצים לשחק הערב?" : "איך רוצים לשחק הערב?"}</div>
        <div className="grid gap-2 landscape:grid-cols-4">
        {[
          { icon: Tv, color: COLORS.purple, title: "דפדפן בטלוויזיה", desc: "פותחים את האתר בדפדפן של הטלוויזיה החכמה. כולם מצטרפים מהטלפונים.", onClick: () => onHost("tv") },
          { icon: Cast, color: COLORS.emerald, title: "שיקוף מסך", desc: "פותחים במחשב או בטלפון ומשקפים לטלוויזיה. כולם מצטרפים מהטלפונים.", onClick: () => onHost("mirror") },
          { icon: Smartphone, color: COLORS.amber, title: "טלפון אחד לכולם", desc: "בלי טלוויזיה ובלי חיבורים. מעבירים טלפון אחד בין השחקנים.", onClick: onSolo },
          { icon: Target, color: COLORS.sky, title: "אימון", desc: "משחקים לבד: חידון לקסיקון ואימון קוביות, עם שיא אישי.", onClick: onPractice },
        ].map((o) => {
          const Icon = o.icon;
          return (
            <button key={o.title} onClick={o.onClick} className="flex w-full items-center gap-3 rounded-2xl border p-3 text-right transition-all active:scale-[0.98] landscape:h-full landscape:flex-col landscape:text-center" style={{ borderColor: o.color, background: `${o.color}1a` }}>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ background: `${o.color}33` }}><Icon size={22} color={o.color} /></div>
              <div className="flex-1">
                <div className="font-black" style={{ color: COLORS.text }}>{o.title}</div>
                <div className="text-xs leading-snug" style={{ color: COLORS.muted }}>{o.desc}</div>
              </div>
            </button>
          );
        })}
        </div>
        {!phone && (
          <div className="pt-2">
            <Btn full variant="gold" onClick={() => setSub("join")}><Wifi size={18} /> הצטרפות מהטלפון שלי (יש לי קוד)</Btn>
          </div>
        )}
      </div>
      <div className="flex items-stretch gap-2 pb-2" style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 8px)" }}>
        <button onClick={() => setHelp(true)} className="flex items-center gap-2 rounded-2xl border px-5 py-3 text-sm font-black" style={{ borderColor: COLORS.purple, color: COLORS.text, background: `${COLORS.purple}1a` }}>
          <HelpCircle size={18} color={COLORS.purple} /> איך משחקים? הוראות לכל משחק
        </button>
        {gear}
      </div>
      {help && <HowToPlay onClose={() => setHelp(false)} />}
    </div>
  );
}
