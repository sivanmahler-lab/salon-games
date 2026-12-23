import React, { useState } from "react";
import { COLORS } from "../../constants/theme";
import { Btn } from "./UIComponents";
import { inRound } from "../../game/evening";
import { TO_LOBBY } from "../../utils/nav";

// A confirmation inside the page (window.confirm is silently blocked in some phone browsers and background tabs).
// `other` is one more way out, between the yes and the no: { label, go }.
export default function AskSheet({ title, text, yes, no, onYes, onNo, other, calm }) {
  return (
    <div className="fixed inset-0 z-[96] flex items-end justify-center bg-[#2B1810]/60 md:items-center" onClick={onNo}>
      <div role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()} className="flex w-full max-w-md flex-col gap-3 rounded-t-3xl border p-5 text-center md:rounded-3xl" style={{ background: COLORS.surface, borderColor: COLORS.border, paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 20px)" }}>
        <div className="text-lg font-black" style={{ color: COLORS.text }}>{title}</div>
        {text && <p className="text-sm leading-relaxed" style={{ color: COLORS.muted }}>{text}</p>}
        <Btn full variant={calm ? "primary" : "danger"} onClick={onYes}>{yes}</Btn>
        {other && <Btn full variant="ghost" onClick={other.go}>{other.label}</Btn>}
        <Btn full variant="ghost" onClick={onNo}>{no}</Btn>
      </div>
    </div>
  );
}

/* "ללובי החברה" takes everyone out of the game, so in the middle of a round it asks first.
   Returns what the button does, and the question to draw. */
export function useToLobby(room, go) {
  const [ask, setAsk] = useState(false);
  const press = () => (inRound(room) ? setAsk(true) : go());
  const sheet = ask && (
    <AskSheet
      title="לעצור באמצע הסיבוב?"
      text="כולם יחזרו ללובי החברה, והסיבוב הזה לא יימשך. הניקוד שכבר נצבר נשמר."
      yes={`כן, ${TO_LOBBY}`}
      no="ממשיכים לשחק"
      onYes={() => { setAsk(false); go(); }}
      onNo={() => setAsk(false)}
    />
  );
  return [press, sheet];
}
