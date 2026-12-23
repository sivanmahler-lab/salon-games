/* The house: every floor is a salon, every room on it is one game. Drawn in code, on the same people as everywhere.
   Everything here returns the inside of an <svg>. */
import { person, INK as K, CLAY as R, MUSTARD as Y, CREAM as C, PAPER as P, PETROL as T, SAGE as G, SAGE_LIGHT as GL, CARD_RED as CRED } from "./people";

export const PARTY_ROOMS = ["whoami", "shrink", "alias", "lexicon", "imposter", "boggle", "five"];
export const CARD_ROOMS = ["whist", "sheshiyot"];
const NAMES = { whoami: "מי אני?", shrink: "הפסיכולוג", alias: "רמזים", lexicon: "לקסיקון", imposter: "המתחזה", boggle: "קוביות", five: "החמישייה", whist: "וויסט", sheshiyot: "שישיות" };
export const WALLS = { party: [Y, "#EFC476"], cards: [R, "#D06B4E"], calm: [G, GL] };

const txt = (x, y, t, z, c = K, font = "Karantina", w = 700) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="${font}, sans-serif" font-weight="${w}" font-size="${z}" fill="${c}">${t}</text>`;
const who = (i, x, s, pose = "") => `<g transform="translate(${x} -6) scale(${s})">${person(i, pose)}</g>`;
const desk = `<rect x="-75" y="-34" width="150" height="34" fill="${K}"/>`;
const fan = (list) => list.map(([t, c], k) => `<g transform="rotate(${(k - (list.length - 1) / 2) * 24} 0 20)"><rect x="-30" y="-118" width="60" height="88" rx="8" fill="${P}" stroke="${K}" stroke-width="3"/>${txt(-15, -90, t, 29, c, "Heebo", 800)}${txt(8, -46, t, 38, c, "Heebo", 800)}</g>`).join("");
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
  whist: fan([["♠", K], ["♥", CRED], ["♣", K], ["♦", CRED]]),
  sheshiyot: fan([["6", K], ["6", CRED], ["6", K]]),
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

const leaves = [-70, -112, -154].map((b) => [-50, 50].map((a) => `<path d="M0 ${b}Q${a * 0.1} ${b - 44} ${a} ${b - 50}Q${a * 0.95} ${b - 6} 0 ${b}z" fill="${T}"/>`).join("")).join("");
export function calmFloor(w, h) {
  const k = h / 290, y = h * 0.93, r = 50 * k, lx = w * 0.42, ly = 70 * k;
  return `<rect width="${w}" height="${h}" fill="${G}"/><g transform="translate(${w * 0.2} ${y}) scale(${(0.9 * k).toFixed(3)})"><path d="M0-60V-200" stroke="${T}" stroke-width="6"/>${leaves}<path d="M0-246Q18-214 0-184Q-18-214 0-246z" fill="${T}"/><path d="M-34-66H34L26-6Q25 0 18 0H-18Q-25 0-26-6z" fill="#A8452F"/><path d="M-37-70H37V-52H-37z" fill="${K}"/></g><g transform="translate(${w * 0.62} ${y}) scale(${(1.3 * k).toFixed(3)})"><path d="M-46 0V-22Q-46-46-10-46H12Q46-46 46 0z" fill="${K}"/><path d="M-58-18V-66L-44-54H-30L-16-66V-30L-28-16H-48z" fill="${K}"/><path d="M40-6H66V-40" stroke="${K}" stroke-width="10" fill="none"/><path d="M-50-40H-42M-32-40H-24" stroke="${Y}" stroke-width="4"/></g><path d="M${lx} 0V${ly}" stroke="${K}" stroke-width="${5 * k}"/><path d="M${lx - r} ${ly + r}A${r} ${r} 0 0 1 ${lx + r} ${ly + r}z" fill="${R}"/><path d="M${lx - r * 0.4} ${ly + r}A${r * 0.4} ${r * 0.4} 0 0 0 ${lx + r * 0.4} ${ly + r}z" fill="${Y}"/><rect y="${y}" width="${w}" height="${h * 0.07}" fill="${K}"/>`;
}
export const sun = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${Y}"/><circle cx="${x}" cy="${y}" r="${r * 0.78}" fill="#EDBB62"/><circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="#F3CC84"/>`;
