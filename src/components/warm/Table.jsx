import React, { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNav, TO_LOBBY, TO_HOME } from "../../utils/nav";
import { createPortal } from "react-dom";
import { person, skinOf, INK, CLAY, CLAY_DARK, MUSTARD, CREAM, PAPER, PETROL, SAGE } from "../../art/people";
import { isLight } from "../../utils/extras";
import { Stage, Person, Face, DISPLAY, at, useViewport } from "./Art";
import { Btn, HelpModal, openPlayers, openScores } from "../common/UIComponents";
import { useFullscreen, NoFullscreen } from "../common/FullscreenButton";

/* The TV during a game: the players on the sofa, a table in front of them, and their names on its edge.
   The rules of this screen:
   - the table shows only what everyone may see. A hand, a word or a role is on the phones.
   - one line above the sofa, always in the same place, says what happens now.
   - quiet by default. People jump once, when something really happened.
   Texts on the table are sized in `u`: a pixel of the 1920 picture, or a share of the width on a screen held upright. */

const raw = (html) => ({ dangerouslySetInnerHTML: { __html: html } });
export const u = (n) => `calc(var(--u) * ${n})`;
export const lookOf = (p, i) => (Number.isInteger(p?.look) ? p.look : Math.max(0, i));
const Tall = createContext(false);
export const useTall = () => useContext(Tall);

export const frieze = (w, h) => {
  let s = "";
  for (let a = 0; a <= w - 2 * h; a += 2 * h) s += `<path d="M${a} ${h}A${h} ${h} 0 0 1 ${a + 2 * h} ${h}z" fill="${[MUSTARD, CLAY, SAGE][(a / (2 * h)) % 3]}"/>`;
  return s;
};
const FRIEZE = frieze(1764, 14);
const rays = (cx, cy, r, n, c) => Array.from({ length: n }, (_, k) => {
  const p = (t) => `${Math.round(cx + r * Math.cos(t))} ${Math.round(cy + r * Math.sin(t))}`;
  return `<path d="M${cx} ${cy}L${p((2 * Math.PI * k) / n)}L${p((2 * Math.PI * (k + 0.5)) / n)}z" fill="${c}"/>`;
}).join("");
const hands = (x, y, s, skin) => `<g transform="translate(${x} ${y}) scale(${s})">${[-46, 46].map((e) => `<path d="M${e - 20}-14Q${e}-24 ${e + 20}-14V8Q${e + 18} 18 ${e + 8} 18H${e - 8}Q${e - 18} 18 ${e - 20} 8z" fill="${skin}" stroke="${INK}" stroke-width="2.4"/><path d="M${e - 7} 0V17M${e + 7} 0V17" stroke="${INK}" stroke-opacity=".5" stroke-width="2.4" stroke-linecap="round"/>`).join("")}</g>`;

