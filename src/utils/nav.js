import { createContext, useContext } from "react";
/* Where the two ways out lead, for the screen we are on. Every screen names them the same: "ללובי החברה" and "לדף הבית".
   `lobbyName`: the name of the way back when the game was opened from another lobby. */
export const NavContext = createContext({});
export const useNav = () => useContext(NavContext);
export const TO_LOBBY = "ללובי החברה";
export const TO_CALM = "ללובי הרגוע";
export const TO_STORE = "למחסן";
export const TO_WASHROOM = "לשירותים";
export const TO_HOME = "לדף הבית";
export const CARDS_URL = "cards/";
// The code of a party evening is 5 digits; the code of a card table is 6 letters and digits.
export const isCardCode = (code) => /^[A-Z0-9]{6}$/.test(String(code || "").trim().toUpperCase());
