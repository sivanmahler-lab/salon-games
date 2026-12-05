import { supabase } from "./roomSync";

/* Anonymous usage counts: one row each time a game starts (which game, how it is played, how many players).
   No names and no room codes. Nothing is sent anywhere else, and it is read only on the ?stats page.
   If the table does not exist yet, everything here quietly does nothing. */

export const STATS_SQL = `create table if not exists game_starts (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  game text not null,
  mode text not null,
  players int
);
alter table game_starts enable row level security;
create policy "anyone can add" on game_starts for insert to anon with check (true);
create policy "anyone can read" on game_starts for select to anon using (true);`;

export function trackStart(game, mode, players) {
  try {
    Promise.resolve(supabase.from("game_starts").insert({ game, mode, players: players || null })).catch(() => {});
  } catch (e) { /* no tracking */ }
}

export async function loadStats() {
  const { data, error } = await supabase.from("game_starts").select("game, mode, players, created_at").order("created_at", { ascending: false }).limit(5000);
  if (error) throw error;
  return data || [];
}
