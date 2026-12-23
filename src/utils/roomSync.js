import { createClient } from "@supabase/supabase-js";
import { GAME_DEFS } from "../constants/theme";
import { shuffle, buildCharacters, buildShrinkRule, buildAliasDeck } from "../data/datasets";
import { LEXICON } from "../data/lexiconStore";
import { LEXICON_TOO_COMMON } from "../data/lexiconCommon";
import { newImposterRound, imposterToGuessOrResult, imposterFinish, newBoggleRound, newFiveRound, fiveSkipTarget, fiveFinish, FIVE_N, wordOnBoard, normHeb, boggleScores, BOGGLE_SECONDS } from "../game/newGames";
import { newOrder, currentOrder, nextId, nextTurnIdx, swapTurns } from "../game/turnOrder";
import { ALIAS_MIN_TEAMS, openTeams, beginTeams, canBegin, bankTeam, passTurn, replaceExplainer, skipTo, canTake, syncTeams } from "../game/aliasTeams";
import { openGame, noteEvening, markEveningSent } from "../game/evening";
import { freeLook } from "../constants/looks";
import { EVENT_PACKS, packFor } from "../data/eventPacks";
import { SHRINK_MAX_CLUES, shrinkPoints } from "../data/shrinkHints";

/* ----------------------------------------------------------------------------
   ROOM SYNC ADAPTER
   ----------------------------------------------------------------------------
   Every device in the room needs to see the same live game state. This adapter
   is the ONLY place that touches the transport — every component talks to it
   through send() / subscribe() / close(), never directly.

   Live implementation: Supabase Realtime. This DOES work across separate
   physical devices (phones, laptops, anything) on any network — the room's
   messages are relayed through your Supabase project, not the local browser.

   The anon/publishable key below is meant to be public — it's safe to ship in
   client-side code. It only grants what your project's Realtime/RLS settings
   allow, not admin access. Never put a secret/service_role key here.
---------------------------------------------------------------------------- */

export const SUPABASE_URL = "https://sshfawsafagentkefere.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_alsSqoA6sGOTUzG7HRCwqA_9MVgNxpK";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/* "I am still here" from a phone. On the room's own channel every such message also reaches all the other phones, which
   have no use for it, and it was most of the traffic. So it goes to a second channel that only the host listens to;
   the phone sends to it without joining it. Resolves to false when it could not be sent. */
const hereTopic = (roomCode) => `salon-here-${roomCode}`;
export function listenHere(roomCode, onHere) {
  const channel = supabase.channel(hereTopic(roomCode));
  channel.on("broadcast", { event: "here" }, ({ payload }) => { if (payload?.id) onHere(payload.id); });
  channel.subscribe();
  return () => supabase.removeChannel(channel);
}
export async function sayHere(roomCode, id) {
  try {
    const r = await fetch(`${SUPABASE_URL}/realtime/v1/api/broadcast`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY },
      body: JSON.stringify({ messages: [{ topic: hereTopic(roomCode), event: "here", payload: { id }, private: false }] }),
    });
    return r.ok;
  } catch (e) { return false; }
}

export function createRoomChannel(roomCode) {
  const channel = supabase.channel(`salon-room-${roomCode}`, { config: { broadcast: { self: false } } });
  let ready = false;
  const queue = [];
  channel.subscribe((status) => {
    if (status === "SUBSCRIBED") {
      ready = true;
      queue.forEach((m) => channel.send(m));
      queue.length = 0;
    }
  });
  const post = (msg) => {
    const payload = { type: "broadcast", event: "state", payload: msg };
    if (ready) channel.send(payload);
    else queue.push(payload);
  };
  return {
    send: post,
    subscribe: (cb) => {
      channel.on("broadcast", { event: "state" }, ({ payload }) => cb(payload));
      return () => supabase.removeChannel(channel);
    },
    close: () => supabase.removeChannel(channel),
  };
}

/* ---- BroadcastChannel fallback (local-only, same-browser testing) --------
   Kept here for offline dev when you don't want to hit the network at all —
   works only across tabs of the SAME browser, never across real devices.
   Swap this back in as createRoomChannel() if you ever need it.

function createRoomChannel(roomCode) {
  const bc = new BroadcastChannel(`salon-room-${roomCode}`);
  return {
    send: (msg) => bc.postMessage(msg),
    subscribe: (cb) => {
      const handler = (e) => cb(e.data);
      bc.addEventListener("message", handler);
      return () => bc.removeEventListener("message", handler);
    },
    close: () => bc.close(),
  };
}
------------------------------------------------------------------------- */

export function generateId() {
  return `${Date.now()}-${Math.floor(Math.random() * 100000)}`;
}

export function generateRoomCode() {
  // Digits only, so it is easy to type on any phone keyboard (no switching to Hebrew letters).
  return String(Math.floor(10000 + Math.random() * 90000));
}

// Room codes are compared after stripping spaces/dashes and normalizing case,
// so "צט 5837", "צט-5837", and "צט5837" all match the same room — forgiving
// of however someone happens to type or paste it.
export function normalizeRoomCode(code) {
  return (code || "").replace(/[\s-]/g, "").trim().toUpperCase();
}

/* ============================================================================
   ROOM STATE — host-authoritative reducer
   Host holds the one true `room` object and applies every action (its own UI
   actions AND actions relayed from players) through this reducer, then
   broadcasts the resulting snapshot. Players never run this reducer locally —
   they just render whatever snapshot they last received.
============================================================================ */

export function createInitialRoom() {
  return {
    screen: "lobby", // lobby | hub | whoami | shrink | alias | podium
    category: "friends",
    paused: false, // the host pressed PAUSE: the clock stops and every screen says so
    enabledGames: GAME_DEFS.map((g) => g.id),
    players: [],
    whoami: null,
    shrink: null,
    alias: null,
    lexicon: null,
    imposter: null,
    boggle: null,
    five: null,
  };
}

