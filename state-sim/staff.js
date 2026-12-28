// Appointed officials and missions. Ministers can be sent on missions too.
import { OFFICES, MISSIONS, DOMAINS, BLOCS } from './data.js';
import { clamp, copy, sum, rnd, between, need, playable, applyFx, report, makePerson, boundFx, priceOf } from './core.js';

export const MAX_STAFF = 20, GAIN_MONTHS = 12;
const CANDIDATES = 3;
const FIELD_OF_POST = { economy: 'economy', security: 'security', education: 'education', health: 'health', justice: 'justice', media: 'media' };

export const freshStaff = () => ({ staff: [], search: null, tasks: [], results: [], gains: [] });
export const officeOf = id => OFFICES.find(o => o.id === id);
export const missionOf = id => MISSIONS.find(m => m.id === id);
const staffId = who => (String(who).startsWith('staff:') ? Number(who.slice(6)) : null);

/** A minister (by post) or an appointed official (by `staff:<id>`), or null. */
export const personOf = (s, who) => (Object.hasOwn(s.ministers, who) ? s.ministers[who] : s.staff.find(p => p.id === staffId(who)) ?? null);
export const fieldOf = (s, who) => FIELD_OF_POST[who] ?? personOf(s, who)?.domain;
export const taskOf = (s, who) => s.tasks.find(t => t.who === who) ?? null;
export const salaryOf = p => 0.2 + p.skill / 250;
export const salaries = s => sum(s.staff.map(salaryOf));

/** Officials shift levels a little by skill; finished missions keep half their effect for a year. */
export function staffMod(s, k) {
  const posts = sum(s.staff.map(p => ((p.office ? officeOf(p.office).mods : DOMAINS[p.domain].mods)[k] ?? 0) * (p.skill / 70)));
  return posts + clamp(sum(s.gains.map(g => (g.fx[k] ?? 0) * 0.5)), -10, 10);
}

// ---------- Posts ----------

export function cannotSearch(s, office) {
  if (s.over) return 'انتهت اللعبة';
  if (office && s.staff.some(p => p.office === office)) return 'المنصب مشغول';
  // The research chief has a seat of their own, so a full team never blocks the lab.
  if (office !== 'research' && s.staff.filter(p => p.office !== 'research').length >= MAX_STAFF) return `عيّنت ${MAX_STAFF} مسؤولًا، وهذا الحد. أعفِ أحدهم أولًا`;
  return null;
}

/** Opens a post: an office id from the list, or `{title, domain}` for one the player invents. */
export function search(prev, what) {
  const own = typeof what === 'object' && what !== null, office = own ? null : officeOf(what);
  const title = own ? String(what.title ?? '').trim().slice(0, 40) : office?.name, domain = own ? what.domain : office?.domain;
  need(title, 'اكتب اسم المنصب');
  need(Object.hasOwn(DOMAINS, domain), 'اختر مجال المنصب');
  const why = cannotSearch(prev, office?.id);
  need(!why, why);
  const s = copy(prev);
  s.search = { office: office?.id ?? null, title, domain, list: [] };
  while (s.search.list.length < CANDIDATES) s.search.list.push(makePerson(s));
  return s;
}

export function endSearch(prev) { const s = copy(prev); s.search = null; return s; }

export function hire(prev, i) {
  playable(prev);
  const p = prev.search?.list[i];
  need(p, 'مرشح غير موجود');
  const why = cannotSearch(prev, prev.search.office);
  need(!why, why);
  const s = copy(prev), { office, title, domain } = s.search;
  s.serial += 1;
  s.staff.push({ ...s.search.list[i], id: s.serial, office, title, domain, since: s.month, loyal: clamp(p.loyal + 8) });
  s.search = null;
  applyFx(s, { [`bloc:${p.bloc}`]: 3 });
  report(s, `تعيين ${p.name}: ${title}`);
  return s;
}

function remove(s, id) {
  const p = s.staff.find(x => x.id === id);
  s.staff = s.staff.filter(x => x !== p);
  dropTask(s, `staff:${id}`);
  delete s.chats[`staff:${id}`];
  s.reports = s.reports.filter(r => r.who !== `staff:${id}`);
  return p;
}

