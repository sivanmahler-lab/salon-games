/* The kitchen of the house. Everything here returns the inside of an <svg>; 0,0 is the middle of the floor. */
import { INK as K, CLAY as R, CLAY_DARK as RD, MUSTARD as Y, CREAM as C, PAPER as P, PETROL as T, SAGE as G } from "./people";

const TILE = "#2B6068";
const o = `stroke="${K}" stroke-width="4" stroke-linejoin="round"`;
const tiles = (w, h) => {
  let d = "";
  for (let y = h; y > 0; y -= 34) d += `M0 ${y}H${w}`;
  for (let x = (w / 2) % 34; x < w; x += 34) d += `M${x} 0V${h}`;
  return `<rect width="${w}" height="${h}" fill="${T}"/><path d="${d}" stroke="${TILE}" stroke-width="4" fill="none"/>`;
};
const jar = (x, c, lid) => `<rect x="${x}" y="-30" width="24" height="30" rx="4" fill="${c}" ${o}/><rect x="${x + 2}" y="-38" width="20" height="9" rx="3" fill="${lid}" ${o}/>`;
const shelf = `<rect x="-62" y="0" width="124" height="9" fill="${Y}" ${o}/>${jar(-54, G, R)}${jar(-20, P, Y)}${jar(14, R, C)}`;
const tools = `<path d="M-52 0H52" stroke="${Y}" stroke-width="7" stroke-linecap="round"/><g stroke="${C}" fill="none" stroke-width="6" stroke-linecap="round"><path d="M-34 2V44M0 2V34M34 2V38"/></g><circle cx="-34" cy="54" r="12" fill="${C}"/><circle cx="0" cy="52" r="20" fill="${K}" stroke="${C}" stroke-width="4"/><path d="M26 38H42V60Q34 66 26 60z" fill="${C}"/>`;

// The pot on the fire. `lift`: the lid is off, the riddle is solved.
export const pot = (lift = false) => `<g class="kitchen-steam" fill="none" stroke="${P}" stroke-width="7" stroke-linecap="round" opacity=".9"><path d="M-30-112q-12-12 0-24t0-24"/><path d="M0-120q-12-12 0-24t0-24"/><path d="M30-112q-12-12 0-24t0-24"/></g><path d="M-78-66H-60M60-66H78" stroke="${K}" stroke-width="13" stroke-linecap="round"/><path d="M-62-84H62V-22Q62-6 46-6H-46Q-62-6-62-22z" fill="${R}" ${o}/><path d="M-62-62H62" stroke="${RD}" stroke-width="7"/><g${lift ? ' transform="translate(30 -40) rotate(20)"' : ""}><path d="M-68-84Q-58-106 0-108Q58-106 68-84z" fill="${Y}" ${o}/><circle cy="-114" r="8" fill="${K}"/></g>`;
const stove = `<rect x="-100" y="-62" width="200" height="62" fill="${C}" ${o}/><rect x="-108" y="-70" width="216" height="12" rx="3" fill="${K}"/><rect x="-46" y="-42" width="92" height="32" rx="4" fill="${K}"/><path d="M-34-20q8-18 14-2q8-22 16 0q8-18 16 2q8-16 14 0" fill="${Y}"/><circle cx="-74" cy="-28" r="9" fill="${R}" ${o}/><circle cx="74" cy="-28" r="9" fill="${R}" ${o}/>`;

export function kitchen(w, h, { lift = false, s } = {}) {
  const k = s || Math.min(h / 236, w / 250);
  const side = w / k / 2; // the half of the room, in its own measure
  const wide = side > 210;
  return `${tiles(w, h)}<g transform="translate(${w / 2} ${h}) scale(${k.toFixed(3)})">${wide ? `<g transform="translate(${side - 88} -150)">${shelf}</g><g transform="translate(${88 - side} -190)">${tools}</g>` : ""}<rect x="${-side}" y="-52" width="${side * 2}" height="52" fill="${G}" ${o}/><rect x="${-side}" y="-60" width="${side * 2}" height="12" fill="${K}"/>${stove}<g transform="translate(0 -66)">${pot(lift)}</g></g>`;
}
// The sign on the house: a new riddle is waiting.
export const bell = `<circle r="30" fill="${R}" stroke="${P}" stroke-width="5"/><text y="15" text-anchor="middle" font-family="Karantina, sans-serif" font-weight="700" font-size="52" fill="${P}">?</text>`;
