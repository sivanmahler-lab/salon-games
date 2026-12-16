import React, { useEffect, useState } from "react";
import { COLORS } from "../../constants/theme";

/* A picture of the character, taken from Wikipedia while the game runs (nothing is stored in the app).
   If no picture is found, or there is no connection, nothing is shown. */
const cache = new Map();

async function query(host, params) {
  const url = `https://${host}/w/api.php?action=query&format=json&origin=*&prop=pageimages&piprop=thumbnail&pithumbsize=500&redirects=1&${params}`;
  const res = await fetch(url);
  const data = await res.json();
  const pages = Object.values(data?.query?.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
  return pages.find((p) => p.thumbnail?.source)?.thumbnail.source || null;
}

export async function findCharacterImage(name) {
  const clean = String(name || "").replace(/\(.*?\)/g, "").trim();
  if (!clean) return null;
  if (cache.has(clean)) return cache.get(clean);
  let src = null;
  try { src = await query("he.wikipedia.org", `titles=${encodeURIComponent(clean)}`); } catch (e) { /* offline */ }
  if (!src) {
    try { src = await query("he.wikipedia.org", `generator=search&gsrlimit=1&gsrsearch=${encodeURIComponent(clean)}`); } catch (e) { /* offline */ }
  }
  cache.set(clean, src);
  return src;
}

// skip: the group's own words (a friend's name, an inside joke) get no picture, since a search could show a stranger.
export default function CharacterPhoto({ name, size = "min(42vw, 30vh)", skip = false }) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    let live = true;
    setSrc(null);
    if (skip) return () => { live = false; };
    findCharacterImage(name).then((s) => { if (live) setSrc(s); });
    return () => { live = false; };
  }, [name, skip]);
  if (!src) return null;
  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setSrc(null)}
      className="rounded-3xl border-2 object-cover shadow-xl"
      style={{ width: size, height: size, borderColor: COLORS.amber, background: COLORS.surface }}
    />
  );
}
