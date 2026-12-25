/* The house: every floor is a salon, every room on it is one game. Drawn in code, on the same people as everywhere.
   Everything here returns the inside of an <svg>. */
import { person, INK as K, CLAY as R, MUSTARD as Y, CREAM as C, PAPER as P, PETROL as T, SAGE as G, SAGE_LIGHT as GL, CARD_RED as CRED } from "./people";
import { THINGS as OLD } from "./things";

export const PARTY_ROOMS = ["whoami", "shrink", "alias", "lexicon", "imposter", "boggle", "five"];
export const CARD_ROOMS = ["whist", "sheshiyot", "touch"];
export const CALM_ROOMS = ["proverbs", "songs", "then", "first", "mix"];
const NAMES = { proverbs: "משלימים פתגם", songs: "ממשיכים את השיר", then: "אז והיום", first: "מה קדם למה?", mix: "קצת מהכול", whoami: "מי אני?", shrink: "הפסיכולוג", alias: "רמזים", lexicon: "לקסיקון", imposter: "המתחזה", boggle: "קוביות", five: "החמישייה", whist: "וויסט", sheshiyot: "שישיות", touch: "טאצ׳" };
export const WALLS = { party: [Y, "#EFC476"], cards: [R, "#D06B4E"], calm: [G, GL] };

