import React, { useEffect, useState } from "react";
import { RefreshCw, ArrowLeft } from "lucide-react";
import { COLORS } from "../../constants/theme";
import { Btn } from "../common/UIComponents";
import { loadLexicon } from "../../data/lexiconStore";
import { practiceStarted } from "../../utils/notify";
import { lsGet, lsSet } from "../../utils/soloHelpers";
import { BigNumber, Note, SoloScreen } from "./SoloUI";
import { Feedback, CountUp, gameColor } from "../common/GameLook";

// the game's identity colour, the same as on its card and title (light or dark version as the look)
const COLOR = () => gameColor("lexicon");

/* Lexicon quiz, to play alone: a foreign word and four definitions, pick the real one.
   The three wrong answers are definitions of other words from the same lexicon. */
const ROUND = 10;
const BEST_KEY = "salon-lexquiz-best";

function shuffle(a) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

/* Wrong answers that look like they could be right, so the quiz cannot be solved without knowing the word.
   Candidates are scored by: words shared with the real definition (same field), a head word that sounds alike
   (same first letters, similar length), and a definition of the same shape (length, one phrase or several).
   easy: any other definition (as before). medium: same shape and sound. hard: also the same field first. */
const STOP = new Set("של את על עם או גם כמו לא כל בין אשר היא הוא זה זו מן אל עד בו בה כי אחד אחת שם".split(" "));
const plain = (w) => w.replace(/[\u0591-\u05C7]/g, "").replace(/[^א-ת ]/g, " ").trim();
const keyWords = (d) => new Set(plain(d).split(/\s+/).map((x) => x.replace(/^[הובלמכש](?=[א-ת]{3})/, "")).filter((x) => x.length >= 3 && !STOP.has(x)));
function likeness(item, o, level) {
  const a = plain(item.w), b = plain(o.w);
  let score = 0;
  if (a[0] === b[0]) score += 2;
  if (a.slice(0, 2) === b.slice(0, 2)) score += 1;
  if (Math.abs(a.length - b.length) <= 2) score += 1;
  const ra = item.d.length / Math.max(1, o.d.length);
  if (ra > 0.6 && ra < 1.6) score += 2;
  if (item.d.includes(",") === o.d.includes(",")) score += 1;
  if (item.d.includes("(") === o.d.includes("(")) score += 1;
  if (level === "hard" && shared(item.d, o.d) > 0) score += 4; // same field (one shared word, not the same meaning)
  return score + Math.random() * 2;
}
// how many content words two definitions share, and whether they say nearly the same thing (a synonym is not a wrong answer)
function shared(a, b) { const ka = keyWords(a); let n = 0; keyWords(b).forEach((k) => { if (ka.has(k)) n += 1; }); return n; }
function sameMeaning(a, b) {
  const n = shared(a, b);
  const m = Math.min(keyWords(a).size, keyWords(b).size);
  return n > 0 && (m === 0 || n / m >= 0.5);
}
let fieldIdx = null;
function fieldIndex(lex) {
  if (fieldIdx && fieldIdx.lex === lex) return fieldIdx.map;
  const map = new Map();
  lex.forEach((o) => keyWords(o.d).forEach((k) => { if (!map.has(k)) map.set(k, []); map.get(k).push(o); }));
  map.forEach((list) => list.sort(() => Math.random() - 0.5));
  fieldIdx = { lex, map };
  return map;
}
function wrongFor(item, lex, level) {
  const out = [];
  if (level === "easy") {
    while (out.length < 3) {
      const o = lex[Math.floor(Math.random() * lex.length)];
      if (o.d !== item.d && !out.includes(o.d)) out.push(o.d);
    }
    return out;
  }
  const pool = [];
  for (let k = 0; k < 600; k++) pool.push(lex[Math.floor(Math.random() * lex.length)]);
  const ka = keyWords(item.d);
  if (level === "hard") { // every definition that shares a word with the real one is a candidate too
    const idx = fieldIndex(lex);
    ka.forEach((k) => (idx.get(k) || []).slice(0, 60).forEach((o) => pool.push(o)));
  }
  return pool
    .filter((o) => o.d !== item.d && o.w !== item.w && !sameMeaning(item.d, o.d))
    .map((o) => ({ d: o.d, s: likeness(item, o, level) }))
    .sort((x, y) => y.s - x.s)
    .reduce((acc, o) => (acc.length < 3 && !acc.includes(o.d) ? [...acc, o.d] : acc), []);
}
function makeRound(lex, level) {
  const picked = shuffle(lex).slice(0, ROUND);
  return picked.map((item) => ({ word: item.w, answer: item.d, options: shuffle([item.d, ...wrongFor(item, lex, level)]) }));
}
const LEVELS = [
  { id: "easy", label: "קל", note: "ההגדרות השגויות אקראיות" },
  { id: "medium", label: "בינוני", note: "הגדרות שגויות שנראות ונשמעות דומה" },
  { id: "hard", label: "קשה", note: "הגדרות שגויות מאותו תחום" },
];
const LEVEL_KEY = "salon-lexquiz-level";

