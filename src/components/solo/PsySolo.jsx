import React, { useState } from "react";
import { COLORS } from "../../constants/theme";
import { Btn, PartyCard } from "../common/UIComponents";
import { drawRule, sampleQuestions } from "../../game/psyLogic";
import { Lead, Note, Section, SoloScreen, Stepper } from "./SoloUI";
import { Feedback, CountUp, gameColor } from "../common/GameLook";
import { notifySoloStartOnce } from "../../utils/notify";
import { shrinkHints, shrinkPoints, SHRINK_MAX_CLUES, SHRINK_SCORE_TEXT } from "../../data/shrinkHints";
import { count } from "../../utils/words";

// the game's identity colour, the same as on its card and title (light or dark version as the look)
const COLOR = () => gameColor("shrink");


// The deck of rules lives for the whole visit, so a rule does not come back until all 20 have been used.
let ruleDeck = [];

const STEPS = [
  "מי שמשחק את הפסיכולוג יוצא מהחדר.",
  "מי שנשארו מגלים כאן חוק סודי.",
  "הפסיכולוג חוזר ושואל שאלות. כל אחד עונה לפי החוק.",
  "הפסיכולוג מנחש מה החוק בקול, והקבוצה מאשרת בטלפון אם צדק. אם הצליח, מחליפים תפקידים.",
];

