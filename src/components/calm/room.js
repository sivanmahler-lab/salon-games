import { CREAM, INK, SAGE, SAGE_LIGHT, CLAY_DARK, MUSTARD } from "../../art/people";
import { colors } from "../warm/Table";

/* What the screens of סלון רגוע share: the sage room, and moving between the buttons with the arrows of a TV remote. */

// The wood and the cloth are the same as in every game; the band and the wall are sage.
export const look = (light) => ({ ...colors(), ...(light ? { band: SAGE_LIGHT, wall: "#EEF2E4", waves: 0.35, mark: CLAY_DARK, onCloth: INK, ring: CLAY_DARK } : { band: SAGE, wall: "#D5E0C8", waves: 0.65, mark: CLAY_DARK, onCloth: CREAM, ring: MUSTARD }) });
// The same room in the colours of the storeroom, for its games.
export const storeLook = (light) => ({ ...colors(), waves: 0, mark: CLAY_DARK, ...(light ? { band: "#E9C58A", wall: "#FBEFD2", onCloth: INK, ring: CLAY_DARK } : { band: "#D9A76A", wall: "#EBCB98", onCloth: CREAM, ring: MUSTARD }) });
export const WAVES = `<pattern id="calmwall" width="80" height="80" patternUnits="userSpaceOnUse"><g fill="none" stroke="${SAGE}" stroke-width="5"><path d="M0 40A40 40 0 0 1 80 40M16 40A24 24 0 0 1 64 40M-40 80A40 40 0 0 1 40 80M-24 80A24 24 0 0 1 24 80M40 80A40 40 0 0 1 120 80M56 80A24 24 0 0 1 104 80"/></g></pattern>`;

export function moveByArrows(e, box) {
  const step = { ArrowDown: 1, ArrowLeft: 1, ArrowUp: -1, ArrowRight: -1 }[e.key];
  if (!step || !box) return;
  const all = [...box.querySelectorAll("button")];
  const k = all.indexOf(document.activeElement);
  e.preventDefault();
  all[k < 0 ? 0 : (k + step + all.length) % all.length].focus();
}

// The two levels. The choice is kept on this device.
export const LEVELS = [["regular", "רגילה"], ["hard", "קשה"]];
export const savedLevel = () => { try { return localStorage.getItem("salon-calm-level") === "hard" ? "hard" : "regular"; } catch { return "regular"; } };
export const saveLevel = (level) => { try { localStorage.setItem("salon-calm-level", level); } catch { /* the choice holds until the page is closed */ } };
