import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useScrollTop } from "../../utils/extras";
import { INK, CLAY, CLAY_DARK, MUSTARD, CREAM, PAPER, PETROL, SAGE } from "../../art/people";
import { PARTY_ROOMS, CARD_ROOMS, CALM_ROOMS, WALLS, floor, sun } from "../../art/house";
import { kitchen, bell } from "../../art/kitchen";
import { washroom, AQUA } from "../../art/washroom";
import { storeroom, openSign, WOOD } from "../../art/storeroom";
import { DOOR_NOTE, STORE_LINE } from "../../utils/storeroom";
import { isWaiting } from "../../utils/riddle";
import { Stage, PhoneScene, Wordmark, WarmBackground, DISPLAY, at, useViewport } from "../warm/Art";
import HowToPlay from "../common/HowToPlay";
import { normalizeRoomCode } from "../../utils/roomSync";
import { sendNote, NOTE_MAX } from "../../utils/notify";
import { CARDS_URL, TO_HOME, isCardCode } from "../../utils/nav";

/* The home page: the whole house. Every floor is a salon, every room on it is a game. First a salon is chosen, and the
   code comes inside it. Someone who already has a code presses the small button under the house. */

const DAY_SKY = "#CFE2D6";
const h2 = { margin: 0, fontFamily: DISPLAY, fontWeight: 700, lineHeight: 1 };
const raw = (html) => ({ dangerouslySetInnerHTML: { __html: html } });
const COG = "M-2.12 -7.92L-1.85 -11.05L1.85 -11.05L2.12 -7.92L4.10 -7.10L6.50 -9.12L9.12 -6.50L7.10 -4.10L7.92 -2.12L11.05 -1.85L11.05 1.85L7.92 2.12L7.10 4.10L9.12 6.50L6.50 9.12L4.10 7.10L2.12 7.92L1.85 11.05L-1.85 11.05L-2.12 7.92L-4.10 7.10L-6.50 9.12L-9.12 6.50L-7.10 4.10L-7.92 2.12L-11.05 1.85L-11.05 -1.85L-7.92 -2.12L-7.10 -4.10L-9.12 -6.50L-6.50 -9.12L-4.10 -7.10zM0-3.9A3.9 3.9 0 1 0 .01-3.9z";
// The look and the sound of the site: a cogwheel, on every screen that has it.
export const LookButton = ({ size = 24, ...rest }) => <button type="button" onClick={openLook} aria-label="הגדרות תצוגה וצליל" {...rest}><svg aria-hidden="true" width={size} height={size} viewBox="-12 -12 24 24"><path fillRule="evenodd" fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" d={COG} /></svg></button>;
const openLook = () => window.dispatchEvent(new Event("salon-settings"));

