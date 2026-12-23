import React, { useEffect, useState } from "react";
import { Maximize, Minimize } from "lucide-react";
import { COLORS } from "../../constants/theme";

/* "מסך מלא" on the host screen: hides the browser's address bar and tabs, and brings them back.
   It only asks the browser to show the same page full screen, so the room and the game go on untouched.
   Esc (or "back" on a TV remote) is handled by the browser itself; the button follows what really happened.
   A real button, so a keyboard and a TV remote reach it like every other button. Not shown where the browser has no full screen. */
const root = () => document.documentElement;
const supported = () => typeof document !== "undefined" && !!((document.fullscreenEnabled && root().requestFullscreen) || (document.webkitFullscreenEnabled && root().webkitRequestFullscreen));
const isOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
const enter = () => (root().requestFullscreen ? root().requestFullscreen({ navigationUI: "hide" }) : root().webkitRequestFullscreen());
export const exitFullscreen = () => {
  try { if (isOn()) Promise.resolve(document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen()).catch(() => {}); } catch (e) { /* already out */ }
};

const CHANGE = ["fullscreenchange", "webkitfullscreenchange"];
const FAIL = ["fullscreenerror", "webkitfullscreenerror"];

// What the button knows and does, for a screen that draws its own button.
export function useFullscreen() {
  const [on, setOn] = useState(() => supported() && isOn());
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!supported()) return undefined;
    const change = () => { setOn(isOn()); if (isOn()) setFailed(false); };
    const fail = () => setFailed(true);
    change();
    CHANGE.forEach((e) => document.addEventListener(e, change));
    FAIL.forEach((e) => document.addEventListener(e, fail));
    return () => {
      CHANGE.forEach((e) => document.removeEventListener(e, change));
      FAIL.forEach((e) => document.removeEventListener(e, fail));
    };
  }, []);
  useEffect(() => {
    if (!failed) return undefined;
    const t = setTimeout(() => setFailed(false), 5000);
    return () => clearTimeout(t);
  }, [failed]);
  const press = () => {
    if (isOn()) { exitFullscreen(); return; }
    try { Promise.resolve(enter()).catch(() => setFailed(true)); } catch (e) { setFailed(true); }
  };
  return { supported: supported(), on, failed, press, label: on ? "יציאה ממסך מלא" : "מסך מלא" };
}

export default function FullscreenButton() {
  const { supported: can, on, failed, press, label } = useFullscreen();
  if (!can) return null;
  const Icon = on ? Minimize : Maximize;
  return (
    <>
      <button type="button" onClick={press} aria-label={label} title={label} className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold" style={{ color: COLORS.text, background: COLORS.surfaceAlt }}>
        <Icon size={16} /> <span className="[@media(max-width:600px)]:hidden">{label}</span>
      </button>
      {failed && <NoFullscreen />}
    </>
  );
}

export function NoFullscreen() {
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-14 z-[99] flex justify-center px-4">
      <div className="rounded-2xl border px-4 py-2 text-center text-sm font-bold" style={{ background: COLORS.surface, borderColor: COLORS.amber, color: COLORS.text }}>הדפדפן הזה לא אפשר מסך מלא. המשחק ממשיך כרגיל.</div>
    </div>
  );
}
