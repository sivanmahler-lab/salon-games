/* Whose turn comes next. Pure rules, no screens.
   Every game that picks the player by itself keeps an `order`: the players' ids, shuffled once when the game starts
   and fixed until it ends, so everyone gets a turn. The list of players in the room (their seats, and the two Alias
   teams that come from the seats) never changes because of it. */

const shuffleIds = (a) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

// Two teams take turns: a player of one team, then a player of the other. `first` is the team that opens.
function alternate(ids, teamOf, first) {
  const teams = [ids.filter((id) => teamOf(id) === 0), ids.filter((id) => teamOf(id) === 1)];
  const out = [];
  for (let t = first; teams[0].length || teams[1].length; t = 1 - t) if (teams[t].length) out.push(teams[t].shift());
  return out;
}
const seatTeam = (players) => (id) => players.findIndex((p) => p.id === id) % 2;

// A new random order. The player who opened this game last time does not open it again.
export function newOrder(players, lastFirst = null, teams = false) {
  const ids = players.map((p) => p.id);
  const draw = () => {
    const s = shuffleIds(ids);
    if (!teams) return s;
    // with an odd number of players one team has one more player, and it opens, so the teams keep alternating
    const first = ids.length % 2 ? 0 : seatTeam(players)(s[0]);
    return alternate(s, seatTeam(players), first);
  };
  let order = draw();
  for (let i = 0; i < 50 && ids.length > 1 && order[0] === lastFirst; i++) order = draw();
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
  const id = nextId(players, g.order, players[g.turnIdx]?.id);
  return Math.max(0, players.findIndex((p) => p.id === id));
}

// The host hands the turn to someone else: the two change places, so the one who gave up the turn still gets one.
export function swapTurns(players, order, a, b) {
  return currentOrder(players, order).map((id) => (id === a ? b : id === b ? a : id));
}
