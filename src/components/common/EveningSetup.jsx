import React, { useState } from "react";
import { createPortal } from "react-dom";
import { COLORS } from "../../constants/theme";
import { EVENT_PACKS } from "../../data/eventPacks";
import { Btn } from "./UIComponents";

/* What the host may add to the evening from the lobby: the group's own words, and "ערב מיוחד". */

export function ImposterWordsButton({ room, dispatch, trigger }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState((room.impWords || []).join("\n"));
  const n = (room.impWords || []).length;
  return (
    <>
      {trigger(() => setOpen(true), `מילים משלנו${n ? ` (${n})` : ""}`)}
      {open && createPortal((
        <div dir="rtl" className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 backdrop-blur-sm md:items-center" style={{ fontFamily: "Heebo, Rubik, sans-serif" }} onClick={() => setOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="flex w-full max-w-md flex-col gap-3 rounded-t-3xl border p-5 md:rounded-3xl" style={{ background: COLORS.surface, borderColor: COLORS.border }}>
            <div className="font-black" style={{ color: COLORS.text }}>מילים משלנו ל"המתחזה"</div>
            <p className="text-xs" style={{ color: COLORS.muted }}>מילה בכל שורה: שמות של חברים, בדיחות פנימיות, מקומות משותפים. צריך לפחות 2. הן ייכנסו לסיבובים בקטגוריה "המילים שלנו".</p>
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} className="w-full rounded-xl border bg-transparent p-3 text-sm outline-none" style={{ borderColor: COLORS.border, color: COLORS.text }} placeholder={"למשל:\nהטיול לאילת\nהחתול של דנה"} />
            <div className="flex gap-2">
              <Btn full variant="primary" onClick={() => { dispatch({ type: "SET_IMP_WORDS", words: text.split("\n") }); setOpen(false); }}>שמירה</Btn>
              <Btn variant="ghost" onClick={() => setOpen(false)}>ביטול</Btn>
            </div>
          </div>
        </div>
      ), document.body)}
    </>
  );
}

/* "ערב מיוחד": the host fits the evening to an event. A birthday puts the person celebrating in the spotlight of
   "החמישייה" every round; a company evening or a holiday brings its own questions; the group's own words go into
   Alias, Who Am I and the imposter game, next to the usual words. */
