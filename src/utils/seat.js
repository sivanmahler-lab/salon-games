/* Which seat this phone holds in a room: { code, name, id }.
   sessionStorage belongs to this one tab and survives a refresh or a locked screen, so the tab reconnects by itself.
   localStorage survives a closed tab too; it is only used to put the same name back on the join form
   (several tabs of one browser can be different players, so it never reconnects anyone by itself). */
const KEY = "salon-seat";
const read = (store) => { try { const v = JSON.parse(store.getItem(KEY) || "null"); return v && v.code && v.id ? v : null; } catch (e) { return null; } };
export const tabSeat = () => (typeof sessionStorage === "undefined" ? null : read(sessionStorage));
export const deviceSeat = () => (typeof localStorage === "undefined" ? null : read(localStorage));
export function saveSeat(seat) {
  try { sessionStorage.setItem(KEY, JSON.stringify(seat)); } catch (e) { /* storage not available */ }
  try { localStorage.setItem(KEY, JSON.stringify(seat)); } catch (e) { /* storage not available */ }
}
export function forgetTabSeat() { try { sessionStorage.removeItem(KEY); } catch (e) { /* storage not available */ } }
export function forgetSeat() {
  forgetTabSeat();
  try { localStorage.removeItem(KEY); } catch (e) { /* storage not available */ }
}
