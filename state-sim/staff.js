// Appointed officials and missions. Ministers can be sent on missions too.
import { POSTS, OFFICES, MISSIONS, DOMAINS, BLOCS } from './data.js';
import { clamp, copy, sum, rnd, between, need, playable, applyFx, report, makePerson, boundFx, priceOf } from './core.js';

export const MAX_STAFF = 20, GAIN_MONTHS = 12;
const CANDIDATES = 3;

export const freshStaff = () => ({ staff: [], search: null, tasks: [], results: [], gains: [], hiring: freshHiring() });
export const officeOf = id => OFFICES.find(o => o.id === id);
export const missionOf = id => MISSIONS.find(m => m.id === id);
const staffId = who => (String(who).startsWith('staff:') ? Number(who.slice(6)) : null);

/** A minister (by post) or an appointed official (by `staff:<id>`), or null. */
export const personOf = (s, who) => (Object.hasOwn(s.ministers, who) ? s.ministers[who] : s.staff.find(p => p.id === staffId(who)) ?? null);
export const fieldOf = (s, who) => (Object.hasOwn(POSTS, who) ? POSTS[who].field : null) ?? personOf(s, who)?.domain;
export const taskOf = (s, who) => s.tasks.find(t => t.who === who) ?? null;
/** A month's pay in billions: between half a million and a million and a half. */
export const salaryOf = p => (0.5 + p.skill / 100) / 1000;
export const salaries = s => sum([...s.staff, ...Object.values(s.ministers)].map(salaryOf));

/** Officials shift levels a little by skill; finished missions keep half their effect for a year. */
export function staffMod(s, k) {
  const posts = sum(s.staff.map(p => ((p.office ? officeOf(p.office).mods : DOMAINS[p.domain].mods)[k] ?? 0) * (p.skill / 70)));
  return posts + clamp(sum(s.gains.map(g => (g.fx[k] ?? 0) * 0.5)), -10, 10);
}

// ---------- Posts ----------

/** The research chief and the prime minister have seats of their own. */
const seated = s => s.staff.filter(p => !['research', 'premier'].includes(p.office)).length;

export function cannotSearch(s, office) {
  if (s.over) return 'انتهت اللعبة';
  if (officeOf(office)?.vote) return 'يحتاج ثقة البرلمان، من صفحة السياسة';
  if (office && s.staff.some(p => p.office === office)) return 'المنصب مشغول';
  // The research chief has a seat of their own, so a full team never blocks the lab.
  if (office !== 'research' && seated(s) >= MAX_STAFF) return `عيّنت ${MAX_STAFF} مسؤولًا، وهذا الحد. أعفِ أحدهم أولًا`;
  return null;
}

// What "best" means; the player picks one.
export const RULES = {
  balance: { name: 'توازن', note: 'كفاءة وولاء معًا', score: p => p.skill * 0.6 + p.loyal * 0.4 - Math.max(0, p.ambition - 70) * 0.3 },
  skill: { name: 'الأكفأ', note: 'الكفاءة أولًا', score: p => p.skill + p.loyal * 0.15 },
  loyal: { name: 'الأوفى', note: 'الولاء أولًا', score: p => p.loyal + p.skill * 0.15 - p.ambition * 0.15 },
};
const freshHiring = () => ({ auto: false, by: 'balance', reviewed: -1, log: [] });
export const recruiterOf = s => s.staff.find(p => p.office === 'recruiter') ?? null;
export const scoreOf = (s, p) => RULES[s.hiring.by].score(p);
/** Index of the best candidate in a list. */
export const bestOf = (s, list) => list.reduce((best, p, i) => (scoreOf(s, p) > scoreOf(s, list[best]) ? i : best), 0);