export default function EntryScreen({ onParty, onCalm, onKitchen, riddle, onStore, store, onWashroom, onJoin, onBackIn, onEnd, open, prefillCode, prefillName = "", light }) {
  const [sub, setSub] = useState(prefillCode ? "join" : "home"); // home | join
  const [code, setCode] = useState(prefillCode || "");
  const [name, setName] = useState(prefillName); // the name this phone used last time in this evening (same seat back)
  const [help, setHelp] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [noting, setNoting] = useState(false);
  const [draft, setDraft] = useState(""); // stays when the box is closed before sending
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
    { id: "party", title: "סלון חברה", note: open ? "ערב פתוח" : "כולם משחקים יחד", ids: PARTY_ROOMS, bg: MUSTARD, fg: INK, onClick: onParty },
    { id: "cards", title: "סלון קלפים", note: "3 משחקים", ids: CARD_ROOMS, bg: CLAY, fg: CREAM, href: CARDS_URL },
    { id: "calm", title: "סלון רגוע", note: "משחקים בטעם של פעם", ids: CALM_ROOMS, bg: SAGE, fg: INK, onClick: onCalm },
  ];
  const waiting = isWaiting(riddle);
  const cook = { onClick: onKitchen, waiting, note: riddle?.isToday && !waiting ? "להיום פתרנו" : "חידה יומית" };
  const annex = [
    { id: "kitchen", title: "המטבח", ...cook, sign: cook.waiting && bell, bg: PETROL, art: kitchen },
    { id: "store", title: "המחסן", line: STORE_LINE, onClick: onStore, note: DOOR_NOTE[store.state], sign: store.state === "open" && openSign, bg: WOOD, art: (w, h) => storeroom(w, h, { open: store.state === "open" }) },
  ];
  // On the floor of the cards, a third of it: the games to play alone.
  const wc = { id: "washroom", title: "בשירותים", note: "משחקים לבד", onClick: onWashroom, bg: AQUA, fg: INK, art: washroom };
  const shared = { light, floors, wc, annex, open, onBackIn, onEnd, onCode: () => setSheet(true), onHelp: () => setHelp(true), onNote: () => setNoting(true) };

  if (sub === "join") return <Join {...{ code, setCode, name, setName, prefillName, onJoin }} onBack={() => setSub("home")} />;
  return (
    <>
      {wide ? <HomeWide {...shared} /> : <HomePhone {...shared} />}
      {sheet && <CodeSheet onUse={useCode} onClose={() => setSheet(false)} />}
      {noting && <NoteSheet {...{ draft, setDraft }} onClose={() => setNoting(false)} />}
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
// A paper sign on two cords, a little crooked: these words are replaced every time that something else happens in the room.
function Hanging({ text, size, style }) {
  const cord = { position: "absolute", bottom: "100%", width: Math.max(2, size * 0.13), height: size * 0.8, background: CREAM };
  return (
    <span data-hanging="" aria-hidden="true" style={{ position: "absolute", transform: "rotate(-3deg)", padding: ".28em .55em", background: MUSTARD, color: INK, border: `${Math.max(2, size * 0.13)}px solid ${INK}`, borderRadius: 3, fontWeight: 800, fontSize: size, lineHeight: 1.05, whiteSpace: "nowrap", ...style }}>
      <span style={{ ...cord, right: "14%" }} /><span style={{ ...cord, left: "14%" }} />{text}
    </span>
  );
}
function SideRoom({ room, w, h, band, sign, hanging, style }) {
  return (
    <button data-floor={room.id} onClick={room.onClick} aria-label={[room.title, room.line, room.note].filter(Boolean).join(", ")} style={{ display: "flex", border: 0, ...style, background: INK, color: room.fg || CREAM, cursor: "pointer", textAlign: "right", fontFamily: "Heebo, sans-serif" }}>
      {band}
      <svg aria-hidden="true" width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ flex: "none" }} {...raw(room.art(w, h))} />
      {hanging}
      {room.sign && <svg data-sign={room.id} aria-hidden="true" viewBox="-34 -34 68 68" width={sign} height={sign} className="salon-urgent" style={{ position: "absolute", left: -sign * 0.2, top: -sign * 0.3 }} {...raw(room.sign)} />}
    </button>
  );
}

