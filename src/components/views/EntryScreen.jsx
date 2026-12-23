import React, { useState } from "react";
import { useScrollTop } from "../../utils/extras";
import { INK, CLAY, CLAY_DARK, MUSTARD, CREAM, PAPER, PETROL, SAGE, SAGE_LIGHT } from "../../art/people";
import { homeTvEvening, homeTvDay, homePhoneEvening, homePhoneDay } from "../../art/scenes";
import { Stage, PhoneScene, Scene, Person, Face, Wordmark, WarmBackground, DISPLAY, at, useViewport } from "../warm/Art";
import HowToPlay from "../common/HowToPlay";
import { count } from "../../utils/words";

/* The home page: a cut through a building, every room is a kind of evening. Then "how do we play tonight", or joining with a code. */

const PARTY = ["מי אני?", "הפסיכולוג", "רמזים", "לקסיקון", "המתחזה", "קוביות", "החמישייה"];
const CARDS_URL = "https://sivanmahler-lab.github.io/card-games/";
const DAY_SKY = "#CFE2D6";
const h2 = { margin: 0, fontFamily: DISPLAY, fontWeight: 700, lineHeight: 1 };
const openLook = () => window.dispatchEvent(new Event("salon-settings"));

const WAYS = [
  { id: "tv", look: 1, color: MUSTARD, title: "דפדפן בטלוויזיה", desc: "פותחים את האתר בטלוויזיה החכמה, וכולם מצטרפים מהטלפונים." },
  { id: "mirror", look: 3, color: SAGE, title: "שיקוף מסך", desc: "פותחים במחשב או בטלפון ומשקפים לטלוויזיה." },
  { id: "solo", look: 2, color: CLAY, title: "טלפון אחד לכולם", desc: "בלי טלוויזיה. מעבירים טלפון אחד בין השחקנים." },
  { id: "practice", look: 5, color: SAGE_LIGHT, title: "אימון", desc: "לבד: חידון לקסיקון ואימון קוביות, עם שיא אישי." },
];

export default function EntryScreen({ onHost, onJoin, onSolo, onPractice, prefillCode, prefillName = "", saved, onResume, onForget, light }) {
  const [sub, setSub] = useState(prefillCode ? "join" : "home"); // home | ways | join
  const [code, setCode] = useState(prefillCode || "");
  const [name, setName] = useState(prefillName); // the name this phone used last time in this room (same seat back)
  const [help, setHelp] = useState(false);
  const { w, h } = useViewport();
  const wide = w > h && h >= 480;
  useScrollTop(sub);

  const start = (id) => (id === "solo" ? onSolo() : id === "practice" ? onPractice() : onHost(id));
  const forget = () => { if (window.confirm("למחוק את הערב השמור?")) onForget(); };
  const shared = { light, saved, onResume, forget, setSub, setHelp, code, setCode };

  return (
    <>
      {sub === "join" ? <Join {...{ code, setCode, name, setName, prefillName, onJoin }} onBack={() => setSub("home")} />
        : sub === "ways" ? <Ways wide={wide} start={start} onBack={() => setSub("home")} />
        : wide ? <HomeWide {...shared} /> : <HomePhone {...shared} />}
      {help && <HowToPlay onClose={() => setHelp(false)} />}
    </>
  );
}

const big = (bg, fg, border) => ({ background: bg, color: fg, border: `4px solid ${border || (bg === "transparent" ? fg : bg)}`, borderRadius: 12, font: "800 44px Heebo, sans-serif", padding: "13px 52px", cursor: "pointer", whiteSpace: "nowrap" });
const quiet = (fg) => ({ background: "transparent", border: 0, color: fg, font: "700 32px Heebo, sans-serif", padding: "12px 12px 16px", cursor: "pointer", textDecoration: "underline", textUnderlineOffset: 8, textDecorationThickness: 2, whiteSpace: "nowrap" });