/* Things a person can wear or hold, drawn on top of them. */
export const STICKER = `<g transform="rotate(-4)"><rect x="-31" y="-266" width="62" height="50" rx="5" fill="${PAPER}" stroke="${INK}" stroke-width="2.4"/><text x="0" y="-228" text-anchor="middle" font-family="Heebo, sans-serif" font-weight="800" font-size="42" fill="${CLAY}">?</text></g>`;
export const NOTEPAD = `<g transform="translate(0 -52)"><rect x="-34" y="-30" width="68" height="84" rx="6" fill="${CLAY}" stroke="${INK}" stroke-width="2.4"/><rect x="-27" y="-18" width="54" height="68" rx="3" fill="${PAPER}"/><path d="M-18-2H18M-18 12H18M-18 26H6" stroke="${INK}" stroke-width="3"/><rect x="-12" y="-36" width="24" height="12" rx="4" fill="${MUSTARD}" stroke="${INK}" stroke-width="2.4"/></g>`;
export const MASK = `<path fill-rule="evenodd" d="M-40-218Q-18-226 0-214Q18-226 40-218Q42-188 18-186Q6-186 0-198Q-6-186-18-186Q-42-188-40-218zM-24-202A9 7 0 1 0-6-202A9 7 0 1 0-24-202zM7-202A9 7 0 1 0 25-202A9 7 0 1 0 7-202z" fill="${MUSTARD}" stroke="${INK}" stroke-width="2.4"/>`;
export const BigMask = ({ size = 300 }) => <svg aria-hidden="true" viewBox="-46 -226 92 46" style={{ width: u(size), height: u(size / 2), flex: "none" }} {...raw(MASK)} />;
const PETAL = Array.from({ length: 8 }, (_, k) => `<path d="M0 0Q14-18 0-36Q-14-18 0 0z" transform="rotate(${k * 45})" fill="${k % 2 ? CLAY : CREAM}"/>`).join("");
const BACK = `<rect y="6" width="208" height="295" rx="18" fill="#1B100A" opacity=".4"/><rect width="208" height="295" rx="18" fill="${PAPER}" stroke="${INK}" stroke-width="1.5"/><rect x="17" y="17" width="174" height="261" rx="10" fill="${SAGE}"/><rect x="28" y="28" width="152" height="239" rx="8" fill="none" stroke="${PETROL}" stroke-width="4"/><g transform="translate(104 147) scale(1.75)"><circle r="41" fill="${PETROL}"/>${PETAL}<circle r="8" fill="${MUSTARD}"/><path d="M0-62L7-52L0-42L-7-52zM0 62L7 52L0 42L-7 52z" fill="${PETROL}"/></g>`;
export const CardBack = () => <svg aria-hidden="true" viewBox="0 0 208 303" style={{ height: u(292), flex: "none" }} {...raw(BACK)} />;
const pillow = (x, y, r, c, d) => `<g transform="translate(${x} ${y})"><g class="salon-pillow"><g transform="rotate(${r})"><path d="M-58-44Q0-30 58-44Q44 0 58 44Q0 30-58 44Q-44 0-58-44z" fill="${c}" stroke="${INK}" stroke-width="2.4"/><circle r="17" fill="${d}"/><circle r="8" fill="${c}"/></g></g></g>`;

/* Text as large as fits: one line if possible, else two. The letters of Karantina are about a third of their height wide. */
export function fit(text, w, max, h = max) {
  const t = String(text ?? "");
  const one = Math.min(max, w / (0.365 * Math.max(1, t.length)));
  const longest = Math.max(1, ...t.split(/\s+/).map((x) => x.length));
  const two = Math.min(max, h / 2, w / (0.365 * Math.max(longest, t.length / 2 + 2)));
  return Math.floor(t.includes(" ") && two > one ? two : one);
}
// The same for Heebo, on as many lines as the height takes.
export function fitText(text, w, h, max, min = 22) {
  const n = String(text ?? "").length;
  for (let s = max; s > min; s -= 2) if (Math.ceil((n + 3) / Math.floor(w / (0.54 * s))) * s * 1.2 <= h) return s;
  return min;
}
export const Big = ({ children, z = 160, style }) => <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: u(z), lineHeight: 1, overflowWrap: "anywhere", ...style }}>{children}</div>;
export const Sm = ({ children, z = 40, style }) => <div style={{ fontWeight: 800, fontSize: u(z), lineHeight: 1.25, ...style }}>{children}</div>;
// A piece of paper on the table.
export function Paper({ children, bg = PAPER, w = 390, h = 280, pop, style, ...rest }) {
  const tall = useTall();
  return (
    <div {...rest} className={pop ? "salon-pop" : undefined} style={{ width: tall ? "100%" : u(w), minHeight: tall ? u(Math.min(h, 200)) : undefined, height: tall ? undefined : u(h), flex: tall ? "none" : `0 1 ${w}px`, boxSizing: "border-box", borderRadius: u(18), background: bg, color: INK, boxShadow: `0 ${u(8)} 0 rgba(27,16,10,.35)`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: `${u(12)} ${u(24)}`, ...style }}>{children}</div>
  );
}
// Words written straight on the cloth.
export const OnCloth = ({ children, z = 46, w, color, style }) => <div style={{ color: color || (isLight() ? INK : CREAM), fontWeight: 800, fontSize: u(z), lineHeight: 1.25, textAlign: "center", maxWidth: w ? u(w) : undefined, ...style }}>{children}</div>;
export const TableBtn = ({ children, dark, z = 40, style, ...p }) => <button {...p} style={{ border: `${u(4)} solid ${INK}`, borderRadius: u(12), background: dark ? INK : PAPER, color: dark ? CREAM : INK, fontWeight: 800, fontSize: u(z), lineHeight: 1.1, padding: `${u(12)} ${u(26)}`, minHeight: 44, cursor: "pointer", ...style }}>{children}</button>;