export function dismissStaff(prev, id) {
  playable(prev);
  need(prev.staff.some(p => p.id === Number(id)), 'لا أحد في هذا المنصب');
  const s = copy(prev), p = remove(s, Number(id));
  applyFx(s, { [`bloc:${p.bloc}`]: -3 });
  report(s, `إعفاء ${p.name} من منصب ${p.title}`);
  return s;
}

// ---------- Missions ----------

export function dropTask(s, who) { s.tasks = s.tasks.filter(t => t.who !== who); }

/** Turns a mission in the player's own words (or Claude's reading of it) into one the game accepts, or null. */
export function normalizeMission(s, raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.title !== 'string' || !raw.title.trim() || !raw.fx || typeof raw.fx !== 'object') return null;
  const fx = boundFx(raw.fx), size = sum(Object.values(fx).map(Math.abs));
  if (!size) return null;
  return {
    id: null, title: raw.title.trim().slice(0, 80), domain: Object.hasOwn(DOMAINS, raw.domain) ? raw.domain : 'people',
    months: Math.round(clamp(Number.isFinite(raw.months) ? raw.months : 3, 1, 8)), hard: size > 12 ? 3 : size > 6 ? 2 : 1,
    cost: Math.round(clamp(Math.max(Number.isFinite(raw.cost) ? raw.cost : 0, priceOf(fx) * 0.8), 1, 60)), fx,
  };
}

const read = (s, mission) => (typeof mission === 'string' ? missionOf(mission) ?? null : normalizeMission(s, mission));

/** Chance of full success. A failure can still be a partial result. */
export function odds(s, who, mission) {
  const m = read(s, mission), p = personOf(s, who);
  return clamp(0.42 + p.skill * 0.0045 + (fieldOf(s, who) === m.domain ? 0.14 : -0.06) + (p.loyal - 50) / 500 - m.hard * 0.09, 0.1, 0.95);
}

export function cannotAssign(s, who, mission) {
  if (s.over) return 'انتهت اللعبة';
  if (!personOf(s, who)) return 'لا أحد في هذا المنصب';
  if (taskOf(s, who)) return 'في مهمة الآن';
  const m = read(s, mission);
  if (!m) return 'مهمة غير واضحة';
  if (m.id && s.tasks.some(t => t.mission === m.id)) return 'هناك من ينفذ هذه المهمة';
  if (m.special === 'reconcile' && !s.feud) return 'لا يوجد خلاف الآن';
  if (m.special === 'debts' && s.debt < 20) return 'لا دين كبير للتفاوض عليه';
  if (m.special === 'rush' && !s.invest.works.some(w => !w.done)) return 'لا مشاريع قيد الإنشاء';
  return s.treasury < m.cost ? `يحتاج ${m.cost} مليار` : null;
}

export function assign(prev, who, mission) {
  const why = cannotAssign(prev, who, mission);
  need(!why, why);
  const s = copy(prev), m = read(s, mission);
  s.treasury -= m.cost;
  s.tasks.push({ who, mission: m.id, title: m.title, domain: m.domain, cost: m.cost, fx: m.fx, hard: m.hard, start: s.month, end: s.month + m.months });
  report(s, `${personOf(s, who).name} في مهمة: ${m.title}`);
  return s;
}

export function recall(prev, who) {
  playable(prev);
  need(taskOf(prev, who), 'لا مهمة جارية');
  const s = copy(prev), t = taskOf(s, who);
  dropTask(s, who);
  report(s, `استدعاء ${personOf(s, who).name} قبل إتمام مهمة: ${t.title}`);
  return s;
}

const scaled = (fx, k) => Object.fromEntries(Object.entries(fx).map(([key, v]) => [key, v * k]));

