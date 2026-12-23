import React, { useEffect, useMemo } from "react";
import { INK, MUSTARD, CREAM, PAPER } from "../../art/people";
import { Face } from "../warm/Art";
import Phone, { Figure } from "../warm/Phone";
import { lookOf } from "../warm/Table";
import { cheer } from "../../utils/extras";

export function computeBadges(players) {
  const badges = {};
  const add = (id, label) => { if (!id) return; badges[id] = badges[id] ? [...badges[id], label] : [label]; };
  if (!players.length) return badges;
  const most = (k) => [...players].sort((a, b) => (b[k] || 0) - (a[k] || 0))[0];
  const byScore = most("score"), byCorrect = most("correct"), bySkips = most("skips"), byDiag = most("diagnosed");
  if (byScore.score > 0) add(byScore.id, "הכי הרבה נקודות");
  if (byCorrect.correct > 0) add(byCorrect.id, "הכי הרבה ניחושים");
  if (bySkips.skips > 0) add(bySkips.id, "הכי הרבה דילוגים");
  if (byDiag.diagnosed > 0) add(byDiag.id, "אבחנה חדה");
  return badges;
}

// The end of the evening on a phone. (On the main screen: HostPodium in HostGames.jsx.)
export function Podium({ players, actions, bar }) {
  const sorted = useMemo(() => [...players].sort((a, b) => b.score - a.score), [players]);
  const badges = computeBadges(players);
  const place = (p) => 1 + sorted.filter((x) => x.score > p.score).length;
  const win = sorted.filter((p) => p.score > 0 && place(p) === 1);
  useEffect(() => { cheer(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Phone name="סוף הערב" right="" peak={win.length > 0} quiet={!win.length} msg={win.length === 1 ? `מקום ראשון: ${win[0].name}!` : win.length ? "תיקו במקום הראשון!" : "ערב נעים, בלי נקודות"} art={win.length ? <Figure player={win[0]} index={players.indexOf(win[0])} pose="yes" /> : null} bar={<div className="space-y-3">{actions}{bar}</div>}>
      <ol className="flex flex-col gap-1.5">
        {sorted.map((p) => (
          <li key={p.id} className="flex items-center gap-2.5 rounded-xl px-3 py-1" style={{ background: win.includes(p) ? MUSTARD : PAPER, color: INK, minHeight: 50 }}>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-extrabold" style={{ background: INK, color: CREAM }}>{place(p)}</span>
            <span className="w-10 shrink-0"><Face look={lookOf(p, players.indexOf(p))} /></span>
            <span className="min-w-0 flex-1 text-lg font-extrabold leading-tight" style={{ overflowWrap: "anywhere" }}>{p.name}{badges[p.id] && <span className="block text-sm font-bold">{badges[p.id].join(", ")}</span>}</span>
            <span className="shrink-0 text-lg font-extrabold">{p.score} נק׳</span>
          </li>
        ))}
      </ol>
    </Phone>
  );
}