export const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/* Everything the host needs once in a while is behind one button, so the bar keeps only what is pressed now. */
export function More({ items, help, name, trigger, players = true }) {
  const [open, setOpen] = useState(false);
  const [how, setHow] = useState(false);
  const full = useFullscreen();
  useEffect(() => {
    if (!open) return undefined;
    const f = (e) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [open]);
  const all = [
    ...items.filter(Boolean),
    players && { label: "שחקנים וקוד הערב", go: openPlayers },
    help && { label: "איך משחקים", go: () => setHow(true) },
    players && full.supported && { label: full.label, go: full.press },
  ].filter(Boolean);
  const paper = { background: PAPER, color: INK, border: `4px solid ${INK}` };
  return (
    <>
      {trigger(() => setOpen(true))}
      {createPortal(
        <div dir="rtl" className="salon-warm" style={{ fontFamily: "Heebo, sans-serif" }}>
          {full.failed && <NoFullscreen />}
          {open && (
            <div className="fixed inset-0 z-[80] flex items-end justify-center p-3 md:items-center" style={{ background: "rgba(43,24,16,.6)" }} onClick={() => setOpen(false)}>
              <div role="dialog" aria-label="עוד אפשרויות" onClick={(e) => e.stopPropagation()} className="flex max-h-[92dvh] w-full max-w-lg flex-col gap-2 overflow-y-auto rounded-2xl p-5" style={paper}>
                <h2 style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 700, fontSize: "2.6rem", lineHeight: 1 }}>{name}</h2>
                {all.map((x) => (
                  <button key={x.label} disabled={x.disabled} onClick={() => { setOpen(false); x.go(); }} className="w-full rounded-xl px-4 py-3 text-right text-lg font-extrabold leading-tight disabled:opacity-50" style={{ border: `2px solid ${INK}`, background: CREAM }}>
                    {x.label}
                    {x.note && <span className="mt-1 block text-sm font-semibold leading-snug">{x.note}</span>}
                  </button>
                ))}
                <Btn full variant="gold" onClick={() => setOpen(false)}>סגירה</Btn>
              </div>
            </div>
          )}
          {how && <HelpModal title={name} steps={help} onClose={() => setHow(false)} />}
        </div>, document.body)}
    </>
  );
}

/* seats: what each player shows, by id: { pose, over (drawn on top), sub (a line under the name), lit (bright name), dim, jump }
   act: the one thing to press now. acts: one or two more, in the bar. more: the rest, behind "עוד".
   pick: pressing a name does something (choosing who is next, moving to the other team). */
export default function Table({ game, name, status, time, urgent, msg, peak, pillows, act, acts = [], more = [], help, onBack, nav = true, players, seats = {}, turn, pick, pickLabel, deep, plain, children }) {
  const { w, h } = useViewport();
  const tall = w <= h;
  const items = [...(nav ? [{ label: "ניקוד", go: openScores }] : []), ...more];
  const props = { game, name, status, time, urgent, msg, peak, pillows, act, acts: acts.filter(Boolean), more: items, help, onBack, nav, players, seats, turn, pick, pickLabel, deep, plain, children };
  return <Tall.Provider value={tall}>{tall ? <Upright {...props} /> : <Wide {...props} />}</Tall.Provider>;
}

