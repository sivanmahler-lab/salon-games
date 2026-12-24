import React, { useRef, useState } from "react";
import { COLORS } from "../../constants/theme";
import { Btn, Chip, PartyCard, Confetti } from "../common/UIComponents";
import { Feedback, reduceMotion, gameColor } from "../common/GameLook";
import { notifySoloStartOnce } from "../../utils/notify";
import { shuffle } from "../../data/datasets";
import { WHO } from "../../data/salonContent";
import { parsePlayers, toggleCategory, whoPool, whoTurnName } from "../../game/whoLogic";
import { useTimer, useWakeLock } from "../../utils/soloHelpers";
import { newOrder } from "../../game/turnOrder";
import WhoRoom from "./WhoRoom";
import CharacterPhoto from "../common/CharacterPhoto";
import { Clock, Lead, Note, ScoreStrip, Section, SoloScreen, TextInput } from "./SoloUI";
import { count } from "../../utils/words";

// the game's identity colour, the same as on its card and title (light or dark version as the look)
const COLOR = () => gameColor("whoami");

const CATS = Object.keys(WHO);
// Politicians stay off by default (they can stir an argument in a mixed group); one tap turns them on.
const DEFAULT_CATS = CATS.filter((k) => !k.includes("פוליטיקאים"));
const TURN_CLOCKS = [0, 60, 90, 120]; // 0 = no clock (the usual way: one character, for as long as it takes)

let lastFirst = null; // who opened the last game on this phone, so someone else opens the next one

function ModeSection({ mode, setMode }) {
  return (
    <Section title="איך משחקים">
      <div className="flex flex-wrap gap-2">
        <Chip big label="טלפון אחד לכולם" color={COLOR()} active={mode === "one"} onClick={() => setMode("one")} />
        <Chip big label="כל אחד בטלפון שלו" color={COLOR()} active={mode === "multi"} onClick={() => setMode("multi")} />
      </div>
    </Section>
  );
}

