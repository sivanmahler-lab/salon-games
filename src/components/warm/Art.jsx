import React, { useEffect, useState } from "react";
import { person, INK, CLAY, CREAM, PETROL, MUSTARD } from "../../art/people";
import { FABRICS } from "../../art/scenes";

/* The building blocks of the "רטרו חם" look: the drawn people, the word "סלון", and the stage that fits a TV picture to any screen. */

export const DISPLAY = "Karantina, 'Arial Narrow', Heebo, sans-serif";
const raw = (html) => ({ dangerouslySetInnerHTML: { __html: html } }); // only our own drawings, never text a player typed

// The patterns of the clothes, once per page. Everything drawn refers to them.
export const Fabrics = React.memo(function Fabrics() {
  return <svg aria-hidden="true" width="0" height="0" style={{ position: "absolute" }}><defs {...raw(FABRICS)} /></svg>;
});

export const Person = React.memo(function Person({ look, x = 0, y = 0, s = 1, pose = "", className }) {
  return <g transform={`translate(${x} ${y}) scale(${s})`}><g className={className} {...raw(person(look, pose))} /></g>;
});

// Only the head, for lists and small pictures.
export const Face = React.memo(function Face({ look, size = "100%" }) {
  return <svg aria-hidden="true" viewBox="-71 -286 142 142" width={size} height={size} style={{ display: "block" }} {...raw(person(look))} />;
});

// A drawn background; [[P i x y s]] in it is a person sitting there. `me` replaces the person in the armchair.
export const Scene = React.memo(function Scene({ art, me, ...svg }) {
  const html = art.replace(/\[\[P (\d+) (\S+) (\S+) (\S+)\]\]/g, (_, i, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${person(Number.isInteger(me) ? me : +i)}</g>`);
  return <svg aria-hidden="true" {...svg} {...raw(html)} />;
});

// "סלון" in drawn letters; the ס is a record.
export function Wordmark({ record = CLAY, letters = INK, hole, className, style }) {
  const line = { fill: letters, stroke: letters, strokeWidth: 10, strokeLinejoin: "round" };
  return (
    <svg role="img" aria-label="סלון" viewBox="-32 -90 564 372" className={className} style={{ display: "block", ...style }}>
      {hole && <circle cx="430" cy="100" r="36" fill={hole} />}
      <path fillRule="evenodd" d="M430 0A100 100 0 1 1 429 0zM430 66A34 34 0 1 0 431 66z" fill={record} />
      <path d="M160-84H222V0H314V62Q314 200 196 200H176V138H190Q246 138 246 62H160z" {...line} />
      <path d="M66 0H96Q136 0 136 44V200H72V62H66z" {...line} />
      <path d="M-26 0H4Q46 0 46 44V276H-18V62H-26z" {...line} />
      <circle cx="430" cy="100" r="13" fill={record} />
      <g fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="3"><circle cx="430" cy="100" r="84" /><circle cx="430" cy="100" r="68" /><circle cx="430" cy="100" r="52" /></g>
    </svg>
  );
}

export function useViewport() {
  const read = () => ({ w: window.innerWidth, h: window.innerHeight });
  const [v, setV] = useState(read);
  useEffect(() => {
    const f = () => setV(read());
    window.addEventListener("resize", f);
    window.addEventListener("orientationchange", f);
    f();
    return () => { window.removeEventListener("resize", f); window.removeEventListener("orientationchange", f); };
  }, []);
  return v;
}

/* A 1920x1080 picture, scaled to fit the screen it is on: every TV, computer or phone held sideways sees the same picture.
   `sides` paints what is left around it when the screen has other proportions. */
export function Stage({ children, sides }) {
  const { w, h } = useViewport();
  const k = Math.min(w / 1920, h / 1080);
  return (
    <div className="salon-warm fixed inset-0 z-10 overflow-hidden" dir="ltr" style={{ background: sides ? sides(w / h > 1920 / 1080) : CREAM }}>
      <div dir="rtl" data-stage="" style={{ position: "absolute", left: (w - 1920 * k) / 2, top: (h - 1080 * k) / 2, width: 1920, height: 1080, transform: `scale(${k})`, transformOrigin: "0 0", color: INK, fontFamily: "Heebo, sans-serif", fontWeight: 800 }}>
        {children}
      </div>
    </div>
  );
}

// A picture drawn for a 390-wide phone, as wide as the phone it is on.
export function PhoneScene({ height, children, max = 480 }) {
  const { w } = useViewport();
  const width = Math.min(w, max);
  const k = width / 390;
  return (
    <div className="relative mx-auto overflow-hidden" style={{ width, height: height * k }}>
      <div dir="rtl" style={{ position: "absolute", left: 0, top: 0, width: 390, height, transform: `scale(${k})`, transformOrigin: "0 0" }}>{children}</div>
    </div>
  );
}

export const at = (left, top, width, height) => ({ position: "absolute", left, top, width, height, boxSizing: "border-box" });

// Behind the page in this look: covers the colour of the rest of the site.
export const WarmBackground = ({ color = CREAM }) => <div aria-hidden="true" className="fixed inset-0" style={{ background: color, zIndex: -1 }} />;

export function WarmStyle() {
  return (
    <style>{`
      .salon-warm :focus-visible { outline: 5px solid ${PETROL} !important; outline-offset: 3px !important; }
      .salon-phone label input:focus-visible { outline: none !important; }
      .salon-phone label:focus-within { outline: 4px solid ${MUSTARD}; outline-offset: 2px; }
      .salon-warm button, .salon-warm a { transition: transform .12s; }
      .salon-warm button:not(:disabled):active, .salon-warm a:active { transform: scale(.97); }
      .salon-warm button:disabled { cursor: default; }
      @keyframes salonSit { 0% { transform: translateY(-190px); opacity: 0 } 30% { opacity: 1 } 55% { transform: translateY(16px) } 78% { transform: translateY(-5px) } 100% { transform: none } }
      @keyframes salonSlide { from { transform: translateX(-1500px) } 70% { transform: translateX(24px) } to { transform: none } }
      @keyframes salonJump { 0%, 100% { transform: none } 45% { transform: translateY(-34px) } }
      @keyframes salonPillow { 0% { transform: translateY(300px) rotate(-60deg); opacity: 0 } 25% { opacity: 1 } 55% { transform: translateY(-34px) rotate(14deg) } 100% { transform: none } }
      .salon-jump { animation: salonJump .5s ease-in-out 4; }
      .salon-pillow { animation: salonPillow .8s ease-out both; }
      .salon-sit { animation: salonSit .75s ease-in both; }
      .salon-slide { animation: salonSlide .8s ease-out both; }
      @media (prefers-reduced-motion: reduce) { .salon-sit, .salon-slide, .salon-jump, .salon-pillow { animation: none !important; } .salon-warm button, .salon-warm a { transition: none; } }
    `}</style>
  );
}
