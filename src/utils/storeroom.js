import { useEffect, useState } from "react";
/* המחסן: the room of the games that are open for one evening only. When it opens and when it locks again, in Israel time.
   For the next occasion: change the two times here, the words in components/storeroom/Storeroom.jsx, and the game. */

const OPENS = Date.parse("2026-12-31T18:00:00+02:00");
const LOCKS = Date.parse("2027-01-01T06:00:00+02:00");
const DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit" });
const dayOf = (t) => Date.parse(DAY.format(t)) / 864e5;

const read = () => {
  const now = Date.now();
  return { state: now < OPENS ? "soon" : now < LOCKS ? "open" : "locked", days: Math.max(0, dayOf(OPENS) - dayOf(now)) };
};
// A page that stays open sees the door open by itself.
export function useStoreroom() {
  const [now, setNow] = useState(read);
  useEffect(() => {
    const look = () => setNow((was) => { const is = read(); return is.state === was.state && is.days === was.days ? was : is; });
    const t = setInterval(look, 15000);
    document.addEventListener("visibilitychange", look);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", look); };
  }, []);
  return now;
}
export const STORE_LINE = "pop-up משחקים מתחלפים"; // goes with the name wherever the name is
export const DOOR_NOTE = { soon: "נפתח בסילבסטר", open: "פתוח הערב!", locked: "נעול כרגע" };
