import { useState, useEffect } from "react";
import { normHeb } from "../game/newGames";
import { supabase } from "../utils/roomSync";

/* Hebrew word list for Boggle (about 300,000 words, with inflections and prefixes).
   It is downloaded only when a Boggle screen opens. A word that is not on the list is
   only marked for the group to decide; nothing is removed automatically.
   Source and licence: public/boggle-words.LICENSE.txt (FrequencyWords, CC BY-SA 4.0). */
let dict = null;
let common = null; // the 20,000 most common words (the file lists the most common first)
let loading = null;

export function loadBoggleDict() {
  if (dict) return Promise.resolve(dict);
  if (!loading) {
    loading = fetch(`${import.meta.env.BASE_URL}boggle-words.txt`)
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.text(); })
      .then((t) => { const all = t.split("\n").filter(Boolean); common = new Set(all.slice(0, 20000)); return (dict = new Set(all)); })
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

/* Words the host approved during a game ("✓ תקינה"). They are kept in the Supabase table
   boggle_ok_words, shared by everyone, and are never marked again. If the table is missing,
   the approve button stays hidden and nothing else changes. */
const approved = new Set();
let approvedReady = null;
let approveOn = false;
const listeners = new Set();
export function loadApproved() {
  if (!approvedReady) {
    approvedReady = Promise.resolve(supabase.from("boggle_ok_words").select("word").limit(10000))
      .then(({ data, error }) => {
        if (error) return false;
        (data || []).forEach((r) => approved.add(normHeb(r.word)));
        approveOn = true;
        listeners.forEach((f) => f());
        return true;
      })
      .catch(() => false);
  }
  return approvedReady;
}
export const canApprove = () => approveOn;
export const isApproved = (w) => approved.has(normHeb(w));
export function approveWord(w) {
  const n = normHeb(w);
  if (!n || approved.has(n)) return;
  approved.add(n);
  listeners.forEach((f) => f());
  Promise.resolve(supabase.from("boggle_ok_words").insert({ word: n })).catch(() => {});
}
// re-renders the screen when the approved words load or change
export function useApproved() {
  const [, bump] = useState(0);
  useEffect(() => {
    const f = () => bump((n) => n + 1);
    listeners.add(f);
    loadApproved();
    return () => { listeners.delete(f); };
  }, []);
  return approveOn;
}

// true when the list is loaded and the word is not on it (and nobody approved it)
export const notInDict = (d, w) => !!d && !d.has(normHeb(w)) && !isApproved(w);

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
  if (realSet.has(n) || approved.has(n)) return false;
  if (n.length < 4 || !PREFIX.includes(n[0])) return false;
  const rest = n.slice(1);
  return (common || d).has(rest) || maybePrefixed(d, rest);
}

export const DICT_CREDIT = "רשימת המילים: FrequencyWords מאת Hermit Dave, על בסיס OpenSubtitles, ברישיון CC BY-SA 4.0.";
