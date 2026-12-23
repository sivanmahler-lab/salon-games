import React, { useEffect, useRef, useState } from "react";
import { GAME_DEFS, playersNote } from "../../constants/theme";
import { INK, CLAY, CLAY_DARK, MUSTARD, CREAM, PAPER, SAGE, SAGE_LIGHT } from "../../art/people";
import { sofaBack, sofaFront, coffeeTable, lobbyFloor } from "../../art/scenes";
import { Stage, Person, Face, Wordmark, WarmBackground, DISPLAY, at, useViewport } from "../warm/Art";
import { QRCode, openPlayers } from "../common/UIComponents";
import { EventButton, ImposterWordsButton } from "../common/EveningSetup";
import { useFullscreen, NoFullscreen } from "../common/FullscreenButton";

/* One lobby for the whole evening: who is here, how to join, and which game is next. It is the same screen before the
   first game and between games, so nobody looks for "the other lobby". */

const SEATS = [1300, 1113, 926, 739, 552, 365, 178]; // seven on a sofa, from the right
const raw = (html) => ({ dangerouslySetInnerHTML: { __html: html } });
const h2 = { margin: 0, fontFamily: DISPLAY, fontWeight: 700, lineHeight: 1 };
const lookOf = (p, i) => (Number.isInteger(p.look) ? p.look : i);
let lastPick = null; // the game that was played last stays marked when the evening returns to the lobby

// Why a game cannot start right now, in the words shown to the host.
export function cannotStart(game, n) {
  if (n < 2) return "צריך לפחות 2 שחקנים";
  if ((game.id === "imposter" || game.id === "shrink") && n < 3) return "צריך לפחות 3 שחקנים";
  return "";
}

export default function Lobby({ room, dispatch, roomCode, joinUrl, onExit, kind = "tv", light }) {
  const games = GAME_DEFS.filter((g) => room.enabledGames.includes(g.id));
  const [pick, setPick] = useState(() => (games.some((g) => g.id === lastPick) ? lastPick : games[0]?.id));
  const game = games.find((g) => g.id === pick) || games[0];
  const n = room.players.length;
  const why = cannotStart(game, n);
  const begin = () => { if (why) return; lastPick = game.id; dispatch({ type: "START_GAME", game: game.id }); };
  const anyScore = room.players.some((p) => p.score > 0 || p.correct > 0 || p.skips > 0 || p.diagnosed > 0);
  const podium = () => dispatch({ type: "GO_PODIUM" });
  const { w, h } = useViewport();
  const props = { room, dispatch, roomCode, joinUrl, onExit, kind, light, games, game, setPick, why, begin, anyScore, podium };
  return w > h ? <LobbyWide {...props} /> : <LobbyTall {...props} />;
}

// The code is copied by pressing it (useful on the computer that is mirrored).
function useCopy(text) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return undefined;
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);
  return [copied, () => { navigator.clipboard?.writeText(text).catch(() => {}); setCopied(true); }];
}

// A name under its person: as large as fits, on two lines when it is long. Never cut.
function nameSize(name) {
  const words = name.split(/[\s-]+/);
  const longest = Math.max(...words.map((x) => x.length));
  if (name.length <= 6) return 40;
  if (words.length > 1) return Math.min(28, Math.floor(270 / longest));
  return Math.floor(250 / name.length);
}