/* The Psychologist: one leaves the room, the rest agree on a secret rule, and the psychologist works it out from the answers. */
export default function PsySolo({ onBack }) {
  const [stage, setStage] = useState("intro"); // intro | ask | rule | hidden | play | judge | reveal
  const [rule, setRule] = useState("");
  const [questions, setQuestions] = useState([]);
  const [asked, setAsked] = useState(0);
  const [clues, setClues] = useState(0);
  const [misses, setMisses] = useState(0);
  const [found, setFound] = useState(false);
  const [total, setTotal] = useState(0); // the psychologists' points in this visit (all rounds)
  const hints = shrinkHints(rule);

  const newRule = () => {
    const r = drawRule(ruleDeck);
    ruleDeck = r.deck;
    setRule(r.rule);
  };

  if (stage === "intro") {
    return (
      <SoloScreen title="הפסיכולוג" onBack={onBack}>
        <Section title="איך משחקים">
          <ol className="space-y-3">
            {STEPS.map((s, i) => (
              <li key={i} className="flex items-start gap-3 text-[15px]" style={{ color: COLORS.text }}>
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black" style={{ background: `${COLOR()}33`, color: COLOR() }}>{i + 1}</span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
        </Section>
        <div className="mt-8"><Btn full variant="success" onClick={() => { notifySoloStartOnce({ id: "psy", game: "הפסיכולוג" }); setStage("ask"); }}>מוכנים, מישהו יוצא</Btn></div>
      </SoloScreen>
    );
  }

  if (stage === "ask") {
    return (
      <SoloScreen title="הפסיכולוג" onBack={onBack} center>
        <Lead color={COLOR()}>לפני שממשיכים</Lead>
        <h2 className="text-5xl font-black" style={{ color: COLORS.text, fontFamily: "Karantina, Heebo, sans-serif" }}>הפסיכולוג מחוץ לחדר?</h2>
        <div className="max-w-[34ch]"><Note>שהוא לא יציץ. החוק יופיע במסך הבא.</Note></div>
        <div className="mt-6 w-full">
          <Btn full variant="success" onClick={() => { newRule(); setStage("rule"); }}>הצג את החוק</Btn>
        </div>
      </SoloScreen>
    );
  }

  if (stage === "rule") {
    return (
      <SoloScreen title="הפסיכולוג" onBack={onBack}>
        <div className="flex flex-1 items-center py-6">
          <PartyCard key={rule} big stampColor={COLOR()} stampLabel="החוק של הסיבוב">{rule}</PartyCard>
        </div>
        <div className="space-y-2.5">
          <Btn full variant="success" onClick={() => setStage("hidden")}>הבנו, מסתירים</Btn>
          <Btn full variant="ghost" onClick={newRule}>חוק אחר</Btn>
        </div>
      </SoloScreen>
    );
  }

  if (stage === "hidden") {
    return (
      <SoloScreen title="הפסיכולוג" onBack={onBack} center>
        <Lead color={COLOR()}>החוק מוסתר</Lead>
        <h2 className="text-5xl font-black" style={{ color: COLORS.text, fontFamily: "Karantina, Heebo, sans-serif" }}>קוראים לפסיכולוג</h2>
        <div className="max-w-[34ch]"><Note>כולם זוכרים את החוק? אפשר להמשיך.</Note></div>
        <div className="mt-6 w-full">
          <Btn full variant="success" onClick={() => { setAsked(0); setClues(0); setMisses(0); setFound(false); setQuestions(sampleQuestions()); setStage("play"); }}>הפסיכולוג חזר</Btn>
        </div>
      </SoloScreen>
    );
  }

  if (stage === "play") {
    return (
      <SoloScreen title="הפסיכולוג" onBack={onBack}>
        <Section title="שאלות לדוגמה">
          <ul className="space-y-2">
            {questions.map((q) => (
              <li key={q} className="rounded-2xl border px-4 py-3" style={{ borderColor: COLORS.border, background: "#FFFAEE", color: COLORS.text }}>{q}</li>
            ))}
          </ul>
          <div className="mt-3"><Btn full variant="ghost" onClick={() => setQuestions(sampleQuestions())}>שאלות אחרות</Btn></div>
        </Section>
        <Section title="שאלות שנשאלו">
          <Stepper value={asked} onMinus={() => setAsked(Math.max(0, asked - 1))} onPlus={() => setAsked(asked + 1)} minusLabel="שאלה אחת פחות" plusLabel="עוד שאלה" />
        </Section>
        <Section title="רמזים לפסיכולוג">
          {hints.slice(0, clues).map((h, i) => (
            <div key={i} className="mb-2 rounded-2xl border px-4 py-2.5 text-right" style={{ borderColor: COLORS.amber, background: `${COLORS.amber}1a`, color: COLORS.text }}><b>רמז {i + 1}:</b> {h}</div>
          ))}
          <Btn full variant="ghost" disabled={clues >= SHRINK_MAX_CLUES} onClick={() => setClues(clues + 1)}>{clues >= SHRINK_MAX_CLUES ? "אין עוד רמזים" : "💡 רמז (מוריד נקודה)"}</Btn>
        </Section>
        {misses > 0 && <div className="mt-4 flex justify-center"><Feedback key={misses} kind="bad">הניחוש לא היה נכון. ממשיכים לשאול.</Feedback></div>}
        <div className="mt-4"><Note>{SHRINK_SCORE_TEXT}</Note></div>
        <div className="mt-6 space-y-2.5">
          <Btn full variant="success" onClick={() => setStage("judge")}>הפסיכולוג מנחש</Btn>
          <Btn full variant="ghost" onClick={() => { setFound(false); setStage("reveal"); }}>מוותרים, חושפים את החוק</Btn>
        </div>
      </SoloScreen>
    );
  }

  if (stage === "judge") {
    return (
      <SoloScreen title="הפסיכולוג" onBack={onBack} center>
        <Lead color={COLOR()}>הפסיכולוג אומר את הניחוש בקול</Lead>
        <div className="max-w-[34ch]"><Note>כל מי שיודע את החוק מחליט: האם הוא צדק? (אפשר לקבל גם ניחוש במילים אחרות, אם הרעיון נכון)</Note></div>
        <div className="grid w-full grid-cols-2 gap-3">
          <Btn variant="danger" onClick={() => { setMisses(misses + 1); setStage("play"); }}>✗ לא צדק</Btn>
          <Btn variant="success" onClick={() => { const pts = shrinkPoints({ found: true, clues, questions: asked }); setFound(true); setTotal(total + pts); setStage("reveal"); }}>✓ צדק</Btn>
        </div>
      </SoloScreen>
    );
  }

  // reveal
  const pts = found ? shrinkPoints({ found: true, clues, questions: asked }) : 0;
  return (
    <SoloScreen title="הפסיכולוג" onBack={onBack}>
      <div className="flex flex-1 flex-col items-center justify-center gap-5 py-6">
        <Feedback kind={found ? "ok" : "bad"}>{found ? "הפסיכולוג גילה את החוק!" : "החוק לא התגלה הפעם"}</Feedback>
        <PartyCard key={rule} big stampColor={COLOR()} stampLabel="החוק היה">{rule}</PartyCard>
        <div className={`text-center text-lg font-black ${pts ? "salon-pop" : ""}`} style={{ color: COLORS.amber }}><CountUp value={pts} /> נקודות לפסיכולוג</div>
        <Note>{asked > 0 ? `${count(asked, "question")}, ` : ""}{count(clues, "clue")}{misses ? `, ${count(misses, "miss")}` : ""}. סך הכול בערב הזה: {count(total, "point")}.</Note>
      </div>
      <div className="space-y-2.5">
        <Btn full variant="success" onClick={() => setStage("ask")}>סיבוב חדש</Btn>
        <Btn full variant="ghost" onClick={onBack}>ללובי החברה</Btn>
      </div>
    </SoloScreen>
  );
}