/** Effects beyond plain numbers. Returns a short note for the report. */
const SPECIAL = {
  reconcile: s => { s.feud = null; for (const m of Object.values(s.ministers)) m.loyal = clamp(m.loyal + 5); return 'انتهى الخلاف بين الوزراء'; },
  debts: (s, k) => { const cut = Math.round(s.debt * 0.12 * k); s.debt -= cut; return `شُطب ${cut} مليار من الدين`; },
  recover: (s, k) => { const v = Math.round(between(s, 25, 60) * k); s.treasury += v; return `عاد ${v} مليار إلى الخزينة`; },
  funds: (s, k) => { const v = Math.round(between(s, 30, 70) * k); s.treasury += v; return `استثمارات بقيمة ${v} مليار`; },
  hunt: s => {
    if (s.plot) { s.plot.known = true; return `كُشفت مؤامرة يقودها ${s.ministers[s.plot.leader].name}`; }
    for (const m of Object.values(s.ministers)) m.known = true;
    return 'لا مؤامرة، لكن نزاهة كل الوزراء صارت معروفة';
  },
  rush: (s, k) => { const n = k < 1 ? 1 : 3; for (const w of s.invest.works) if (!w.done) w.months = Math.max(w.progress + 1, w.months - n); return 'المشاريع قيد الإنشاء ستنتهي أبكر'; },
};

function finish(s, t) {
  const p = personOf(s, t.who), chance = odds(s, t.who, t.mission ?? { ...t, months: 1 }), luck = rnd(s);
  const grade = luck < chance ? 'win' : luck < chance + (1 - chance) * 0.55 ? 'part' : 'fail', k = { win: 1, part: 0.45, fail: 0 }[grade];
  let note = '';
  if (k) {
    const fx = scaled(t.fx, k), special = missionOf(t.mission)?.special;
    applyFx(s, fx);
    s.gains.push({ fx, until: s.month + GAIN_MONTHS });
    if (special) note = SPECIAL[special](s, k);
  } else applyFx(s, { trust: -2 });
  if (p.honest < 40 && rnd(s) < 0.35) {
    applyFx(s, { corruption: 2 });
    note = [note, 'وفواتير المهمة تثير الشكوك'].filter(Boolean).join('، ');
  }
  p.loyal = clamp(p.loyal + (grade === 'win' ? 5 : grade === 'part' ? 1 : -4));
  if (grade === 'win') p.skill = clamp(p.skill + 2);
  const word = { win: 'نجاح', part: 'نجاح جزئي', fail: 'فشل' }[grade];
  s.results = [{ month: s.month, name: p.name, title: t.title, grade, note }, ...s.results].slice(0, 12);
  report(s, `${word}: ${t.title}${note ? `. ${note}` : ''}`);
}

export function stepStaff(s) {
  for (const t of s.tasks.filter(t => t.end <= s.month)) finish(s, t);
  s.tasks = s.tasks.filter(t => t.end > s.month);
  s.gains = s.gains.filter(g => g.until > s.month);
  for (const p of s.staff.slice()) {
    p.loyal = clamp(p.loyal - p.ambition / 110 + 0.35);
    if (p.loyal < 8) { remove(s, p.id); report(s, `استقالة ${p.name} من منصب ${p.title}`); }
  }
}

export function validStaff(s) {
  const person = p => typeof p.name === 'string' && p.bloc in BLOCS && ['skill', 'honest', 'loyal', 'ambition'].every(k => Number.isFinite(p[k]));
  const plain = fx => !!fx && Object.keys(boundFx(fx)).length === Object.keys(fx).length;
  return [s.staff, s.tasks, s.results, s.gains].every(Array.isArray)
    && s.staff.every(p => person(p) && Number.isFinite(p.id) && typeof p.title === 'string' && Object.hasOwn(DOMAINS, p.domain) && (p.office === null || !!officeOf(p.office)))
    && (s.search === null || (Array.isArray(s.search.list) && s.search.list.every(person) && typeof s.search.title === 'string' && Object.hasOwn(DOMAINS, s.search.domain)))
    && s.tasks.every(t => personOf(s, t.who) && typeof t.title === 'string' && Object.hasOwn(DOMAINS, t.domain) && plain(t.fx) && Number.isFinite(t.end) && Number.isFinite(t.start) && (t.mission === null || !!missionOf(t.mission)))
    && s.results.every(r => typeof r.title === 'string' && typeof r.name === 'string' && typeof r.note === 'string' && ['win', 'part', 'fail'].includes(r.grade) && Number.isFinite(r.month))
    && s.gains.every(g => plain(g.fx) && Number.isFinite(g.until));
}
