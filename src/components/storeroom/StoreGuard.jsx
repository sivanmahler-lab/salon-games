import React from "react";
import { INK, CREAM, CLAY_DARK, MUSTARD } from "../../art/people";
import { TO_HOME } from "../../utils/nav";

/* If anything in the storeroom or in its game breaks, the door stays closed with a kind note, and the rest of the site goes on.
   Plain on purpose: it uses no drawing and nothing of the game, so it cannot break for the same reason. */
export default class StoreGuard extends React.Component {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <div className="relative z-10 flex min-h-[100dvh] items-center justify-center p-5" style={{ background: "#EBCB98", color: INK }}>
        <section role="status" data-closed="" className="flex w-full flex-col items-center gap-6 rounded-2xl px-6 py-10 text-center" style={{ maxWidth: 760, background: CREAM, border: `5px solid ${INK}` }}>
          <h1 style={{ margin: 0, fontWeight: 800, fontSize: "clamp(2.2rem, 6vw, 4rem)", lineHeight: 1.1, color: CLAY_DARK, textWrap: "balance" }}>המחסן נשאר סגור כרגע</h1>
          <p style={{ margin: 0, fontWeight: 800, fontSize: "clamp(1.3rem, 3vw, 2rem)", lineHeight: 1.35, textWrap: "balance" }}>הדלת קצת נתקעה. בינתיים כל שאר הבית פתוח, ויש במה לשחק. שתהיה שנה טובה!</p>
          <button autoFocus onClick={this.props.onHome} style={{ minHeight: 64, padding: "12px 36px", borderRadius: 14, border: `4px solid ${INK}`, background: MUSTARD, color: INK, fontWeight: 800, fontSize: "clamp(1.3rem, 3vw, 2rem)", cursor: "pointer" }}>{TO_HOME}</button>
        </section>
      </div>
    );
  }
}
