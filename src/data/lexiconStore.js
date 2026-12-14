/* The lexicon is big (about 600KB), so it is loaded in the background after the first screen,
   and not as part of the first download. Everything reads it from here.
   Words from Wiktionary (lexiconWikt.js) are added after the original list, so the
   numbers of the original words stay the same. */
export let LEXICON = [];
let pending = null;
export function loadLexicon() {
  if (LEXICON.length) return Promise.resolve(LEXICON);
  if (!pending) {
    pending = Promise.all([import("./lexicon"), import("./lexiconWikt")]).then(([m, w]) => { LEXICON = m.LEXICON.concat(w.LEXICON_WIKT); return LEXICON; }).catch((e) => { pending = null; throw e; });
  }
  return pending;
}
