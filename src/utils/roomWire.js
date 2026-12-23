/* What actually travels between the host and the phones.
   The host keeps the whole room; a phone needs only the card on the table, not the shuffled deck behind it. The decks
   are most of the room's size, so the state is sent with just the current card, and each deck is sent once, on its own.
   The phones keep the decks they got, so a phone can still take over as host in the middle of a game. */
const DECK_GAMES = ["whoami", "alias", "lexicon"];

const ids = new WeakMap();
const tag = Math.random().toString(36).slice(2, 8);
let count = 0;
function deckId(deck) {
  if (!ids.has(deck)) ids.set(deck, `${tag}-${++count}`);
  return ids.get(deck);
}

/* Host: the room as it is sent. The deck becomes { [cursor]: card, length, id }, which reads like the deck
   itself at the only place the phones look at (deck[cursor]). */
export function packRoom(room) {
  const out = { ...room };
  DECK_GAMES.forEach((k) => {
    const g = room[k];
    if (Array.isArray(g?.deck)) out[k] = { ...g, deck: { [g.cursor]: g.deck[g.cursor], length: g.deck.length, id: deckId(g.deck) } };
  });
  return out;
}
export function decksOf(room) {
  const out = {};
  DECK_GAMES.forEach((k) => { if (Array.isArray(room[k]?.deck)) out[deckId(room[k].deck)] = room[k].deck; });
  return out;
}

/* Phone: puts back the decks it already has. */
export function unpackRoom(room, decks) {
  const out = { ...room };
  DECK_GAMES.forEach((k) => {
    const full = decks[room[k]?.deck?.id];
    if (full) out[k] = { ...room[k], deck: full };
  });
  return out;
}
export const missingDeck = (room, decks) => DECK_GAMES.some((k) => room[k]?.deck?.id && !decks[room[k].deck.id]);

/* A phone that becomes the host needs real decks. If one never arrived, that game goes back to the games list. */
export function roomForHost(room) {
  const out = { ...room };
  DECK_GAMES.forEach((k) => {
    if (!out[k] || Array.isArray(out[k].deck)) return;
    out[k] = null;
    if (out.screen === k) out.screen = "hub";
  });
  return out;
}

/* ---- The clock ----
   The host counts, but does not send every second. A phone counts down by itself from the last time it was told. */
export function runningGame(room) {
  if (room.paused) return null;
  if ((room.screen === "whoami" || room.screen === "alias") && room[room.screen]?.phase === "playing") return room.screen;
  return room.screen === "boggle" && room.boggle?.phase === "play" && !room.boggle.mix ? "boggle" : null;
}
// Everything except the seconds: if this did not change, there is nothing to send.
export function stateKey(packed) {
  const k = runningGame(packed);
  return JSON.stringify(k ? { ...packed, [k]: { ...packed[k], timeLeft: 0 } } : packed);
}
const shown = (c, now) => Math.max(1, c.base - Math.floor((now - c.at) / 1000)); // never 0: only the host ends a turn
export function syncClock(clock, room, now) {
  const k = runningGame(room);
  if (!k) return null;
  const turn = `${k}|${room[k].turnIdx ?? ""}|${room[k].round ?? ""}`;
  // A second of difference is only the network: keep counting, so the clock never jumps back and forth.
  if (clock && clock.turn === turn && Math.abs(shown(clock, now) - room[k].timeLeft) <= 1) return clock;
  return { turn, base: room[k].timeLeft, at: now };
}
export function withClock(room, clock, now) {
  const k = clock && runningGame(room);
  return k ? { ...room, [k]: { ...room[k], timeLeft: shown(clock, now) } } : room;
}
