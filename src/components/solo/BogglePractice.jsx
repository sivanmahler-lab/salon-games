import React, { useEffect, useMemo, useRef, useState } from "react";
import { Play, RefreshCw } from "lucide-react";
import { COLORS } from "../../constants/theme";
import { Btn } from "../common/UIComponents";
import { buildBoggleBoard, wordOnBoard, wordPoints, BOGGLE_SECONDS, CUBES_MS, BOGGLE_POINTS_TEXT, showHeb } from "../../game/newGames";
import { useBoggleDict, notInDict, maybePrefixed, commonWords, isOddForm } from "../../data/boggleDict";
import { practiceStarted } from "../../utils/notify";
import { lsGet, lsSet, useTimer, useEndBeep, useWakeLock } from "../../utils/soloHelpers";
import { BoardGrid, MyWords, pathStep } from "../views/NewGameViews";
import { BigNumber, Note, SoloScreen } from "./SoloUI";
import { Feedback, CountUp, GameChip } from "../common/GameLook";
import { count } from "../../utils/words";

/* Boggle practice, to play alone: 90 seconds on a 16-letter board. Words are checked against
   the Hebrew word list. A word that is not on it is shown and marked, and gives no points.
   At the end it shows some of the longest words that were on the board. */
const OLD_NAME = "אליאס"; // a brand name that is on the word list: never suggested as a word that was missed
const BEST_KEY = "salon-boggle-best";
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export default function BogglePractice({ onBack }) {
  const dict = useBoggleDict();
  const timer = useTimer();
  useWakeLock();
  const [stage, setStage] = useState("ready"); // ready | play | end
  const [mix, setMix] = useState(false); // the cubes are being shaken; the clock has not started
  const mixRef = useRef(null);
  useEffect(() => () => clearTimeout(mixRef.current), []);
  const [board, setBoard] = useState(() => buildBoggleBoard());
  const [path, setPath] = useState([]);
  const [mine, setMine] = useState([]);
  const [msg, setMsg] = useState("");
  const [best, setBest] = useState(() => Number(lsGet(BEST_KEY)) || 0);
  useEndBeep(timer.left, stage === "play");

  const left = mix ? BOGGLE_SECONDS : timer.left;
  const word = path.map((i) => board[i]).join("");
  const valid = mine.filter((w) => dict && !notInDict(dict, w));
  const points = valid.reduce((sum, w) => sum + wordPoints(w), 0);
  const pathRef = useRef(path);
  pathRef.current = path;

  const begin = () => {
    practiceStarted("boggle1");
    setBoard(buildBoggleBoard()); // the word list is loaded by now, so the board is checked to have enough words
    setPath([]); setMine([]); setMsg("");
    setStage("play");
    // the cubes are shaken first; the clock starts at a full 1:30 once the letters are in place
    setMix(true);
    clearTimeout(mixRef.current);
    mixRef.current = setTimeout(() => { setMix(false); timer.start(BOGGLE_SECONDS, () => setStage("end")); }, CUBES_MS);
  };
  const tap = (i) => { setMsg(""); setPath((p) => pathStep(p, i, false)); };
  const slide = (i) => setPath((p) => { const n = pathStep(p, i, true); pathRef.current = n; return n; });
  const add = (p = pathRef.current) => {
    const w = p.map((i) => board[i]).join("");
    setPath([]); // the board is always cleared, also after a word that does not count
    if ([...w].length < 3) { setMsg("מילה של 3 אותיות לפחות"); return; }
    if (mine.includes(w)) { setMsg(`"${showHeb(w)}" כבר נמצאה`); return; }
    setMine([w, ...mine]);
    setMsg(notInDict(dict, w) ? `✗ "${showHeb(w)}" לא במילון, היא לא נספרת` : `✓ ${showHeb(w)} +${wordPoints(w)}`);
  };

  const remove = (w) => { setMine(mine.filter((x) => x !== w)); setMsg(`"${showHeb(w)}" נמחקה`); };

  useEffect(() => {
    if (stage === "end" && points > best) { setBest(points); lsSet(BEST_KEY, String(points)); }
  }, [stage]);

  // the longest words on this board that were not found (from the word list)
  const missed = useMemo(() => {
    if (stage !== "end" || !dict) return [];
    const have = new Set(board);
    const out = [];
    // suggestions come only from common words, never odd forms or names (גאלאווי, לגאוותי)
    for (const w of commonWords() || dict) {
      if (w.length < 5 || mine.includes(w) || isOddForm(w) || w === OLD_NAME || maybePrefixed(dict, w)) continue;
      let ok = true;
      for (const ch of w) if (!have.has(ch)) { ok = false; break; }
      if (ok && wordOnBoard(board, w)) out.push(w);
    }
    return out.sort((a, b) => b.length - a.length).slice(0, 8);
  }, [stage, dict]);

  if (stage === "ready") {
    return (
      <SoloScreen title="אימון קוביות" onBack={onBack} center>
        <div className="text-xl font-black" style={{ color: COLORS.text }}>90 שניות: כמה מילים אפשר למצוא?</div>
        <Note>מחליקים אצבע (או מקישים) על אותיות סמוכות, גם באלכסון, ויוצרים מילים של 3 אותיות לפחות. כל מילה נבדקת מול רשימת מילים בעברית.</Note>
        <Note>{BOGGLE_POINTS_TEXT}</Note>
        {best > 0 && <Note>השיא שלך: <bdi dir="ltr">{best}</bdi> נקודות</Note>}
        <Btn variant="primary" disabled={!dict} onClick={begin}><Play size={18} /> {dict ? "התחלה" : "טוענים את רשימת המילים..."}</Btn>
      </SoloScreen>
    );
  }

  if (stage === "end") {
    return (
      <SoloScreen title="אימון קוביות" onBack={onBack}>
        <div className="mt-2 flex flex-col items-center gap-1 text-center">
          {timer.left === 0 ? <Feedback kind="time">הזמן נגמר!</Feedback> : <Feedback kind="ok">הסבב נגמר</Feedback>}
          <BigNumber color={COLORS.lime}><CountUp value={points} /></BigNumber>
          <div className="text-sm font-bold" style={{ color: COLORS.muted }}>נקודות, <bdi dir="ltr">{valid.length}</bdi> מילים תקינות{mine.length > valid.length ? ` (ועוד ${mine.length - valid.length} שלא במילון ולא נספרו)` : ""}</div>
          <Note>{points >= best && points > 0 ? "שיא חדש!" : `השיא שלך: ${count(best, "point")}`}</Note>
          <Note>{BOGGLE_POINTS_TEXT}</Note>
        </div>
        <div className="mt-4 flex justify-center"><BoardGrid board={board} size="min(56vw, 26vh)" /></div>
        <div className="mt-4 flex flex-wrap justify-center gap-1.5">
          {mine.map((w) => {
            const unknown = notInDict(dict, w);
            const prefixed = !unknown && maybePrefixed(dict, w);
            return (
              <span key={w} className="rounded-lg border px-2 py-0.5 text-sm font-bold" style={{ borderColor: unknown || prefixed ? COLORS.amber : COLORS.border, borderStyle: unknown || prefixed ? "dashed" : "solid", color: unknown ? COLORS.muted : COLORS.emerald }}>
                {showHeb(w)} {unknown ? <span className="text-[10px]" style={{ color: COLORS.amber }}>לא במילון</span> : `+${wordPoints(w)}`}{prefixed && <span className="text-[10px]" style={{ color: COLORS.amber }}> אולי תחילית</span>}
              </span>
            );
          })}
        </div>
        {missed.length > 0 && (
          <div className="mt-5 text-center">
            <div className="mb-2 text-sm font-bold" style={{ color: COLORS.muted }}>מילים ארוכות שהיו על הלוח</div>
            <div className="flex flex-wrap justify-center gap-1.5">
              {missed.map((w) => <span key={w} className="rounded-lg px-2 py-0.5 text-sm font-bold" style={{ background: COLORS.surface, color: COLORS.text }}>{showHeb(w)}</span>)}
            </div>
          </div>
        )}
        <div className="mt-6 flex justify-center"><Btn variant="primary" onClick={begin}><RefreshCw size={18} /> לוח חדש</Btn></div>
      </SoloScreen>
    );
  }

  return (
    <div className="relative z-10 mx-auto flex h-[100dvh] flex-col gap-3 overflow-hidden px-5 pb-6 pt-6" style={{ maxWidth: "max(28rem, 72dvh)" }}>
      <div className="flex shrink-0 items-center justify-between">
        <button onClick={() => { clearTimeout(mixRef.current); setMix(false); timer.stop(); setStage("end"); }} className="rounded-xl px-3 py-2 text-sm font-semibold" style={{ color: COLORS.muted, background: COLORS.surfaceAlt }}>סיום</button>
        {/* the game's identity, with the points so far (the board below keeps its full size) */}
        <GameChip id="boggle" small label={<>קוביות · <bdi dir="ltr">{points}</bdi> נק׳</>} style={{ minWidth: 0 }} />
        <div className="text-2xl font-black" dir="ltr" style={{ color: left <= 10 ? COLORS.coral : COLORS.lime }}><span className={left <= 10 && left > 0 ? "salon-urgent" : ""}>{fmt(left)}</span></div>
      </div>
      <div className="flex h-[4.25rem] shrink-0 flex-wrap content-start gap-1.5 overflow-y-auto rounded-xl border p-1.5" style={{ borderColor: COLORS.border }}>
        <MyWords words={mine} onDelete={remove} busy={path.length > 0} unknown={(w) => notInDict(dict, w)} />
      </div>
      <div className="flex min-h-0 w-full flex-1 items-center justify-center" style={{ containerType: "size" }}><BoardGrid board={board} mix={mix} size="min(78vw, 100cqw, 100cqh)" onTap={mix ? undefined : tap} onSlide={slide} onSlideEnd={() => add()} path={path} /></div>
      <div className="flex h-10 shrink-0 items-center justify-center text-5xl font-black" style={{ color: COLORS.text, fontFamily: "Karantina, Heebo, sans-serif" }}>{showHeb(word) || <span key={msg} data-hint="" className={`px-2 text-center text-base font-bold leading-tight ${msg.startsWith("✓") ? "salon-pop" : msg && !msg.endsWith("נמחקה") ? "salon-shake" : ""}`} style={{ fontFamily: "Heebo, sans-serif", color: msg.startsWith("✓") ? COLORS.emerald : msg && !msg.endsWith("נמחקה") ? COLORS.coral : COLORS.muted }}>{msg || "מחליקים אצבע על אותיות סמוכות, או מקישים"}</span>}</div>
      <div className="flex shrink-0 gap-2">
        <Btn full variant="ghost" onClick={() => { setPath([]); setMsg(""); }}>ניקוי</Btn>
        <Btn full variant="primary" disabled={!word} onClick={() => add(path)}>הוספה</Btn>
      </div>
    </div>
  );
}