/* Who am I. Either one phone in the middle (the group gives clues, one guesses), or everyone on their own phone. */
export default function WhoSolo({ onBack }) {
  const [mode, setMode] = useState("one"); // one | multi
  const [stage, setStage] = useState("setup"); // setup | ready | count | play | review | end
  const [cats, setCats] = useState(() => new Set(DEFAULT_CATS));
  const [clock, setClock] = useState(0);
  const [asked, setAsked] = useState(0);
  const [history, setHistory] = useState([]); // every turn of this game: { name, w, ok, q }
  const [names, setNames] = useState("");
  const [players, setPlayers] = useState([]);
  const [totals, setTotals] = useState({});
  const [turn, setTurn] = useState(0);
  const [round, setRound] = useState(1);
  const [word, setWord] = useState("");
  const [cat, setCat] = useState("");
  const [log, setLog] = useState([]);

  // The running score for the "ניקוד" button, at every stage of the game: per player, or, when no names were
  // typed, how many characters the group guessed so far.
  const scoreRows = players.length
    ? players.map((p) => ({ name: p, score: totals[p] || 0 }))
    : [{ name: "דמויות שנוחשו", score: history.filter((h) => h.ok).length }];
  const deck = useRef([]);
  const askedRef = useRef(0);
  askedRef.current = asked;
  const live = useRef({ word: "", cat: "", log: [], playing: false });
  const timer = useTimer();
  const wake = useWakeLock();

  const draw = (c) => {
    if (!deck.current.length) deck.current = shuffle(whoPool(c));
    return deck.current.pop();
  };

  const name = whoTurnName(players, turn, round);

  const startGame = () => {
    const typed = parsePlayers(names);
    // a new random order every game, fixed until it ends
    const list = newOrder(typed.map((name, i) => ({ id: i, name })), typed.indexOf(lastFirst)).map((i) => typed[i]);
    lastFirst = list[0] || null;
    notifySoloStartOnce({ id: "who", game: "מי אני?", names: typed });
    setPlayers(list);
    setTotals({});
    setTurn(0);
    setRound(1);
    setHistory([]);
    deck.current = shuffle(whoPool(cats));
    setStage("ready");
  };

  const countdown = () => {
    setStage("count");
    timer.start(3, startPlay);
  };

  // No clock: each turn has one character, for as long as it takes.
  const startPlay = () => {
    const first = draw(cats);
    live.current = { word: first.w, cat: first.c, log: [], playing: true };
    setWord(first.w);
    setCat(first.c);
    setLog([]);
    setAsked(0);
    askedRef.current = 0;
    setStage("play");
    wake.keep();
    if (clock) timer.start(clock, () => mark(false, true)); // optional clock: time up ends the turn without a point
  };

  // The answer (guessed or gave up) ends the turn.
  const mark = (ok, timeout = false) => {
    if (!live.current.playing) return;
    live.current.playing = false;
    timer.stop();
    wake.release();
    if (players.length && ok) setTotals((t) => ({ ...t, [name]: (t[name] || 0) + 1 }));
    setLog([{ w: live.current.word, ok, timeout }]);
    setHistory((h) => [...h, { name, w: live.current.word, ok, q: askedRef.current }]);
    setStage("review");
  };

  // Nobody knows this character: another one, same turn, no points.
  const swap = () => {
    if (!live.current.playing) return;
    const next = draw(cats);
    live.current = { ...live.current, word: next.w, cat: next.c };
    setWord(next.w);
    setCat(next.c);
  };

  const nextTurn = () => {
    setTurn(turn + 1);
    setRound(round + 1);
    setStage("ready");
  };

  const changeMode = (m) => {
    setMode(m);
    setStage("setup");
  };

  if (mode === "multi") {
    return (
      <SoloScreen title="מי אני" onBack={onBack}>
        <WhoRoom modeSection={<ModeSection mode={mode} setMode={changeMode} />} />
      </SoloScreen>
    );
  }

  if (stage === "setup") {
    return (
      <SoloScreen title="מי אני" onBack={onBack}>
        <ModeSection mode={mode} setMode={changeMode} />
        <Section title="נושאים">
          <div className="flex flex-wrap gap-2">
            {CATS.map((k) => <Chip big key={k} label={k} color={COLOR()} active={cats.has(k)} onClick={() => setCats(toggleCategory(cats, k))} />)}
          </div>
          <div className="mt-2"><Note>פוליטיקאים כבויים מראש. אפשר להדליק אותם בלחיצה.</Note></div>
        </Section>
        <Section title="שעון לתור">
          <div className="flex flex-wrap gap-2">
            {TURN_CLOCKS.map((v) => <Chip big key={v} label={v ? `${v} שניות` : "בלי שעון"} color={COLOR()} active={clock === v} onClick={() => setClock(v)} />)}
          </div>
        </Section>
        <Section title="שמות השחקנים, מופרדים בפסיק">
          <TextInput value={names} onChange={setNames} placeholder="אפשר גם בלי" ariaLabel="שמות השחקנים" />
        </Section>
        <div className="mt-8"><Btn full variant="primary" onClick={startGame}>מתחילים</Btn></div>
      </SoloScreen>
    );
  }

  if (stage === "ready") {
    return (
      <SoloScreen title="מי אני" onBack={onBack} scores={stage === "setup" ? null : scoreRows}>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <Lead color={COLOR()}>{players.length ? "התור של" : "מוכנים?"}</Lead>
          <h2 className="text-6xl font-black" style={{ color: COLORS.text, fontFamily: "Karantina, Heebo, sans-serif" }}>{name}</h2>
          <div className="max-w-[34ch]"><Note>מי שמנחש מחזיק את הטלפון מול הפנים, והמסך פונה אל כל השאר. כולם רואים את הדמות חוץ ממנו, ונותנים רמזים בלי להגיד את השם. אפשר לשאול שאלות שעונים עליהן כן או לא. כשמצליחים, מישהו אחר לוחץ "נכון".</Note></div>
        </div>
        <Btn full variant="primary" onClick={countdown}>מתחילים לספור</Btn>
        {players.length > 1 && <div className="mt-2.5"><Btn full variant="ghost" onClick={nextTurn}>{name} לא כאן? דילוג ל{whoTurnName(players, turn + 1, round + 1)}</Btn></div>}
      </SoloScreen>
    );
  }

  if (stage === "count") {
    return (
      <SoloScreen title="מי אני" onBack={onBack} scores={stage === "setup" ? null : scoreRows}>
        <Lead color={COLOR()}>{name}</Lead>
        <div className="flex flex-1 items-center justify-center">
          <div className="text-[8rem] font-black leading-none" style={{ color: COLOR(), fontFamily: "Karantina, Heebo, sans-serif" }}>{timer.left || "קדימה"}</div>
        </div>
      </SoloScreen>
    );
  }

  if (stage === "play") {
    return (
      <SoloScreen title="מי אני" onBack={onBack} scores={stage === "setup" ? null : scoreRows}>
        <div className="flex items-center justify-between">
          {clock ? <Clock seconds={timer.left} /> : <span />}
          <div className="flex items-center gap-2 text-sm font-bold" style={{ color: COLORS.muted }}>
            שאלות: <bdi dir="ltr" className="text-lg" style={{ color: COLORS.text }}>{asked}</bdi>
            <button onClick={() => setAsked(asked + 1)} aria-label="עוד שאלה" className="rounded-full border px-3 py-1 text-sm font-black" style={{ borderColor: COLORS.border, color: COLORS.text }}>+1</button>
          </div>
        </div>
        <div className="flex flex-1 items-center py-6">
          <PartyCard key={word} big stampColor={COLOR()} stampLabel={cat}>{word}</PartyCard>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Btn variant="success" className="!py-5 !text-xl" onClick={() => mark(true)}>נכון</Btn>
          <Btn variant="subtle" className="!py-5 !text-xl" onClick={() => mark(false)}>לא הפעם</Btn>
        </div>
        <div className="mt-2.5"><Btn full variant="ghost" onClick={swap}>אף אחד לא מכיר את הדמות? החליפו דמות</Btn></div>
      </SoloScreen>
    );
  }

  if (stage === "end") return <WhoResults players={players} totals={totals} history={history} onAgain={() => setStage("setup")} onBack={onBack} />;

  // review
  const ok = !!log[0]?.ok;
  const ranking = players.slice().sort((a, b) => (totals[b] || 0) - (totals[a] || 0));
  return (
    <SoloScreen title="מי אני" onBack={onBack} scores={stage === "setup" ? null : scoreRows}>
      <div className="flex flex-col items-center gap-2 pt-4 text-center">
        <Lead color={COLOR()}>{name}</Lead>
        <Feedback kind={ok ? "ok" : log[0]?.timeout ? "time" : "bad"}>{ok ? "ניחוש נכון! +1" : log[0]?.timeout ? "הזמן נגמר" : "לא הפעם"}</Feedback>
        <Note>{ok ? "נקודה אחת" : log[0]?.timeout ? "נגמר הזמן, בלי נקודה בתור הזה" : "בלי נקודה בתור הזה"}{asked ? ` · ${count(asked, "question")}` : ""}</Note>
        {log[0] && <CharacterPhoto name={log[0].w} size="min(50vw, 28vh)" />}
      </div>
      <div className="mt-5 space-y-2">
        {log.map((x, i) => (
          <div key={i} className="flex items-center justify-between gap-3 rounded-2xl border px-4 py-3" style={{ borderColor: x.ok ? COLORS.emerald : COLORS.border, background: "#FFFAEE" }}>
            <span className="break-words font-semibold" style={{ color: COLORS.text, textDecoration: x.ok ? "none" : "line-through", opacity: x.ok ? 1 : 0.65 }}>{x.w}</span>
            <span className="whitespace-nowrap text-sm font-bold" style={{ color: x.ok ? COLORS.emerald : COLORS.coral }}>{x.ok ? "נוחשה" : "לא נוחשה"}</span>
          </div>
        ))}
      </div>
      {players.length > 0 && (
        <Section title="טבלה">
          <ScoreStrip items={ranking.map((p) => ({ value: totals[p] || 0, label: p }))} color={COLOR()} />
        </Section>
      )}
      <div className="mt-8 space-y-2.5">
        <Btn full variant="primary" onClick={nextTurn}>התור הבא</Btn>
        <Btn full variant="ghost" onClick={() => setStage("end")}>סיימנו, לתוצאות</Btn>
      </div>
    </SoloScreen>
  );
}