export const colors = () => (isLight()
  ? { wall: "#FBEFD2", band: PAPER, waves: 0.32, wood: "#8B5B3E", cloth: "#C9D8BC", sage: SAGE }
  : { wall: "#F2D494", band: MUSTARD, waves: 0.6, wood: INK, cloth: PETROL, sage: SAGE });

const barBtn = (dark) => ({ font: "800 36px Heebo, sans-serif", lineHeight: "44px", whiteSpace: "nowrap", color: dark ? CREAM : INK, background: dark ? INK : "transparent", border: `4px solid ${INK}`, borderRadius: 12, padding: "10px 22px", cursor: "pointer", flex: "0 1 auto", minWidth: 0, maxWidth: dark ? 760 : 430, overflow: "hidden", textOverflow: "ellipsis" });
// The names keep the focus when they change places (a TV remote and a keyboard move a focus ring).
function useKeepFocus(box, dep) {
  const id = useRef(null);
  useLayoutEffect(() => {
    if (!id.current) return;
    const el = [...(box.current?.querySelectorAll("[data-pid]") || [])].find((x) => x.dataset.pid === id.current);
    id.current = null;
    el?.focus({ preventScroll: true });
  }, [dep]); // eslint-disable-line react-hooks/exhaustive-deps
  return (e, pid) => { if (document.activeElement === e.currentTarget) id.current = pid; };
}

function nameZ(name, w, sub) {
  const words = name.trim().split(/\s+/);
  const longest = Math.max(...words.map((x) => x.length));
  const max = w > 240 ? 46 : w > 190 ? 40 : 34;
  const one = (w - 16) / (0.6 * name.trim().length);
  if (one >= 26 || words.length < 2) return { z: Math.max(15, Math.min(max, one)), two: false };
  return { z: Math.max(15, Math.min(max, sub ? 28 : 38, (w - 14) / (0.6 * longest))), two: true };
}

