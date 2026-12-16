/* Each player gets a character (an animal) and a colour when joining, with no step to choose.
   A player's look is a number: the animal at that place in LOOKS, on the colour at the same place in AVATAR_COLORS. */
import { AVATAR_COLORS } from "./theme";

export const LOOKS = ["🦊", "🐼", "🐸", "🦁", "🐙", "🦉", "🐨", "🐯", "🐵", "🦄", "🐧", "🐢", "🐝", "🦋", "🐳", "🦔"];

export const lookColor = (k) => AVATAR_COLORS[k % AVATAR_COLORS.length];

// The first character nobody else in the room has, starting after `after` (so a tap moves to the next free one).
export function freeLook(players, after = -1, exceptId = null) {
  const taken = new Set(players.filter((p) => p.id !== exceptId && Number.isInteger(p.look)).map((p) => p.look));
  for (let s = 1; s <= LOOKS.length; s++) {
    const k = (after + s + LOOKS.length) % LOOKS.length;
    if (!taken.has(k)) return k;
  }
  return (after + 1 + LOOKS.length) % LOOKS.length; // more players than characters: characters repeat
}
