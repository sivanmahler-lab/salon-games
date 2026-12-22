/* Alias in two teams (hosted game). Pure rules, no screens.
   The host splits the players before the game: `team` says who is in which team (0 = א, 1 = ב).
   The turns alternate between the teams. Each team has its own queue, shuffled when the game starts: whoever explained
   goes to its end, so everyone in the team explains before anyone explains again.
   `away`: the players skipped during the present turn. They keep their place at the head of the queue, so they
   explain the next time their team plays. `carry`: seconds left when the explainer changed in the middle of a turn. */

export const TEAM_NAMES = ["קבוצה א׳", "קבוצה ב׳"];
export const ALIAS_MIN_TEAMS = 4; // with 2 or 3 players a team would have nobody to guess, so there everyone plays for themselves

const mix = (a) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const at = (players, id) => Math.max(0, players.findIndex((p) => p.id === id));
const toEnd = (queues, id) => queues.map((q) => (q.includes(id) ? [...q.filter((x) => x !== id), id] : q));

export const members = (players, g, t) => players.filter((p) => g.team?.[p.id] === t);
export const activeTeam = (players, g) => g.team?.[players[g.turnIdx]?.id] ?? 0;
export const canBegin = (players, g) => members(players, g, 0).length > 0 && members(players, g, 1).length > 0;
export const liveScores = (players, g) => g.scores.map((s, t) => s + (g.phase === "playing" && t === activeTeam(players, g) ? g.correct : 0));

// The screen before the game: a random, even split that the host can change.
export function openTeams(players, g) {
  const first = Math.floor(Math.random() * 2);
  const team = Object.fromEntries(mix(players.map((p) => p.id)).map((id, i) => [id, (i + first) % 2]));
  return { ...g, mode: "teams", phase: "teams", team, scores: [0, 0], queues: [[], []], away: [], carry: null, turnIdx: 0 };
}

// The split is final: shuffled queues, a random team opens, and not with the player who opened the last game.
export function beginTeams(players, g, lastFirst) {
  let queues, first;
  for (let i = 0; i < 50; i++) {
    queues = [0, 1].map((t) => mix(members(players, g, t).map((p) => p.id)));
    first = Math.floor(Math.random() * 2);
    if (queues[first][0] !== lastFirst) break;
  }
  return { ...g, queues, phase: "ready", away: [], carry: null, turnIdx: at(players, queues[first][0]) };
}

const now = (players, g) => players[g.turnIdx]?.id;
// Who explains in the next turn: the head of the other team's queue.
export function upNext(players, g) {
  const t = activeTeam(players, g);
  return at(players, g.queues[1 - t][0] ?? g.queues[t].find((id) => id !== now(players, g)) ?? now(players, g));
}
// Who takes over when the explainer is skipped: the next one in the same team. Only when the team has nobody else, the other team plays.
export function skipTo(players, g) {
  const me = now(players, g);
  const q = g.queues[activeTeam(players, g)].filter((id) => id !== me);
  const id = q.find((x) => !g.away.includes(x)) ?? q[0];
  return id ? at(players, id) : upNext(players, g);
}
// Players the turn can be handed to without breaking the alternation: the team that plays now, or (between turns) the one that plays next.
export function canTake(players, g, id) {
  if (!["ready", "playing", "turnEnd"].includes(g.phase)) return false;
  const t = activeTeam(players, g);
  const team = g.phase === "turnEnd" && g.queues[1 - t].length ? 1 - t : t;
  return g.team[id] === team && now(players, g) !== id;
}

const fresh = (g) => ({ phase: "ready", correct: 0, skips: 0, guessed: {}, cursor: (g.cursor + 1) % g.deck.length });
export function bankTeam(players, g) {
  const t = activeTeam(players, g);
  return g.scores.map((s, i) => (i === t ? s + g.correct : s));
}
// The turn ended: the explainer goes to the end of the queue, and the other team plays (idx: a player the host picked).
export function passTurn(players, g, idx = upNext(players, g)) {
  return { ...g, ...fresh(g), queues: toEnd(g.queues, now(players, g)), away: [], carry: null, timeLeft: 60, turnIdx: idx };
}
// Another explainer takes over in the same turn. In the middle of a turn the team keeps its points, and only the time that is left.
export function replaceExplainer(players, g, idx) {
  const me = now(players, g);
  const playing = g.phase === "playing";
  const same = g.team[players[idx]?.id] === activeTeam(players, g);
  const carry = !same ? null : playing ? Math.max(1, g.timeLeft) : g.carry;
  return {
    ...g, ...fresh(g), carry, timeLeft: carry || 60, turnIdx: idx,
    scores: playing ? bankTeam(players, g) : g.scores,
    queues: playing && g.correct > 0 ? toEnd(g.queues, me) : g.queues, // already explained words: that was their turn
    away: same ? [...g.away.filter((id) => id !== me), me] : [],
  };
}

// Keeps the teams right when people join or leave in the middle. `before`: the players and the game before the change.
export function syncTeams(players, g, before) {
  if (!g.team) return openTeams(players, g); // a game saved by an earlier version of the site
  const ids = players.map((p) => p.id);
  const gone = Object.keys(g.team).some((id) => !ids.includes(id));
  const added = ids.filter((id) => g.team[id] === undefined);
  if (!gone && !added.length) return g;
  const team = Object.fromEntries(ids.filter((id) => g.team[id] !== undefined).map((id) => [id, g.team[id]]));
  added.forEach((id) => { const n = [0, 1].map((t) => Object.values(team).filter((x) => x === t).length); team[id] = n[1] < n[0] ? 1 : 0; });
  const queues = g.phase === "teams" ? g.queues : g.queues.map((q, t) => [...q.filter((id) => ids.includes(id)), ...added.filter((id) => team[id] === t)]);
  const next = { ...g, team, queues, away: g.away.filter((id) => ids.includes(id)) };
  if (g.phase === "teams") return { ...next, turnIdx: 0 };
  // a team was left empty: back to the split (the points stay)
  if (!canBegin(players, next)) return { ...next, phase: "teams", queues: [[], []], away: [], carry: null, turnIdx: 0, scores: g.phase === "playing" ? bankTeam(before.players, before.g) : g.scores };
  const cur = now(before.players, before.g);
  if (ids.includes(cur)) return { ...next, turnIdx: at(players, cur) };
  // the explainer left: someone else of the same team goes on, or, if the turn had ended, the other team plays
  const all = { ...before.g, queues: queues.map((q, t) => (before.g.team[cur] === t ? [...q, cur] : q)) };
  const pick = before.players[(before.g.phase === "turnEnd" ? upNext : skipTo)(before.players, all)].id;
  const moved = before.g.phase === "turnEnd" ? passTurn(before.players, before.g) : replaceExplainer(before.players, before.g, at(before.players, pick));
  return { ...moved, team, queues, away: moved.away.filter((id) => ids.includes(id)), turnIdx: at(players, pick) };
}