// Seconds per turn: "מי אני" gets a minute and a half, the explaining game keeps a minute.
const TURN_SECONDS = { whoami: 90, alias: 60 };
/* The group's own words (the "ערב מיוחד" screen) are mixed into a deck: every third card is one of them, while they last. */
function withOwnWords(deck, own) {
  const mine = shuffle((own || []).filter(Boolean));
  if (!mine.length) return deck;
  const rest = deck.filter((w) => !mine.includes(w));
  const out = [];
  while (mine.length || rest.length) {
    if (rest.length) out.push(rest.shift());
    if (rest.length) out.push(rest.shift());
    if (mine.length) out.push(mine.shift());
  }
  return out;
}
function startTurnGameState(players, deck, seconds = 60, order = players.map((p) => p.id)) {
  return { deck, order, turnIdx: Math.max(0, players.findIndex((p) => p.id === order[0])), cursor: 0, phase: "ready", timeLeft: seconds, correct: 0, skips: 0 };
}

/* ---- Lexicon (foreign word -> Hebrew meaning): each player invents a definition, everyone votes for the real one ---- */
// Every round opens with a check: anyone who already knows the word says so and the word is swapped for a new one.
// Only when everybody answers "I don't know it" does the writing start.
// `from` is the round being left: it is kept (without the deck) so the host can go back to that word.
function lexiconRound(deck, cursor, notice = null, from = null) {
  const c = cursor % deck.length;
  const prev = from ? { wordIdx: from.wordIdx, cursor: from.cursor, phase: from.phase, seen: from.seen, notice: from.notice, defs: from.defs, options: from.options, votes: from.votes, gains: from.gains } : null;
  return { deck, cursor: c, wordIdx: deck[c], phase: "check", seen: {}, notice, defs: {}, options: [], votes: {}, gains: {}, prev };
}
function lexiconToVote(room) {
  const L = room.lexicon;
  const real = LEXICON[L.wordIdx].d;
  const options = shuffle([
    { id: "real", text: real, owner: null },
    ...room.players.filter((p) => L.defs[p.id]).map((p) => ({ id: "p:" + p.id, text: L.defs[p.id], owner: p.id })),
  ]);
  return { ...room, lexicon: { ...L, phase: "vote", options, votes: {} } };
}
function lexiconReveal(room) {
  const L = room.lexicon;
  const gains = {};
  Object.entries(L.votes).forEach(([voter, optId]) => {
    const opt = L.options.find((o) => o.id === optId);
    if (!opt) return;
    if (opt.owner === null) gains[voter] = (gains[voter] || 0) + 1; // found the real meaning: one point
    else gains[opt.owner] = (gains[opt.owner] || 0) + 1; // fooled someone
  });
  const players = room.players.map((p) => {
    const gain = gains[p.id] || 0;
    const found = L.votes[p.id] === "real" ? 1 : 0;
    return gain || found ? { ...p, score: p.score + gain, correct: p.correct + found } : p;
  });
  return { ...room, players, lexicon: { ...L, phase: "result", gains } };
}

// Points of the turn in progress are banked when the turn ends (or is handed to someone else mid-way).
function bankTurn(room, key) {
  const g = room[key];
  const turnPlayer = room.players[g.turnIdx];
  if (!turnPlayer) return room.players;
  const solo = key === "alias" && g.mode === "solo";
  return room.players.map((p) => {
    if (solo) {
      const n = g.guessed?.[p.id] || 0; // solo alias: the points belong to the players who guessed
      const own = p.id === turnPlayer.id ? g.correct : 0; // the explainer also earns a point for every word guessed
      return { ...p, score: p.score + n + own, correct: p.correct + n + own, skips: p.skips + (p.id === turnPlayer.id ? g.skips : 0) };
    }
    return p.id === turnPlayer.id ? { ...p, score: p.score + g.correct, correct: p.correct + g.correct, skips: p.skips + g.skips } : p;
  });
}

// The turn goes to another player, who starts on a fresh card (everyone may have seen the last one).
function handTurn(room, key, idx, order) {
  const g = room[key];
  const players = g.phase === "playing" ? bankTurn(room, key) : room.players;
  if (g.mode === "teams") return { ...room, paused: false, players, [key]: g.phase === "turnEnd" ? passTurn(room.players, g, idx) : replaceExplainer(room.players, g, idx) };
  return { ...room, paused: false, players, [key]: { ...g, order, turnIdx: idx, phase: "ready", timeLeft: TURN_SECONDS[key] || 60, correct: 0, skips: 0, guessed: {}, won: null, cursor: (g.cursor + 1) % g.deck.length } };
}

