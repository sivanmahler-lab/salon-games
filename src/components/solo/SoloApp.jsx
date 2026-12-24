import React, { useContext, useEffect } from "react";
import { soloGameOpened, soloLeft } from "../../utils/notify";
import { useScrollTop } from "../../utils/extras";
import { NavContext } from "../../utils/nav";
import AliasSolo from "./AliasSolo";
import WhoSolo from "./WhoSolo";
import PsySolo from "./PsySolo";
import LexiconQuiz from "./LexiconQuiz";
import BogglePractice from "./BogglePractice";

const GAMES = { alias: AliasSolo, who: WhoSolo, psy: PsySolo, lexquiz: LexiconQuiz, boggle1: BogglePractice };

/* The games without a code: one phone that goes around the room (alias, who, psy), and practice alone (lexquiz, boggle1).
   They are opened from their room on the party floor, and both ways out are at the top of every screen. */
export default function SoloApp({ game }) {
  const nav = useContext(NavContext);
  useScrollTop(game);
  useEffect(() => { soloGameOpened(); }, [game]); // a game is counted when it really starts (utils/notify.js)
  const out = (go) => () => { soloLeft(); go(); };
  const toLobby = out(nav.toLobby);
  const Game = GAMES[game];
  return (
    <NavContext.Provider value={{ toLobby, lobbyName: nav.lobbyName, toHome: out(nav.toHome) }}>
      <div className="salon-in"><Game onBack={toLobby} /></div>
    </NavContext.Provider>
  );
}
