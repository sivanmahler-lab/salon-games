import React, { useEffect, useRef, useState } from "react";
import { useScrollTop } from "../../utils/extras";
import { INK, CLAY, CLAY_DARK, MUSTARD, CREAM, PAPER, PETROL, SAGE } from "../../art/people";
import { PARTY_ROOMS, CARD_ROOMS, CALM_ROOMS, WALLS, floor, sun } from "../../art/house";
import { kitchen, bell } from "../../art/kitchen";
import { storeroom, openSign, WOOD } from "../../art/storeroom";
import { DOOR_NOTE } from "../../utils/storeroom";
import { isWaiting, loadPlay } from "../../utils/riddle";
import { Stage, PhoneScene, Wordmark, WarmBackground, DISPLAY, at, useViewport } from "../warm/Art";
import HowToPlay from "../common/HowToPlay";
import { normalizeRoomCode } from "../../utils/roomSync";
import { CARDS_URL, TO_HOME, isCardCode } from "../../utils/nav";

/* The home page: the whole house. Every floor is a salon, every room on it is a game. First a salon is chosen, and the
   code comes inside it. Someone who already has a code presses the small button under the house. */

const DAY_SKY = "#CFE2D6";
const h2 = { margin: 0, fontFamily: DISPLAY, fontWeight: 700, lineHeight: 1 };
const raw = (html) => ({ dangerouslySetInnerHTML: { __html: html } });
const openLook = () => window.dispatchEvent(new Event("salon-settings"));

export default function EntryScreen({ onParty, onCalm, onKitchen, riddle, onStore, store, onJoin, onBackIn, onEnd, open, prefillCode, prefillName = "", light }) {
  const [sub, setSub] = useState(prefillCode ? "join" : "home"); // home | join
  const [code, setCode] = useState(prefillCode || "");
  const [name, setName] = useState(prefillName); // the name this phone used last time in this evening (same seat back)
  const [help, setHelp] = useState(false);
  const [sheet, setSheet] = useState(false);
  const { w, h } = useViewport();
  const wide = w > h && h >= 480;
  useScrollTop(sub);

  const useCode = (c) => {
    setSheet(false);
    if (isCardCode(c)) { window.location.href = `${CARDS_URL}?room=${encodeURIComponent(normalizeRoomCode(c))}`; return; }
    setCode(normalizeRoomCode(c));
    setSub("join");
  };
  const floors = [
    { id: "party", title: "סלון חברה", note: open ? "ערב פתוח" : "7 משחקים", ids: PARTY_ROOMS, bg: MUSTARD, fg: INK, onClick: onParty },
    { id: "cards", title: "סלון קלפים", note: "2 משחקים", ids: CARD_ROOMS, bg: CLAY, fg: CREAM, href: CARDS_URL },
    { id: "calm", title: "סלון רגוע", note: "5 משחקים", ids: CALM_ROOMS, bg: SAGE, fg: INK, onClick: onCalm },
  ];
  const waiting = isWaiting(riddle);
  const cook = { onClick: onKitchen, waiting, note: waiting ? "חידה חדשה" : riddle?.isToday && loadPlay(riddle.date).end ? "להיום פתרנו" : "מה מתבשל?" };
  const annex = [
    { id: "kitchen", title: "המטבח", ...cook, sign: cook.waiting && bell, bg: PETROL, art: kitchen },
    { id: "store", title: "המחסן", onClick: onStore, note: DOOR_NOTE[store.state], sign: store.state === "open" && openSign, bg: WOOD, art: (w, h) => storeroom(w, h, { open: store.state === "open" }) },
  ];
  const shared = { light, floors, annex, open, onBackIn, onEnd, onCode: () => setSheet(true), onHelp: () => setHelp(true) };

  if (sub === "join") return <Join {...{ code, setCode, name, setName, prefillName, onJoin }} onBack={() => setSub("home")} />;
  return (
    <>
      {wide ? <HomeWide {...shared} /> : <HomePhone {...shared} />}
      {sheet && <CodeSheet onUse={useCode} onClose={() => setSheet(false)} />}
      {help && <HowToPlay onClose={() => setHelp(false)} />}
    </>
  );
}

