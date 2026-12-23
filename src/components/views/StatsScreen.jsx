import React, { useEffect, useState } from "react";
import { COLORS, GAME_DEFS } from "../../constants/theme";
import { Logo, GlassCard, Btn } from "../common/UIComponents";
import { useWarm } from "../../utils/extras";
import { loadStats, STATS_SQL } from "../../utils/stats";

/* The page for the owner: open the site with ?stats at the end of the address. Nothing is sent to anyone. */

const SOLO_NAMES = { alias: "רמזים (טלפון אחד)", who: "מי אני (טלפון אחד)", psy: "הפסיכולוג (טלפון אחד)", lexquiz: "חידון לקסיקון (לבד)", boggle1: "אימון קוביות (לבד)" };
const nameOf = (id) => SOLO_NAMES[id] || GAME_DEFS.find((g) => g.id === id)?.title || id;
const DAY = 24 * 60 * 60 * 1000;

export default function StatsScreen({ onBack }) {
  useWarm(false);
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState(null);
  useEffect(() => { loadStats().then(setRows).catch((e) => setErr(e)); }, []);

  if (err) {
    return (
      <div className="relative z-10 mx-auto max-w-md space-y-3 px-5 py-8" dir="rtl">
        <Logo />
        <GlassCard className="space-y-3">
          <div className="font-black" style={{ color: COLORS.text }}>עוד אין טבלה לשמירת הנתונים</div>
          <p className="text-sm" style={{ color: COLORS.muted }}>פעם אחת בלבד: נכנסים ל-Supabase, בתפריט בצד בוחרים SQL Editor, מדביקים את הטקסט הבא ולוחצים Run.</p>
          <pre dir="ltr" className="max-h-60 overflow-auto rounded-xl p-3 text-left text-[11px]" style={{ background: COLORS.surfaceAlt, color: COLORS.text }}>{STATS_SQL}</pre>
          <Btn full variant="ghost" onClick={() => navigator.clipboard?.writeText(STATS_SQL)}>העתקת הטקסט</Btn>
        </GlassCard>
        <Btn full variant="ghost" onClick={onBack}>חזרה לאתר</Btn>
      </div>
    );
  }
  if (!rows) return <div className="relative z-10 p-10 text-center" style={{ color: COLORS.muted }}>טוענים...</div>;

  const now = Date.now();
  const within = (r, days) => now - new Date(r.created_at).getTime() <= days * DAY;
  const games = {};
  rows.forEach((r) => {
    const g = (games[r.game] ||= { id: r.game, all: 0, d30: 0, d7: 0, players: 0, withPlayers: 0 });
    g.all++;
    if (within(r, 30)) g.d30++;
    if (within(r, 7)) g.d7++;
    if (r.players) { g.players += r.players; g.withPlayers++; }
  });
  const list = Object.values(games).sort((a, b) => b.all - a.all);
  const max = Math.max(1, ...list.map((g) => g.all));
  const days = Array.from({ length: 14 }, (_, i) => {
    const start = new Date(); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - (13 - i));
    const n = rows.filter((r) => { const t = new Date(r.created_at).getTime(); return t >= start.getTime() && t < start.getTime() + DAY; }).length;
    return { label: `${start.getDate()}/${start.getMonth() + 1}`, n };
  });
  const dmax = Math.max(1, ...days.map((d) => d.n));

  return (
    <div className="relative z-10 mx-auto max-w-md space-y-3 px-5 py-8" dir="rtl">
      <Logo />
      <div className="text-xl font-black" style={{ color: COLORS.text }}>כמה משחקים שיחקו</div>
      <p className="text-xs" style={{ color: COLORS.muted }}>נספר כל פעם שמתחילים משחק. בלי שמות ובלי קודי חדרים. הספירה התחילה מהרגע שהטבלה נוצרה.</p>
      <div className="grid grid-cols-3 gap-2">
        {[["הכול", rows.length], ["30 ימים", rows.filter((r) => within(r, 30)).length], ["7 ימים", rows.filter((r) => within(r, 7)).length]].map(([l, n]) => (
          <GlassCard key={l} className="text-center"><div className="text-2xl font-black" style={{ color: COLORS.amber }}>{n}</div><div className="text-xs" style={{ color: COLORS.muted }}>{l}</div></GlassCard>
        ))}
      </div>
      <GlassCard className="space-y-3">
        <div className="text-sm font-black" style={{ color: COLORS.text }}>לפי משחק</div>
        {list.length === 0 && <p className="text-sm" style={{ color: COLORS.muted }}>עוד לא התחילו משחקים.</p>}
        {list.map((g) => (
          <div key={g.id}>
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-bold" style={{ color: COLORS.text }}>{nameOf(g.id)}</span>
              <span style={{ color: COLORS.muted }}>{g.all} בסך הכול · {g.d30} ב-30 ימים · {g.d7} בשבוע{g.withPlayers ? ` · בממוצע ${(g.players / g.withPlayers).toFixed(1)} שחקנים` : ""}</span>
            </div>
            <div className="mt-1 h-2 rounded-full" style={{ background: COLORS.surfaceAlt }}><div className="h-2 rounded-full" style={{ width: `${(g.all / max) * 100}%`, background: COLORS.purple }} /></div>
          </div>
        ))}
      </GlassCard>
      <GlassCard className="space-y-2">
        <div className="text-sm font-black" style={{ color: COLORS.text }}>14 הימים האחרונים</div>
        <div className="flex h-24 items-end gap-1" dir="ltr">
          {days.map((d) => (
            <div key={d.label} className="flex flex-1 flex-col items-center justify-end gap-1">
              <div className="w-full rounded-t" style={{ height: `${(d.n / dmax) * 100}%`, minHeight: d.n ? 3 : 1, background: COLORS.amber }} title={`${d.label}: ${d.n}`} />
            </div>
          ))}
        </div>
        <div className="flex justify-between text-[10px]" style={{ color: COLORS.muted }} dir="ltr"><span>{days[0].label}</span><span>{days[13].label}</span></div>
      </GlassCard>
      <Btn full variant="ghost" onClick={onBack}>חזרה לאתר</Btn>
    </div>
  );
}