const EVENT_KINDS = [
  { id: "birthday", label: "יום הולדת", icon: "🎂" },
  { id: "company", label: "ערב חברה", icon: "💼" },
  { id: "holiday", label: "חג", icon: "🕯️" },
  { id: "friends", label: "ערב חברים", icon: "🍕" },
];
function eventLine(room) {
  const ev = room.event;
  const pk = EVENT_PACKS.find((p) => p.id === ev?.pack && p.kind === ev?.type);
  const k = EVENT_KINDS.find((x) => x.id === ev?.type);
  const n = (ev?.words || []).length;
  if (!k) return n ? `🎉 ${n} מילים משלכם בערב הזה` : "";
  const who = ev.type === "birthday" ? room.players.find((p) => p.id === ev.honoreeId)?.name : "";
  const name = who ? `${k.label} ${/^[א-ת]/.test(who) ? "ל" : "ל-"}${who}` : ev.label ? `${k.label}: ${ev.label}` : k.label;
  return `${k.icon} ${name}${pk && pk.label !== ev.label ? ` · ${pk.label}` : ""}${n ? ` · ${n} מילים משלכם` : ""}`;
}
// `trigger(open, label)` draws the button itself, in the look of the screen it is on.
export function EventButton({ room, dispatch, trigger }) {
  const ev = room.event || {};
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState(ev.type || null);
  const [honoree, setHonoree] = useState(ev.honoreeId || null);
  const [label, setLabel] = useState(ev.label || "");
  const [pack, setPack] = useState(ev.pack || null);
  const [text, setText] = useState((ev.words || room.impWords || []).join("\n"));
  const line = eventLine(room);
  const openIt = () => {
    const e = room.event || {};
    setKind(e.type || null); setHonoree(e.honoreeId || null); setLabel(e.label || ""); setPack(e.pack || null); setText((e.words || room.impWords || []).join("\n"));
    setOpen(true);
  };
  const packs = EVENT_PACKS.filter((p) => p.kind === kind);
  const pickKind = (id) => { const next = kind === id ? null : id; setKind(next); if (!EVENT_PACKS.some((p) => p.id === pack && p.kind === next)) setPack(null); };
  const pickPack = (p) => {
    if (pack === p.id) { setPack(null); return; }
    if (p.kind === "holiday" && (!label || EVENT_PACKS.some((x) => x.label === label))) setLabel(p.label);
    setPack(p.id);
  };
  const needHonoree = kind === "birthday" && !room.players.some((p) => p.id === honoree);
  const save = () => { dispatch({ type: "SET_EVENT", kind, honoreeId: honoree, label, pack, words: text.split("\n") }); setOpen(false); };
  const chip = (on) => ({ borderColor: on ? COLORS.amber : COLORS.border, background: on ? COLORS.surfaceAlt : "transparent", color: COLORS.text });
  return (
    <>
      {trigger(openIt, line || "ערב מיוחד")}
      {open && createPortal((
        <div dir="rtl" className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 backdrop-blur-sm md:items-center" style={{ fontFamily: "Heebo, Rubik, sans-serif" }} onClick={() => setOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="flex max-h-[92dvh] w-full max-w-md flex-col gap-3 overflow-y-auto rounded-t-3xl border p-5 md:rounded-3xl" style={{ background: COLORS.surface, borderColor: COLORS.border }}>
            <div className="text-lg font-black" style={{ color: COLORS.text }}>ערב מיוחד</div>
            <p className="text-xs" style={{ color: COLORS.muted }}>מה חוגגים הערב? המשחקים יתאימו את עצמם לאירוע.</p>
            <div className="grid grid-cols-2 gap-2">
              {EVENT_KINDS.map((k) => (
                <button key={k.id} onClick={() => pickKind(k.id)} className="rounded-xl border px-3 py-2.5 text-sm font-bold" style={chip(kind === k.id)}>{k.icon} {k.label}</button>
              ))}
            </div>
            {packs.length > 0 && (
              <div className="flex flex-col gap-2">
                <div className="text-sm font-bold" style={{ color: COLORS.text }}>חבילת מילים מוכנה</div>
                <div className="flex flex-wrap gap-2">
                  {packs.map((p) => (
                    <button key={p.id} onClick={() => pickPack(p)} className="rounded-full border px-3 py-1.5 text-sm font-bold" style={chip(pack === p.id)}>{p.icon} {p.label}</button>
                  ))}
                </div>
                <p className="text-xs" style={{ color: COLORS.muted }}>{packs.some((p) => p.who.length) ? "מילים מתאימות לרמזים ולמתחזה, ודמויות למי אני." : "מילים מתאימות לרמזים ולמתחזה."} אפשר גם בלי.</p>
              </div>
            )}
            {kind === "birthday" && (
              <div className="flex flex-col gap-2">
                <div className="text-sm font-bold" style={{ color: COLORS.text }}>מי חוגג?</div>
                <div className="flex flex-wrap gap-2">
                  {room.players.map((p) => (
                    <button key={p.id} onClick={() => setHonoree(p.id)} className="rounded-full border px-3 py-1.5 text-sm font-bold" style={chip(honoree === p.id)}>{p.name}</button>
                  ))}
                </div>
                {room.players.length === 0 && <p className="text-xs font-bold" style={{ color: COLORS.amber }}>עוד אין שחקנים מחוברים. אפשר לבחור את החוגג כשהוא מצטרף.</p>}
                <p className="text-xs" style={{ color: COLORS.muted }}>בחמישייה כל השאלות יהיו על מי שחוגג, וכל השאר ינסו לקלוע לתשובות. החוגג צריך להיות מחובר כשחקן.</p>
              </div>
            )}
            {(kind === "company" || kind === "holiday") && (
              <div className="flex flex-col gap-1">
                <div className="text-sm font-bold" style={{ color: COLORS.text }}>{kind === "company" ? "שם החברה או הצוות (לא חובה)" : "איזה חג? (לא חובה)"}</div>
                <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={30} className="w-full rounded-xl border bg-transparent p-3 text-sm outline-none" style={{ borderColor: COLORS.border, color: COLORS.text }} placeholder={kind === "company" ? "למשל: צוות המכירות" : "למשל: חנוכה"} />
                <p className="text-xs" style={{ color: COLORS.muted }}>{kind === "company" ? "בחמישייה יופיעו קודם שאלות על העבודה ועל הצוות." : "בחמישייה יופיעו קודם שאלות על החג, האוכל והמסורות."}</p>
              </div>
            )}
            <div className="flex flex-col gap-1">
              <div className="text-sm font-bold" style={{ color: COLORS.text }}>מילים משלכם (לא חובה)</div>
              <p className="text-xs" style={{ color: COLORS.muted }}>מילה בכל שורה: שמות של חברים או עובדים, בדיחות פנימיות, מקומות משותפים. הן ייכנסו לרמזים, למי אני ולמתחזה, לצד המילים הרגילות.</p>
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} className="w-full rounded-xl border bg-transparent p-3 text-sm outline-none" style={{ borderColor: COLORS.border, color: COLORS.text }} placeholder={"למשל:\nהטיול לגליל\nהמנגל של אבא\nדנה"} />
            </div>
            <div className="flex gap-2">
              <Btn full variant="primary" disabled={needHonoree} onClick={save}>שמירה</Btn>
              <Btn variant="ghost" onClick={() => setOpen(false)}>ביטול</Btn>
            </div>
            {needHonoree && <p className="-mt-1 text-center text-[11px]" style={{ color: COLORS.muted }}>בחרו מי חוגג</p>}
          </div>
        </div>
      ), document.body)}
    </>
  );
}