// Takes a player out of the evening at any moment and keeps whatever game is running consistent.
function removePlayer(room, id) {
  const idx = room.players.findIndex((p) => p.id === id);
  const left = room.left?.includes(id) ? room.left : [...(room.left || []), id];
  if (idx < 0) return { ...room, left };
  let next = { ...room, left, players: room.players.filter((p) => p.id !== id) };
  const n = next.players.length;
  const inGame = ["whoami", "alias", "lexicon", "shrink", "imposter", "boggle", "five"].includes(room.screen);
  if (inGame && n < 2) {
    return { ...next, screen: "hub", paused: false, whoami: null, shrink: null, alias: null, lexicon: null, imposter: null, boggle: null, five: null };
  }
  for (const key of ["whoami", "alias"]) {
    const g = next[key];
    if (!g || room.screen !== key || g.mode === "teams") continue; // Alias in teams: see syncTeams
    if (idx < g.turnIdx) next = { ...next, [key]: { ...g, turnIdx: g.turnIdx - 1 } };
    else if (idx === g.turnIdx) next = { ...next, [key]: { ...g, turnIdx: Math.max(0, next.players.findIndex((p) => p.id === nextId(next.players, g.order, id))), phase: "ready", timeLeft: TURN_SECONDS[key], correct: 0, skips: 0, guessed: {}, won: null, cursor: (g.cursor + 1) % g.deck.length } };
  }
  const L = next.lexicon;
  if (L && room.screen === "lexicon" && L.phase !== "level" && L.phase !== "result") {
    const drop = (o) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => k !== id));
    next = { ...next, lexicon: { ...L, seen: drop(L.seen), defs: drop(L.defs), votes: drop(L.votes) } };
    const L2 = next.lexicon;
    if (L2.phase === "check" && next.players.every((p) => L2.seen[p.id])) next = { ...next, lexicon: { ...L2, phase: "write", notice: null } };
    else if (L2.phase === "vote" && next.players.every((p) => L2.votes[p.id] || !L2.options.some((o) => o.owner !== p.id))) next = lexiconReveal(next);
  }
  const I = next.imposter;
  if (I && room.screen === "imposter" && I.phase !== "result") {
    if (n < 3 || id === I.imposterId) {
      next = n < 3 ? { ...next, screen: "hub", imposter: null } : { ...next, imposter: { ...newImposterRound(next, I), round: I.round } }; // the imposter left: a fresh round
    } else {
      const drop = (o) => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => k !== id && v !== id));
      next = { ...next, imposter: { ...I, seen: drop(I.seen), votes: drop(I.votes), order: I.order.filter((x) => x !== id) } };
      const I2 = next.imposter;
      if (I2.phase === "vote" && next.players.every((p) => I2.votes[p.id])) next = imposterToGuessOrResult(next);
    }
  }
  const B = next.boggle;
  if (B && room.screen === "boggle") {
    const words = Object.fromEntries(Object.entries(B.words).filter(([k]) => k !== id));
    next = { ...next, boggle: { ...B, words } };
  }
  const F = next.five;
  if (F && room.screen === "five" && F.phase !== "result") {
    if (id === F.targetId) {
      next = { ...next, five: { ...newFiveRound(next, F), round: F.round } }; // the player in the spotlight left: the next one gets a fresh question
    } else {
      const drop = (o) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => k !== id));
      next = { ...next, five: { ...F, lists: drop(F.lists), hits: drop(F.hits) } };
      const F2 = next.five;
      if (F2.phase === "write" && next.players.every((p) => F2.lists[p.id])) next = { ...next, five: { ...F2, phase: "match" } };
    }
  }
  const S = next.shrink;
  if (S && room.screen === "shrink" && S.psychId === id) next = { ...next, shrink: { phase: "select", order: S.order, avoid: S.rule, psychId: nextId(next.players, S.order, id), rule: "", clues: 0, questions: 0, guess: null, misses: 0, found: false, totalScore: 0 } };
  return next;
}