function HomeWide({ light, floors, wc, annex, open, onBackIn, onEnd, onCode, onHelp, onNote }) {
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
        <Floor key={f.id} f={f} style={{ ...at(f.id === "cards" ? 490 : 40, 70 + k * 296, f.id === "cards" ? 890 : 1340, 290), display: "flex", padding: 0, border: 0, background: INK, color: f.fg, textDecoration: "none", cursor: "pointer", textAlign: "right", fontFamily: "Heebo, sans-serif" }}>
          <span style={{ width: 328, height: 278, margin: "6px 6px 6px 0", background: f.bg, display: "flex", flexDirection: "column", justifyContent: "center", gap: 8, paddingRight: 26, flex: "none" }}>
            <span role="heading" aria-level="2" style={{ ...h2, fontSize: 92, whiteSpace: "nowrap" }}>{f.title}</span>
            <span style={{ fontWeight: 800, fontSize: 40, lineHeight: 1.2, textWrap: "balance" }}>{f.note}</span>
          </span>
          <svg aria-hidden="true" width={f.id === "cards" ? 550 : 1000} height="278" viewBox={`0 0 ${f.id === "cards" ? 550 : 1000} 278`} style={{ margin: 6, flex: "none" }} {...raw(floor(f.ids, WALLS[f.id], f.id === "cards" ? 550 : 1000, 278, { name: { cards: 62, calm: 34 }[f.id] || 42, fg: f.fg }))} />
        </Floor>
      ))}
      <SideRoom room={wc} w={432} h={146} style={{ ...at(40, 366, 444, 290), flexDirection: "column", gap: 6, padding: 6 }} band={
        <span style={{ height: 126, width: 432, boxSizing: "border-box", padding: "0 20px", background: wc.bg, display: "flex", flexDirection: "column", justifyContent: "center", gap: 4, flex: "none" }}>
          <span role="heading" aria-level="2" style={{ ...h2, fontSize: 72, whiteSpace: "nowrap" }}>{wc.title}</span>
          <span style={{ fontWeight: 800, fontSize: 36, lineHeight: 1.15, whiteSpace: "nowrap" }}>{wc.note}</span>
        </span>} />
      {annex.map((room, k) => (
        <SideRoom key={room.id} room={room} w={438} h={room.line ? 64 : 80} sign={78} hanging={room.line && <Hanging text={room.note} size={28} style={{ left: room.sign ? 66 : 22, top: 15 }} />} style={{ ...at(1436, 614 + k * 158, 450, room.line ? 184 : 152), flexDirection: "column", gap: 6, padding: 6 }} band={
          <span style={{ height: room.line ? 102 : 54, width: 438, flexWrap: "wrap", alignContent: "center", boxSizing: "border-box", padding: `0 20px 0 ${room.sign ? 66 : 20}px`, background: room.bg, display: "flex", alignItems: "center", justifyContent: "space-between", flex: "none" }}>
            <span role="heading" aria-level="2" style={{ ...h2, fontSize: 60, whiteSpace: "nowrap" }}>{room.title}</span>
            {!room.line && <span style={{ fontWeight: 800, fontSize: 31, whiteSpace: "nowrap" }}>{room.note}</span>}
            {room.line && <span style={{ flexBasis: "100%", fontWeight: 800, fontSize: 30, lineHeight: "36px", whiteSpace: "nowrap" }}>{room.line}</span>}
          </span>} />
      ))}
      <div style={{ ...at(28, 972, 1864, 96), display: "flex", alignItems: "center", gap: 28 }}>
        <button onClick={onCode} style={line("transparent", ink)}>יש לי קוד</button>
        {open && <button onClick={onBackIn} style={line(light ? CLAY_DARK : MUSTARD, light ? PAPER : INK)}>חזרה לערב</button>}
        <div style={{ marginRight: "auto", display: "flex", alignItems: "center", gap: 24 }}>
          {open?.host && <button onClick={onEnd} style={{ ...quiet, fontSize: 30 }}>סיום הערב</button>}
          <button onClick={onNote} style={{ ...quiet, fontSize: 30 }}>הערות ובקשות</button>
          <button onClick={onHelp} style={{ ...quiet, fontSize: 30 }}>איך משחקים?</button>
          <LookButton size={46} style={{ ...quiet, display: "flex", padding: 10 }} />
        </div>
      </div>
    </Stage>
  );
}

const btn = (bg, fg, border) => ({ background: bg, color: fg, border: `2px solid ${border || (bg === "transparent" ? fg : bg)}`, borderRadius: 12, fontWeight: 800, minHeight: "3.1rem", padding: "0 1rem" });

/* The whole house is always seen without scrolling: the floors and the small rooms share whatever height the phone leaves
   (a browser takes a part of it for its own bars). The measures are of a 390-wide drawing. */
