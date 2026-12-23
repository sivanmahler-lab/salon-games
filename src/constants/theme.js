import { Users, Flame, Star, PartyPopper, Zap, Brain, Stethoscope, BookOpen, Ghost, Grid3x3, Hand } from "lucide-react";

/* ============================================================================
   SALON (סלון) — theme & static config
============================================================================ */

// The "רטרו חם" look: cream paper, dark brown ink and a few warm colours, on every screen of the site.
export const COLORS = {
  bg: "#F5E6C9",
  bg2: "#EFDDBB",
  surface: "#FFFAEE",
  surfaceAlt: "#F0DFBE",
  border: "#C9B38B",
  emerald: "#1F6B52",
  amber: "#A8452F",
  purple: "#1F4F55",
  coral: "#A5322A",
  sky: "#1F4F55",
  lime: "#4E6B2C",
  butter: "#7F5A12",
  text: "#3B2318",
  muted: "#6A4C3A",
  // text color on top of a colored (accent) background
  ink: "#FFFAEE",
};

export const CATEGORIES = [
  { id: "friday", label: "ערב שישי", icon: Flame },
  { id: "holiday", label: "חג משפחתי", icon: Star },
  { id: "birthday", label: "יום הולדת", icon: PartyPopper },
  { id: "friends", label: "ערב חברים", icon: Users },
];

export const TRAIT_TAGS = [
  "תמיד באיחור", "לא בלי קפה", "המנגל זה הכל", "בדיחות אבא",
  "חפירות בווייז", "איפה המפתחות?", "כל משפט עם הידיים", "דמעות בסרטים",
];

export const AVATAR_COLORS = ["#A9BF9A", "#E6AC45", "#B9CBAA", "#F2CB80", "#A9BF9A", "#E6AC45", "#B9CBAA", "#F2CB80"];

export const GAME_DEFS = [
  { id: "whoami", players: "2 עד 10", max: 10, title: "מי אני?", desc: "דמות ידועה שכולם רואים חוץ ממי שמנחש", icon: Brain, get color() { return COLORS.purple; } },
  { id: "shrink", players: "3 עד 12", max: 12, title: "הפסיכולוג", desc: "לכולם כלל סודי, ואחד מנסה לגלות אותו", icon: Stethoscope, get color() { return COLORS.emerald; } },
  { id: "alias", players: "2 עד 14", max: 14, title: "רמזים", desc: "2 קבוצות, 60 שניות, מסבירים בלי לומר את המילה", icon: Zap, get color() { return COLORS.butter; } },
  { id: "lexicon", players: "2 עד 8", max: 8, title: "לקסיקון", desc: "מילה לועזית אחת, כולם ממציאים לה הגדרה, ומנחשים את האמיתית", icon: BookOpen, get color() { return COLORS.sky; } },
  { id: "imposter", players: "4 עד 10", max: 10, title: "המתחזה", desc: "כולם מקבלים מילה סודית חוץ ממתחזה אחד, ומנסים לחשוף אותו", icon: Ghost, get color() { return COLORS.coral; } },
  { id: "boggle", players: "2 עד 8", max: 8, title: "קוביות", desc: "מוצאים כמה שיותר מילים בלוח האותיות, 90 שניות", icon: Grid3x3, get color() { return COLORS.lime; } },
  { id: "five", players: "3 עד 10", max: 10, title: "החמישייה", desc: "שחקן אחד כותב 5 תשובות על עצמו, וכולם מנסים לקלוע אליהן", icon: Hand, color: "#A8466E" },
];

/* recommended group size for a game, and a gentle note when the room is bigger than that */
export const playersNote = (g, n) =>
  n > g.max ? { over: true, text: `מומלץ עד ${g.max} משתתפים, מחוברים עכשיו ${n}` } : { over: false, text: `מומלץ ל-${g.players} משתתפים` };
