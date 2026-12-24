/* The storeroom of the house. Everything here returns the inside of an <svg>; 0,0 is the middle of the floor. */
import { INK as K, CLAY as R, CLAY_DARK as RD, MUSTARD as Y, CREAM as C, PAPER as P, PETROL as T, SAGE as G } from "./people";

export const WOOD = "#7D4F36";
const PLANK = "#6A412B", BOX = "#D9A76A", FLAP = "#C08C52", TAPE = "#F0D3A0";
const o = `stroke="${K}" stroke-width="4" stroke-linejoin="round"`;
const planks = (w, h) => {
  let d = "";
  for (let x = (w / 2) % 46; x < w; x += 46) d += `M${x} 0V${h}`;
  return `<rect width="${w}" height="${h}" fill="${WOOD}"/><path d="${d}" stroke="${PLANK}" stroke-width="5" fill="none"/>`;
};
// A closed carton that stands on y=0, with its left side at x.
const carton = (x, w, h, label) => `<g transform="translate(${x} 0)"><rect y="${-h}" width="${w}" height="${h}" fill="${BOX}" ${o}/><path d="M${w / 2 - 6} ${-h + 2}h12v${h * 0.36}h-12z" fill="${TAPE}"/>${label ? `<rect x="8" y="${-h * 0.42}" width="${w * 0.42}" height="${h * 0.26}" fill="${P}"/>` : ""}</g>`;
const shelf = (w) => `<path d="M${-w / 2 + 14} 8v18M${w / 2 - 14} 8v18" stroke="${K}" stroke-width="7"/><rect x="${-w / 2}" y="0" width="${w}" height="10" fill="${Y}" ${o}/>`;
const lamp = `<path d="M-16 0H16L22-6H-22z" fill="${K}"/><path d="M0-6V-34" stroke="${K}" stroke-width="6"/><path d="M-26-34H26L15-66H-15z" fill="${T}" ${o}/>`;
const ball = `<circle cy="-20" r="20" fill="${R}" ${o}/><path d="M-20-20H20M0-40Q-14-20 0 0M0-40Q14-20 0 0" stroke="${C}" stroke-width="4" fill="none"/>`;
const right = `${shelf(132)}${carton(-60, 50, 38, 1)}<g transform="translate(20 0)">${ball}</g><g transform="translate(52 0) scale(.62)">${lamp}</g>`;
const left = `${shelf(132)}${carton(-58, 44, 30)}${carton(-8, 62, 44, 1)}`;
const ladder = `<g stroke="${C}" stroke-width="8" stroke-linecap="round"><path d="M-20 0L-8-150M24 0L12-150M-18-26H22M-16-56H19M-13-86H17M-11-116H14"/></g>`;
const bulb = (on) => `<path d="M0-400V-26" stroke="${K}" stroke-width="5"/><rect x="-8" y="-30" width="16" height="13" rx="2" fill="${K}"/>${on ? `<circle r="42" fill="${Y}" opacity=".35"/>` : ""}<circle r="17" fill="${on ? Y : C}" ${o}/>`;
const sheet = (s) => `<g font-family="Karantina, sans-serif" font-weight="700" text-anchor="middle">${s}</g>`;

// The big crate of the end of the year. `open`: the lid is off and the party comes out.
export const crate = (open = false) => `${open ? `<g class="store-party"><path d="M-34-84Q-50-120-40-150M4-84Q0-130 8-172M36-84Q46-116 42-138" stroke="${C}" stroke-width="3" fill="none"/><ellipse cx="-40" cy="-168" rx="19" ry="23" fill="${R}" ${o}/><ellipse cx="8" cy="-190" rx="20" ry="24" fill="${Y}" ${o}/><ellipse cx="42" cy="-156" rx="18" ry="22" fill="${G}" ${o}/>${[[-78, -128, R], [-66, -98, Y], [-14, -142, G], [24, -120, R], [70, -112, Y], [80, -146, C], [-92, -160, G], [62, -188, P], [-10, -212, R]].map(([x, y, f], k) => `<rect x="${x}" y="${y}" width="9" height="9" fill="${f}" transform="rotate(${k * 37} ${x} ${y})"/>`).join("")}</g><path d="M-70-84L-104-104L-92-112L-56-88zM70-84L104-104L92-112L56-88z" fill="${FLAP}" ${o}/>` : `<path d="M-76-88H76V-76H-76z" fill="${FLAP}" ${o}/>`}<rect x="-70" y="-80" width="140" height="80" fill="${BOX}" ${o}/><path d="M-70-62H70M-70-16H70" stroke="${FLAP}" stroke-width="5"/>${sheet(`<rect x="-44" y="-58" width="88" height="38" rx="4" fill="${P}" ${o}/><text y="-26" font-size="42" fill="${RD}">2026</text>`)}`;

export function storeroom(w, h, { open = false, s } = {}) {
  const k = s || Math.min(h / 236, w / 250);
  const side = w / k / 2, top = h / k; // half of the width and the height of the room, in its own measure
  const wide = side > 210;
  return `${planks(w, h)}<g transform="translate(${w / 2} ${h}) scale(${k.toFixed(3)})">${wide ? `<g transform="translate(${side - 92} -128)">${right}</g><g transform="translate(${92 - side} -128)">${left}</g><g transform="translate(${side - 64} -14)">${carton(-46, 92, 58, 1)}</g><g transform="translate(${70 - side} -14)">${ladder}</g>` : `${top > 300 ? `<g transform="translate(${side - 78} -286)">${right}</g>` : ""}<g transform="translate(${side - 30} -14)">${carton(-40, 76, 50, 1)}</g><g transform="translate(${34 - side} -14)">${ladder}</g>`}<g transform="translate(${wide ? -112 : -84} ${-Math.min(212, top - 30)})">${bulb(open)}</g><rect x="${-side}" y="-14" width="${side * 2}" height="14" fill="${K}"/><g transform="translate(0 -14)">${crate(open)}</g></g>`;
}
// The year on the wall, for the game: 0,0 is its middle.
export const yearPage = `<g><rect x="-74" y="-78" width="148" height="164" rx="10" fill="${P}" ${o}/><path d="M-74-34V-68Q-74-78-64-78H64Q74-78 74-68V-34z" fill="${R}" ${o}/><path d="M-40-94V-62M40-94V-62" stroke="${K}" stroke-width="10" stroke-linecap="round"/><text y="54" text-anchor="middle" font-family="Karantina, sans-serif" font-weight="700" font-size="96" fill="${K}">2026</text></g>`;
export const openSign = `<circle r="30" fill="${R}" stroke="${P}" stroke-width="5"/><text y="16" text-anchor="middle" font-family="Karantina, sans-serif" font-weight="700" font-size="52" fill="${P}">!</text>`;