function Wide({ game, name, status, time, urgent, msg, peak, pillows, act, acts, more, help, onBack, nav, players, seats, turn, pick, pickLabel, deep, plain, children }) {
  const c = colors();
  const { toHome } = useNav();
  const n = Math.max(1, players.length);
  const p = 1780 / n;
  const top = deep ? 396 : 494;
  const X = players.map((_, k) => Math.round(1850 - p * (k + 0.5)));
  const S = Math.min(1, deep ? 0.83 : 1, p / 158);
  const seat = top + 66 * S + (deep ? 8 : 0);
  const box = useRef(null);
  const keep = useKeepFocus(box, players.map((x) => x.id).join());
  const t = players.findIndex((x) => x.id === turn);
  const aw = Math.round(Math.min(deep ? 230 : 330, p * 1.12));
  const y0 = top + 54;
  const at0 = deep ? 228 : top - 268;
  return (
    <Stage sides={(wide) => (wide ? `linear-gradient(${c.band} 12%, ${INK} 12%, ${INK} 12.8%, ${c.wall} 12.8%)` : `linear-gradient(${c.band} 50%, ${plain ? c.wall : CREAM} 50%)`)}>
      <svg aria-hidden="true" width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        <defs {...raw('<pattern id="tbwall" width="80" height="80" patternUnits="userSpaceOnUse"><g fill="none" stroke="#E9C274" stroke-width="5"><path d="M0 40A40 40 0 0 1 80 40M16 40A24 24 0 0 1 64 40M-40 80A40 40 0 0 1 40 80M-24 80A24 24 0 0 1 24 80M40 80A40 40 0 0 1 120 80M56 80A24 24 0 0 1 104 80"/></g></pattern><pattern id="tbfloor" width="90" height="90" patternUnits="userSpaceOnUse"><rect width="90" height="90" fill="#F5E6C9"/><path d="M0 0H45V45H0zM45 45H90V90H45z" fill="#DDB98A"/></pattern>')} />
        <rect width="1920" height="1080" fill={c.wall} /><rect y="136" width="1920" height={plain ? 944 : 820} fill="url(#tbwall)" opacity={c.waves} />
        <rect width="1920" height="136" fill={c.band} /><rect y="130" width="1920" height="8" fill={INK} />
        {!plain && (
          <>
            <rect y="968" width="1920" height="112" fill="url(#tbfloor)" /><rect y="958" width="1920" height="12" fill={INK} />
            {t >= 0 && <svg x={X[t] - aw / 2} y={at0} width={aw} height={top + 20 - at0} viewBox={`0 0 ${aw} ${top + 20 - at0}`}><defs><clipPath id="tbarch"><path d={`M0 300V${aw / 2}A${aw / 2} ${aw / 2} 0 0 1 ${aw} ${aw / 2}V300z`} /></clipPath></defs><g clipPath="url(#tbarch)" {...raw(`<rect width="${aw}" height="300" fill="${CLAY}"/>${rays(aw / 2, aw / 2, 460, 24, "#D77A5F")}`)} /></svg>}
            <g {...raw(`<rect x="150" y="${y0 - 120}" width="1620" height="150" rx="26" fill="${CLAY_DARK}"/>${[1, 2, 3].map((k) => `<path d="M${150 + 405 * k} ${y0 - 114}V${y0}" stroke="${INK}" stroke-opacity=".22" stroke-width="4"/>`).join("")}${[118, 1742].map((a) => `<path d="M${a} ${y0 + 64}V${y0 - 60}A30 30 0 0 1 ${a + 60} ${y0 - 60}V${y0 + 64}z" fill="${CLAY}"/><circle cx="${a + 30}" cy="${y0 - 60}" r="19" fill="${MUSTARD}"/><circle cx="${a + 30}" cy="${y0 - 60}" r="9" fill="${CLAY}"/>`).join("")}`)} />
            {/* behind the people: a pillow never covers a raised hand */}
            {pillows && <g {...raw(pillow(1806, 236, 20, CLAY, MUSTARD) + pillow(1410, 246, -24, PETROL, MUSTARD) + pillow(1598, 240, 38, SAGE, CLAY) + pillow(120, 240, -16, PETROL, SAGE))} />}
            {players.map((x, k) => {
              const s = seats[x.id] || {};
              return (
                <g key={x.id} opacity={s.off ? 0.45 : 1}>
                  <g className={s.jump ? "salon-jump" : undefined} style={s.jump ? { animationDelay: `${(k % 3) * 0.09}s` } : undefined}>
                    <Person look={lookOf(x, k)} x={X[k]} y={seat} s={S} pose={s.pose || "table"} />
                    {s.over && <g transform={`translate(${X[k]} ${seat}) scale(${S})`} {...raw(s.over)} />}
                  </g>
                </g>
              );
            })}
            <g {...raw(`<path d="M130 1004H200L160 1074H140zM1790 1004H1720L1760 1074H1780z" fill="${c.wood}"/><rect x="40" y="${top}" width="1840" height="${1014 - top}" rx="18" fill="${c.wood}"/><rect x="58" y="${top + 10}" width="1804" height="${862 - top}" rx="8" fill="${c.cloth}"/><g transform="translate(78 ${top + 14})">${FRIEZE}</g><g transform="translate(78 868) scale(1 -1)">${FRIEZE}</g>`)} />
            <g {...raw(players.map((x, k) => (["", "table", undefined].includes(seats[x.id]?.pose) ? hands(X[k], top + 6, S, skinOf(lookOf(x, k))) : "")).join(""))} />
          </>
        )}
      </svg>

      <header style={{ ...at(50, 8, 1820, 118), display: "flex", justifyContent: "space-between", alignItems: "center", gap: 24, color: INK }}>
        <div style={{ display: "flex", alignItems: "center", gap: 36, flex: "none" }}>
          <h1 style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 700, fontSize: 120, lineHeight: 1, whiteSpace: "nowrap" }}>{name}</h1>
          {time !== undefined && <div data-clock="" dir="ltr" className={urgent ? "salon-urgent" : ""} style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 116, lineHeight: 1, color: urgent ? CLAY_DARK : INK }}>{clock(time)}</div>}
          {status && <div style={{ fontWeight: 800, fontSize: 38, whiteSpace: "nowrap" }}>{status}</div>}
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 14, minWidth: 0 }}>
          {act && <button data-act="" onClick={act.go} disabled={act.disabled} style={{ ...barBtn(true), opacity: act.disabled ? 0.4 : 1 }}>{act.label}</button>}
          {acts.map((a) => <button key={a.label} onClick={a.go} disabled={a.disabled} style={barBtn(false)}>{a.label}</button>)}
          <More items={more} help={help} name={name} trigger={(open) => <button onClick={open} style={{ ...barBtn(false), flex: "none" }}>עוד</button>} />
          {nav && <button onClick={onBack} style={{ ...barBtn(false), flex: "none" }}>{TO_LOBBY}</button>}
          {toHome && <button onClick={toHome} style={{ ...barBtn(false), flex: "none" }}>{TO_HOME}</button>}
        </div>
      </header>
      <div data-msg="" role="status" key={peak ? "peak" : "msg"} className={peak ? "salon-pop" : ""} style={{ ...at(460, 150, 1000, 72), display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: Math.max(30, Math.min(48, Math.floor(960 / (0.55 * Math.max(1, String(msg).length))))), lineHeight: 1, whiteSpace: "nowrap", color: CREAM, background: peak ? CLAY_DARK : INK, borderRadius: 12, border: `5px solid ${INK}`, zIndex: 2 }}>{msg}</div>

      {plain ? <div style={{ "--u": "1px" }}>{children}</div> : (
        <div data-cloth="" style={{ ...at(82, top + 32, 1756, 862 - top - 46), "--u": "1px", display: "flex", alignItems: "center", justifyContent: "center", gap: 28 }}>{children}</div>
      )}
      {!plain && (
        <div ref={box}>
          {players.map((x, k) => {
            const s = seats[x.id] || {};
            const pw = p - Math.min(14, p * 0.09);
            const f = nameZ(x.name, pw, s.sub);
            const Tag = pick ? "button" : "div";
            return (
              <Tag key={x.id} data-pid={x.id} data-name={x.name} data-lit={!!s.lit} {...(s.data || {})} {...(pick ? { onClick: (e) => { keep(e, x.id); pick(x.id); }, "aria-label": pickLabel?.(x) } : {})}
                style={{ ...at(X[k] - pw / 2, 890, pw, 112), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", border: 0, padding: "0 4px", borderRadius: 12, background: s.bg || (s.lit ? MUSTARD : s.dim ? "#D9CDB4" : CREAM), color: INK, lineHeight: 1.1, textAlign: "center", cursor: pick ? "pointer" : undefined, fontFamily: "Heebo, sans-serif" }}>
                <span style={{ fontWeight: 800, fontSize: f.z, whiteSpace: f.two ? "pre-line" : "nowrap", lineHeight: f.two ? 1 : 1.15 }}>{f.two ? x.name.trim().replace(/\s+/, "\n") : x.name}</span>
                {(s.sub || s.off) && <span style={{ fontWeight: 700, fontSize: f.two ? 24 : p > 200 ? 34 : p > 150 ? 28 : 23, whiteSpace: "nowrap" }}>{s.off ? "לא מחובר" : s.sub}</span>}
              </Tag>
            );
          })}
        </div>
      )}
    </Stage>
  );
}

