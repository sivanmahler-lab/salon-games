import { useState, useEffect } from "react";
import { normHeb } from "../game/newGames";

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

// true when the list is loaded and the word is not on it
export const notInDict = (d, w) => !!d && !d.has(normHeb(w));

// The house rule: a word made of a prefix letter (א ה ו י ב כ ל מ) plus another word does not count.
// The list cannot tell המולה from ה + מולה, so such words are only marked ("maybe a prefix")
// for the group to decide, and are never suggested as missed words. The rest of the word is
// looked up among common words only, so rare look-alikes (מ + ולה) don't mark real words.
const PREFIX = "אהויבכלמ";
export function maybePrefixed(d, w) {
  if (!d) return false;
  const n = normHeb(w);
  if (n.length < 4 || !PREFIX.includes(n[0])) return false;
  const rest = n.slice(1);
  return (common || d).has(rest) || maybePrefixed(d, rest);
}

export const DICT_CREDIT = "רשימת המילים: FrequencyWords מאת Hermit Dave, על בסיס OpenSubtitles, ברישיון CC BY-SA 4.0.";