// A floor is one big button, or a link, into the lobby of its salon.
function Floor({ f, children, ...rest }) {
  const Tag = f.href ? "a" : "button";
  return <Tag data-floor={f.id} aria-label={`${f.title}, ${f.note}`} {...(f.href ? { href: f.href } : { onClick: f.onClick })} {...rest}>{children}</Tag>;
}

// The small rooms beside the salons: the kitchen (one riddle a day; the sign is on it as long as today's was not answered on
// this device) and the storeroom (games for one evening; the sign is on it while it is open).
function SideRoom({ room, w, h, band, sign, style }) {
  return (
    <button data-floor={room.id} onClick={room.onClick} aria-label={`${room.title}, ${room.note}`} style={{ display: "flex", border: 0, ...style, background: INK, color: CREAM, cursor: "pointer", textAlign: "right", fontFamily: "Heebo, sans-serif" }}>
      {band}
      <svg aria-hidden="true" width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ flex: "none" }} {...raw(room.art(w, h))} />
      {room.sign && <svg data-sign={room.id} aria-hidden="true" viewBox="-34 -34 68 68" width={sign} height={sign} className="salon-urgent" style={{ position: "absolute", left: -sign * 0.2, top: -sign * 0.3 }} {...raw(room.sign)} />}
    </button>
  );
}

function HomeWide({ light, floors, annex, open, onBackIn, onEnd, onCode, onHelp }) {
  const sky = light ? DAY_SKY : PETROL;
  const ground = light ? PAPER : INK;
  const ink = light ? INK : CREAM;
  const wall = light ? PAPER : CREAM;
  const line = (bg, fg) => ({ background: bg, color: fg, border: `4px solid ${bg === "transparent" ? fg : bg}`, borderRadius: 12, font: "800 36px Heebo, sans-serif", padding: "10px 38px", cursor: "pointer", whiteSpace: "nowrap" });
  const quiet = { background: "transparent", border: 0, color: ink, font: "700 32px Heebo, sans-serif", padding: "12px", cursor: "pointer", textDecoration: "underline", textUnderlineOffset: 8, textDecorationThickness: 2, whiteSpace: "nowrap" };
  return (
    <Stage sides={(wider) => `linear-gradient(${sky} ${wider ? 89 : 50}%, ${ground} ${wider ? 89 : 50}%)`}>
      <svg aria-hidden="true" width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}
        {...raw(`<rect width="1920" height="1080" fill="${sky}"/><rect y="962" width="1920" height="118" fill="${ground}"/><rect x="28" y="50" width="1364" height="912" fill="${wall}"/><rect x="8" y="34" width="1404" height="24" fill="${INK}"/>${light ? sun(1490, 598, 44) : ""}<rect x="1430" y="602" width="462" height="360" fill="${wall}"/><rect x="1414" y="586" width="494" height="20" fill="${INK}"/>`)} />
      <h1 style={{ ...at(1462, 70, 410), margin: 0 }}><Wordmark letters={ink} hole={sky} /></h1>
      <div style={{ ...at(1430, 344, 442), color: ink }}>
        <div style={{ fontSize: 50, lineHeight: 1.15 }}>לאיזה סלון נכנסים הערב?</div>
        <div style={{ fontWeight: 700, fontSize: 34, lineHeight: 1.25, marginTop: 16 }}>כל קומה היא סלון.<br />כל חדר הוא משחק.</div>
      </div>
      {floors.map((f, k) => (
        <Floor key={f.id} f={f} style={{ ...at(40, 70 + k * 296, 1340, 290), display: "flex", padding: 0, border: 0, background: INK, color: f.fg, textDecoration: "none", cursor: "pointer", textAlign: "right", fontFamily: "Heebo, sans-serif" }}>
          <span style={{ width: 328, height: 278, margin: "6px 6px 6px 0", background: f.bg, display: "flex", flexDirection: "column", justifyContent: "center", gap: 8, paddingRight: 26, flex: "none" }}>
            <span role="heading" aria-level="2" style={{ ...h2, fontSize: 92, whiteSpace: "nowrap" }}>{f.title}</span>
            <span style={{ fontWeight: 800, fontSize: 40, lineHeight: 1.2 }}>{f.note}</span>
          </span>
          <svg aria-hidden="true" width="1000" height="278" viewBox="0 0 1000 278" style={{ margin: 6, flex: "none" }} {...raw(floor(f.ids, WALLS[f.id], 1000, 278, { name: { cards: 62, calm: 34 }[f.id] || 42, fg: f.fg }))} />
        </Floor>
      ))}
      {annex.map((room, k) => (
        <SideRoom key={room.id} room={room} w={438} h={96} sign={78} style={{ ...at(1436, 614 + k * 174, 450, 168), flexDirection: "column", gap: 6, padding: 6 }} band={
          <span style={{ height: 54, width: 438, boxSizing: "border-box", padding: `0 20px 0 ${room.sign ? 66 : 20}px`, background: room.bg, display: "flex", alignItems: "center", justifyContent: "space-between", flex: "none" }}>
            <span role="heading" aria-level="2" style={{ ...h2, fontSize: 60, whiteSpace: "nowrap" }}>{room.title}</span>
            <span style={{ fontWeight: 800, fontSize: 31, whiteSpace: "nowrap" }}>{room.note}</span>
          </span>} />
      ))}
      <div style={{ ...at(28, 972, 1364, 96), display: "flex", alignItems: "center", justifyContent: "center", gap: 28 }}>
        {open && <button onClick={onBackIn} style={line(light ? CLAY_DARK : MUSTARD, light ? PAPER : INK)}>חזרה לערב</button>}
        <button onClick={onCode} style={line("transparent", ink)}>יש לי קוד</button>
      </div>
      <div style={{ ...at(1400, 972, 500, 96), display: "flex", alignItems: "center", justifyContent: "center", gap: 14 }}>
        <button onClick={onHelp} style={{ ...quiet, fontSize: 30 }}>איך משחקים?</button>
        {open?.host ? <button onClick={onEnd} style={{ ...quiet, fontSize: 30 }}>סיום הערב</button> : <button onClick={openLook} style={{ ...quiet, fontSize: 30 }} aria-label="הגדרות תצוגה">תצוגה וצליל</button>}
      </div>
    </Stage>
  );
}

