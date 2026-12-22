import { Users, Flame, Star, PartyPopper, Zap, Brain, Stethoscope, BookOpen, Ghost, Grid3x3, Hand } from "lucide-react";

/* ============================================================================
   SALON (סלון) — theme & static config
============================================================================ */

export const COLORS = {
  bg: "#1F1613",
  bg2: "#261B17",
  surface: "#2C201B",
  surfaceAlt: "#3A2B24",
  border: "#4A3A32",
  emerald: "#8FD3B6",
  amber: "#F2A93B",
  purple: "#C9A7E8",
  coral: "#F2A0A0",
  sky: "#9CC4EC",
  lime: "#B7D98B",
  butter: "#F2C46B",
  text: "#F6EEDF",
  muted: "#CDBFA8",
  // text color on top of a colored (accent) background
  ink: "#1F1613",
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

export const AVATAR_COLORS = ["#C9A7E8", "#F2A0A0", "#8FD3B6", "#F2C46B", "#9CC4EC", "#B7D98B", "#F6B8D1", "#E8C9A0"];

export const GAME_DEFS = [
  { id: "whoami", players: "2 עד 10", max: 10, title: "מי אני?", desc: "דמות ידועה שכולם רואים חוץ ממי שמנחש", icon: Brain, get color() { return COLORS.purple; } },
  { id: "shrink", players: "3 עד 12", max: 12, title: "הפסיכולוג", desc: "לכולם כלל סודי, ואחד מנסה לגלות אותו", icon: Stethoscope, get color() { return COLORS.emerald; } },
  { id: "alias", players: "2 עד 14", max: 14, title: "אליאס", desc: "2 קבוצות, 60 שניות, נציג קבוצה מסביר כמה שיותר מילים בלי לומר אותן", icon: Zap, get color() { return COLORS.butter; } },
  { id: "lexicon", players: "2 עד 8", max: 8, title: "לקסיקון", desc: "מילה לועזית אחת, כולם ממציאים לה הגדרה, ומנחשים את האמיתית", icon: BookOpen, get color() { return COLORS.sky; } },
  { id: "imposter", players: "4 עד 10", max: 10, title: "המתחזה", desc: "כולם מקבלים מילה סודית חוץ ממתחזה אחד, ומנסים לחשוף אותו", icon: Ghost, get color() { return COLORS.coral; } },
  { id: "boggle", players: "2 עד 8", max: 8, title: "בוגל", desc: "לוח של 16 אותיות, 90 שניות, מי מוצא הכי הרבה מילים", icon: Grid3x3, get color() { return COLORS.lime; } },
  { id: "five", players: "3 עד 10", max: 10, title: "החמישייה", desc: "שחקן אחד כותב 5 תשובות על עצמו, וכולם מנסים לקלוע אליהן", icon: Hand, get color() { return COLORS.ink === "#FFFFFF" ? "#A8466E" : "#F6B8D1"; } }, // a deeper pink in light mode, to stay readable
];

/* recommended group size for a game, and a gentle note when the room is bigger than that */
export const playersNote = (g, n) =>
  n > g.max ? { over: true, text: `מומלץ עד ${g.max} משתתפים, מחוברים עכשיו ${n}` } : { over: false, text: `מומלץ ל-${g.players} משתתפים` };