const LEAST = 460, MOST = 800;
function HomePhone({ light, floors, wc, annex, open, onBackIn, onEnd, onCode, onHelp, onNote }) {
  const sky = light ? DAY_SKY : PETROL;
  const ground = light ? PAPER : INK;
  const ink = light ? INK : CREAM;
  const wall = light ? PAPER : CREAM;
  const { w } = useViewport();
  const k = Math.min(w, 480) / 390;
  const box = useRef(null);
  const [room, setRoom] = useState(640);
  useLayoutEffect(() => {
    const read = () => setRoom(box.current.clientHeight);
    read();
    const o = new ResizeObserver(read);
    o.observe(box.current);
    return () => o.disconnect();
  }, []);
  const H = Math.floor(Math.max(LEAST, Math.min(MOST, room / k)));
  const roof = Math.round(Math.min(104, 58 + Math.max(0, H - 560) * 0.24)); // the sky with the name above the house
  const gap = H < 600 ? 5 : 7;
  const free = H - roof - 18 - gap * 4 - 8;
  const side = Math.round(free * 0.135), tall = Math.floor((free - side * 2) / 3); // a small room, a floor
  const strip = Math.min(48, Math.round(tall * 0.36)), art = tall - strip - 12;
  const name = Math.min(42, strip - 2);
  const tops = [0, 1, 2].map((n) => roof + 18 + side + gap + n * (tall + gap));
  const logo = Math.round((roof - 8) * 1.4);
  const wcBand = strip + 14; // its name, and a line under it
  const third = 116, cards = 350 - third - 5; // the washroom, and what is left to the cards
  const small = { color: ink, minHeight: 44, fontSize: ".84rem" };
  return (
    <div className="salon-warm relative z-10 flex h-[100dvh] flex-col">
      <WarmBackground color={ground} />
      <div className="shrink-0" style={{ background: sky, height: "env(safe-area-inset-top, 0px)" }} />
      <div ref={box} className="flex flex-1 flex-col justify-end" style={{ minHeight: LEAST * k, background: `linear-gradient(${sky} calc(100% - 36px), ${ground} calc(100% - 36px))` }}>
        <PhoneScene height={H}>
          <svg aria-hidden="true" width="390" height={H} viewBox={`0 0 390 ${H}`} style={{ position: "absolute", left: 0, top: 0 }}
            {...raw(`${sun(60, roof * 0.62, roof * 0.42)}<rect x="12" y="${roof + 8}" width="366" height="${H - roof - 8}" fill="${wall}"/><rect x="4" y="${roof}" width="382" height="10" fill="${INK}"/>`)} />
          <h1 style={{ ...at(366 - logo, 4, logo), margin: 0 }}><Wordmark letters={ink} hole={sky} /></h1>
          {annex.map((x, n) => (
            <SideRoom key={x.id} room={x} w={x.line ? 128 : 180} h={side - 8} sign={40} hanging={x.line && <Hanging text={x.note} size={13.5} style={{ left: 68, top: 15, transform: "translateX(-50%) rotate(-3deg)" }} />} style={{ ...at(20, n ? tops[2] + tall + gap : roof + 18, 350, side), gap: 4, padding: 4 }} band={
              <span style={{ width: x.line ? 210 : 158, height: side - 8, boxSizing: "border-box", padding: "0 12px", background: x.bg, display: "flex", flexDirection: "column", justifyContent: "center", gap: side > 66 ? 3 : 0, flex: "none" }}>
                <span style={{ display: "flex", flexDirection: "column", gap: side > 66 && !x.line ? 3 : 0 }}>
                  <span role="heading" aria-level="2" style={{ ...h2, fontSize: Math.min(40, (side - 8) * 0.55) }}>{x.title}</span>
                  {!x.line && <span style={{ fontWeight: 800, fontSize: Math.min(17, (side - 8) * 0.3), lineHeight: 1.15, whiteSpace: "nowrap" }}>{x.note}</span>}
                </span>
                {x.line && <span style={{ fontWeight: 800, fontSize: Math.min(16, (side - 8) * 0.29), lineHeight: 1.35, whiteSpace: "nowrap" }}>{x.line}</span>}
              </span>} />
          ))}
          {floors.map((f, n) => { const fw = f.id === "cards" ? cards : 350; return (
            <Floor key={f.id} f={f} style={{ ...at(370 - fw, tops[n], fw, tall), display: "flex", flexDirection: "column", gap: 4, padding: 4, border: 0, background: INK, color: f.fg, textDecoration: "none", textAlign: "right", fontFamily: "Heebo, sans-serif" }}>
              <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: f.bg, height: strip, padding: "0 12px", flex: "none", whiteSpace: "nowrap" }}>
                <span role="heading" aria-level="2" style={{ ...h2, fontSize: fw < 350 ? Math.min(36, name) : name }}>{f.title}</span>
                <span style={{ fontWeight: 800, fontSize: fw < 350 ? 15 : 17 }}>{f.note}</span>
              </span>
              <svg aria-hidden="true" width={fw - 8} height={art} viewBox={`0 0 ${fw - 8} ${art}`} style={{ flex: "none" }} {...raw(floor(f.ids, WALLS[f.id], fw - 8, art, { fg: f.fg, gap: 4 }))} />
            </Floor>
          ); })}
          <SideRoom room={wc} w={third - 8} h={tall - wcBand - 12} style={{ ...at(20, tops[1], third, tall), flexDirection: "column", gap: 4, padding: 4 }} band={
            <span style={{ width: third - 8, height: wcBand, background: wc.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, flex: "none" }}>
              <span role="heading" aria-level="2" style={{ ...h2, fontSize: Math.min(34, name - 4), whiteSpace: "nowrap" }}>{wc.title}</span>
              <span style={{ fontWeight: 800, fontSize: 15, lineHeight: 1.1, whiteSpace: "nowrap" }}>{wc.note}</span>
            </span>} />
        </PhoneScene>
      </div>
      <nav data-foot="" className="shrink-0" style={{ background: ground, borderTop: `3px solid ${light ? INK : CREAM}`, paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>
        <div className="mx-auto flex max-w-[480px] flex-wrap items-center justify-between gap-x-2 px-3 py-1 font-bold">
          <button onClick={onCode} style={{ ...btn("transparent", ink, ink), minHeight: 44, padding: "0 .75rem", fontSize: ".875rem", whiteSpace: "nowrap" }}>יש לי קוד</button>
          {open && <button onClick={onBackIn} className="flex-1 text-base" style={{ ...(light ? btn(CLAY_DARK, PAPER) : btn(MUSTARD, INK)), minHeight: 44, whiteSpace: "nowrap" }}>חזרה לערב</button>}
          <div className="mr-auto flex items-center gap-x-1">
            {open?.host && <button onClick={onEnd} className="px-1 underline underline-offset-4" style={small}>סיום הערב</button>}
            <button onClick={onNote} className="whitespace-nowrap px-1 underline underline-offset-4" style={small}>הערות ובקשות</button>
            <button onClick={onHelp} className="whitespace-nowrap px-1 underline underline-offset-4" style={small}>איך משחקים?</button>
            <LookButton className="flex items-center justify-center" style={{ ...small, minWidth: 44 }} />
          </div>
        </div>
      </nav>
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

/* "הערות ובקשות": free words, to the owner's phone. At the top of a phone, so that the keyboard does not cover it. */
function NoteSheet({ draft, setDraft, onClose }) {
  const [state, setState] = useState("write"); // write | sending | sent | failed
  const box = useRef(null);
  const { w, h } = useViewport();
  const k = w > h ? Math.max(1, Math.min(2, h / 600)) : 1; // on a TV it is read from the sofa
  useEffect(() => { box.current?.querySelector(state === "sent" ? "button" : "textarea")?.focus(); }, [state]);
  useEffect(() => {
    const f = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [onClose]);
  const go = async (e) => {
    e.preventDefault();
    if (!draft.trim() || state === "sending") return;
    setState("sending");
    if (await sendNote(draft)) { setDraft(""); setState("sent"); } else setState("failed");
  };
  return (
    <div className="salon-warm fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto p-3 md:items-center" style={{ background: "rgba(43,24,16,.6)", paddingTop: "calc(env(safe-area-inset-top, 0px) + 12px)" }} onClick={onClose}>
      <form ref={box} role="dialog" aria-label="הערות ובקשות" onClick={(e) => e.stopPropagation()} onSubmit={go} className="flex w-full max-w-md flex-col gap-3 rounded-3xl p-5" style={{ background: CREAM, color: INK, border: `3px solid ${INK}`, transform: k > 1 ? `scale(${k})` : undefined }}>
        {state === "sent" ? (
          <>
            <div role="status" style={{ ...h2, fontSize: "2.7rem" }}>תודה, זה הגיע!</div>
            <button type="button" onClick={onClose} className="text-lg" style={{ ...btn(CLAY_DARK, PAPER), minHeight: "3.5rem" }}>חזרה הביתה</button>
          </>
        ) : (
          <>
            <label htmlFor="home-note" style={{ ...h2, fontSize: "2.7rem" }}>הערות ובקשות</label>
            <p id="home-note-about" className="m-0 text-base font-bold leading-snug">מה אהבתם, מה חסר, מה לא עבד? ההודעה נשלחת בלי שם.</p>
            <textarea id="home-note" value={draft} readOnly={state === "sending"} onChange={(e) => { setDraft(e.target.value); if (state === "failed") setState("write"); }} maxLength={NOTE_MAX} rows={5} aria-describedby="home-note-about" className="w-full resize-none px-3 py-2 text-lg font-bold" style={{ background: "#fff", color: INK, border: `2px solid ${INK}`, borderBottomWidth: 6, borderRadius: 4, lineHeight: 1.4 }} />
            {state === "failed" && <p role="alert" className="m-0 text-base font-extrabold" style={{ color: CLAY_DARK }}>ההודעה לא נשלחה. היא עוד כאן, ואפשר לנסות שוב בעוד רגע.</p>}
            <div className="flex gap-2.5">
              <button type="submit" disabled={!draft.trim() || state === "sending"} className="flex-[2] text-lg disabled:opacity-50" style={{ ...btn(CLAY_DARK, PAPER), minHeight: "3.5rem" }}>{state === "sending" ? "שולחים" : "שליחה"}</button>
              <button type="button" onClick={onClose} className="flex-1 text-base" style={{ ...btn("transparent", INK), minHeight: "3.5rem" }}>סגירה</button>
            </div>
          </>
        )}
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
            <LookButton className="flex min-h-[44px] min-w-[44px] items-center justify-center" />
          </div>
        </form>
      </div>
    </div>
  );
}