const btn = (bg, fg, border) => ({ background: bg, color: fg, border: `2px solid ${border || (bg === "transparent" ? fg : bg)}`, borderRadius: 12, fontWeight: 800, minHeight: "3.1rem", padding: "0 1rem" });

function HomePhone({ light, floors, annex, open, onBackIn, onEnd, onCode, onHelp }) {
  const sky = light ? DAY_SKY : PETROL;
  const ground = light ? PAPER : INK;
  const ink = light ? INK : CREAM;
  const wall = light ? PAPER : CREAM;
  return (
    <div className="salon-warm relative z-10 flex min-h-[100dvh] flex-col">
      <WarmBackground color={ground} />
      <div className="fixed inset-x-0 top-0 h-1/2" aria-hidden="true" style={{ background: sky }} />
      <div className="relative flex-1" style={{ background: `linear-gradient(${sky} 95%, ${ground} 95%)`, paddingTop: "env(safe-area-inset-top, 0px)" }}>
        <PhoneScene height={722}>
          <svg aria-hidden="true" width="390" height="722" viewBox="0 0 390 722" style={{ position: "absolute", left: 0, top: 0 }}
            {...raw(`${sun(66, 66, 44)}<rect x="12" y="112" width="366" height="610" fill="${wall}"/><rect x="4" y="104" width="382" height="10" fill="${INK}"/>`)} />
          <h1 style={{ ...at(226, 12, 134), margin: 0 }}><Wordmark letters={ink} hole={sky} /></h1>
          {annex.map((room, k) => (
            <SideRoom key={room.id} room={room} w={180} h={72} sign={44} style={{ ...at(20, k ? 634 : 122, 350, 80), gap: 4, padding: 4 }} band={
              <span style={{ width: 158, height: 72, boxSizing: "border-box", padding: "0 12px", background: room.bg, display: "flex", flexDirection: "column", justifyContent: "center", gap: 3, flex: "none" }}>
                <span role="heading" aria-level="2" style={{ ...h2, fontSize: 40 }}>{room.title}</span>
                <span style={{ fontWeight: 800, fontSize: 17, lineHeight: 1.2, whiteSpace: "nowrap" }}>{room.note}</span>
              </span>} />
          ))}
          {floors.map((f, k) => (
            <Floor key={f.id} f={f} style={{ ...at(20, 208 + k * 142, 350, 136), display: "flex", flexDirection: "column", gap: 4, padding: 4, border: 0, background: INK, color: f.fg, textDecoration: "none", textAlign: "right", fontFamily: "Heebo, sans-serif" }}>
              <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: f.bg, height: 48, padding: "0 12px", flex: "none" }}>
                <span role="heading" aria-level="2" style={{ ...h2, fontSize: 42 }}>{f.title}</span>
                <span style={{ fontWeight: 800, fontSize: 17 }}>{f.note}</span>
              </span>
              <svg aria-hidden="true" width="342" height="76" viewBox="0 0 342 76" style={{ flex: "none" }} {...raw(floor(f.ids, WALLS[f.id], 342, 76, { fg: f.fg, gap: 4 }))} />
            </Floor>
          ))}
        </PhoneScene>
      </div>
      <div className="sticky bottom-0 z-20" style={{ background: ground, borderTop: `3px solid ${light ? INK : CREAM}` }}>
        <div className="mx-auto flex max-w-[480px] flex-col items-center gap-1.5 px-5 pt-2.5" style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 8px)" }}>
          <div className="flex w-full justify-center gap-2.5">
            {open && <button onClick={onBackIn} className="flex-1 text-lg" style={light ? btn(CLAY_DARK, PAPER) : btn(MUSTARD, INK)}>חזרה לערב</button>}
            <button onClick={onCode} className="text-base" style={{ ...btn("transparent", ink, ink), minHeight: "2.9rem", padding: "0 1.7rem" }}>יש לי קוד</button>
          </div>
          <div className="flex justify-center gap-5 text-sm font-bold" style={{ color: ink }}>
            <button onClick={onHelp} className="min-h-[36px] underline underline-offset-4">איך משחקים?</button>
            <button onClick={openLook} className="min-h-[36px] underline underline-offset-4" aria-label="הגדרות תצוגה">תצוגה וצליל</button>
            {open?.host && <button onClick={onEnd} className="min-h-[36px] underline underline-offset-4">סיום הערב</button>}
          </div>
        </div>
      </div>
    </div>
  );
}

