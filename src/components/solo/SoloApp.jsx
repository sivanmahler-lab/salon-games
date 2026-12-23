import React, { useState } from "react";
import { ChevronLeft, Home, HelpCircle } from "lucide-react";
import { Zap, Brain, Stethoscope, BookOpen, Grid3x3 } from "lucide-react";
import { COLORS } from "../../constants/theme";
import { Logo } from "../common/UIComponents";
import HowToPlay from "../common/HowToPlay";
import { trackStart } from "../../utils/stats";
import { soloGameOpened, soloLeft } from "../../utils/notify";
import { useScrollTop, useWarm } from "../../utils/extras";
import { GameTile, GameEdge, gameLook } from "../common/GameLook";
import AliasSolo from "./AliasSolo";
import WhoSolo from "./WhoSolo";
import PsySolo from "./PsySolo";
import LexiconQuiz from "./LexiconQuiz";
import BogglePractice from "./BogglePractice";

const GAMES = [
  { id: "alias", title: "רמזים", desc: "מסבירים מילה בלי להגיד אותה. הקבוצה מנחשת לפני שהזמן נגמר.", meta: "2–4 קבוצות · טיימר · ניקוד", icon: Zap, get color() { return COLORS.butter; } },
  { id: "who", title: "מי אני", desc: "הקבוצה נותנת רמזים, אחד מנחש. מקצועות, אוכל, מקומות, ישראלים ועוד.", meta: "טלפון אחד או כל אחד בטלפון שלו", icon: Brain, get color() { return COLORS.purple; } },
  { id: "psy", title: "הפסיכולוג", desc: "אחד יוצא מהחדר, כולם מסכימים על חוק סודי, והוא צריך לגלות אותו מהתשובות.", meta: "שאלות לדוגמה", icon: Stethoscope, get color() { return COLORS.emerald; } },
];

/* games to play alone, to practise or pass the time */
const ALONE = [
  { id: "lexquiz", title: "חידון לקסיקון", desc: "מילה לועזית וארבע הגדרות. בוחרים את האמיתית, 10 שאלות בסבב.", meta: "לבד · שיא אישי", icon: BookOpen, get color() { return COLORS.sky; } },
  { id: "boggle1", title: "אימון קוביות", desc: "90 שניות על לוח של 16 אותיות. כל מילה נבדקת מול רשימת מילים בעברית.", meta: "לבד · שיא אישי", icon: Grid3x3, get color() { return COLORS.lime; } },
];

/* The one-phone games: one phone in the middle of the room, and everyone around it. */
export default function SoloApp({ onExit, practice }) {
  useWarm(false);
  const [game, setGame] = useState(null); // null | alias | who | psy | lexquiz | boggle1
  const [help, setHelp] = useState(false);
  const backToHub = () => setGame(null);
  useScrollTop(game);

  const fade = (el) => <div key={game} className="salon-in">{el}</div>; // a soft fade into the game
  if (game === "alias") return fade(<AliasSolo onBack={backToHub} />);
  if (game === "who") return fade(<WhoSolo onBack={backToHub} />);
  if (game === "psy") return fade(<PsySolo onBack={backToHub} />);
  if (game === "lexquiz") return fade(<LexiconQuiz onBack={backToHub} />);
  if (game === "boggle1") return fade(<BogglePractice onBack={backToHub} />);

  return (
    <div className="relative z-10 mx-auto flex min-h-screen max-w-md flex-col px-5 pb-12 pt-6 md:max-w-xl">
      <div className="mb-4 flex items-center justify-between">
        <button onClick={() => { soloLeft(); onExit(); }} className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold" style={{ color: COLORS.muted, background: COLORS.surfaceAlt }}>
          <Home size={16} /> חזרה
        </button>
        <Logo />
        <button onClick={() => setHelp(true)} className="flex w-[92px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold" style={{ color: COLORS.text, background: COLORS.surfaceAlt }}>
          <HelpCircle size={16} /> הוראות
        </button>
      </div>

      <h1 className="mt-4 text-3xl font-black" style={{ color: COLORS.text, fontFamily: "Fredoka, Rubik, sans-serif" }}>{practice ? "אימון" : "משחקי סלון"}</h1>
      <p className="mt-1 text-sm" style={{ color: COLORS.muted }}>{practice ? "משחקים לבד ומנסים לשבור את השיא שלך." : "טלפון אחד לכולם. מעבירים אותו בין השחקנים."}</p>

      <div className="mt-6 space-y-3">
        {(practice ? ALONE : GAMES).map((g) => {
          const Icon = g.icon;
          return (
            <button
              key={g.id}
              onClick={() => { trackStart(g.id, "solo", null); soloGameOpened(); setGame(g.id); }}
              className="relative flex w-full items-center gap-4 overflow-hidden rounded-2xl border-2 p-4 pe-6 text-right transition-all active:scale-[0.98]"
              style={{ borderColor: gameLook(g.id)?.color || COLORS.border, background: COLORS.surface }}
            >
              <GameEdge id={g.id} side="left" />
              {gameLook(g.id) ? <GameTile id={g.id} size={48} /> : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl" style={{ background: g.color }}>
                  <Icon size={22} color={COLORS.ink} strokeWidth={2.2} />
                </div>
              )}
              <div className="flex-1">
                <div className="text-lg font-bold" style={{ color: COLORS.text, fontFamily: "Fredoka, Rubik, sans-serif" }}>{g.title}</div>
                <div className="text-xs leading-relaxed" style={{ color: COLORS.muted }}>{g.desc}</div>
                <div className="mt-1 text-[11px]" style={{ color: g.color }}>{g.meta}</div>
              </div>
              <ChevronLeft size={20} color={COLORS.muted} />
            </button>
          );
        })}
      </div>

      {help && <HowToPlay onClose={() => setHelp(false)} />}
    </div>
  );
}
