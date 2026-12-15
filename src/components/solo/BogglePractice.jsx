import React, { useEffect, useMemo, useState } from "react";
import { Play, RefreshCw } from "lucide-react";
import { COLORS } from "../../constants/theme";
import { Btn } from "../common/UIComponents";
import { buildBoggleBoard, wordOnBoard, wordPoints, BOGGLE_SECONDS } from "../../game/newGames";
import { useBoggleDict, notInDict, maybePrefixed, useApproved } from "../../data/boggleDict";
import { lsGet, lsSet, useTimer, useEndBeep, useWakeLock } from "../../utils/soloHelpers";
import { BoardGrid, adjacent } from "../views/NewGameViews";
import { BigNumber, Note, SoloScreen } from "./SoloUI";

/* Boggle practice, to play alone: 2 minutes on a 16-letter board. Words are checked against
   the Hebrew word list. A word that is not on it is shown and marked, and gives no points.
   At the end it shows some of the longest words that were on the board. */
const BEST_KEY = "salon-boggle-best";
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export default function BogglePractice({ onBack }) {
  const dict = useBoggleDict();
  useApproved();
  const timer = useTimer();
  useWakeLock();
  const [stage, setStage] = useState("ready"); // ready | play | end
  const [board, setBoard] = useState(() => buildBoggleBoard());
  const [path, setPath] = useState([]);
  const [mine, setMine] = useState([]);
  const [msg, setMsg] = useState("");
  const [best, setBest] = useState(() => Number(lsGet(BEST_KEY)) || 0);
  useEndBeep(timer.left, stage === "play");

  const word = path.map((i) => board[i]).join("");
  const points = mine.reduce((sum, w) => sum + (dict && !notInDict(dict, w) ? wordPoints(w) : 0), 0);

  const begin = () => {
    setBoard(buildBoggleBoard());
    setPath([]); setMine([]); setMsg("");
    setStage("play");
    timer.start(BOGGLE_SECONDS, () => setStage("end"));
  };
  const tap = (i) => {
    setMsg("");
    if (path[path.length - 1] === i) setPath(path.slice(0, -1));
    else if (!path.includes(i) && (!path.length || adjacent(path[path.length - 1], i))) setPath([...path, i]);
  };
  const add = () => {
    if ([...word].length < 3) { setMsg("מילה של 3 אותיות לפחות"); return; }
    if (mine.includes(word)) { setMsg("כבר מצאת את המילה הזו"); setPath([]); return; }
    setMine([word, ...mine]);
    setPath([]);
    setMsg(notInDict(dict, word) ? `"${word}" לא במילון, אז היא לא שווה נקודות` : "");
  };

  useEffect(() => {
    if (stage === "end" && points > best) { setBest(points); lsSet(BEST_KEY, String(points)); }
  }, [stage]);

  // the longest words on this board that were not found (from the word list)
  const missed = useMemo(() => {
    if (stage !== "end" || !dict) return [];
    const have = new Set(board);
    const out = [];
    for (const w of dict) {
      if (w.length < 5 || mine.includes(w) || maybePrefixed(dict, w)) continue;
      let ok = true;
      for (const ch of w) if (!have.has(ch)) { ok = false; break; }
      if (ok && wordOnBoard(board, w)) out.push(w);
    }
    return out.sort((a, b) => b.length - a.length).slice(0, 8);
  }, [stage, dict]);

  if (stage === "ready") {
    return (
      <SoloScreen title="אימון בוגל" onBack={onBack} center>
        <div className="text-xl font-black" style={{ color: COLORS.text }}>2 דקות, כמה מילים תמצאי?</div>
        <Note>מקישים על אותיות סמוכות (גם באלכסון) ויוצרים מילים של 3 אותיות לפחות. כל מילה נבדקת מול רשימת מילים בעברית.</Note>
        {best > 0 && <Note>השיא שלך: {best} נקודות</Note>}
        <Btn variant="primary" onClick={begin}><Play size={18} /> התחלה</Btn>
        {!dict && <Note>טוענים את רשימת המילים...</Note>}
      </SoloScreen>
    );
  }

  if (stage === "end") {
    return (
      <SoloScreen title="אימון בוגל" onBack={onBack}>
        <div className="mt-2 flex flex-col items-center gap-1 text-center">
          <BigNumber color={COLORS.lime}>{points}</BigNumber>
          <div className="text-sm font-bold" style={{ color: COLORS.muted }}>נקודות, {mine.length} מילים</div>
          <Note>{points >= best && points > 0 ? "שיא חדש!" : `השיא שלך: ${best} נקודות`}</Note>
        </div>
        <div className="mt-4 flex justify-center"><BoardGrid board={board} size="min(56vw, 26vh)" /></div>
        <div className="mt-4 flex flex-wrap justify-center gap-1.5">
          {mine.map((w) => {
            const unknown = notInDict(dict, w);
            const prefixed = !unknown && maybePrefixed(dict, w);
            return (
              <span key={w} className="rounded-lg border px-2 py-0.5 text-sm font-bold" style={{ borderColor: unknown || prefixed ? COLORS.amber : COLORS.border, borderStyle: unknown || prefixed ? "dashed" : "solid", color: unknown ? COLORS.muted : COLORS.emerald }}>
                {w} {unknown ? <span className="text-[10px]" style={{ color: COLORS.amber }}>לא במילון</span> : `+${wordPoints(w)}`}{prefixed && <span className="text-[10px]" style={{ color: COLORS.amber }}> אולי תחילית</span>}
              </span>
            );
          })}
        </div>
        {missed.length > 0 && (
          <div className="mt-5 text-center">
            <div className="mb-2 text-sm font-bold" style={{ color: COLORS.muted }}>מילים ארוכות שהיו על הלוח</div>
            <div className="flex flex-wrap justify-center gap-1.5">
              {missed.map((w) => <span key={w} className="rounded-lg px-2 py-0.5 text-sm font-bold" style={{ background: COLORS.surface, color: COLORS.text }}>{w}</span>)}
            </div>
          </div>
        )}
        <div className="mt-6 flex justify-center"><Btn variant="primary" onClick={begin}><RefreshCw size={18} /> לוח חדש</Btn></div>
      </SoloScreen>
    );
  }

  return (
    <div className="relative z-10 mx-auto flex h-[100dvh] max-w-md flex-col gap-3 overflow-hidden px-5 pb-6 pt-6">
      <div className="flex shrink-0 items-center justify-between">
        <button onClick={() => { timer.stop(); setStage("end"); }} className="rounded-xl px-3 py-2 text-sm font-semibold" style={{ color: COLORS.muted, background: COLORS.surfaceAlt }}>סיום</button>
        <div className="text-sm font-bold" style={{ color: COLORS.muted }}>{points} נקודות</div>
        <div className="text-2xl font-black" style={{ color: timer.left <= 15 ? COLORS.coral : COLORS.amber }}>{fmt(timer.left)}</div>
      </div>
      <div className="flex h-[4.25rem] shrink-0 flex-wrap content-start gap-1.5 overflow-y-auto rounded-xl border p-1.5" style={{ borderColor: COLORS.border }}>
        {mine.length ? mine.map((w) => {
          const unknown = notInDict(dict, w);
          return <span key={w} className="rounded-lg border px-2 py-0.5 text-sm font-bold" style={{ borderColor: unknown ? COLORS.amber : COLORS.border, borderStyle: unknown ? "dashed" : "solid", color: unknown ? COLORS.muted : COLORS.text }}>{w}</span>;
        }) : <span className="m-auto text-xs font-bold" style={{ color: COLORS.muted }}>המילים שתמצאי יופיעו כאן</span>}
      </div>
      <div className="flex min-h-0 w-full flex-1 items-center justify-center" style={{ containerType: "size" }}><BoardGrid board={board} size="min(78vw, 100cqh)" onTap={tap} path={path} /></div>
      <div className="flex h-10 shrink-0 items-center justify-center text-3xl font-black" style={{ color: COLORS.text, fontFamily: "Fredoka, Rubik, sans-serif" }}>{word || <span className="text-sm font-bold" style={{ color: msg ? COLORS.amber : COLORS.muted }}>{msg || "הקישי על אותיות סמוכות"}</span>}</div>
      <div className="flex shrink-0 gap-2">
        <Btn full variant="ghost" onClick={() => { setPath([]); setMsg(""); }}>נקה</Btn>
        <Btn full variant="primary" disabled={!word} onClick={add}>הוסף</Btn>
      </div>
    </div>
  );
}