const txt = (x, y, t, z, c = K, font = "Karantina", w = 700) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="${font}, sans-serif" font-weight="${w}" font-size="${z}" fill="${c}">${t}</text>`;
const who = (i, x, s, pose = "") => `<g transform="translate(${x} -6) scale(${s})">${person(i, pose)}</g>`;
const desk = `<rect x="-75" y="-34" width="150" height="34" fill="${K}"/>`;
// The card games: a small version of the table that each one has in its lobby (public/cards/js/ui/salon.js, TABLES), with fewer
// and larger signs. The suits are drawn, because the letters of the suits turn into emoji on phones.
const SUIT = { d: "M0-27L20 0L0 27L-20 0z", s: "M0-26C30 0 24 16 10 14C6 14 3 11 2 9L7 24H-7L-2 9C-3 11-6 14-10 14C-24 16-30 0 0-26z", h: "M0 24C-34 0-24-24-8-22C-2-21 0-14 0-12C0-14 2-21 8-22C24-24 34 0 0 24z", c: "M0-26A12 12 0 0 1 10-7A12 12 0 1 1 3 9L7 24H-7L-3 9A12 12 0 1 1-10-7A12 12 0 0 1 0-26z" };
const cardAt = (x, y, w, inside, rot = 0, edge = K, bg = P) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-w / 2}" y="${-w * 0.71}" width="${w}" height="${w * 1.42}" rx="${w * 0.12}" fill="${bg}" stroke="${edge}" stroke-width="${edge === K ? 3 : 5}"/>${inside}</g>`;
const pip = (s, k, y = 0) => `<path transform="translate(0 ${y}) scale(${k})" d="${SUIT[s]}" fill="${s === "h" || s === "d" ? CRED : K}"/>`;
const closed = (x, y, w) => cardAt(x, y, w, `<circle r="${w * 0.33}" fill="${T}"/>${[0, 45, 90, 135].map((a, k) => `<ellipse rx="${w * 0.29}" ry="${w * 0.09}" transform="rotate(${a})" fill="${k % 2 ? R : C}"/>`).join("")}<circle r="${w * 0.08}" fill="${Y}"/>`, 0, K, G);
const six = (x, y, w, s) => cardAt(x, y, w, txt(0, 0, "6", 32, s === "h" ? CRED : K, "Heebo", 800) + pip(s, 0.44, 14), 0, Y);
const cube = (x, y, t, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-28" y="-28" width="56" height="56" rx="10" fill="${P}" stroke="${K}" stroke-width="3"/>${txt(0, 17, t, 52)}</g>`;

// What stands in each room. 0,0 is the middle of the floor; about 150 wide and 158 high.
const THINGS = {
  whoami: who(3, 0, 0.52) + `<g transform="translate(0 -122) rotate(-4)"><rect x="-19" y="-15" width="38" height="30" rx="4" fill="${P}" stroke="${K}" stroke-width="2"/>${txt(0, 10, "?", 30, R)}</g>` + desk,
  shrink: `<path d="M-66-26V-66Q-66-84-48-84Q-34-84-30-66L-24-52H58Q70-52 70-40V-26z" fill="${R}" stroke="${K}" stroke-width="3"/><path d="M-56-26V0M60-26V0" stroke="${K}" stroke-width="8"/><g transform="translate(26 -100) rotate(8)"><rect x="-22" y="-30" width="44" height="54" rx="4" fill="${P}" stroke="${K}" stroke-width="3"/><path d="M-12-14H12M-12-2H12M-12 10H4" stroke="${K}" stroke-width="4"/></g>`,
  alias: who(1, -22, 0.5) + `<path d="M8-150H66V-108H34L20-94V-108H8z" fill="${P}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>${[24, 37, 50].map((x) => `<circle cx="${x}" cy="-129" r="4" fill="${R}"/>`).join("")}` + desk,
  lexicon: [[116, 0, -26, T], [100, -4, -50, R], [108, 3, -74, G]].map(([w, d, y, c]) => `<rect x="${-w / 2 + d}" y="${y}" width="${w}" height="24" rx="4" fill="${c}" stroke="${K}" stroke-width="3"/>`).join("") + `<path d="M0-84Q-24-100-52-90V-130Q-24-140 0-124Q24-140 52-130V-90Q24-100 0-84z" fill="${P}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/><path d="M0-124V-84" stroke="${K}" stroke-width="3"/>`,
  imposter: who(4, 0, 0.52) + `<path d="M-24-104Q0-112 24-104Q26-86 10-88Q2-90 0-96Q-2-90-10-88Q-26-86-24-104z" fill="${K}"/><ellipse cx="-11" cy="-98" rx="5" ry="3.4" fill="${P}"/><ellipse cx="11" cy="-98" rx="5" ry="3.4" fill="${P}"/>` + desk,
  boggle: cube(-32, -30, "א", 0) + cube(32, -30, "ג", 0) + cube(0, -90, "ש", -8),
  five: `<circle cy="-74" r="58" fill="${P}" stroke="${K}" stroke-width="3"/><circle cy="-74" r="42" fill="${R}"/><circle cy="-74" r="27" fill="${P}"/>${txt(0, -57, "5", 46)}<path d="M-22-18L-34 0M22-18L34 0" stroke="${K}" stroke-width="7"/>`,
  whist: `<ellipse cy="-66" rx="76" ry="66" fill="${K}"/><ellipse cy="-71" rx="74" ry="65" fill="#8A5636" stroke="${K}" stroke-width="3"/><ellipse cy="-71" rx="65" ry="56" fill="${T}" stroke="${K}" stroke-width="2"/>${[["h", 0, -99, 5], ["d", -38, -71, -8], ["c", 38, -71, 9], ["s", 0, -43, -4]].map(([s, x, y, r]) => cardAt(x, y, 31, pip(s, 0.5), r)).join("")}`,
  sheshiyot: [[-47, 0], [0, 0], [47, 0], [0, 1]].map(([x, r]) => closed(x, r ? -37 : -103, 41)).join("") + six(-47, -37, 41, "h") + six(47, -37, 41, "s"),
  touch: `<rect x="-76" y="-146" width="152" height="146" rx="10" fill="${T}" stroke="${K}" stroke-width="3"/>${[-117, -68].map((y) => [-18, 18].map((x) => `<rect x="${x - 15}" y="${y - 21}" width="30" height="42" rx="4" fill="none" stroke="${C}" stroke-opacity=".75" stroke-width="2.5" stroke-dasharray="6 4"/>`).join("")).join("")}${cardAt(-55, -117, 31, pip("s", 0.5))}${cardAt(-55, -68, 31, pip("h", 0.5))}${cardAt(55, -117, 31, pip("c", 0.5))}${cardAt(55, -68, 31, pip("h", 0.5), 0, Y)}<path d="M-38-38H22L46-46L38-32V-8H-38z" fill="#A8452F" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>${txt(0, -13, "טאצ׳!", 34, P).replace("<text", '<text textLength="54" lengthAdjust="spacingAndGlyphs"')}`,
  proverbs: who(5, -24, 0.5) + `<path d="M4-152H72V-104H32L18-90V-104H4z" fill="${P}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>${txt(38, -94, "״ ״", 58, R)}` + desk,
  songs: `<g transform="translate(0 -56) scale(.74)">${OLD.record}</g><path d="M34-118V-146L62-152V-124" fill="none" stroke="${K}" stroke-width="5"/><circle cx="28" cy="-117" r="7" fill="${K}"/><circle cx="56" cy="-123" r="7" fill="${K}"/>`,
  then: `<g transform="translate(0 -60) scale(.76)">${OLD.dial}</g>`,
  first: `<path d="M-42-136H42V-124Q42-92 12-74Q42-56 42-24V-12H-42V-24Q-42-56-12-74Q-42-92-42-124z" fill="${P}" stroke="${K}" stroke-width="4" stroke-linejoin="round"/><path d="M-30-112H30Q26-92 0-78Q-26-92-30-112zM-32-15Q-28-40 0-46Q28-40 32-15z" fill="${Y}"/><path d="M0-80V-44" stroke="${Y}" stroke-width="4"/><rect x="-54" y="-148" width="108" height="14" rx="5" fill="${R}" stroke="${K}" stroke-width="3"/><rect x="-54" y="-14" width="108" height="14" rx="5" fill="${R}" stroke="${K}" stroke-width="3"/>`,
  mix: [[-33, -64, -13, T, "״", C], [33, -64, 13, R, "♪", C], [0, -74, 0, P, "?", K]].map(([x, y, r, bg, t, c]) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-33" y="-48" width="66" height="96" rx="9" fill="${bg}" stroke="${K}" stroke-width="3"/>${txt(0, t === "״" ? 38 : 20, t, t === "״" ? 92 : 62, c, t === "♪" ? "Heebo" : "Karantina")}</g>`).join("") + `<rect x="-62" y="-22" width="124" height="22" rx="4" fill="${Y}" stroke="${K}" stroke-width="3"/>`,
};

/* One room, w by h. `name`: the size of the name on the wall (0 = none), `side`: the name stands beside the thing. */
export function room(id, w, h, { wall = Y, name = 0, side = false, on = false, fg = K, s } = {}) {
  const fh = Math.max(6, h * 0.07);
  const k = s || Math.min(w / 156, (h - fh - (name && !side ? name * 1.2 : 6)) / 158);
  const r = Math.min(w * 0.42, h * 0.5);
  const y = h - fh;
  return `<rect width="${w}" height="${h}" fill="${on ? P : wall}"/><path d="M${w / 2 - r} ${y}V${y - r * 0.45}A${r} ${r} 0 0 1 ${w / 2 + r} ${y - r * 0.45}V${y}z" fill="${on ? Y : P}" opacity="${on ? 1 : 0.28}"/><g transform="translate(${w / 2} ${y}) scale(${k.toFixed(3)})">${THINGS[id]}</g><rect y="${y}" width="${w}" height="${fh}" fill="${K}"/>${name ? (side ? txt(w * 0.84, h * 0.56, NAMES[id], name, fg) : txt(w / 2, name * 0.98, NAMES[id], name, on ? K : fg)) : ""}`;
}

// A whole floor, right to left, with a wall between the rooms.
export function floor(ids, walls, w, h, { name = 0, fg = K, gap = 6 } = {}) {
  const cw = (w - gap * (ids.length - 1)) / ids.length;
  return `<rect width="${w}" height="${h}" fill="${K}"/>${ids.map((id, k) => `<svg x="${(w - cw * (k + 1) - gap * k).toFixed(1)}" width="${cw.toFixed(1)}" height="${h}">${room(id, cw, h, { wall: walls[k % 2], name, fg })}</svg>`).join("")}`;
}

export const sun = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${Y}"/><circle cx="${x}" cy="${y}" r="${r * 0.78}" fill="#EDBB62"/><circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="#F3CC84"/>`;
