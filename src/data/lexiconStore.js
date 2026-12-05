/* The lexicon is big (about 600KB), so it is loaded in the background after the first screen,
   and not as part of the first download. Everything reads it from here. */
export let LEXICON = [];
let pending = null;
export function loadLexicon() {
  if (LEXICON.length) return Promise.resolve(LEXICON);
  if (!pending) {
    pending = import("./lexicon").then((m) => { LEXICON = m.LEXICON; return LEXICON; }).catch((e) => { pending = null; throw e; });
  }
  return pending;
}