function HomeWide({ light, saved, onResume, forget, setSub, setHelp }) {
  const sky = light ? DAY_SKY : PETROL;
  const ground = light ? PAPER : INK;
  const ink = light ? INK : CREAM;
  return (
    <Stage sides={(wider) => `linear-gradient(${sky} ${wider ? 82.5 : 50}%, ${ground} ${wider ? 82.5 : 50}%)`}>
      <Scene art={light ? homeTvDay : homeTvEvening} width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }} />
      <h1 style={{ ...at(1010, 16, 470), margin: 0 }}><Wordmark letters={ink} hole={sky} /></h1>
      <button onClick={() => setSub("ways")} style={{ ...at(1000, 336, 840, 480), display: "block", padding: "14px 40px", textAlign: "right", verticalAlign: "top", background: "transparent", border: 0, color: INK, cursor: "pointer", font: "800 42px Heebo, sans-serif" }}>
        <span style={{ display: "flex", flexDirection: "column", height: "100%" }}>
          <span role="heading" aria-level="2" style={{ ...h2, fontSize: 128 }}>סלון חברה</span>
          <span style={{ display: "flex", flexWrap: "wrap", gap: "0 32px", lineHeight: 1.16 }}>{PARTY.map((g) => <span key={g}>{g}</span>)}</span>
        </span>
      </button>
      <a href={CARDS_URL} style={{ ...at(540, 336, 440, 480), padding: "14px 32px", textDecoration: "none", color: CREAM }}>
        <h2 style={{ ...h2, fontSize: 112 }}>סלון קלפים</h2>
        <div style={{ fontSize: 42, lineHeight: 1.25 }}>וויסט, שישיות</div>
      </a>
      <div style={{ ...at(80, 336, 440, 170), padding: "14px 32px", color: INK }}>
        <h2 style={{ ...h2, fontSize: 112 }}>סלון רגוע</h2>
        <div style={{ fontSize: 40, lineHeight: 1.25 }}>בקרוב</div>
      </div>
      <div style={{ ...at(40, 904, 1840, 172), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 0 }}>
        <div style={{ display: "flex", justifyContent: "center", gap: 28 }}>
          {saved && <button onClick={onResume} style={big(light ? CLAY : MUSTARD, light ? PAPER : INK)}>המשך את הערב ({count(saved.room.players.length, "player")})</button>}
          <button onClick={() => setSub("ways")} style={saved ? big("transparent", ink, ink) : big(light ? CLAY : MUSTARD, light ? PAPER : INK)}>{saved ? "ערב חדש" : "פותחים ערב"}</button>
          <button onClick={() => setSub("join")} style={big("transparent", ink, ink)}>יש לי קוד</button>
        </div>
        <div style={{ display: "flex", justifyContent: "center", gap: 36, marginTop: 2 }}>
          <button onClick={() => setHelp(true)} style={quiet(ink)}>איך משחקים?</button>
          <button onClick={openLook} style={quiet(ink)} aria-label="הגדרות תצוגה">תצוגה וצליל</button>
          {saved && <button onClick={forget} style={quiet(ink)}>מחיקת הערב השמור</button>}
        </div>
      </div>
    </Stage>
  );
}

const btn = (bg, fg, border) => ({ background: bg, color: fg, border: `2px solid ${border || (bg === "transparent" ? fg : bg)}`, borderRadius: 12, fontWeight: 800, minHeight: "3.1rem", padding: "0 1rem" });

