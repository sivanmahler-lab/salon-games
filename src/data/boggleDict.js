import { useState, useEffect } from "react";
import { normHeb } from "../game/newGames";

/* Hebrew word list for Boggle (about 300,000 words, with inflections and prefixes).
   It is downloaded only when a Boggle screen opens. A word that is not on the list is
   only marked for the group to decide; nothing is removed automatically.
   Source and licence: public/boggle-words.LICENSE.txt (FrequencyWords, CC BY-SA 4.0). */
// Real words that the list lacks (it comes from film subtitles). To add a word, write it here without vowel marks.
const MISSING_WORDS = `
הסלל הסליל הסלילו הסללתי הסללנו הסללה הסללת הסללות להסליל מסליל מסלילה מסלילים מסלילות
אסליל יסליל תסליל נסליל יסלילו תסלילו הוסלל מוסלל מוסללת מוסללים סלילות
הדגרה הנבטה הנגשה הצנעה השחרה השטחה לחלוח סלסל איזוב חמציץ ירקון כורכר לוטם מטווה סתוונית
`.trim().split(/\s+/);
let dict = null;
let common = null; // the 20,000 most common words (the file lists the most common first)
let loading = null;

export function loadBoggleDict() {
  if (dict) return Promise.resolve(dict);
  if (!loading) {
    loading = fetch(`${import.meta.env.BASE_URL}boggle-words.txt`)
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.text(); })
      .then((t) => {
        const all = t.split("\n").filter(Boolean);
        const top = all.slice(0, 20000);
        common = new Set(top);
        return (dict = new Set([...all, ...MISSING_WORDS.map(normHeb)]));
      })
      .catch(() => { loading = null; return null; });
  }
  return loading;
}

export function useBoggleDict() {
  const [d, setD] = useState(dict);
  useEffect(() => {
    let live = true;
    if (!dict) loadBoggleDict().then((x) => { if (live && x) setD(x); });
    return () => { live = false; };
  }, []);
  return d;
}

export const commonWords = () => common;

/* Forms that look odd as a Boggle answer: three vowel letters in a row (גאלאווי), doubled ו or י next to another
   vowel letter, or a word ending in -ותי / -אותי built on a noun (לגאוותי). Used only to keep such words out of the
   "words you missed" suggestions and the board check; a player's own word is never removed for this. */
export function isOddForm(w) {
  const n = normHeb(w);
  if (/[אהוי]{3}/.test(n)) return true;
  if (/(וו|יי)[אהוי]|[אהוי](וו|יי)/.test(n)) return true;
  if (n.length >= 6 && /(ותי|אותי)$/.test(n) && PREFIX.includes(n[0])) return true;
  return false;
}

// true when the list is loaded and the word is not on it
export const notInDict = (d, w) => !!d && !d.has(normHeb(w));

// The house rule: a word made of a prefix letter (א ה ו י ב כ ל מ) plus another word does not count.
// The list cannot tell המולה from ה + מולה, so such words are only marked ("maybe a prefix")
// for the group to decide, and are never suggested as missed words. The rest of the word is
// looked up among common words only, so rare look-alikes (מ + ולה) don't mark real words.
const PREFIX = "אהויבכלמ";
// Real words that only look like a prefix plus another word. These are never marked.
// To add a word, write it here without vowel marks.
const REAL_WORDS = `
יקיר המולה ידיעה לילה אולי אדון אדום אדמה אהבה אחות אסיר ימין ימים ימינה
מקום מקרה מקרים מספר מספרים מחשב מכתב מערכת מידע משחק משחקים משרד מעבר מראה מבצע
מפתח מפתחות מחקר מטרה מקור מעשה מכשיר מסיבה מעמד מכונית מצב מצלמה מטבח מלון מעיל
מזל מכנסיים מגדל מדבר מרפסת מנורה מלאך מעגל מסלול משפט משפחה מכשול מסגרת מזרח מערב
כדור כמות כחול כפול כלב כסף כוכב כביש כיתה כריך
בירה בחור בחורה בחורים ברכה בריכה בגד בקבוק בניין
הדר הרגל הנהלה הבדל הגנה הסבר הצעה הפתעה השפעה הודעה הזמנה הלוואה הרצאה
`.trim().split(/\s+/);
let realSet = null;
export function maybePrefixed(d, w) {
  if (!d) return false;
  if (!realSet) realSet = new Set(REAL_WORDS.map(normHeb));
  const n = normHeb(w);
  if (realSet.has(n)) return false;
  if (n.length < 4 || !PREFIX.includes(n[0])) return false;
  const rest = n.slice(1);
  return (common || d).has(rest) || maybePrefixed(d, rest);
}

export const DICT_CREDIT = "רשימת המילים: FrequencyWords מאת Hermit Dave, על בסיס OpenSubtitles, ברישיון CC BY-SA 4.0.";
