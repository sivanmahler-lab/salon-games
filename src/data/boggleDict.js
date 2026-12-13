import { useState, useEffect } from "react";
import { normHeb } from "../game/newGames";

/* Hebrew word list for Boggle (about 300,000 words, with inflections and prefixes).
   It is downloaded only when a Boggle screen opens. A word that is not on the list is
   only marked for the group to decide; nothing is removed automatically.
   Source and licence: public/boggle-words.LICENSE.txt (FrequencyWords, CC BY-SA 4.0). */
let dict = null;
let loading = null;

export function loadBoggleDict() {
  if (dict) return Promise.resolve(dict);
  if (!loading) {
    loading = fetch(`${import.meta.env.BASE_URL}boggle-words.txt`)
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.text(); })
      .then((t) => (dict = new Set(t.split("\n").filter(Boolean))))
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

export const DICT_CREDIT = "רשימת המילים: FrequencyWords מאת Hermit Dave, על בסיס OpenSubtitles, ברישיון CC BY-SA 4.0.";