function HomePhone({ light, saved, onResume, forget, setSub, setHelp, code, setCode }) {
  const sky = light ? DAY_SKY : PETROL;
  const ground = light ? PAPER : INK;
  const ink = light ? INK : CREAM;
  const main = light ? btn(CLAY_DARK, PAPER) : btn(MUSTARD, INK);
  const rooms = [
    { y: 182, t: "סלון חברה", g: PARTY.join(", "), c: INK, onClick: () => setSub("ways") },
    { y: 344, t: "סלון קלפים", g: "וויסט, שישיות", c: CREAM, href: CARDS_URL },
    { y: 506, t: "סלון רגוע", g: "בקרוב", c: INK },
  ];
  return (
    <div className="salon-warm relative z-10 flex min-h-[100dvh] flex-col">
      <WarmBackground color={ground} />
      <div className="fixed inset-x-0 top-0 h-1/2" aria-hidden="true" style={{ background: sky }} />
      <div className="relative flex-1" style={{ background: `linear-gradient(${sky} 95%, ${ground} 95%)`, paddingTop: "env(safe-area-inset-top, 0px)" }}>
        <PhoneScene height={668}>
          <Scene art={light ? homePhoneDay : homePhoneEvening} width="390" height="844" viewBox="0 0 390 844" style={{ position: "absolute", left: 0, top: 0 }} />
          <h1 style={{ ...at(178, 20, 196), margin: 0 }}><Wordmark letters={ink} hole={sky} /></h1>
          {rooms.map((r) => {
            const Tag = r.href ? "a" : r.onClick ? "button" : "div";
            return (
              <Tag key={r.t} {...(r.href ? { href: r.href } : r.onClick ? { onClick: r.onClick } : {})} style={{ ...at(22, r.y, 346, 152), display: "block", padding: "4px 12px 0 164px", border: 0, background: "transparent", textAlign: "right", textDecoration: "none", color: r.c, fontFamily: "Heebo, sans-serif" }}>
                <span style={{ display: "flex", flexDirection: "column", height: "100%" }}>
                  <span role="heading" aria-level="2" style={{ ...h2, fontSize: 46 }}>{r.t}</span>
                  <span style={{ fontWeight: 700, fontSize: 15, lineHeight: 1.25 }}>{r.g}</span>
                </span>
              </Tag>
            );
          })}
        </PhoneScene>
      </div>
      <div className="sticky bottom-0 z-20" style={{ background: ground, borderTop: `3px solid ${light ? INK : CREAM}` }}>
        <div className="mx-auto flex max-w-[480px] flex-col gap-2.5 px-5 pt-3" style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 10px)" }}>
          <form className="flex gap-2.5" onSubmit={(e) => { e.preventDefault(); setSub("join"); }}>
            <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" dir="ltr" aria-label="קוד החדר" placeholder="קוד החדר" className="min-w-0 flex-[3] text-center text-xl font-black outline-none" style={{ ...btn(PAPER, INK, INK), padding: "0 .5rem" }} />
            <button type="submit" className="flex-[2] text-lg" style={main}>נכנסים</button>
          </form>
          {saved ? (
            <div className="flex gap-2.5">
              <button onClick={onResume} className="flex-[3] text-base" style={main}>המשך את הערב</button>
              <button onClick={() => setSub("ways")} className="flex-[2] text-base" style={btn("transparent", ink, ink)}>ערב חדש</button>
            </div>
          ) : (
            <button onClick={() => setSub("ways")} className="text-lg" style={btn("transparent", ink, ink)}>פותחים ערב חדש</button>
          )}
          <div className="flex justify-center gap-5 text-sm font-bold" style={{ color: ink }}>
            <button onClick={() => setHelp(true)} className="min-h-[36px] underline underline-offset-4">איך משחקים?</button>
            <button onClick={openLook} className="min-h-[36px] underline underline-offset-4" aria-label="הגדרות תצוגה">תצוגה וצליל</button>
            {saved && <button onClick={forget} className="min-h-[36px] underline underline-offset-4">מחיקת הערב</button>}
          </div>
        </div>
      </div>
    </div>
  );
}

