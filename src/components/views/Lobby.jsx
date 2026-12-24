import React, { useEffect, useRef, useState } from "react";
import { GAME_DEFS, playersNote } from "../../constants/theme";
import { INK, CLAY_DARK, MUSTARD, CREAM, PAPER, SAGE } from "../../art/people";
import { sofaBack, sofaFront, lobbyFloor } from "../../art/scenes";
import { Stage, Person, Face, WarmBackground, DISPLAY, at, useViewport } from "../warm/Art";
import { More } from "../warm/Table";
import { room as roomArt, WALLS } from "../../art/house";
import HowToPlay from "../common/HowToPlay";
import { TO_HOME } from "../../utils/nav";
import WhoFor, { WHO, WHO_TITLE } from "../common/WhoFor";
import { FloorBar, BarBtn, Rooms } from "./PartyFloor";
import { QRCode, openPlayers } from "../common/UIComponents";
import { EventButton, ImposterWordsButton } from "../common/EveningSetup";
import { useFullscreen, NoFullscreen } from "../common/FullscreenButton";

/* "לובי החברה": the party floor while an evening is open. Its rooms, who is here, how to join, and the room we go into
   next. The same screen before the first game and between games. */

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

export default function Lobby({ room, dispatch, roomCode, joinUrl, onHome, onEnd, onAlone, kind = "tv", setKind, firstPick, light }) {
  const games = GAME_DEFS.filter((g) => room.enabledGames.includes(g.id));
  const has = (id) => games.some((g) => g.id === id);
  const [pick, setPick] = useState(() => (has(lastPick) ? lastPick : has(firstPick) ? firstPick : games[0]?.id));
  const game = games.find((g) => g.id === pick) || games[0];
  const n = room.players.length;
  const why = cannotStart(game, n);
  const begin = () => { if (why) return; lastPick = game.id; dispatch({ type: "START_GAME", game: game.id }); };
  const anyScore = room.players.some((p) => p.score > 0 || p.correct > 0 || p.skips > 0 || p.diagnosed > 0);
  const podium = () => dispatch({ type: "GO_PODIUM" });
  const { w, h } = useViewport();
  const [help, setHelp] = useState(false);
  // Behind "עוד": what is needed once in an evening, or never.
  const more = [
    { label: "איך משחקים?", go: () => setHelp(true) },
    { label: kind === "mirror" ? "שיקוף מסך: פועל" : "שיקוף מסך: כבוי", note: "כשהמסך הזה הוא מחשב או טלפון שמשקפים לטלוויזיה: אפשר גם להצטרף כשחקן מהמכשיר הזה.", go: () => setKind(kind === "mirror" ? "tv" : "mirror") },
    { label: "אימון קוביות לבד", go: () => onAlone("boggle1") },
    { label: "חידון לקסיקון לבד", go: () => onAlone("lexquiz") },
  ];
  const props = { room, dispatch, roomCode, joinUrl, onHome, onEnd, kind, light, games, game, setPick, why, begin, anyScore, podium, more };
  return (
    <>
      {w > h ? <LobbyWide {...props} /> : <LobbyTall {...props} />}
      {help && <HowToPlay onClose={() => setHelp(false)} />}
    </>
  );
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

function LobbyWide({ room, dispatch, roomCode, joinUrl, onHome, onEnd, kind, light, games, game, setPick, why, begin, anyScore, podium, more }) {
  const players = room.players;
  const offline = room.offline || [];
  const n = players.length;
  const [copied, copy] = useCopy(roomCode);
  const full = useFullscreen();
  // Whoever joins while the lobby is open sits down on the sofa; whoever was already here does not jump.
  const here = useRef(players.map((p) => p.id));
  const fresh = players.filter((p) => !here.current.includes(p.id)).map((p) => p.id);
  const wall = light ? PAPER : CREAM;
  const note = playersNote(game, n);
  const two = n > 7; // a second sofa: the rooms above become lower
  const seat = two ? 632 : 826;
  const line = two ? 760 : 888; // where the floor begins
  const [rw, rh] = [Math.floor((1368 - 6 * (games.length - 1)) / games.length), two ? 210 : 330];
  const band = light ? "#F2CB80" : MUSTARD;
  const bar = { font: "800 36px Heebo, sans-serif", lineHeight: "44px", whiteSpace: "nowrap", color: INK, background: "transparent", border: `4px solid ${INK}`, borderRadius: 12, padding: "10px 28px", cursor: "pointer" };
  return (
    <>
    {full.failed && <NoFullscreen />}
    <Stage sides={(wider) => (wider ? `linear-gradient(${band} 12%, ${INK} 12%, ${INK} 12.8%, ${wall} 12.8%, ${wall} ${line / 10.8}%, ${INK} ${line / 10.8}%, ${INK} ${(line + 14) / 10.8}%, #EAE3C3 ${(line + 14) / 10.8}%)` : `linear-gradient(${band} 50%, #EAE3C3 50%)`)}>
      <svg aria-hidden="true" width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        <defs {...raw(lobbyFloor)} />
        <rect width="1920" height="1080" fill={wall} /><rect width="1920" height="136" fill={band} /><rect y="130" width="1920" height="8" fill={INK} />
        <rect y={line} width="1920" height="14" fill={INK} /><rect y={line + 14} width="1920" height={1080 - line - 14} fill="url(#lobbyfl)" />
      </svg>
      <header style={{ ...at(50, 8, 1820, 118), display: "flex", justifyContent: "space-between", alignItems: "center", color: INK }}>
        <h1 style={{ ...h2, fontSize: 120, whiteSpace: "nowrap" }}>לובי החברה</h1>
        <div style={{ display: "flex", gap: 14 }}>
          <More items={more} players={false} name="לובי החברה" trigger={(open) => <button onClick={open} style={bar}>עוד</button>} />
          <button onClick={onHome} style={bar}>{TO_HOME}</button>
        </div>
      </header>

      {/* the rooms of this floor */}
      <div style={{ ...at(40, 154, 1380, rh + 12), background: INK, display: "flex", gap: 6, padding: 6, boxSizing: "border-box" }}>
        {games.map((g, k) => {
          const on = g.id === game.id;
          return (
            <button key={g.id} data-game={g.id} aria-pressed={on} aria-label={g.title} onClick={() => setPick(g.id)} style={{ width: rw, height: rh, padding: 0, border: 0, background: "transparent", cursor: "pointer", flex: "1 1 0", overflow: "hidden", outlineOffset: -8 }}>
              <svg aria-hidden="true" width="100%" height={rh} viewBox={`0 0 ${rw} ${rh}`} preserveAspectRatio="xMidYMid slice" style={{ display: "block" }} {...raw(roomArt(g.id, rw, rh, { wall: WALLS.party[k % 2], name: two ? 50 : 58, on }))} />
            </button>
          );
        })}
      </div>

      {/* how to join */}
      <div style={{ ...at(1448, 154, 432, 446), border: `12px solid ${INK}`, background: PAPER, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", boxSizing: "border-box" }}>
        <div data-qr="" style={{ width: 262, height: 262, overflow: "hidden", flex: "none" }}><QRCode text={joinUrl} size={524} cssSize="262px" plain /></div>
        <div style={{ fontSize: 30, lineHeight: 1.2, marginTop: 6 }}>קוד הערב</div>
        <button onClick={copy} aria-label={`קוד הערב ${roomCode}, לחיצה מעתיקה`} dir="ltr" style={{ border: 0, background: "transparent", color: INK, cursor: "pointer", fontFamily: DISPLAY, fontWeight: 700, fontSize: copied ? 76 : 132, lineHeight: 0.9, height: 118, letterSpacing: copied ? 0 : 4, padding: 0 }}>{copied ? "הועתק" : roomCode}</button>
      </div>

      {/* who this floor suits, as long as one sofa is enough */}
      {!two && (
        <section data-who="" style={{ ...at(40, 508, 1380, 104), boxSizing: "border-box", display: "flex", alignItems: "center", gap: 34, padding: "0 30px", background: PAPER, color: INK, border: `4px solid ${INK}`, borderRadius: 16 }}>
          <h2 style={{ ...h2, flex: "none", fontSize: 62, whiteSpace: "nowrap" }}>{WHO_TITLE}</h2>
          <p style={{ margin: 0, fontWeight: 800, fontSize: 32, lineHeight: 1.25, textWrap: "balance" }}>{WHO.party}</p>
        </section>
      )}

      {/* who is here */}
      <div role="list" aria-label="המשתתפים בערב" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <Sofa people={players.slice(0, 7)} first={0} seat={seat} offline={offline} fresh={fresh} />
        {n > 7 && <div className={fresh.length ? "salon-slide" : ""} style={{ position: "absolute", inset: 0 }}><Sofa people={players.slice(7, 14)} first={7} seat={930} offline={offline} fresh={fresh} /></div>}
      </div>
      {n > 0 && n < 7 && <div style={{ ...at(SEATS[n] - 84, seat - 190, 168, 246), border: `4px dashed ${INK}`, borderRadius: 20, background: "rgba(255,250,238,.6)", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", fontSize: 38, lineHeight: 1.15 }}>מקום<br />פנוי</div>}
      {n === 0 && (
        <div style={{ ...at(240, 660, 1000, 150), border: `4px dashed ${INK}`, borderRadius: 20, background: PAPER, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
          <div style={{ fontSize: 50, lineHeight: 1.2 }}>סורקים את הקוד ומתיישבים</div>
          <div style={{ fontSize: 31, fontWeight: 700 }}>{kind === "mirror" ? "משקפים את המסך הזה לטלוויזיה, ואת כפתורי המנחה לוחצים כאן" : "בלי שלט הטלוויזיה: בטלפון יש כפתור ״שלט מנחה״"}</div>
        </div>
      )}
      {n > 14 && <div style={{ ...at(40, 994, 1380, 30), fontSize: 24, textAlign: "center" }}>וגם: {players.slice(14).map((p) => p.name).join(", ")}</div>}

      {/* the chosen game */}
      <section style={{ ...at(1448, 616, 432, 448), border: `12px solid ${INK}`, background: PAPER, padding: "12px 24px 18px", boxSizing: "border-box", display: "flex", flexDirection: "column" }}>
        <h2 data-picked={game.id} style={{ ...h2, fontSize: 92, whiteSpace: "nowrap" }}>{game.title}</h2>
        <div style={{ fontWeight: 700, fontSize: 29, lineHeight: 1.2, marginTop: 2 }}>{game.desc}</div>
        <div style={{ fontWeight: 800, fontSize: 26, lineHeight: 1.2, marginTop: 4, color: why || note.over ? CLAY_DARK : "#6A4C3A" }}>{why || note.text}</div>
        <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
          <button data-start="" onClick={begin} disabled={!!why} style={{ border: 0, borderRadius: 12, background: why ? "#D9CBAA" : CLAY_DARK, color: why ? "#6A4C3A" : PAPER, font: "800 46px Heebo, sans-serif", height: 82, cursor: "pointer" }}>נכנסים לחדר</button>
          {game.id === "imposter" && <ImposterWordsButton room={room} dispatch={dispatch} trigger={(open, label) => <button onClick={open} style={{ ...small, padding: "0 6px", justifyContent: "center", fontSize: 26 }}>{label}</button>} />}
        </div>
      </section>

      {/* what the host rarely needs, on the floor */}
      <div style={{ ...at(40, 1012, 1380, 58), display: "flex", justifyContent: "center", gap: 14 }}>
        <button onClick={podium} disabled={!anyScore} style={{ ...small, opacity: anyScore ? 1 : 0.6 }}>ניקוד הערב</button>
        <EventButton room={room} dispatch={dispatch} trigger={(open, label) => <button onClick={open} style={{ ...small, maxWidth: 380 }}><span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{label}</span></button>} />
        {kind === "mirror" && <a href={joinUrl} target="_blank" rel="noopener noreferrer" style={small}>הצטרפות מהמכשיר הזה</a>}
        {n > 0 && <button onClick={openPlayers} style={small}>שחקנים</button>}
        {full.supported && <button onClick={full.press} style={small}>{full.label}</button>}
        <button onClick={onEnd} style={small}>סיום הערב</button>
      </div>
    </Stage>
    </>
  );
}

// The same lobby on a screen that is held upright (a phone or a tablet that runs the evening).
function LobbyTall({ room, dispatch, roomCode, joinUrl, onHome, onEnd, kind, games, game, setPick, why, begin, anyScore, podium, more }) {
  const players = room.players;
  const offline = room.offline || [];
  const [copied, copy] = useCopy(roomCode);
  const full = useFullscreen();
  const line = { border: `2px solid ${INK}`, borderRadius: 12, background: PAPER, color: INK, fontWeight: 800, minHeight: "2.9rem", padding: "0 .9rem", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" };
  const note = playersNote(game, players.length);
  return (
    <div className="salon-warm relative z-10 mx-auto max-w-xl" style={{ color: INK }}>
      <WarmBackground />
      {full.failed && <NoFullscreen />}
      <FloorBar title="לובי החברה">
        <More items={more} players={false} name="לובי החברה" trigger={(open) => <BarBtn onClick={open}>עוד</BarBtn>} />
        <BarBtn onClick={onHome}>{TO_HOME}</BarBtn>
      </FloorBar>
      <div className="relative flex flex-col gap-4 px-4 pb-6 pt-3">
        <section className="flex items-center gap-4 rounded-2xl p-3" style={{ border: `4px solid ${INK}`, background: PAPER }}>
          <div data-qr="" className="shrink-0"><QRCode text={joinUrl} size={300} cssSize="min(36vw, 150px)" plain /></div>
          <div className="min-w-0 flex-1 text-center">
            <div className="text-base font-extrabold">קוד הערב</div>
            <button onClick={copy} dir="ltr" aria-label={`קוד הערב ${roomCode}, לחיצה מעתיקה`} style={{ ...h2, fontSize: "3.9rem", letterSpacing: 2, color: INK }}>{copied ? <span style={{ fontSize: "2.2rem" }}>הועתק</span> : roomCode}</button>
          </div>
        </section>
        {!players.length && <WhoFor id="party" />}
        {!players.length && <p className="text-sm font-bold leading-snug">את המסך הזה משקפים לטלוויזיה. יש בטלוויזיה דפדפן? פשוט יותר לפתוח בו את {window.location.host}, לבחור ״סלון חברה״, ולהצטרף מהטלפון עם הקוד שיופיע שם.</p>}
        <section>
          <h2 style={{ ...h2, fontSize: "2.2rem" }}>מי בסלון ({players.length})</h2>
          {players.length ? (
            <ul className="mt-2 grid grid-cols-4 gap-x-2 gap-y-3 sm:grid-cols-6" aria-label="המשתתפים בערב">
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
        <section>
          <h2 className="mb-2" style={{ ...h2, fontSize: "2.2rem" }}>לאיזה חדר נכנסים?</h2>
          <Rooms ids={games.map((g) => g.id)} picked={game.id} onPick={setPick} />
          <p className="mt-2 text-base font-bold leading-snug">{game.desc}</p>
        </section>
        <div className="flex flex-col gap-2 text-base">
          {kind === "mirror" && <a href={joinUrl} target="_blank" rel="noopener noreferrer" style={line}>הצטרפות כשחקן מהמכשיר הזה</a>}
          <EventButton room={room} dispatch={dispatch} trigger={(open, label) => <button onClick={open} style={line}>{label}</button>} />
          {game.id === "imposter" && <ImposterWordsButton room={room} dispatch={dispatch} trigger={(open, label) => <button onClick={open} style={line}>{label}</button>} />}
          <div className="flex gap-2">
            {players.length > 0 && <button onClick={openPlayers} className="flex-1" style={line}>שחקנים</button>}
            {full.supported && <button onClick={full.press} className="flex-1" style={line}>{full.label}</button>}
            <button onClick={podium} disabled={!anyScore} className="flex-1 disabled:opacity-50" style={line}>ניקוד הערב</button>
          </div>
          <button onClick={onEnd} style={line}>סיום הערב</button>
        </div>
      </div>
      <div className="sticky bottom-0 z-20 px-4 pt-2" style={{ background: CREAM, borderTop: `3px solid ${INK}`, paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 10px)" }}>
        <div className="mb-1 text-center text-sm font-bold" style={{ color: why || note.over ? CLAY_DARK : INK }}>{game.title}: {why || note.text}</div>
        <button data-start="" onClick={begin} disabled={!!why} className="w-full rounded-xl text-xl font-extrabold" style={{ background: why ? "#D9CBAA" : CLAY_DARK, color: why ? "#6A4C3A" : PAPER, minHeight: "3.6rem" }}>נכנסים לחדר</button>
      </div>
    </div>
  );
}
