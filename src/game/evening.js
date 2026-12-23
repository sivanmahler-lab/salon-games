/* What the end-of-evening summary is made of: which games were played and how many times, who played, and when it began.
   Kept inside the room (`room.evening`), so a refresh or a phone taking over as host carries it on.
   It holds no secret words, answers or scores. */

// A game counts once it is really played, not when it is only opened and closed from the games list.
const BEGAN = {
  whoami: (g) => g.phase !== "ready",
  alias: (g) => !["teams", "ready"].includes(g.phase),
  boggle: (g) => g.phase !== "ready",
  shrink: (g) => g.phase !== "select",
  lexicon: (g) => !["level", "check"].includes(g.phase),
  imposter: (g) => g.phase !== "reveal",
  five: (g) => g.phase !== "write",
};
export const gameBegan = (room) => !!(BEGAN[room.screen] && room[room.screen] && BEGAN[room.screen](room[room.screen]));

// Each entry to a game from the games list counts as one time, however many rounds are played in it.
export const openGame = (room) => ({ ...room, evening: { ...room.evening, counted: false } });

export function noteEvening(room, at) {
  const e = room.evening || {};
  if (!e.counted && !gameBegan(room)) return room;
  if (!BEGAN[room.screen]) return room;
  const names = e.names || [];
  const added = room.players.map((p) => p.name).filter((n) => !names.includes(n));
  if (e.counted && !added.length) return room;
  const games = e.counted ? e.games : { ...e.games, [room.screen]: (e.games?.[room.screen] || 0) + 1 };
  return { ...room, evening: { ...e, start: e.start || at, games, names: [...names, ...added], counted: true } };
}

export const eveningPending = (room) => !!(room?.evening?.start && !room.evening.sent);
export const markEveningSent = (room) => (eveningPending(room) ? { ...room, evening: { ...room.evening, sent: true } } : room);

// Is a round being played right now, so that leaving the game would cut it in the middle?
const QUIET = { whoami: ["ready", "turnEnd"], alias: ["teams", "ready", "turnEnd"], boggle: ["ready", "result"], shrink: ["select", "result"], lexicon: ["level", "check", "result"], imposter: ["result"], five: ["result"] };
export const inRound = (room) => { const g = QUIET[room.screen] && room[room.screen]; return !!g && !QUIET[room.screen].includes(g.phase); };
