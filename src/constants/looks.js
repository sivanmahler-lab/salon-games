/* Each player gets a character (one of the twelve drawn people) when joining, with no step to choose.
   A player's look is a number: the person at that place in art/people.js. */
import { PEOPLE } from "../art/people";
import { AVATAR_COLORS } from "./theme";

export const lookColor = (k) => AVATAR_COLORS[k % AVATAR_COLORS.length];

// The first character nobody else in the room has, starting after `after` (so a tap moves to the next free one).
export function freeLook(players, after = -1, exceptId = null) {
  const taken = new Set(players.filter((p) => p.id !== exceptId && Number.isInteger(p.look)).map((p) => p.look));
  for (let s = 1; s <= PEOPLE; s++) {
    const k = (after + s + PEOPLE) % PEOPLE;
    if (!taken.has(k)) return k;
  }
  // more players than characters: the one that the fewest people have, again the next one after `after`
  const used = (k) => players.filter((p) => p.id !== exceptId && p.look === k).length;
  const order = Array.from({ length: PEOPLE }, (_, s) => (after + 1 + s + PEOPLE) % PEOPLE);
  return order.reduce((best, k) => (used(k) < used(best) ? k : best));
}