function baseReducer(room, action) {
  switch (action.type) {
    case "JOIN": {
      if (room.players.some((p) => p.id === action.id) || (room.waiting || []).some((p) => p.id === action.id) || room.left?.includes(action.id)) return room;
      const clean = (s) => String(s || "").trim();
      const clash = { ...(room.clash || {}) };
      delete clash[action.id];
      // Someone joins with a name that is already in the room. Either it is the same person coming back from
      // another phone (they say "זה אני" on the phone, action.reclaim) and get their old seat back (score, turn,
      // answers), or it is someone else, who is asked to pick another name. Nobody is added twice.
      const seat = clean(action.name) && [...room.players, ...(room.waiting || [])].find((p) => clean(p.name) === clean(action.name));
      if (seat && !action.reclaim) return { ...room, clash: { ...clash, [action.id]: clean(action.name) } };
      if (seat) {
        const moved = JSON.parse(JSON.stringify({ ...room, clash }).split(`"${seat.id}"`).join(`"${action.id}"`));
        return { ...moved, offline: (moved.offline || []).filter((x) => x !== action.id), left: [...(moved.left || []), seat.id] }; // the old connection, if it is still open somewhere, is closed
      }
      const player = { id: action.id, name: action.name, traits: action.traits || [], look: freeLook([...room.players, ...(room.waiting || [])]), score: 0, correct: 0, skips: 0, diagnosed: 0 };
      // In the middle of a round with secrets (the imposter's word, the psychologist's rule, a lexicon word),
      // a newcomer watches until the next round starts, so they never get a secret they should not have.
      if (secretRound(room)) return { ...room, clash, waiting: [...(room.waiting || []), player] };
      return { ...room, clash, players: [...room.players, player] };
    }
    case "MARK_ALERTED": // the "a game is on" notification was sent for this room (it is sent once per room)
      return room.alerted ? room : { ...room, alerted: true };
    case "EVENING_NOTE": // what was played and by whom, for the summary at the end of the evening
      return noteEvening(room, action.at);
    case "EVENING_SENT": // the summary was sent for this room (it is sent once per room)
      return markEveningSent(room);
    case "SET_OFFLINE": { // the host's list of phones that stopped answering (shown in the players panel)
      const ids = (action.ids || []).filter((id) => room.players.some((p) => p.id === id));
      const same = ids.length === (room.offline || []).length && ids.every((id) => room.offline.includes(id));
      return same ? room : { ...room, offline: ids };
    }
    case "SET_LOOK": { // a player taps their character on the phone: the next character nobody else has
      const me = room.players.find((p) => p.id === action.id);
      if (!me) return room;
      const look = freeLook(room.players, Number.isInteger(me.look) ? me.look : -1, me.id);
      return { ...room, players: room.players.map((p) => (p.id === me.id ? { ...p, look } : p)) };
    }
    case "LEAVE": // a player leaves (or the host removes someone), at any moment
      if ((room.waiting || []).some((p) => p.id === action.id)) return { ...room, waiting: room.waiting.filter((p) => p.id !== action.id), left: [...(room.left || []), action.id] };
      return removePlayer(room, action.id);
    case "SET_TURN": {
      // the host hands the turn to a specific player, at any moment (the points of the interrupted turn are kept).
      // The two change places in the order, so whoever gave up the turn still gets one.
      const key = action.game;
      const g = room[key];
      if (!g || room.screen !== key || !room.players[action.idx]) return room;
      if (g.mode === "teams") return canTake(room.players, g, room.players[action.idx].id) ? handTurn(room, key, action.idx) : room;
      const now = room.players[g.turnIdx]?.id;
      const was = g.phase === "turnEnd" ? nextId(room.players, g.order, now) : now; // between turns: whoever was next in line
      const order = swapTurns(room.players, g.order, was, room.players[action.idx].id);
      return handTurn(room, key, action.idx, order);
    }
    case "SKIP_TURN": {
      // the player whose turn it is is away: the turn passes to the next one. Nobody leaves the game and the order
      // does not change, so the skipped player plays again when the order comes round to them.
      const key = action.game;
      const g = room[key];
      if (!g || room.screen !== key || !["ready", "playing"].includes(g.phase) || room.players.length < 2) return room;
      if (action.from && room.players[g.turnIdx]?.id !== action.from) return room; // a second tap, or a tap from another screen
      if (g.mode === "teams") return handTurn(room, key, skipTo(room.players, g)); // the next explainer of the same team
      return handTurn(room, key, nextTurnIdx(room.players, g), currentOrder(room.players, g.order));
    }
    case "SET_CONFIG":
      return { ...room, ...action.patch };
    case "START_HUB":
      return room.players.length >= 2 ? { ...room, screen: "hub" } : room;
    case "BACK_TO_HUB":
      return { ...room, screen: "hub", paused: false };
    case "GO_PODIUM":
      return { ...room, screen: "podium", paused: false };
    case "BACK_TO_LOBBY": // from the games list back to the evening's settings (to add or remove games)
      return { ...room, screen: "lobby", paused: false };
    case "SET_IMP_WORDS": { // the host's own secret words for "המתחזה" (one per line); the same list as the special evening's
      const words = (action.words || []).map((w) => String(w).trim().slice(0, 40)).filter(Boolean).slice(0, 60);
      return { ...room, impWords: words, event: { ...(room.event || {}), words } };
    }
    case "SET_EVENT": { // the "ערב מיוחד" screen: kind of event, who is celebrating, a label, and the group's own words
      const words = (action.words || []).map((w) => String(w).trim().slice(0, 40)).filter(Boolean).slice(0, 60);
      const type = ["birthday", "company", "holiday", "friends"].includes(action.kind) ? action.kind : null;
      const honoreeId = type === "birthday" && room.players.some((p) => p.id === action.honoreeId) ? action.honoreeId : null;
      const pack = EVENT_PACKS.some((p) => p.id === action.pack && p.kind === type) ? action.pack : null;
      return { ...room, impWords: words, event: { type, honoreeId, label: String(action.label || "").trim().slice(0, 30), words, pack } };
    }
    case "SET_PAUSED":
      return { ...room, paused: !!action.value };
    case "PLAY_AGAIN": {
      const players = room.players.map((p) => ({ ...p, score: 0, correct: 0, skips: 0, diagnosed: 0 }));
      return { ...room, players, screen: "hub", paused: false, whoami: null, shrink: null, alias: null, lexicon: null, imposter: null, boggle: null, five: null };
    }

    case "START_GAME": {
      room = openGame({ ...room, paused: false });
      // The games that pick the player by themselves: a new random order each time the game starts.
      const teams = action.game === "alias" && room.players.length >= ALIAS_MIN_TEAMS;
      const order = newOrder(room.players, room.lastFirst?.[action.game]);
      if (["whoami", "alias", "five"].includes(action.game) && !teams) room = { ...room, lastFirst: { ...room.lastFirst, [action.game]: order[0] } };
      if (action.game === "whoami") {
        return { ...room, screen: "whoami", whoami: startTurnGameState(room.players, withOwnWords(buildCharacters(), [...(room.event?.words || []), ...(packFor(room)?.who || [])]), TURN_SECONDS.whoami, order) };
      }
      if (action.game === "alias") {
        // Two teams that the host splits first. Only with 2 or 3 players everyone plays for themselves, and whoever guesses gets the points.
        const g = { ...startTurnGameState(room.players, withOwnWords(shuffle(buildAliasDeck(room.players)), [...(room.event?.words || []), ...(packFor(room)?.alias || [])]), TURN_SECONDS.alias, order), mode: "solo", guessed: {} };
        return { ...room, screen: "alias", alias: teams ? openTeams(room.players, g) : g };
      }
      if (action.game === "shrink") {
        if (room.players.length < 3) return room; // needs a psychologist and at least two others
        return { ...room, screen: "shrink", shrink: { phase: "select", order, psychId: null, rule: "", clues: 0, questions: 0, guess: null, misses: 0, found: false, totalScore: 0 } };
      }
      if (action.game === "lexicon") {
        // every word except the ones that are everyday Hebrew (too easy to bluff, see data/lexiconCommon.js)
        const ids = LEXICON.map((_, i) => i).filter((i) => !LEXICON_TOO_COMMON.has(i));
        return { ...room, screen: "lexicon", lexicon: lexiconRound(shuffle(ids.length >= 5 ? ids : LEXICON.map((_, i) => i)), 0) };
      }
      if (action.game === "imposter") {
        return room.players.length >= 3 ? { ...room, screen: "imposter", imposter: newImposterRound(room) } : room;
      }
      if (action.game === "boggle") {
        return { ...room, screen: "boggle", boggle: newBoggleRound() };
      }
      if (action.game === "five") {
        return { ...room, screen: "five", five: newFiveRound(room, null, order) };
      }
      return room;
    }

    /* ---- Imposter ---- */
    case "IMP_SEEN": {
      const I = room.imposter;
      if (!I || I.phase !== "reveal" || !room.players.some((p) => p.id === action.id)) return room;
      const seen = { ...I.seen, [action.id]: true };
      return { ...room, imposter: { ...I, seen, ...(room.players.every((p) => seen[p.id]) ? { phase: "talk" } : {}) } };
    }
    case "IMP_TO_TALK": {
      const I = room.imposter;
      return I && I.phase === "reveal" ? { ...room, imposter: { ...I, phase: "talk" } } : room;
    }
    case "IMP_LATER": { // someone is away when it is time for their hint: they move to the end of the hints
      const I = room.imposter;
      if (!I || I.phase !== "talk" || !I.order.includes(action.pid)) return room;
      return { ...room, imposter: { ...I, order: [...I.order.filter((x) => x !== action.pid), action.pid] } };
    }
    case "IMP_TO_VOTE": {
      const I = room.imposter;
      return I && I.phase === "talk" ? { ...room, imposter: { ...I, phase: "vote", votes: {} } } : room;
    }
    case "IMP_VOTE": {
      const I = room.imposter;
      if (!I || I.phase !== "vote" || action.id === action.target) return room;
      if (!room.players.some((p) => p.id === action.id) || !room.players.some((p) => p.id === action.target)) return room;
      const votes = { ...I.votes, [action.id]: action.target };
      const next = { ...room, imposter: { ...I, votes } };
      return room.players.every((p) => votes[p.id]) ? imposterToGuessOrResult(next) : next;
    }
    case "IMP_REVEAL": {
      const I = room.imposter;
      return I && I.phase === "vote" ? imposterToGuessOrResult(room) : room;
    }
    case "IMP_GUESS": {
      const I = room.imposter;
      if (!I || I.phase !== "guess" || action.id !== I.imposterId) return room;
      return imposterFinish(room, action.word);
    }
    case "IMP_SKIP_GUESS": {
      const I = room.imposter;
      return I && I.phase === "guess" ? imposterFinish(room, "") : room;
    }
    case "IMP_NEXT": {
      const I = room.imposter;
      return I && I.phase === "result" && room.players.length >= 3 ? { ...room, imposter: newImposterRound(room, I) } : room;
    }

    /* ---- "החמישייה" ---- */
    case "FIVE_SUBMIT": { // a player sends their 5 lines (the player in the spotlight: answers, everyone else: guesses)
      const F = room.five;
      if (!F || F.phase !== "write" || !room.players.some((p) => p.id === action.id)) return room;
      const items = (action.items || []).slice(0, FIVE_N).map((x) => String(x || "").trim().slice(0, 40)).filter(Boolean);
      if (!items.length) return room;
      const lists = { ...F.lists, [action.id]: items };
      return { ...room, five: { ...F, lists, ...(room.players.every((p) => lists[p.id]) ? { phase: "match" } : {}) } };
    }
    case "FIVE_SWAP": { // a different question for the same player (what was written so far is cleared)
      const F = room.five;
      if (!F || F.phase !== "write") return room;
      const nf = newFiveRound(room, F);
      return { ...room, five: { ...nf, targetId: F.targetId, round: F.round } };
    }
    case "FIVE_SKIP": { // the player in the spotlight is stuck (or away): the turn passes to the next player, no points
      const F = room.five;
      if (!F || F.phase !== "write" || room.players.length < 2) return room;
      if (action.from && action.from !== F.targetId) return room; // a second tap, or a tap from another screen
      return { ...room, five: { ...newFiveRound(room, F), targetId: fiveSkipTarget(room), round: F.round } };
    }
    case "FIVE_TO_MATCH": {
      const F = room.five;
      return F && F.phase === "write" && F.lists[F.targetId] ? { ...room, five: { ...F, phase: "match" } } : room;
    }
    case "FIVE_HIT": { // the player in the spotlight (or the host) marks a guess as matching one of the answers
      const F = room.five;
      if (!F || F.phase !== "match" || !(action.host || action.id === F.targetId)) return room;
      if (action.pid === F.targetId || !F.lists[action.pid] || !(action.i >= 0 && action.i < F.lists[action.pid].length)) return room;
      const mine = { ...(F.hits[action.pid] || {}), [action.i]: !F.hits[action.pid]?.[action.i] };
      return { ...room, five: { ...F, hits: { ...F.hits, [action.pid]: mine } } };
    }
    case "FIVE_REVEAL": {
      const F = room.five;
      if (!F || F.phase !== "match" || !(action.host || action.id === F.targetId)) return room;
      return fiveFinish(room);
    }
    case "FIVE_NEXT": {
      const F = room.five;
      return F && F.phase === "result" ? { ...room, five: newFiveRound(room, F) } : room;
    }

    /* ---- Boggle ---- */
    case "BOG_BEGIN": {
      const B = room.boggle;
      // `mix`: the cubes are still being shaken; the clock and the words wait for BOG_SET
      return B && B.phase === "ready" ? { ...room, boggle: { ...B, phase: "play", mix: true, timeLeft: BOGGLE_SECONDS } } : room;
    }
    case "BOG_SET": {
      const B = room.boggle;
      return B?.mix ? { ...room, boggle: { ...B, mix: false } } : room;
    }
    case "BOG_TICK": {
      const B = room.boggle;
      if (!B || B.phase !== "play" || B.mix || room.paused) return room;
      const timeLeft = B.timeLeft - 1;
      return { ...room, boggle: timeLeft <= 0 ? { ...B, timeLeft: 0, phase: "review" } : { ...B, timeLeft } };
    }
    case "BOG_END": {
      const B = room.boggle;
      return B && B.phase === "play" ? { ...room, boggle: { ...B, mix: false, timeLeft: 0, phase: "review" } } : room;
    }
    case "BOG_WORDS": {
      // the phone sends its whole list of words; only words that really sit on the board are kept
      const B = room.boggle;
      if (!B || B.phase !== "play" || B.mix || !room.players.some((p) => p.id === action.id)) return room;
      const list = [...new Set((action.words || []).map(normHeb))].filter((w) => wordOnBoard(B.board, w)).slice(0, 200);
      return { ...room, boggle: { ...B, words: { ...B.words, [action.id]: list } } };
    }
    case "BOG_SHOW": { // review: whose words are open on the host screen (pressing the same name again closes them)
      const B = room.boggle;
      if (!B || B.phase !== "review") return room;
      return { ...room, boggle: { ...B, show: B.show === action.id ? null : action.id } };
    }
    case "BOG_TOGGLE": {
      const B = room.boggle;
      if (!B || B.phase !== "review") return room;
      const removed = B.removed.includes(action.word) ? B.removed.filter((w) => w !== action.word) : [...B.removed, action.word];
      return { ...room, boggle: { ...B, removed } };
    }
    case "BOG_FINISH": {
      const B = room.boggle;
      if (!B || B.phase !== "review") return room;
      const gains = boggleScores(B);
      const players = room.players.map((p) => ({ ...p, score: p.score + (gains[p.id] || 0) }));
      return { ...room, players, boggle: { ...B, phase: "result", gains } };
    }
    case "BOG_NEXT": {
      const B = room.boggle;
      return B && B.phase === "result" ? { ...room, boggle: newBoggleRound(B) } : room;
    }

    case "LEX_KNOW": {
      const L = room.lexicon;
      const me = room.players.find((p) => p.id === action.id);
      if (!L || L.phase !== "check" || !me) return room;
      if (action.known) {
        return { ...room, lexicon: lexiconRound(L.deck, L.cursor + 1, { word: LEXICON[L.wordIdx].w, by: me.name }, L) };
      }
      const seen = { ...L.seen, [action.id]: "no" };
      const next = { ...room, lexicon: { ...L, seen } };
      return room.players.every((p) => seen[p.id]) ? { ...next, lexicon: { ...next.lexicon, phase: "write", notice: null } } : next;
    }
    case "LEX_LEVEL": {
      // easy = every word (including the easy ones, marked e); hard = only the words not marked easy
      if (!room.lexicon || room.lexicon.phase !== "level") return room;
      const all = LEXICON.map((_, i) => i);
      let ids = action.level === "easy" ? all : all.filter((i) => !LEXICON[i].e);
      if (ids.length < 5) ids = all;
      return { ...room, lexicon: { ...lexiconRound(shuffle(ids), 0), level: action.level } };
    }
    case "LEX_START_WRITE": {
      const L = room.lexicon;
      return L && L.phase === "check" ? { ...room, lexicon: { ...L, phase: "write", notice: null } } : room;
    }
    case "LEX_SUBMIT": {
      const L = room.lexicon;
      if (!L || L.phase !== "write" || !room.players.some((p) => p.id === action.id)) return room;
      const text = String(action.text || "").trim().slice(0, 120);
      if (!text) return room;
      // No automatic move to the vote when everyone has sent: a definition can be fixed until the host reveals them.
      return { ...room, lexicon: { ...L, defs: { ...L.defs, [action.id]: text } } };
    }
    case "LEX_BACK_WRITE": { // the host reopens the writing of the same word (definitions kept, votes dropped)
      const L = room.lexicon;
      return L && L.phase === "vote" ? { ...room, lexicon: { ...L, phase: "write", options: [], votes: {} } } : room;
    }
    case "LEX_BACK_WORD": { // the host returns to the previous word, exactly where it was left
      const L = room.lexicon;
      return L && L.prev ? { ...room, lexicon: { ...L, ...L.prev, prev: null } } : room;
    }
    case "LEX_TO_VOTE": {
      const L = room.lexicon;
      if (!L || L.phase !== "write" || Object.keys(L.defs).length < 1) return room;
      return lexiconToVote(room);
    }
    case "LEX_VOTE": {
      const L = room.lexicon;
      if (!L || L.phase !== "vote") return room;
      const opt = L.options.find((o) => o.id === action.option);
      if (!opt || opt.owner === action.id || !room.players.some((p) => p.id === action.id)) return room;
      const votes = { ...L.votes, [action.id]: action.option };
      const next = { ...room, lexicon: { ...L, votes } };
      return room.players.every((p) => votes[p.id] || !L.options.some((o) => o.owner !== p.id)) ? lexiconReveal(next) : next;
    }
    case "LEX_REVEAL": {
      const L = room.lexicon;
      return L && L.phase === "vote" ? lexiconReveal(room) : room;
    }
    case "LEX_SKIP": { // only the host swaps the word (players pressed it by mistake); a player who knows the word uses LEX_KNOW
      const L = room.lexicon;
      if (!L || action.id || !["check", "write", "vote"].includes(L.phase)) return room;
      return { ...room, lexicon: lexiconRound(L.deck, L.cursor + 1, { word: LEXICON[L.wordIdx].w, by: "המנחה", swapped: true }, L) };
    }
    case "LEX_NEXT": {
      const L = room.lexicon;
      if (!L || L.phase !== "result") return room;
      return { ...room, lexicon: lexiconRound(L.deck, L.cursor + 1, null, L) };
    }

    case "ALIAS_TEAM": { // before the game: the host moves a player to the other team
      const g = room.alias;
      if (!g || g.phase !== "teams" || g.team[action.pid] === undefined || ![0, 1].includes(action.to)) return room;
      return { ...room, alias: { ...g, team: { ...g.team, [action.pid]: action.to } } };
    }
    case "ALIAS_BEGIN": {
      const g = room.alias;
      if (!g || g.phase !== "teams" || !canBegin(room.players, g)) return room;
      const alias = beginTeams(room.players, g, room.lastFirst?.alias);
      return { ...room, lastFirst: { ...room.lastFirst, alias: room.players[alias.turnIdx].id }, alias };
    }
    case "START_TURN": {
      const key = action.game;
      const g = room[key];
      if (!g || g.phase === "teams") return room;
      return { ...room, [key]: { ...g, phase: "playing", timeLeft: g.carry || TURN_SECONDS[key] || 60, correct: 0, skips: 0, guessed: {}, won: null } };
    }
    case "NEXT_TURN": {
      const key = action.game;
      const g = room[key];
      if (!g || g.phase === "teams") return room;
      if (g.mode === "teams") return g.phase === "turnEnd" ? { ...room, [key]: passTurn(room.players, g) } : room;
      // the next player starts on a fresh card, never the one the last player was left on
      return { ...room, [key]: { ...g, phase: "ready", order: currentOrder(room.players, g.order), turnIdx: nextTurnIdx(room.players, g), cursor: (g.cursor + 1) % g.deck.length } };
    }
    case "TICK": {
      const key = action.game;
      const g = room[key];
      if (!g || g.phase !== "playing" || room.paused) return room; // the clock waits while paused
      if (key === "whoami") return room; // "מי אני?" has no clock: one character per turn, for as long as it takes
      const timeLeft = g.timeLeft - 1;
      if (timeLeft <= 0) {
        const players = bankTurn(room, key);
        return { ...room, players, [key]: { ...g, timeLeft: 0, phase: "turnEnd", ...(g.mode === "teams" ? { scores: bankTeam(room.players, g) } : {}) } };
      }
      return { ...room, [key]: { ...g, timeLeft } };
    }
    case "RESULT": {
      const key = action.game;
      const g = room[key];
      if (!g || g.phase !== "playing" || room.paused || action.cursor !== g.cursor) return room; // stale/duplicate tap guard
      if (key === "whoami") {
        // one character per turn: the answer (guessed or gave up) ends the turn
        const ok = action.result === "correct";
        const done = { ...g, correct: ok ? 1 : 0, skips: ok ? 0 : 1, won: null, last: { word: g.deck[g.cursor], ok } };
        return { ...room, players: bankTurn({ ...room, whoami: done }, "whoami"), whoami: { ...done, phase: "turnEnd" } };
      }
      if (key === "alias" && g.mode === "solo" && action.result === "correct") return room; // solo: must say who guessed (ALIAS_GUESS)
      const correct = g.correct + (action.result === "correct" ? 1 : 0);
      const skips = g.skips + (action.result === "skip" ? 1 : 0);
      const cursor = (g.cursor + 1) % g.deck.length;
      const won = key === "whoami" ? (action.result === "correct" ? { word: g.deck[g.cursor], n: (g.won?.n || 0) + 1 } : null) : undefined;
      return { ...room, [key]: { ...g, correct, skips, cursor, ...(won !== undefined ? { won } : {}) } };
    }

    case "WHO_SWAP": { // the host swaps a character nobody knows; the turn goes on, no points
      const g = room.whoami;
      if (!g || g.phase !== "playing" || room.paused || action.cursor !== g.cursor) return room;
      return { ...room, whoami: { ...g, cursor: (g.cursor + 1) % g.deck.length } };
    }

    case "ALIAS_GUESS": {
      const g = room.alias;
      if (!g || g.mode !== "solo" || g.phase !== "playing" || room.paused || action.cursor !== g.cursor) return room;
      const describer = room.players[g.turnIdx];
      if (!describer || action.guesserId === describer.id || !room.players.some((p) => p.id === action.guesserId)) return room;
      const guessed = { ...g.guessed, [action.guesserId]: (g.guessed?.[action.guesserId] || 0) + 1 };
      return { ...room, alias: { ...g, correct: g.correct + 1, guessed, cursor: (g.cursor + 1) % g.deck.length } };
    }

    case "SHRINK_NEXT": {
      // another round: the next player in line is suggested as the psychologist, the host can still change it
      const s = room.shrink;
      const next = nextId(room.players, s?.order, s?.psychId);
      return { ...room, shrink: { phase: "select", order: currentOrder(room.players, s?.order), psychId: next, rule: "", clues: 0, questions: 0, guess: null, misses: 0, found: false, totalScore: 0 } };
    }

    case "SHRINK_SKIP": {
      // the psychologist has to go in the middle of a round. Everyone else has already seen the rule, so none of them
      // can take over with it: the round is dropped (no points), and the next one starts with a new rule.
      const S = room.shrink;
      if (!S || S.phase !== "diagnose" || S.found) return room;
      if (action.from && action.from !== S.psychId) return room;
      return { ...room, shrink: { phase: "select", order: currentOrder(room.players, S.order), psychId: nextId(room.players, S.order, S.psychId), avoid: S.rule, rule: "", clues: 0, questions: 0, guess: null, misses: 0, found: false, totalScore: 0 } };
    }
    case "SHRINK_SELECT":
      return { ...room, shrink: { ...room.shrink, psychId: action.id } };
    case "SHRINK_ASSIGN": {
      // One secret rule, the same for everyone except the psychologist.
      let rule = buildShrinkRule();
      for (let i = 0; i < 20 && rule === room.shrink.avoid; i++) rule = buildShrinkRule(); // never the rule of the round that was dropped
      return { ...room, shrink: { ...room.shrink, rule, clues: 0, questions: 0, guess: null, misses: 0, found: false, phase: "diagnose" } };
    }
    case "SHRINK_REROLL": {
      // nobody feels like this rule: swap it for a different one and start the round's clues over
      const S = room.shrink;
      if (!S || S.phase !== "diagnose" || S.found) return room;
      let rule = buildShrinkRule();
      for (let i = 0; i < 20 && rule === S.rule; i++) rule = buildShrinkRule();
      return { ...room, shrink: { ...S, rule, clues: 0, questions: 0, guess: null } };
    }
    case "SHRINK_CLUE": { // the psychologist asks for a hint: its text appears on their phone (costs a point)
      const S = room.shrink;
      if (!S || S.phase !== "diagnose" || S.found || (S.clues || 0) >= SHRINK_MAX_CLUES) return room;
      return { ...room, shrink: { ...S, clues: (S.clues || 0) + 1 } };
    }
    case "SHRINK_Q": { // one more question was asked (counted for the score)
      const S = room.shrink;
      if (!S || S.phase !== "diagnose" || S.found) return room;
      return { ...room, shrink: { ...S, questions: Math.max(0, (S.questions || 0) + (action.delta === -1 ? -1 : 1)) } };
    }
    case "SHRINK_GUESS": { // the psychologist says "גיליתי!": the guess (said out loud, or typed) waits for the group's verdict
      const S = room.shrink;
      if (!S || S.phase !== "diagnose" || S.found || (action.id && action.id !== S.psychId)) return room;
      return { ...room, shrink: { ...S, guess: { text: String(action.text || "").trim().slice(0, 120) } } };
    }
    case "SHRINK_JUDGE": { // the group (any other player, or the host) says whether the guess was right
      const S = room.shrink;
      if (!S || S.phase !== "diagnose" || S.found || !S.guess || (action.id && action.id === S.psychId)) return room;
      return { ...room, shrink: action.ok ? { ...S, found: true, lastGuess: S.guess, guess: null } : { ...S, guess: null, misses: (S.misses || 0) + 1 } };
    }
    case "SHRINK_DIAGNOSE": // the host confirms straight away that the rule was found
      return room.shrink && room.shrink.phase === "diagnose" ? { ...room, shrink: { ...room.shrink, found: true, guess: null } } : room;
    case "SHRINK_FINISH": {
      const s = room.shrink;
      if (!s || s.phase !== "diagnose") return room;
      const totalScore = shrinkPoints(s);
      const players = room.players.map((p) => (p.id === s.psychId ? { ...p, score: p.score + totalScore, diagnosed: p.diagnosed + (s.found ? 1 : 0) } : p));
      return { ...room, players, shrink: { ...s, phase: "result", totalScore } };
    }

    case "SHRINK_AGAIN": {
      // "another round" straight from the diagnose screen: bank the score, then move on to picking the next psychologist
      const S = room.shrink;
      if (!S || S.phase !== "diagnose") return room;
      return baseReducer(baseReducer(room, { type: "SHRINK_FINISH" }), { type: "SHRINK_NEXT" });
    }

    default:
      return room;
  }
}