function Ways({ wide, start, onBack }) {
  if (wide) {
    return (
      <Stage sides={() => CREAM}>
        <div style={{ ...at(60, 44, 1800), display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div role="heading" aria-level="1" style={{ ...h2, fontSize: 140 }}>איך משחקים הערב?</div>
          <button onClick={onBack} style={{ ...big("transparent", INK), padding: "14px 40px", fontSize: 38 }}>חזרה</button>
        </div>
        {WAYS.map((o, k) => (
          <button key={o.id} onClick={() => start(o.id)} style={{ ...at(1430 - k * 455, 230, 430, 800), padding: 0, border: `10px solid ${INK}`, borderRadius: 24, background: PAPER, color: INK, cursor: "pointer", overflow: "hidden", display: "block", textAlign: "center" }}>
            <span style={{ display: "flex", flexDirection: "column", height: 780 }}>
              <svg aria-hidden="true" width="410" height="410" viewBox="0 0 410 410" style={{ background: o.color, flex: "none" }}><circle cx="205" cy="210" r="165" fill={PAPER} opacity=".3" /><Person look={o.look} x={205} y={478} s={1.45} /></svg>
              <span style={{ height: 10, background: INK, flex: "none" }} />
              <span style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 16, padding: "0 22px" }}>
                <span style={{ ...h2, fontSize: o.title.length > 14 ? 72 : 84, whiteSpace: "nowrap" }}>{o.title}</span>
                <span style={{ font: "700 35px Heebo, sans-serif", lineHeight: 1.3 }}>{o.desc}</span>
              </span>
            </span>
          </button>
        ))}
      </Stage>
    );
  }
  return (
    <div className="salon-warm relative z-10 mx-auto flex min-h-[100dvh] max-w-md flex-col gap-3 px-4 py-4" style={{ color: INK, paddingTop: "calc(env(safe-area-inset-top, 0px) + 16px)" }}>
      <WarmBackground />
      <div className="relative flex items-center justify-between gap-3">
        <h1 style={{ ...h2, fontSize: "3rem" }}>איך משחקים הערב?</h1>
        <button onClick={onBack} className="shrink-0 text-base" style={btn("transparent", INK)}>חזרה</button>
      </div>
      {WAYS.map((o) => (
        <button key={o.id} onClick={() => start(o.id)} className="relative flex flex-1 items-stretch overflow-hidden text-right" style={{ border: `3px solid ${INK}`, borderRadius: 16, background: PAPER, minHeight: "7rem" }}>
          <span className="flex w-28 shrink-0 items-end justify-center" style={{ background: o.color, borderLeft: `3px solid ${INK}` }}><Face look={o.look} size="6.6rem" /></span>
          <span className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-3.5 py-2">
            <span style={{ ...h2, fontSize: "2.1rem" }}>{o.title}</span>
            <span className="text-[0.95rem] font-semibold leading-snug">{o.desc}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

function Join({ code, setCode, name, setName, prefillName, onJoin, onBack }) {
  const canJoin = code.trim().length > 0 && name.trim().length > 0;
  const field = { width: "100%", boxSizing: "border-box", background: PAPER, color: INK, border: `3px solid ${INK}`, borderRadius: 14, textAlign: "center", fontWeight: 800, outlineOffset: 2 };
  return (
    <div className="salon-warm relative z-10 mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center px-5 py-4" style={{ color: INK }}>
      <WarmBackground />
      <div className="relative">
        <div className="mx-auto mb-4 w-40"><Wordmark hole={CREAM} /></div>
        <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); if (canJoin) onJoin({ roomCode: code.trim(), name: name.trim(), traits: [] }); }}>
          <div>
            <label htmlFor="player-name" className="mb-3 block text-center" style={{ ...h2, fontSize: "2.6rem", lineHeight: 1.15 }}>מה השם שלכם?</label>
            <input id="player-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="כתבו כאן את השם" maxLength={16} className="px-4 py-3.5 text-2xl" style={field} />
          </div>
          <div>
            <label htmlFor="room-code" className="mb-1 block text-center text-base font-bold">קוד החדר, מהמסך הגדול</label>
            <input id="room-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="לדוגמה: 48273" inputMode="numeric" className="px-3.5 py-3 text-xl tracking-widest" style={{ ...field, borderWidth: 2 }} />
          </div>
          {prefillName && name.trim() === prefillName && <p className="text-center text-sm font-bold">הטלפון הזה כבר שיחק בחדר בשם הזה. ההצטרפות תחזיר אותך לאותו מקום עם הניקוד.</p>}
          <button type="submit" disabled={!canJoin} className="text-xl disabled:opacity-45" style={{ ...btn(CLAY_DARK, PAPER), minHeight: "4rem" }}>הצטרפות לחדר</button>
          <div className="flex justify-center gap-6 text-base font-bold">
            <button type="button" onClick={onBack} className="min-h-[44px] underline underline-offset-4">חזרה</button>
            <button type="button" onClick={openLook} className="min-h-[44px] underline underline-offset-4" aria-label="הגדרות תצוגה">תצוגה וצליל</button>
          </div>
        </form>
      </div>
    </div>
  );
}