/* The code opens from the small button. It looks like a place to write in: white, square, with a line under every sign. */
export function CodeSheet({ onUse, onClose }) {
  const [code, setCode] = useState("");
  const [wrong, setWrong] = useState(false);
  const box = useRef(null);
  const { w, h } = useViewport();
  const k = w > h ? Math.max(1, Math.min(2.4, h / 640)) : 1; // on a TV it is read from the sofa
  useEffect(() => { box.current?.focus(); }, []);
  useEffect(() => {
    const f = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [onClose]);
  const c = normalizeRoomCode(code);
  const go = (e) => { e.preventDefault(); if (/^\d{5}$/.test(c) || isCardCode(c)) onUse(c); else setWrong(true); };
  return (
    <div className="salon-warm fixed inset-0 z-[90] flex items-end justify-center md:items-center" style={{ background: "rgba(43,24,16,.6)" }} onClick={onClose}>
      <form role="dialog" aria-label="יש לי קוד" onClick={(e) => e.stopPropagation()} onSubmit={go} className="flex w-full max-w-md flex-col gap-3 rounded-t-3xl p-6 md:rounded-3xl" style={{ background: CREAM, color: INK, border: `3px solid ${INK}`, paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 22px)", transform: k > 1 ? `scale(${k})` : undefined }}>
        <label htmlFor="evening-code" style={{ ...h2, fontSize: "2.7rem" }}>קוד הערב</label>
        <p id="evening-code-from" className="text-base font-bold leading-snug">הקוד שעל הטלוויזיה, או שקיבלתם ממי שפתח את המשחק.</p>
        <input ref={box} id="evening-code" value={code} onChange={(e) => { setCode(e.target.value.slice(0, 9)); setWrong(false); }} dir="ltr" autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-describedby="evening-code-from" aria-invalid={wrong} placeholder="_ _ _ _ _" className="w-full text-center text-4xl font-extrabold outline-none" style={{ background: "#fff", color: INK, border: `2px solid ${INK}`, borderBottomWidth: 6, borderRadius: 4, height: "5rem", letterSpacing: code ? ".18em" : 0, caretColor: CLAY }} />
        {wrong && <p role="alert" className="text-base font-extrabold" style={{ color: CLAY_DARK }}>הקוד הוא 5 ספרות בסלון החברה, או 6 אותיות וספרות בסלון הקלפים.</p>}
        <div className="flex gap-2.5">
          <button type="submit" disabled={!c} className="flex-[2] text-lg disabled:opacity-50" style={{ ...btn(CLAY_DARK, PAPER), minHeight: "3.5rem" }}>נכנסים</button>
          <button type="button" onClick={onClose} className="flex-1 text-base" style={{ ...btn("transparent", INK), minHeight: "3.5rem" }}>סגירה</button>
        </div>
      </form>
    </div>
  );
}

function Join({ code, setCode, name, setName, prefillName, onJoin, onBack }) {
  const canJoin = code.trim().length > 0 && name.trim().length > 0;
  const field = { width: "100%", boxSizing: "border-box", background: "#fff", color: INK, border: `2px solid ${INK}`, borderBottomWidth: 6, borderRadius: 4, textAlign: "center", fontWeight: 800, outlineOffset: 2 };
  return (
    <div className="salon-warm relative z-10 mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center px-5 py-4" style={{ color: INK }}>
      <WarmBackground />
      <div className="relative">
        <div className="mx-auto mb-4 w-40"><Wordmark hole={CREAM} /></div>
        <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); if (canJoin) onJoin({ roomCode: code.trim(), name: name.trim(), traits: [] }); }}>
          <div>
            <label htmlFor="player-name" className="mb-4 block text-center" style={{ ...h2, fontSize: "2.6rem", lineHeight: 1.15 }}>מה השם שלכם?</label>
            <input id="player-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="כתבו כאן את השם" maxLength={16} className="px-4 py-3.5 text-2xl" style={field} />
          </div>
          <div>
            <label htmlFor="room-code" className="mb-1 block text-center text-base font-bold">קוד הערב, מהמסך הגדול</label>
            <input id="room-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="לדוגמה: 48273" inputMode="numeric" className="px-3.5 py-3 text-xl tracking-widest" style={{ ...field, borderBottomWidth: 4 }} />
          </div>
          {prefillName && name.trim() === prefillName && <p className="text-center text-sm font-bold">הטלפון הזה כבר שיחק הערב בשם הזה. ההצטרפות תחזיר אותך לאותו מקום עם הניקוד.</p>}
          <button type="submit" disabled={!canJoin} className="text-xl disabled:opacity-45" style={{ ...btn(CLAY_DARK, PAPER), minHeight: "4rem" }}>הצטרפות לערב</button>
          <div className="flex justify-center gap-6 text-base font-bold">
            <button type="button" onClick={onBack} className="min-h-[44px] underline underline-offset-4">{TO_HOME}</button>
            <button type="button" onClick={openLook} className="min-h-[44px] underline underline-offset-4" aria-label="הגדרות תצוגה">תצוגה וצליל</button>
          </div>
        </form>
      </div>
    </div>
  );
}