// The same screen on a phone or a tablet held upright that runs the evening: the sofa becomes the list of names.
function Upright({ name, status, time, urgent, msg, peak, act, acts, more, help, onBack, nav, players, seats, turn, pick, pickLabel, plain, children }) {
  const c = colors();
  const { toHome } = useNav();
  const box = useRef(null);
  const keep = useKeepFocus(box, players.map((x) => x.id).join());
  const line = { border: `2px solid ${INK}`, borderRadius: 12, color: INK, background: "transparent", fontWeight: 800, minHeight: 46, padding: "4px 10px", fontSize: "1rem", lineHeight: 1.15, flex: "1 1 auto" };
  const inside = { display: "flex", flexDirection: "column", alignItems: "center", gap: u(24) };
  return (
    <div className="salon-warm relative z-10 mx-auto flex min-h-[100dvh] flex-col" style={{ "--u": "calc(min(100vw, 640px) / 900)", maxWidth: 640, color: INK, background: CREAM, fontWeight: 800 }}>
      <header className="flex items-center justify-between gap-3 px-4" style={{ background: c.band, borderBottom: `4px solid ${INK}`, paddingTop: "calc(env(safe-area-inset-top, 0px) + 6px)", paddingBottom: 6 }}>
        <h1 style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 700, fontSize: "3rem", lineHeight: 1 }}>{name}</h1>
        {time !== undefined ? <div data-clock="" dir="ltr" className={urgent ? "salon-urgent" : ""} style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: "3rem", lineHeight: 1, color: urgent ? CLAY_DARK : INK }}>{clock(time)}</div> : status && <div className="text-base">{status}</div>}
      </header>
      <div className="px-4 py-3"><div data-msg="" role="status" className="rounded-xl px-3 py-2 text-center text-lg leading-tight" style={{ background: peak ? CLAY_DARK : INK, color: CREAM }}>{msg}</div></div>
      {plain ? <div className="px-4" style={inside}>{children}</div> : (
        <div data-cloth="" style={{ ...inside, background: c.cloth, borderTop: `6px solid ${INK}`, borderBottom: `6px solid ${INK}`, padding: `${u(36)} ${u(40)}` }}>{children}</div>
      )}
      {!plain && (
        <div ref={box} className="grid grid-cols-2 gap-2 px-4 py-3 sm:grid-cols-3">
          {players.map((x, k) => {
            const s = seats[x.id] || {};
            const Tag = pick ? "button" : "div";
            return (
              <Tag key={x.id} data-pid={x.id} data-name={x.name} data-lit={!!s.lit} {...(s.data || {})} {...(pick ? { onClick: (e) => { keep(e, x.id); pick(x.id); }, "aria-label": pickLabel?.(x) } : {})} className="flex items-center gap-2 rounded-xl p-1 text-right" style={{ background: s.bg || (s.lit || turn === x.id ? MUSTARD : s.dim ? "#D9CDB4" : PAPER), border: `2px solid ${INK}`, minHeight: 48, color: INK }}>
                <span className="w-10 shrink-0"><Face look={lookOf(x, k)} /></span>
                <span className="min-w-0 leading-tight" style={{ overflowWrap: "anywhere" }}>{x.name}{(s.sub || s.off) && <span className="block text-sm font-bold">{s.off ? "לא מחובר" : s.sub}</span>}</span>
              </Tag>
            );
          })}
        </div>
      )}
      <div className="sticky bottom-0 z-20 mt-auto flex flex-col gap-2 px-4 pt-2" style={{ background: CREAM, borderTop: `3px solid ${INK}`, paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 10px)" }}>
        {act && <button data-act="" onClick={act.go} disabled={act.disabled} className="w-full rounded-xl px-3 py-2 text-lg font-extrabold" style={{ background: INK, color: CREAM, minHeight: 54, opacity: act.disabled ? 0.4 : 1 }}>{act.label}</button>}
        <div className="flex flex-wrap gap-2">
          {acts.map((a) => <button key={a.label} onClick={a.go} disabled={a.disabled} style={line}>{a.label}</button>)}
          <More items={more} help={help} name={name} trigger={(open) => <button onClick={open} style={line}>עוד</button>} />
          {nav && <button onClick={onBack} style={line}>{TO_LOBBY}</button>}
          {toHome && <button onClick={toHome} style={line}>{TO_HOME}</button>}
        </div>
      </div>
    </div>
  );
}

// True for a moment after `value` grows; gives what `make` returned at that time. For the short cheer in the middle of a round.
export function useMoment(value, make, ms = 2400) {
  const last = useRef(value);
  const [now, setNow] = useState(null);
  useEffect(() => {
    if (value > last.current) setNow({ n: value, what: make() });
    last.current = value;
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!now) return undefined;
    const t = setTimeout(() => setNow(null), ms);
    return () => clearTimeout(t);
  }, [now, ms]);
  return now;
}
export { person };
