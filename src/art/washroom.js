/* The washroom of the house: an old one, with a high cistern and a chain. Returns the inside of an <svg>. */
import { INK as K, CLAY as R, MUSTARD as Y, PAPER as P, PETROL as T, SAGE as G } from "./people";

export const AQUA = "#9CC4C2", AQUA_LIGHT = "#B4D3CF";
const SEAT = "#8B5A3C";
const o = `stroke="${K}" stroke-width="4" stroke-linejoin="round"`;

export const tiles = (w, h, size = 30, line = AQUA_LIGHT) => {
  let d = "";
  for (let x = (w / 2) % size; x < w; x += size) d += `M${x.toFixed(1)} 0V${h}`;
  for (let y = h % size; y < h; y += size) d += `M0 ${y.toFixed(1)}H${w}`;
  return `<rect width="${w}" height="${h}" fill="${AQUA}"/><path d="${d}" stroke="${line}" stroke-width="2.5" fill="none"/>`;
};
// 0,0 is the middle of the floor. The lid is closed.
const loo = `<path d="M-6-170V-86H6V-170z" fill="${Y}" ${o}/><rect x="-44" y="-212" width="88" height="46" rx="6" fill="${P}" ${o}/><rect x="-50" y="-218" width="100" height="11" rx="4" fill="${SEAT}" ${o}/><path d="M34-166V-124" stroke="${K}" stroke-width="3" stroke-dasharray="5 4"/><path d="M27-124H41L38-104H30z" fill="${R}" ${o}/><path d="M-22-34H22L28 0H-28z" fill="${P}" ${o}/><path d="M-42-62H42Q40-30 14-24H-14Q-40-30-42-62z" fill="${P}" ${o}/><rect x="-47" y="-72" width="94" height="13" rx="6" fill="${SEAT}" ${o}/><path d="M-36-72Q-38-104 0-106Q38-104 36-72z" fill="${SEAT}" ${o}/>`;
const paper = `<path d="M-20-8H20" stroke="${K}" stroke-width="5"/><rect x="-15" y="-20" width="30" height="24" rx="4" fill="${P}" ${o}/><path d="M3 2H15V28H3z" fill="${P}" ${o}/>`;
const basin = `<path d="M-7-62V0H7V-62z" fill="${P}" ${o}/><path d="M-46-84H46Q44-56 18-54H-18Q-44-56-46-84z" fill="${P}" ${o}/><path d="M0-84V-104H16V-96" fill="none" stroke="${K}" stroke-width="6"/><circle cy="-158" r="36" fill="${Y}" ${o}/><circle cy="-158" r="26" fill="#D8E8E4"/><path d="M-12-148L8-172M0-142L14-160" stroke="${P}" stroke-width="5" stroke-linecap="round"/>`;
const papers = `<path d="M-30 0V-30H30V0z" fill="${SEAT}" ${o}/><path d="M-22-30L-26-58H0L4-30zM2-30L6-64H30L24-30z" fill="${P}" ${o}/><path d="M-19-50H-5M10-54H24" stroke="${R}" stroke-width="5"/>`;
const towel = `<path d="M-30 0H30" stroke="${K}" stroke-width="6" stroke-linecap="round"/><path d="M-20 0H20V62H-20z" fill="${G}" ${o}/><path d="M-20 46H20" stroke="${T}" stroke-width="6"/>`;

export function washroom(w, h) {
  const k = h / 246;
  const side = w / k / 2; // half of the width, in the measure of the drawing
  const put = (x, y, art) => `<g transform="translate(${x.toFixed(1)} ${y})">${art}</g>`;
  const more = side > 330;
  return `${tiles(w, h, Math.max(12, 30 * k))}<g transform="translate(${w / 2} ${h}) scale(${k.toFixed(3)})"><rect x="${-side}" y="-14" width="${side * 2}" height="14" fill="${K}"/>${more ? put(side * 0.72, -14, basin) + put(-side * 0.74, -190, towel) + put(-side * 0.36, -14, papers) + put(0, -14, loo) + put(side * 0.3, -84, paper) : side > 190 ? put(side - 78, -14, basin) + put(-10, -14, loo) + put(-92, -84, paper) + put(50 - side, -14, papers) : put(0, -14, loo) + put(Math.max(74, side - 34), -84, paper)}</g>`;
}