function WhoResults({ players, totals, history, onAgain, onBack }) {
  const ranking = players.slice().sort((a, b) => (totals[b] || 0) - (totals[a] || 0));
  const guessed = history.filter((h) => h.ok).length;
  return (
    <SoloScreen title="מי אני" onBack={onBack}>
      <div className="flex flex-col items-center gap-2 pt-4 text-center">
        {players.length > 0 && (totals[ranking[0]] || 0) > 0 && <Confetti burstKey={reduceMotion() ? 0 : 1} />}
        <Lead color={COLOR()}>{players.length && (totals[ranking[0]] || 0) > 0 ? "🏆 ניצח/ה" : "סוף המשחק"}</Lead>
        {players.length > 0 && (totals[ranking[0]] || 0) > 0 && <h2 className="text-6xl font-black" style={{ color: COLORS.text, fontFamily: "Karantina, Heebo, sans-serif" }}>{ranking[0]}</h2>}
        <Note>{history.length} תורות, {guessed} דמויות נוחשו</Note>
      </div>
      {players.length > 0 && (
        <Section title="טבלה">
          <ScoreStrip items={ranking.map((p) => ({ value: totals[p] || 0, label: p }))} color={COLOR()} />
        </Section>
      )}
      {history.length > 0 && (
        <Section title="כל התורות">
          <div className="space-y-2">
            {history.map((h, i) => (
              <div key={i} className="flex items-center justify-between gap-3 rounded-2xl border px-4 py-2.5" style={{ borderColor: h.ok ? COLORS.emerald : COLORS.border }}>
                <span className="font-semibold" style={{ color: COLORS.text }}>{h.name}: {h.w}</span>
                <span className="whitespace-nowrap text-sm font-bold" style={{ color: h.ok ? COLORS.emerald : COLORS.coral }}>{h.ok ? "✓ נוחשה" : "✗ לא נוחשה"}{h.q ? ` · ${count(h.q, "question")}` : ""}</span>
              </div>
            ))}
          </div>
        </Section>
      )}
      <div className="mt-8 space-y-2.5">
        <Btn full variant="primary" onClick={onAgain}>משחק חדש</Btn>
        <Btn full variant="ghost" onClick={onBack}>ללובי החברה</Btn>
      </div>
    </SoloScreen>
  );
}