/** Candidates for a post, best first when a head of appointments sorts them: a better one looks at more people. */
function candidates(s) {
  const boss = recruiterOf(s), list = [];
  while (list.length < CANDIDATES + (boss ? 1 + Math.floor(boss.skill / 20) : 0)) { s.search.list.push(makePerson(s)); list.push(s.search.list.at(-1)); }
  return boss ? list.sort((a, b) => scoreOf(s, b) - scoreOf(s, a)).slice(0, CANDIDATES) : list;
}
const open = (s, post) => { s.search = { office: post.office ?? null, title: post.title, domain: post.domain, list: [] }; s.search.list = candidates(s); };
function place(s, p) {
  const { office, title, domain } = s.search;
  s.serial += 1; s.search = null;
  s.staff.push({ ...p, id: s.serial, office, title, domain, since: s.month, loyal: clamp(p.loyal + 8) });
  applyFx(s, { [`bloc:${p.bloc}`]: 3 });
  return s.staff.at(-1);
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
  open(s, { office: office?.id, title, domain });
  return s;
}

export function endSearch(prev) { const s = copy(prev); s.search = null; return s; }

export function hire(prev, i) {
  playable(prev);
  need(prev.search?.list[i], 'مرشح غير موجود');
  const why = cannotSearch(prev, prev.search.office);
  need(!why, why);
  const s = copy(prev), p = place(s, s.search.list[i]);
  report(s, `تعيين ${p.name}: ${p.title}`);
  return s;
}

// ---------- The head of appointments ----------

const NO_BOSS = 'عيّن رئيس ديوان التعيينات أولًا';
const note = (s, text) => { s.hiring.log = [{ month: s.month, text }, ...s.hiring.log].slice(0, 8); };
/** Posts from the list that nobody holds and that still fit in the team. */
export function vacancies(s) {
  let room = MAX_STAFF - seated(s);
  return OFFICES.filter(o => o.id !== 'recruiter' && !o.vote && !s.staff.some(p => p.office === o.id) && (o.id === 'research' || room-- > 0));
}
/** Finds and hires the best person for a post in one step. The head of appointments can be hired this way without one. */
export function appointBest(prev, id) {
  need(id === 'recruiter' || recruiterOf(prev), NO_BOSS);
  const s = search(prev, id);
  return hire(s, bestOf(s, s.search.list));
}
export const cannotFill = s => (s.over ? 'انتهت اللعبة' : !recruiterOf(s) ? NO_BOSS : vacancies(s).length ? null : 'لا مناصب شاغرة');
function fill(s, posts) {
  const kept = s.search;
  const names = posts.map(o => { open(s, { office: o.id, title: o.title ?? o.name, domain: o.domain }); const p = place(s, s.search.list[0]); note(s, `${p.title}: ${p.name}، كفاءة ${p.skill}`); return p; });
  s.search = kept && (kept.office === null || !s.staff.some(p => p.office === kept.office)) ? kept : null;
  return names;
}
export function fillAll(prev) {
  const why = cannotFill(prev);
  need(!why, why);
  const s = copy(prev), done = fill(s, vacancies(s));
  report(s, done.length === 1 ? `ديوان التعيينات: ${done[0].name} في منصب ${done[0].title}` : `ديوان التعيينات يملأ المناصب الشاغرة: ${done.length}`);
  return s;
}

const CLEARLY = 8;
export const cannotReview = s => (s.over ? 'انتهت اللعبة' : !recruiterOf(s) ? NO_BOSS : s.hiring.reviewed === s.month ? 'مراجعة واحدة في الشهر' : s.staff.length < 2 ? 'لا أحد في الفريق بعد' : null);
/** Compares everyone in the team with fresh candidates and replaces those who are clearly weaker. */
export function reviewTeam(prev) {
  const why = cannotReview(prev);
  need(!why, why);
  const s = copy(prev), kept = s.search; let changed = 0;
  s.hiring.reviewed = s.month;
  for (const p of s.staff.filter(x => !['recruiter', 'premier'].includes(x.office) && !taskOf(s, `staff:${x.id}`))) {
    open(s, p);
    const better = s.search.list[0];
    if (scoreOf(s, better) < scoreOf(s, p) + CLEARLY) continue;
    dropPerson(s, p.id); applyFx(s, { [`bloc:${p.bloc}`]: -3 });
    const n = place(s, better); changed += 1;
    note(s, `${n.title}: ${n.name} (${n.skill}) بدل ${p.name} (${Math.round(p.skill)})`);
  }
  s.search = kept;
  report(s, changed ? `ديوان التعيينات يراجع الفريق ويستبدل ${changed}` : 'ديوان التعيينات يراجع الفريق: الموجودون هم الأفضل');
  return s;
}