export default function LexiconQuiz({ onBack }) {
  const [qs, setQs] = useState(null);
  const [failed, setFailed] = useState(false);
  const [i, setI] = useState(0);
  const [chosen, setChosen] = useState(null);
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(() => lsGet(LEVEL_KEY) || "hard");
  const bestKey = `${BEST_KEY}-${level}`;
  const [best, setBest] = useState(() => Number(lsGet(`${BEST_KEY}-${lsGet(LEVEL_KEY) || "hard"}`)) || 0);

  const start = (lv = level) => {
    setFailed(false);
    loadLexicon().then((lex) => { setQs(makeRound(lex, lv)); setI(0); setChosen(null); setScore(0); }).catch(() => setFailed(true));
  };
  useEffect(() => { start(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const changeLevel = (lv) => { setLevel(lv); lsSet(LEVEL_KEY, lv); setBest(Number(lsGet(`${BEST_KEY}-${lv}`)) || 0); start(lv); };

  const done = qs && i >= qs.length;
  useEffect(() => {
    if (done && score > best) { setBest(score); lsSet(bestKey, String(score)); }
  }, [done]);

  if (failed) {
    return (
      <SoloScreen title="חידון לקסיקון" onBack={onBack} center>
        <Note>לא הצלחנו לטעון את המילים. בדקו את החיבור לאינטרנט ונסו שוב.</Note>
        <Btn variant="primary" onClick={() => start()}><RefreshCw size={18} /> לנסות שוב</Btn>
      </SoloScreen>
    );
  }
  if (!qs) {
    return <SoloScreen title="חידון לקסיקון" onBack={onBack} center><Note>טוענים מילים...</Note></SoloScreen>;
  }
  if (done) {
    return (
      <SoloScreen title="חידון לקסיקון" onBack={onBack} center>
        <div className="text-lg font-bold" style={{ color: COLORS.text }}>תשובות נכונות</div>
        <BigNumber color={COLOR()}><bdi dir="ltr"><CountUp value={score} />/{qs.length}</bdi></BigNumber>
        <Note>{score >= best && score > 0 ? "שיא חדש!" : `השיא שלך ברמה הזו: ${best} מתוך ${ROUND}`}</Note>
        <LevelPick level={level} onPick={changeLevel} />
        <Btn variant="primary" onClick={() => start()}><RefreshCw size={18} /> סבב חדש</Btn>
      </SoloScreen>
    );
  }

  const q = qs[i];
  const pick = (opt) => {
    if (chosen) return;
    practiceStarted("lexquiz");
    setChosen(opt);
    if (opt === q.answer) setScore((s) => s + 1);
  };
  return (
    <SoloScreen title="חידון לקסיקון" onBack={onBack} right={<span dir="ltr">{i + 1}/{qs.length} · ✓{score}</span>}>
      {/* compact during the round, so the answers and "הבאה" fit on one phone screen without scrolling */}
      <LevelPick level={level} onPick={changeLevel} compact />
      <p className="mt-2 text-center text-sm font-bold" style={{ color: COLORS.muted }}>מה פירוש המילה?</p>
      <div className="mt-1.5 rounded-[28px] px-5 py-4 text-center" style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}` }}>
        <div className="font-extrabold" style={{ color: "#3B2318", fontSize: "clamp(28px, 8vw, 44px)", lineHeight: 1.2 }}>{q.word}</div>
      </div>
      <div className="mt-3 flex flex-col gap-2">
        {q.options.map((opt) => {
          const right = chosen && opt === q.answer;
          const wrong = chosen === opt && opt !== q.answer;
          return (
            <button
              key={opt}
              onClick={() => pick(opt)}
              className={`w-full rounded-2xl border-2 px-4 py-2.5 text-right text-base font-bold transition-all active:scale-[0.98] ${right && chosen === opt ? "salon-pop" : wrong ? "salon-shake" : ""}`}
              style={{
                borderColor: right ? COLORS.emerald : wrong ? COLORS.coral : COLORS.border,
                background: right ? `${COLORS.emerald}22` : wrong ? `${COLORS.coral}22` : COLORS.surface,
                color: COLORS.text,
                opacity: chosen && !right && !wrong ? 0.6 : 1,
              }}
            >
              {right && <span aria-hidden="true">✓ </span>}{wrong && <span aria-hidden="true">✗ </span>}{opt}
              {right && <span className="sr-only"> (התשובה הנכונה)</span>}{wrong && <span className="sr-only"> (הבחירה שלך, לא נכונה)</span>}
            </button>
          );
        })}
      </div>
      {chosen && (
        <div className="mt-3 flex items-center justify-between gap-2">
          <Feedback kind={chosen === q.answer ? "ok" : "bad"}>{chosen === q.answer ? "נכון! +1" : "לא נכון. הנכונה מסומנת ב-✓"}</Feedback>
          <Btn variant="primary" onClick={() => { setI(i + 1); setChosen(null); }}>
            {i + 1 < qs.length ? "הבאה" : "לתוצאה"} <ArrowLeft size={18} />
          </Btn>
        </div>
      )}
      <p className="mt-4 text-center text-[11px]" style={{ color: COLORS.muted }}>חלק מההגדרות לקוחות מוויקימילון, ברישיון CC BY-SA 4.0</p>
    </SoloScreen>
  );
}

function LevelPick({ level, onPick, compact }) {
  return (
    <div className="mt-2 w-full">
      <div className="flex items-center justify-center gap-2" role="group" aria-label="רמת קושי">
        {compact && <span className="text-xs font-bold" style={{ color: COLORS.muted }}>רמה:</span>}
        {LEVELS.map((l) => (
          <button key={l.id} onClick={() => onPick(l.id)} aria-pressed={level === l.id} className="rounded-full border-2 px-4 py-1 text-sm font-black" style={{ minHeight: 44, borderColor: level === l.id ? COLORS.sky : COLORS.border, background: level === l.id ? `${COLORS.sky}22` : "transparent", color: COLORS.text }}>
            {l.label}
          </button>
        ))}
      </div>
      {!compact && <p className="mt-1 text-center text-xs" style={{ color: COLORS.muted }}>{LEVELS.find((l) => l.id === level)?.note}. החלפת רמה מתחילה סבב חדש.</p>}
    </div>
  );
}
