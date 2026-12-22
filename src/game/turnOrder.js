/* Whose turn comes next. Pure rules, no screens.
   Every game that picks the player by itself keeps an `order`: the players' ids, shuffled once when the game starts
   and fixed until it ends, so everyone gets a turn. The list of players in the room never changes because of it.
   Alias in two teams has its own order, see aliasTeams.js. */

import { upNext, skipTo } from "./aliasTeams";

const shuffleIds = (a) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

// A new random order. The player who opened this game last time does not open it again.
export function newOrder(players, lastFirst = null) {
  const ids = players.map((p) => p.id);
  let order = shuffleIds(ids);
  for (let i = 0; i < 50 && ids.length > 1 && order[0] === lastFirst; i++) order = shuffleIds(ids);
  return order;
}

// The order as it stands now: whoever left is out, whoever joined in the middle is added at the end.
export function currentOrder(players, order) {
  const ids = players.map((p) => p.id);
  const kept = (order || []).filter((id) => ids.includes(id));
  return [...kept, ...ids.filter((id) => !kept.includes(id))];
}

// The id of the player after `id` (also when `id` has just left the room).
export function nextId(players, order, id) {
  const here = new Set(players.map((p) => p.id));
  const all = [...(order || []), ...players.map((p) => p.id).filter((x) => !(order || []).includes(x))];
  const at = all.indexOf(id);
  for (let k = 1; k <= all.length; k++) {
    const c = all[(at + k + all.length) % all.length];
    if (here.has(c)) return c;
  }
  return null;
}
export function nextTurnIdx(players, g) {
  if (g.mode === "teams") return upNext(players, g);
  const id = nextId(players, g.order, players[g.turnIdx]?.id);
  return Math.max(0, players.findIndex((p) => p.id === id));
}

// Who plays instead of a player who is skipped.
export const skipTurnIdx = (players, g) => (g.mode === "teams" ? skipTo(players, g) : nextTurnIdx(players, g));

// The host hands the turn to someone else: the two change places, so the one who gave up the turn still gets one.
export function swapTurns(players, order, a, b) {
  return currentOrder(players, order).map((id) => (id === a ? b : id === b ? a : id));
}
