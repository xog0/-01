// Ministers at work: each one chooses a programme from the ministry's list, runs it for a few months, and starts the next, without being told.
import { ORDERS, POSTS, METRICS, GROUPS } from './data.js';
import { clamp, copy, need, playable, rnd, sum, applyFx, report, goodness } from './core.js';
import { taskOf } from './staff.js';
import { workBonus } from './government.js';

export const freshAgenda = () => ({ auto: true, focus: 'needs', jobs: {}, book: {}, log: [], month: { done: 0, failed: 0 } });
const EFFECT = 0.13, NORM = 4;
const POST_IDS = Object.keys(POSTS);

/** The national priority: what ministers weigh more when they choose. */
export const FOCUS = {
  needs: { name: 'الأكثر إلحاحًا', note: 'كل وزير يعالج أسوأ ما عنده', keys: [] },
  people: { name: 'حياة الناس', note: 'رضا الفئات والخدمات والصحة', keys: ['youth', 'workers', 'retirees', 'services', 'health'] },
  growth: { name: 'النمو', note: 'اقتصاد ووظائف وأعمال', keys: ['economy', 'unemployment', 'business', 'inflation', 'education'] },
  order: { name: 'الأمن والنزاهة', note: 'أمن وجيش وفساد أقل', keys: ['security', 'corruption', 'army', 'military', 'threat', 'trust'] },
};

export const programmesOf = (s, post) => ORDERS[post].filter(o => !o.oil || s.country.resource === 'oil');
export const jobOf = (s, post) => { const j = s.agenda.jobs[post]; return j ? { ...j, ...ORDERS[post].find(o => o.id === j.id) } : null; };
const bookOf = (s, post) => (s.agenda.book[post] ??= { done: 0, failed: 0, last: null });

const LOW = { unemployment: [6, 5], inflation: [3, 3], corruption: [20, 20], threat: [25, 20] };
/** How badly the country needs a level to move: about 1 when it is poor, close to nothing when it is fine. */
function want(s, k) {
  if (k in LOW) return Math.max(0.15, (s.metrics[k] - LOW[k][0]) / LOW[k][1]) * (k === 'unemployment' || k === 'inflation' ? 3 : 1);
  if (k in METRICS) return Math.max(0.15, (65 - s.metrics[k]) / 25);
  if (k in GROUPS) return Math.max(0.15, (62 - s.groups[k]) / 18);
  return Math.max(0.1, (55 - (s.blocs[k.slice(5)] ?? 55)) / 30);
}

/** The programme a minister would pick now: never the one just finished. */
export function choose(s, post) {
  const last = s.agenda.book[post]?.last, keys = FOCUS[s.agenda.focus].keys, short = s.treasury < 40;
  const worth = o => sum(Object.entries(o.fx).map(([k, d]) => goodness(k, d) * want(s, k) * (keys.includes(k) ? 3 : keys.length ? 0.6 : 1))) + (o.cost < 0 ? (short ? 12 : -6) : 0);
  return programmesOf(s, post).filter(o => o.id !== last).sort((a, b) => worth(b) - worth(a))[0].id;
}
const monthsFor = o => clamp(Math.round(sum(Object.values(o.fx).map(Math.abs)) / 4) + 1, 2, 5);
function begin(s, post, id, by) { s.agenda.jobs[post] = { id, start: s.month, end: s.month + monthsFor(ORDERS[post].find(o => o.id === id)), by }; }

/** Chance, 0 to 1, that a minister's programme works out: skill, budget and honesty, and a prime minister who follows up. */
export function chance(s, post, strength, by) {
  return clamp(0.2 + s.ministers[post].skill / 220 + clamp(strength / NORM, 0, 2) * 0.13 + workBonus(s) + (by === 'you' ? 0.06 : 0), 0.08, 0.95);
}

export function give(prev, post, id) {
  playable(prev);
  need(Object.hasOwn(POSTS, post) && programmesOf(prev, post).some(o => o.id === id), 'برنامج غير معروف');
  need(prev.budget[post] > 0, 'لا ميزانية لهذه الوزارة');
  const s = copy(prev); begin(s, post, id, 'you'); return s;
}
export function stop(prev, post) { playable(prev); const s = copy(prev); delete s.agenda.jobs[post]; return s; }
export function setFocus(prev, focus) { playable(prev); need(Object.hasOwn(FOCUS, focus), 'أولوية غير معروفة'); const s = copy(prev); s.agenda.focus = focus; return s; }
export function setAuto(prev, auto) { playable(prev); const s = copy(prev); s.agenda.auto = !!auto; return s; }
/** A new minister starts with a clean desk. */
export function clearDesk(s, post) { delete s.agenda.jobs[post]; delete s.agenda.book[post]; }

function finish(s, post, job, strength) {
  const o = ORDERS[post].find(x => x.id === job.id), m = s.ministers[post], book = bookOf(s, post), log = (text, won) => { s.agenda.log = [{ month: s.month, post, text, won }, ...s.agenda.log].slice(0, 24); };
  book.last = job.id; delete s.agenda.jobs[post];
  // A dishonest minister may treat the programme as a private purse.
  if (m.honest < 40 && rnd(s) < 0.16) {
    const lost = Math.round(Math.min(6, Math.max(0, s.treasury) * 0.02)); s.treasury -= lost; applyFx(s, { corruption: 1 });
    book.failed += 1; s.agenda.month.failed += 1; log(`${o.title}: اختفى جزء من المال`, false); return;
  }
  if (rnd(s) < chance(s, post, strength, job.by)) {
    applyFx(s, Object.fromEntries(Object.entries(o.fx).map(([k, d]) => [k, d * EFFECT * (job.by === 'you' ? 1.3 : 1)])));
    if (o.cost < 0) s.treasury -= o.cost / 2;
    m.loyal = clamp(m.loyal + 1); book.done += 1; s.agenda.month.done += 1; log(o.title, true);
  } else { m.loyal = clamp(m.loyal - 0.5); book.failed += 1; s.agenda.month.failed += 1; log(`${o.title}: لم يكتمل`, false); }
}

/** One month of government work. `strength(post)` is what the ministry's budget turns into. */
export function stepAgenda(s, strength) {
  const a = s.agenda; a.month = { done: 0, failed: 0 };
  for (const post of POST_IDS) {
    const away = !!taskOf(s, post), job = a.jobs[post];
    if (job && away) job.end += 1;
    else if (job && job.end <= s.month) finish(s, post, job, strength(post));
    if (!a.jobs[post] && a.auto && !away && s.budget[post] > 0) begin(s, post, choose(s, post), 'self');
  }
  const { done, failed } = a.month;
  if (done >= 4 && done > failed) report(s, `الوزراء ينجزون ${done} برامج هذا الشهر`);
}

export function validAgenda(s) {
  const a = s.agenda, whole = n => Number.isInteger(n) && n >= 0;
  return !!a && typeof a.auto === 'boolean' && Object.hasOwn(FOCUS, a.focus) && !!a.jobs && !!a.book && Array.isArray(a.log)
    && Object.entries(a.jobs).every(([p, j]) => Object.hasOwn(POSTS, p) && ORDERS[p].some(o => o.id === j.id) && Number.isFinite(j.start) && Number.isFinite(j.end))
    && Object.entries(a.book).every(([p, b]) => Object.hasOwn(POSTS, p) && whole(b.done) && whole(b.failed)) && a.log.every(l => Object.hasOwn(POSTS, l.post) && typeof l.text === 'string' && Number.isFinite(l.month)) && !!a.month && whole(a.month.done) && whole(a.month.failed);
}
