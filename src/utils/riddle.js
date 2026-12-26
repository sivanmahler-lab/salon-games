import { useEffect, useState } from "react";
/* The riddle of the day ("מה מתבשל", in the kitchen). The riddles are in daily/riddles.json, by date, and are written with
   the "Daily riddle" form on GitHub. The day is always the day in Israel, so everyone everywhere gets the same riddle.
   What this device did with it (the track, how many clues were opened, was it guessed) is kept on the device.
   Since 27 Dec 2026 a riddle has two tracks to the same answer: "clues" is the hard one, "easy" the easy one, and "explain"
   is shown at the end. A riddle without "easy" is from before, and is played without choosing. */

const KEY = "salon-kitchen";
const FILE = "daily/riddles.json";
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

export const loadPlay = (date) => {
  try { const p = JSON.parse(localStorage.getItem(KEY)); if (p?.date === date) return p; } catch { /* nothing was kept */ }
  return { date, open: 1, end: null }; // end: guessed | told
};
export const savePlay = (p) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* it holds until the page is closed */ } };

export const TRACKS = { easy: "המסלול הקל", hard: "המסלול הקשה" };
export const hasTracks = (riddle) => !!riddle?.easy?.length;
export const cluesOf = (riddle, track) => (hasTracks(riddle) && track === "easy" ? riddle.easy : riddle.clues);

// Today's riddle. Before it is written, the last one that was.
const pick = (all) => {
  const now = today();
  const date = Object.keys(all || {}).filter((d) => d <= now).sort().pop();
  return date ? { ...all[date], date, isToday: date === now } : null;
};
export function useRiddle() {
  const [state, setState] = useState({ status: "loading", all: null });
  useEffect(() => {
    let gone = false;
    const get = () => fetch(FILE, { cache: "no-store" })
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((all) => { if (!gone) setState({ status: "ready", all }); })
      .catch(() => { if (!gone) setState((s) => (s.all ? s : { status: "failed", all: null })); });
    get();
    const back = () => { if (document.visibilityState === "visible") get(); }; // a page that stayed open since yesterday
    document.addEventListener("visibilitychange", back);
    return () => { gone = true; document.removeEventListener("visibilitychange", back); };
  }, []);
  return { status: state.status, riddle: pick(state.all) };
}
export const isWaiting = (riddle) => !!riddle?.isToday && !loadPlay(riddle.date).end;

/* Is it the answer? Spelling is forgiven: vowels, quotes, a doubled vav or yod, and one letter in a long word. */
const plain = (t) => String(t).toLowerCase().normalize("NFKD").replace(/[\u0591-\u05C7\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim()
  .replace(/ך/g, "כ").replace(/ם/g, "מ").replace(/ן/g, "נ").replace(/ף/g, "פ").replace(/ץ/g, "צ").replace(/וו+/g, "ו").replace(/יי+/g, "י");
const far = (a, b) => {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const r = [i];
    for (let j = 1; j <= b.length; j++) r[j] = Math.min(row[j] + 1, r[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = r;
  }
  return row[b.length];
};
const close = (a, b) => a === b || (Math.min(a.length, b.length) >= 5 && !/\d/.test(a + b) && far(a, b) <= 1);
export function isRight(guess, { answer, also = [] }) {
  const words = plain(guess).split(" ").filter(Boolean);
  if (!words.length || words.length > 12) return false;
  return [answer, ...also].some((x) => {
    const want = plain(x).split(" ").filter(Boolean);
    return want.length > 0 && (close(words.join(""), want.join("")) || want.every((w) => words.some((g) => close(g, w))));
  });
}

export const inClues = (n) => ["", "ברמז אחד", "בשני רמזים", "בשלושה רמזים", "בארבעה רמזים", "בחמישה רמזים"][n] || `ב־${n} רמזים`;
export const shortDate = (date) => { const [, m, d] = date.split("-"); return `${Number(d)}.${Number(m)}`; };
export const LINK = "https://salongames.co.il/?kitchen";
export const shareText = (riddle, play) => {
  const on = hasTracks(riddle) && TRACKS[play.track] ? ` ב${TRACKS[play.track].replace(/^ה/, "")}` : ""; // במסלול הקשה
  return `מה מתבשל? החידה של ${shortDate(riddle.date)}\n${play.end === "guessed" ? `ניחשתי${on} ${inClues(play.open)}. ובכמה תנחשו אתם?` : `הפעם לא ניחשתי${on}. ואתם?`}`;
};
