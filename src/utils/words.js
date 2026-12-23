// "שחקן אחד", "5 שחקנים": a number with its noun, never "1 שחקנים".
const NOUNS = {
  player: ["שחקן אחד", "שחקנים"], word: ["מילה אחת", "מילים"], point: ["נקודה אחת", "נקודות"],
  question: ["שאלה אחת", "שאלות"], clue: ["רמז אחד", "רמזים"], miss: ["ניחוש שגוי אחד", "ניחושים שגויים"],
};
export const count = (n, noun) => (n === 1 ? NOUNS[noun][0] : `${n} ${NOUNS[noun][1]}`);
