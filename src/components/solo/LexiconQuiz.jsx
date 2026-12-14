import React, { useEffect, useState } from "react";
import { RefreshCw, ArrowLeft } from "lucide-react";
import { COLORS } from "../../constants/theme";
import { Btn } from "../common/UIComponents";
import { loadLexicon } from "../../data/lexiconStore";
import { lsGet, lsSet } from "../../utils/soloHelpers";
import { BigNumber, Note, SoloScreen } from "./SoloUI";

/* Lexicon quiz, to play alone: a foreign word and four definitions, pick the real one.
   The three wrong answers are definitions of other words from the same lexicon. */
const COLOR = COLORS.sky;
const ROUND = 10;
const BEST_KEY = "salon-lexquiz-best";

function shuffle(a) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

function makeRound(lex) {
  const picked = shuffle(lex).slice(0, ROUND);
  return picked.map((item) => {
    const wrong = [];
    while (wrong.length < 3) {
      const o = lex[Math.floor(Math.random() * lex.length)];
      if (o.d !== item.d && !wrong.includes(o.d)) wrong.push(o.d);
    }
    return { word: item.w, answer: item.d, options: shuffle([item.d, ...wrong]) };
  });
}

export default function LexiconQuiz({ onBack }) {
  const [qs, setQs] = useState(null);
  const [failed, setFailed] = useState(false);
  const [i, setI] = useState(0);
  const [chosen, setChosen] = useState(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => Number(lsGet(BEST_KEY)) || 0);

  const start = () => {
    setFailed(false);
    loadLexicon().then((lex) => { setQs(makeRound(lex)); setI(0); setChosen(null); setScore(0); }).catch(() => setFailed(true));
  };
  useEffect(start, []);

  const done = qs && i >= qs.length;
  useEffect(() => {
    if (done && score > best) { setBest(score); lsSet(BEST_KEY, String(score)); }
  }, [done]);

  if (failed) {
    return (
      <SoloScreen title="חידון לקסיקון" onBack={onBack} center>
        <Note>לא הצלחנו לטעון את המילים. בדקו את החיבור לאינטרנט ונסו שוב.</Note>
        <Btn variant="primary" onClick={start}><RefreshCw size={18} /> לנסות שוב</Btn>
      </SoloScreen>
    );
  }
  if (!qs) {
    return <SoloScreen title="חידון לקסיקון" onBack={onBack} center><Note>טוענים מילים...</Note></SoloScreen>;
  }
  if (done) {
    return (
      <SoloScreen title="חידון לקסיקון" onBack={onBack} center>
        <div className="text-lg font-bold" style={{ color: COLORS.text }}>צדקת ב-</div>
        <BigNumber color={COLOR}>{score} / {qs.length}</BigNumber>
        <Note>{score >= best && score > 0 ? "שיא חדש!" : `השיא שלך: ${best} מתוך ${ROUND}`}</Note>
        <Btn variant="primary" onClick={start}><RefreshCw size={18} /> סבב חדש</Btn>
      </SoloScreen>
    );
  }

  const q = qs[i];
  const pick = (opt) => {
    if (chosen) return;
    setChosen(opt);
    if (opt === q.answer) setScore((s) => s + 1);
  };
  return (
    <SoloScreen title="חידון לקסיקון" onBack={onBack} right={`${i + 1}/${qs.length}`}>
      <p className="mt-2 text-center text-sm font-bold" style={{ color: COLORS.muted }}>מה פירוש המילה?</p>
      <div className="mt-2 rounded-[28px] px-5 py-6 text-center" style={{ background: COLORS.ink === "#FFFFFF" ? "#FFFBF3" : "#F6EEDF", border: `1px solid ${COLORS.border}` }}>
        <div className="font-semibold" style={{ color: "#1F1613", fontFamily: "Fredoka, Rubik, sans-serif", fontSize: "clamp(28px, 8vw, 44px)", lineHeight: 1.2 }}>{q.word}</div>
      </div>
      <div className="mt-4 flex flex-col gap-2.5">
        {q.options.map((opt) => {
          const right = chosen && opt === q.answer;
          const wrong = chosen === opt && opt !== q.answer;
          return (
            <button
              key={opt}
              onClick={() => pick(opt)}
              className="w-full rounded-2xl border-2 px-4 py-3 text-right text-base font-bold transition-all active:scale-[0.98]"
              style={{
                borderColor: right ? COLORS.emerald : wrong ? COLORS.coral : COLORS.border,
                background: right ? `${COLORS.emerald}22` : wrong ? `${COLORS.coral}22` : COLORS.surface,
                color: COLORS.text,
                opacity: chosen && !right && !wrong ? 0.6 : 1,
              }}
            >
              {opt}
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex items-center justify-between">
        <span className="text-sm font-bold" style={{ color: COLORS.muted }}>נכונות: {score}</span>
        {chosen && (
          <Btn variant="primary" onClick={() => { setI(i + 1); setChosen(null); }}>
            {i + 1 < qs.length ? "הבאה" : "לתוצאה"} <ArrowLeft size={18} />
          </Btn>
        )}
      </div>
      <p className="mt-4 text-center text-[11px]" style={{ color: COLORS.muted }}>חלק מההגדרות לקוחות מוויקימילון, ברישיון CC BY-SA 4.0</p>
    </SoloScreen>
  );
}
