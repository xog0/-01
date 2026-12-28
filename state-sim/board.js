// The shared weekly board. Each player writes one document of their own; everyone may read them all.
const KEEP_WEEKS = 6;
const within = (ms, p) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);

/** Connects to the board, or resolves null where this page cannot keep shared data. */
export async function openBoard() {
  try {
    const [db, user] = await within(12000, Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]));
    if (!db || !user) return null;
    const id = await user.id();
    return { db, user, id: id || null };
  } catch { return null; }
}

/** Keeps only well-formed results: other players' documents are untrusted. */
export function readRows(docs, week) {
  return docs.map(d => ({ id: d.id, r: d.data()?.weeks?.[week] }))
    .filter(({ r }) => r && Number.isFinite(r.score) && r.score >= 0 && r.score <= 100 && Number.isFinite(r.months) && r.months >= 0 && r.months <= 24)
    .map(({ id, r }) => ({ id, score: Math.round(r.score), months: Math.round(r.months) })).sort((a, b) => b.score - a.score || b.months - a.months).slice(0, 50);
}

export async function loadRows(board, week) {
  const snap = await within(10000, board.db.collection('scores').limit(300).get()), rows = readRows(snap.docs, week);
  const names = rows.length ? await board.user.profiles(rows.map(r => r.id)).catch(() => ({})) : {};
  return rows.map(r => ({ ...r, me: r.id === board.id, name: names[r.id]?.name || (r.id === board.id ? 'أنت' : 'لاعب') }));
}

/** Saves the player's best result of the week. Resolves to false when an earlier result was better. */
export async function publish(board, week, result) {
  const ref = board.db.doc(`scores/${board.id}`), snap = await within(10000, ref.get()), weeks = { ...(snap.exists ? snap.data().weeks : {}) };
  if (weeks[week]?.score >= result.score) return false;
  weeks[week] = { score: result.score, months: result.months };
  for (const w of Object.keys(weeks).sort((a, b) => b - a).slice(KEEP_WEEKS)) delete weeks[w];
  await within(10000, ref.set({ weeks }));
  return true;
}