function Sofa({ people, first, seat, offline, fresh }) {
  return (
    <>
      <svg aria-hidden="true" width="1440" height="420" viewBox={`0 ${seat - 300} 1440 420`} style={{ ...at(0, seat - 300, 1440, 420), overflow: "visible" }}>
        <g transform={`translate(0 ${seat - 610})`} {...raw(sofaBack)} />
        {people.map((p, k) => (
          <g key={p.id} opacity={offline.includes(p.id) ? 0.4 : 1}><Person look={lookOf(p, first + k)} x={SEATS[k]} y={seat} s={0.74} className={fresh.includes(p.id) ? "salon-sit" : undefined} /></g>
        ))}
        <g transform={`translate(0 ${seat - 610})`} {...raw(sofaFront)} />
      </svg>
      {people.map((p, k) => {
        const off = offline.includes(p.id);
        return (
          <div key={p.id} data-roster={p.name} style={{ ...at(SEATS[k] - 88, seat + 14, 176, 60), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", borderRadius: 10, background: off ? "#6A4C3A" : INK, color: CREAM, textAlign: "center", lineHeight: 1, fontSize: off ? Math.min(26, nameSize(p.name)) : nameSize(p.name), overflowWrap: "anywhere" }}>
            <span style={{ whiteSpace: "pre-line" }}>{off ? p.name : p.name.trim().replace(/\s+/, "\n")}</span>
            {off && <span style={{ fontSize: 21, fontWeight: 700, color: "#F3CC84" }}>לא מחובר</span>}
          </div>
        );
      })}
    </>
  );
}

const small = { font: "700 28px Heebo, sans-serif", height: 58, padding: "0 22px", borderRadius: 12, border: `3px solid ${INK}`, background: PAPER, color: INK, cursor: "pointer", whiteSpace: "nowrap", display: "flex", alignItems: "center", textDecoration: "none", boxSizing: "border-box" };

function LobbyWide({ room, dispatch, roomCode, joinUrl, onExit, kind, light, games, game, setPick, why, begin, anyScore, podium }) {
  const players = room.players;
  const offline = room.offline || [];
  const n = players.length;
  const [copied, copy] = useCopy(roomCode);
  const full = useFullscreen();
  // Whoever joins while the lobby is open sits down on the sofa; whoever was already here does not jump.
  const here = useRef(players.map((p) => p.id));
  const fresh = players.filter((p) => !here.current.includes(p.id)).map((p) => p.id);
  const wall = light ? PAPER : CREAM;
  const floorEdge = [730 / 10.8, 752 / 10.8];
  const note = playersNote(game, n);
  const frame = (x, w, bg, fg) => ({ ...at(x - 12, 28, w + 24, 374), border: `12px solid ${INK}`, background: bg, color: fg, padding: "6px 28px" });
  return (
    <>
    {full.failed && <NoFullscreen />}
    <Stage sides={(wider) => (wider ? `linear-gradient(${wall} ${floorEdge[0]}%, ${INK} ${floorEdge[0]}%, ${INK} ${floorEdge[1]}%, #EAE3C3 ${floorEdge[1]}%)` : `linear-gradient(${wall} 50%, #EAE3C3 50%)`)}>
      <svg aria-hidden="true" width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        <defs {...raw(lobbyFloor)} />
        <rect width="1920" height="752" fill={wall} /><rect y="730" width="1920" height="22" fill={INK} /><rect y="752" width="1920" height="328" fill="url(#lobbyfl)" />
        {n <= 7 && <g transform="translate(0 760)" {...raw(coffeeTable)} />}
      </svg>

      {/* how to join */}
      <div style={{ ...at(1452, 28, 416, 470), border: `18px solid ${INK}`, borderRadius: 10, background: PAPER, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div data-qr="" style={{ width: 268, height: 268, overflow: "hidden" }}><QRCode text={joinUrl} size={536} cssSize="268px" plain /></div>
        <button onClick={copy} aria-label={`קוד החדר ${roomCode}, לחיצה מעתיקה`} dir="ltr" style={{ border: 0, background: "transparent", color: INK, cursor: "pointer", fontFamily: DISPLAY, fontWeight: 700, fontSize: copied ? 80 : 156, lineHeight: 0.92, height: 146, letterSpacing: copied ? 0 : 6 }}>{copied ? "הועתק" : roomCode}</button>
      </div>

      {/* the games, by kind of evening */}
      <section style={{ ...frame(628, 772, light ? "#F2CB80" : MUSTARD, INK), padding: "6px 28px" }}>
        <h2 style={{ ...h2, fontSize: 112, padding: "0 12px 6px" }}>סלון חברה</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, auto)", justifyContent: "space-between", justifyItems: "start" }}>
          {games.map((g) => {
            const on = g.id === game.id;
            return <button key={g.id} data-game={g.id} aria-pressed={on} onClick={() => setPick(g.id)} style={{ font: "800 48px Heebo, sans-serif", lineHeight: 1, height: 72, padding: "0 14px", border: 0, borderRadius: 10, background: on ? INK : "transparent", color: on ? CREAM : INK, whiteSpace: "nowrap", cursor: "pointer" }}>{g.title}</button>;
          })}
        </div>
      </section>
      <section style={frame(320, 272, CLAY, CREAM)}>
        <h2 style={{ ...h2, fontSize: 69, lineHeight: 1.6, whiteSpace: "nowrap" }}>סלון קלפים</h2>
        <div style={{ fontSize: 50, lineHeight: 1.35 }}>וויסט<br />שישיות</div>
        <div style={{ fontSize: 31, fontWeight: 700 }}>בקרוב בחדר הזה</div>
      </section>
      <section style={{ ...frame(52, 232, light ? SAGE_LIGHT : SAGE, INK), padding: "6px 22px" }}>
        <h2 style={{ ...h2, fontSize: 74, lineHeight: 1.5, whiteSpace: "nowrap" }}>סלון רגוע</h2>
        <div style={{ fontSize: 44 }}>בקרוב</div>
      </section>

      {/* who is here */}
      <div role="list" aria-label="המשתתפים בחדר" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <Sofa people={players.slice(0, 7)} first={0} seat={610} offline={offline} fresh={fresh} />
        {n > 7 && <div className={fresh.length ? "salon-slide" : ""} style={{ position: "absolute", inset: 0 }}><Sofa people={players.slice(7, 14)} first={7} seat={910} offline={offline} fresh={fresh} /></div>}
      </div>
      {n > 0 && n < 7 && <div style={{ ...at(SEATS[n] - 84, 440, 168, 246), border: `4px dashed ${INK}`, borderRadius: 20, background: "rgba(255,250,238,.6)", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", fontSize: 38, lineHeight: 1.15 }}>מקום<br />פנוי</div>}
      {n === 0 && (
        <div style={{ ...at(240, 502, 1000, 160), border: `4px dashed ${INK}`, borderRadius: 20, background: PAPER, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
          <div style={{ fontSize: 50, lineHeight: 1.2 }}>סורקים את הקוד ומתיישבים</div>
          <div style={{ fontSize: 31, fontWeight: 700 }}>{kind === "mirror" ? "את כפתורי המנחה לוחצים כאן, במכשיר שמשקף" : "בלי שלט הטלוויזיה: בטלפון יש כפתור ״שלט מנחה״"}</div>
        </div>
      )}
      {n > 14 && <div style={{ ...at(40, 974, 1380, 34), fontSize: 26, textAlign: "center" }}>וגם: {players.slice(14).map((p) => p.name).join(", ")}</div>}

      {/* the chosen game */}
      <section style={{ ...at(1440, 520, 440, 542), border: `10px solid ${INK}`, background: PAPER, padding: "16px 28px 20px", display: "flex", flexDirection: "column" }}>
        <h2 data-picked={game.id} style={{ ...h2, fontSize: 104, whiteSpace: "nowrap" }}>{game.title}</h2>
        <div style={{ fontWeight: 700, fontSize: 32, lineHeight: 1.22, marginTop: 4 }}>{game.desc}</div>
        <div style={{ fontWeight: 800, fontSize: 28, lineHeight: 1.25, marginTop: 6, color: why || note.over ? CLAY_DARK : "#6A4C3A" }}>{why || note.text}</div>
        <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
          <button data-start="" onClick={begin} disabled={!!why} style={{ border: 0, borderRadius: 12, background: why ? "#D9CBAA" : CLAY_DARK, color: why ? "#6A4C3A" : PAPER, font: "800 46px Heebo, sans-serif", height: 82, cursor: "pointer" }}>מתחילים</button>
          <div style={{ display: "flex", gap: 10 }}>
            {game.id === "imposter" && <ImposterWordsButton room={room} dispatch={dispatch} trigger={(open, label) => <button onClick={open} style={{ ...small, flex: 1, padding: "0 6px", justifyContent: "center", fontSize: 26 }}>{label}</button>} />}
            <button onClick={podium} disabled={!anyScore} style={{ ...small, flex: 1, padding: "0 6px", justifyContent: "center", fontSize: game.id === "imposter" ? 26 : 32, opacity: anyScore ? 1 : 0.5 }}>לוח התוצאות</button>
          </div>
        </div>
      </section>

      {/* what the host rarely needs, on the floor */}
      <div style={{ ...at(40, 1008, 1380, 60), display: "flex", justifyContent: "center", gap: 14 }}>
        <EventButton room={room} dispatch={dispatch} trigger={(open, label) => <button onClick={open} style={{ ...small, maxWidth: 430 }}><span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{label}</span></button>} />
        {kind === "mirror" && <a href={joinUrl} target="_blank" rel="noopener noreferrer" style={small}>הצטרפות כשחקן מהמכשיר הזה</a>}
        {n > 0 && <button onClick={openPlayers} style={small}>שחקנים</button>}
        {full.supported && <button onClick={full.press} style={small}>{full.label}</button>}
        <button onClick={onExit} style={small}>סגירת החדר</button>
      </div>
    </Stage>
    </>
  );
}

// The same lobby on a screen that is held upright (a phone or a tablet that runs the evening).
function LobbyTall({ room, dispatch, roomCode, joinUrl, onExit, kind, games, game, setPick, why, begin, anyScore, podium }) {
  const players = room.players;
  const offline = room.offline || [];
  const [copied, copy] = useCopy(roomCode);
  const full = useFullscreen();
  const line = { border: `2px solid ${INK}`, borderRadius: 12, background: PAPER, color: INK, fontWeight: 800, minHeight: "2.9rem", padding: "0 .9rem", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" };
  const note = playersNote(game, players.length);
  return (
    <div className="salon-warm relative z-10 mx-auto max-w-xl px-4" style={{ color: INK, paddingTop: "calc(env(safe-area-inset-top, 0px) + 12px)" }}>
      <WarmBackground />
      {full.failed && <NoFullscreen />}
      <div className="relative flex flex-col gap-4 pb-6">
        <div className="flex items-center justify-between gap-3">
          <div className="w-24 shrink-0"><Wordmark hole={CREAM} /></div>
          <div className="flex gap-2 text-sm">
            {full.supported && <button onClick={full.press} style={line}>{full.label}</button>}
            <button onClick={onExit} style={line}>סגירת החדר</button>
          </div>
        </div>
        <section>
          <h2 style={{ ...h2, fontSize: "2.2rem" }}>מי בסלון ({players.length})</h2>
          {players.length ? (
            <ul className="mt-2 grid grid-cols-4 gap-x-2 gap-y-3 sm:grid-cols-6" aria-label="המשתתפים בחדר">
              {players.map((p, i) => (
                <li key={p.id} data-roster={p.name} className="salon-pop min-w-0 text-center" style={{ opacity: offline.includes(p.id) ? 0.55 : 1 }}>
                  <span className="mx-auto block w-16 overflow-hidden rounded-2xl" style={{ background: i % 2 ? MUSTARD : SAGE }}><Face look={lookOf(p, i)} /></span>
                  <span className="block text-sm font-extrabold leading-tight" style={{ overflowWrap: "anywhere" }}>{p.name}</span>
                  {offline.includes(p.id) && <span className="block text-xs font-bold">לא מחובר</span>}
                </li>
              ))}
            </ul>
          ) : <p className="mt-1 text-base font-bold">סורקים את הקוד ומתיישבים.</p>}
        </section>
        <section className="flex items-center gap-4 rounded-2xl p-3" style={{ border: `4px solid ${INK}`, background: PAPER }}>
          <div data-qr="" className="shrink-0"><QRCode text={joinUrl} size={300} cssSize="min(36vw, 150px)" plain /></div>
          <div className="min-w-0 flex-1 text-center">
            <div className="text-sm font-bold">סורקים או מקלידים</div>
            <button onClick={copy} dir="ltr" aria-label={`קוד החדר ${roomCode}, לחיצה מעתיקה`} style={{ ...h2, fontSize: "3.9rem", letterSpacing: 2, color: INK }}>{copied ? <span style={{ fontSize: "2.2rem" }}>הועתק</span> : roomCode}</button>
          </div>
        </section>
        <section className="rounded-2xl p-3" style={{ border: `4px solid ${INK}`, background: MUSTARD }}>
          <h2 style={{ ...h2, fontSize: "2.4rem" }}>סלון חברה</h2>
          <div className="mt-2 grid gap-1.5">
            {games.map((g) => {
              const on = g.id === game.id;
              return (
                <button key={g.id} data-game={g.id} aria-pressed={on} onClick={() => setPick(g.id)} className="rounded-xl px-3 py-2 text-right" style={{ background: on ? INK : PAPER, color: on ? CREAM : INK, minHeight: "3rem" }}>
                  <span className="block text-lg font-extrabold leading-tight">{g.title}</span>
                  {on && <span className="block text-sm font-semibold leading-snug">{g.desc}</span>}
                </button>
              );
            })}
          </div>
        </section>
        <section className="flex items-center justify-between rounded-2xl p-3" style={{ border: `4px solid ${INK}`, background: CLAY, color: CREAM }}>
          <h2 style={{ ...h2, fontSize: "2.2rem" }}>סלון קלפים</h2><span className="text-base font-extrabold">בקרוב בחדר הזה</span>
        </section>
        <div className="flex flex-col gap-2 text-base">
          {kind === "mirror" && <a href={joinUrl} target="_blank" rel="noopener noreferrer" style={line}>הצטרפות כשחקן מהמכשיר הזה</a>}
          <EventButton room={room} dispatch={dispatch} trigger={(open, label) => <button onClick={open} style={line}>{label}</button>} />
          {game.id === "imposter" && <ImposterWordsButton room={room} dispatch={dispatch} trigger={(open, label) => <button onClick={open} style={line}>{label}</button>} />}
          <div className="flex gap-2">
            {players.length > 0 && <button onClick={openPlayers} className="flex-1" style={line}>שחקנים</button>}
            <button onClick={podium} disabled={!anyScore} className="flex-1 disabled:opacity-50" style={line}>לוח התוצאות</button>
          </div>
        </div>
      </div>
      <div className="sticky bottom-0 z-20 -mx-4 px-4 pt-2" style={{ background: CREAM, borderTop: `3px solid ${INK}`, paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 10px)" }}>
        <div className="mb-1 text-center text-sm font-bold" style={{ color: why || note.over ? CLAY_DARK : INK }}>{game.title}: {why || note.text}</div>
        <button data-start="" onClick={begin} disabled={!!why} className="w-full rounded-xl text-xl font-extrabold" style={{ background: why ? "#D9CBAA" : CLAY_DARK, color: why ? "#6A4C3A" : PAPER, minHeight: "3.6rem" }}>מתחילים</button>
      </div>
    </div>
  );
}
