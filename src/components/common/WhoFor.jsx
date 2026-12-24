import React from "react";
import { INK, PAPER } from "../../art/people";
import { DISPLAY } from "../warm/Art";

/* "למי זה מתאים?": the few words at the top of every lobby, about who the place suits. On the cards floor they are in cards/index.html. */

export const WHO_TITLE = "למי זה מתאים?";
export const WHO = {
  party: "לערב עם חברים, למשפחה ולמסיבה קטנה. כולם מול מסך אחד, וכל אחד עם הטלפון שלו. צוחקים, מנחשים וצוברים נקודות.",
  calm: "לסבים ולסבתות, למשפחה של כמה דורות ולמפגש במועדון. כולם מול מסך אחד, בלי טלפונים, בלי שעון ובלי ניקוד.",
  store: "לכל מי שחוגג את סוף השנה, עם חברים או עם המשפחה. משחקים יחד מול מסך אחד, בלי קוד ובלי הרשמה. אפשר גם לבד.",
  washroom: "למי שרוצה לשחק לבד, בלי לחכות לחברים ובלי לפתוח ערב. נכנסים, בוחרים משחק ומתחילים.",
  kitchen: "למי שעוקב אחרי החדשות, לבד או ביחד. חידה אחת ליום, אותה חידה לכולם. מנחשים, ומשווים עם חברים בכמה רמזים.",
};

// On a phone or a tablet that is held upright. The big screens place the same words on their own picture.
export default function WhoFor({ id }) {
  return (
    <section data-who="" className="rounded-2xl px-4 py-3" style={{ background: PAPER, color: INK, border: `3px solid ${INK}` }}>
      <h2 style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 700, fontSize: "min(2.2rem, 9.4vw)", lineHeight: 1 }}>{WHO_TITLE}</h2>
      <p className="font-bold" style={{ margin: "6px 0 0", fontSize: "min(1.15rem, 4.8vw)", lineHeight: 1.35, textWrap: "pretty" }}>{WHO[id]}</p>
    </section>
  );
}