export function setHiring(prev, { auto, by }) {
  playable(prev);
  need(by === undefined || Object.hasOwn(RULES, by), 'طريقة غير معروفة');
  const s = copy(prev);
  if (by !== undefined) s.hiring.by = by;
  if (auto !== undefined) s.hiring.auto = !!auto;
  return s;
}

export function dropPerson(s, id) {
  const p = s.staff.find(x => x.id === id);
  s.staff = s.staff.filter(x => x !== p);
  dropTask(s, `staff:${id}`);
  delete s.chats[`staff:${id}`];
  s.reports = s.reports.filter(r => r.who !== `staff:${id}`);
  return p;
}

export function dismissStaff(prev, id) {
  playable(prev);
  const who = prev.staff.find(p => p.id === Number(id));
  need(who, 'لا أحد في هذا المنصب');
  need(who.office !== 'premier', 'إقالة رئيس الوزراء من صفحة السياسة');
  const s = copy(prev), p = dropPerson(s, Number(id));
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
  const left = [];
  for (const p of s.staff.slice()) {
    p.loyal = clamp(p.loyal - p.ambition / 110 + 0.35);
    if (p.loyal < 8) { dropPerson(s, p.id); report(s, `استقالة ${p.name} من منصب ${p.title}`); if (!p.office) left.push(p); }
  }
  if (!s.hiring.auto || !recruiterOf(s) || s.treasury <= 0) return;
  const done = fill(s, [...left.map(p => ({ title: p.title, domain: p.domain })), ...vacancies(s)].slice(0, MAX_STAFF));
  if (done.length) report(s, `ديوان التعيينات يملأ المناصب الشاغرة: ${done.length}`);
}

export function validStaff(s) {
  const person = p => typeof p.name === 'string' && p.bloc in BLOCS && ['skill', 'honest', 'loyal', 'ambition'].every(k => Number.isFinite(p[k]));
  const plain = fx => !!fx && Object.keys(boundFx(fx)).length === Object.keys(fx).length;
  return [s.staff, s.tasks, s.results, s.gains].every(Array.isArray)
    && s.staff.every(p => person(p) && Number.isFinite(p.id) && typeof p.title === 'string' && Object.hasOwn(DOMAINS, p.domain) && (p.office === null || !!officeOf(p.office)))
    && (s.search === null || (Array.isArray(s.search.list) && s.search.list.every(person) && typeof s.search.title === 'string' && Object.hasOwn(DOMAINS, s.search.domain)))
    && s.tasks.every(t => personOf(s, t.who) && typeof t.title === 'string' && Object.hasOwn(DOMAINS, t.domain) && plain(t.fx) && Number.isFinite(t.end) && Number.isFinite(t.start) && (t.mission === null || !!missionOf(t.mission)))
    && s.results.every(r => typeof r.title === 'string' && typeof r.name === 'string' && typeof r.note === 'string' && ['win', 'part', 'fail'].includes(r.grade) && Number.isFinite(r.month))
    && s.gains.every(g => plain(g.fx) && Number.isFinite(g.until))
    && !!s.hiring && typeof s.hiring.auto === 'boolean' && Object.hasOwn(RULES, s.hiring.by) && Number.isFinite(s.hiring.reviewed) && Array.isArray(s.hiring.log) && s.hiring.log.every(l => typeof l.text === 'string' && Number.isFinite(l.month));
}