/* ---- players who joined in the middle of a round with secrets ---- */
// Is a round running whose secrets a newcomer must not get (or whose "everyone answered" check they would hold up)?
export function secretRound(room) {
  if (!room) return false;
  if (room.screen === "imposter") return !!room.imposter && room.imposter.phase !== "result";
  if (room.screen === "shrink") return !!room.shrink && room.shrink.phase === "diagnose";
  if (room.screen === "lexicon") return !!room.lexicon && (room.lexicon.phase === "write" || room.lexicon.phase === "vote");
  if (room.screen === "five") return !!room.five && room.five.phase !== "result";
  return false;
}
function admitWaiting(room) {
  if (!room.waiting?.length) return room;
  return { ...room, players: [...room.players, ...room.waiting], waiting: [] };
}
// Actions that open a new round: whoever waited joins it from its start.
const NEW_ROUND = new Set(["START_GAME", "BACK_TO_HUB", "GO_PODIUM", "BACK_TO_LOBBY", "PLAY_AGAIN", "IMP_NEXT", "SHRINK_NEXT", "SHRINK_AGAIN", "SHRINK_SKIP", "LEX_NEXT", "LEX_SKIP", "FIVE_NEXT", "FIVE_SKIP"]);

export function roomReducer(room, action) {
  const next = stepRoom(room, action);
  if (next.screen !== "alias" || next.alias?.mode !== "teams") return next;
  const alias = syncTeams(next.players, next.alias, { players: room.players, g: room.alias?.team ? room.alias : next.alias });
  return alias === next.alias ? next : { ...next, alias };
}
function stepRoom(room, action) {
  if (NEW_ROUND.has(action.type) && room.waiting?.length) {
    const admitted = admitWaiting(room);
    const tried = baseReducer(admitted, action);
    return tried === admitted ? room : admitIfFree(tried, room, action);
  }
  return admitIfFree(baseReducer(room, action), room, action);
}
function admitIfFree(next, before, action) {
  if (!next) return before;
  // a refused action (nothing changed) never lets someone in mid-round
  if (next === before) return before;
  return next.waiting?.length && !secretRound(next) ? admitWaiting(next) : next;
}
