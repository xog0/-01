// Three saved games, kept apart in the browser. The first slot uses the key older versions saved under.
const KEY = 'state-sim-save', ACTIVE = 'state-sim-slot';
export const SLOTS = [1, 2, 3];
const keyOf = n => (n === 1 ? KEY : `${KEY}-${n}`);
export function activeSlot(store) { try { const n = Number(store.getItem(ACTIVE)); return SLOTS.includes(n) ? n : 1; } catch { return 1; } }
export function setActive(store, n) { try { store.setItem(ACTIVE, String(n)); } catch { /* storage blocked */ } }
export function loadSlot(store, n) { try { return JSON.parse(store.getItem(keyOf(n))); } catch { return null; } }
export function saveSlot(store, n, s) { try { store.setItem(keyOf(n), JSON.stringify(s)); } catch { /* storage blocked: play on without saving */ } }
export function clearSlot(store, n) { try { store.removeItem(keyOf(n)); } catch { /* storage blocked */ } }
/** Where a new game goes: an empty slot, else one whose game has ended, else nowhere. */
export function freeSlot(games) { const i = games.findIndex(g => !g), j = games.findIndex(g => g?.over); return i >= 0 ? i + 1 : j >= 0 ? j + 1 : null; }
