// Simulation engine: pure functions over a JSON-serialisable state. No DOM, no Date, no Math.random.
import { POSTS, METRICS, GROUPS, GOVS, RESOURCES, PRESETS, VISIONS, MODES, TECHS, BLOCS, LAWS, EVENTS, CITIZENS, approvalOf } from './data.js';
import { reign, chronicle, pressure, RICH_LIMIT, debtLimit, clamp, copy, sum, rnd, between, need, playable, shiftBloc, applyFx, report, anyBloc, makePerson, ORDER_KEYS, goodness, boundFx, priceOf } from './core.js';
import { freshStaff, staffMod, salaries, stepStaff, validStaff, taskOf, dropTask, assign, cannotAssign, personOf, fieldOf } from './staff.js';
import { freshWorld, worldFlows, worldMod, stepWorld, validWorld, answerUltimatum, nationOf } from './world.js';
import { freshDrama, setGoals, stepDrama, validDrama, voteFor } from './drama.js';
import { LEVELS } from './trials.js';
import { freshLife, stepLife, validLife, chooseSecret } from './life.js';
import { freshForum, validForum } from './forum.js';
import { stepPaper, validPapers } from './paper.js';
import { freshRegions, stepRegions, regionAct, regionMod, regionCost, taxFactor, regionOf, lostCount, fallenApart, validRegions, ACTS as REGIONAL } from './regions.js';
import { freshMega, stepMega, megaMod, megaIncome, megaSpend, validMega } from './mega.js';
import { freshAgenda, stepAgenda, clearDesk, validAgenda } from './agenda.js';
import { freshGovernment, stepGovernment, politicalAct, premierOf, inCoalition, validGovernment, ACTS as POLITICAL } from './government.js';
import { freshArsenal, stepArsenal, validArsenal, UPKEEP } from './arsenal.js';
import { freshForge, stepForge, validForge, armyBonus, forgeUpkeep, stealDesign } from './forge.js';
import { freshIntel, stepIntel, answerExposed, validIntel } from './intel.js';
import { scenarioOf, reached, starsFor, challenge, CHALLENGE_MONTHS, validModes } from './modes.js';
import { freshReports, stepReports, validReports, modernize, writeRequested } from './reports.js';
import { freshInvest, flows, investMod, stepInvest, validInvest, delayWork } from './invest.js';
import { freshRevenue, revenues, revenueMod, stepRevenue, validRevenue } from './revenue.js';

export const VERSION = 22;
/** The treasury of a new rule, in billions; `purse: 'own'` keeps the country's own, harder start. */
export const OPENING = 1000, VAST = 100000;
export const TERM = 24, VISION_MONTHS = 60, REPEAT_GAP = 13, LAW_GAP = 2, PROMISE_MONTHS = 6, REPLY_MONTHS = 3;
export const DECREE_MONTHS = 12, DEMAND_MONTHS = 6, THREAD = 24;
export { debtLimit, pressure };
const POST_IDS = Object.keys(POSTS), BLOC_IDS = Object.keys(BLOCS);
/** The twelve main ministries: the ones that plot, ally, quarrel and count in parliament. */
const MAIN = POST_IDS.filter(k => !POSTS[k].line);
/** How the research chief works: picks the next research, in which field, with how many paid boosts a month. */
const freshLab = () => ({ auto: true, focus: 'all', fund: 0 });
const BOOST = { cost: 8, points: 10, max: 3 };
const BASE = { economy: 48, unemployment: 12, inflation: 4, services: 45, health: 46, education: 44, security: 48, corruption: 35, trust: 46, army: 45, threat: 35 };

const freshPolitics = () => ({
  blocs: Object.fromEntries(BLOC_IDS.map(k => [k, 50])), seats: Object.fromEntries(BLOC_IDS.map(k => [k, BLOCS[k].seats])),
  laws: [], lawAt: -LAW_GAP, promises: [], plot: null,
});
const freshTalk = () => ({ chats: {}, decrees: [], demands: [], ordered: {}, heard: {}, serial: 0 });

export function newGame({ mode = 'open', vision = 'jobs', preset, name, leader, gov = 'republic', resource = 'farming', color = '#0f766e', purse = 'grant', level = 'normal', look = 'man', secret = null, script = null, seed = 1 } = {}) {
  const p = PRESETS.find(x => x.id === preset);
  const start = { treasury: 50, debt: 20, ...p?.start };
  const base = BASE;
  const s = {
    v: VERSION, level: Object.hasOwn(LEVELS, level) ? level : 'normal', seed: seed | 0, month: 0, mode: MODES[mode] ? mode : 'open', vision: VISIONS[vision] ? vision : 'jobs', terms: 0,
    country: {
      name: String(p?.name ?? name ?? '').trim().slice(0, 30) || 'دولتي',
      leader: String(p?.leader ?? leader ?? '').trim().slice(0, 30) || 'الرئيس',
      gov: p?.gov ?? (GOVS[gov] ? gov : 'republic'),
      resource: p?.resource ?? (RESOURCES[resource] ? resource : 'farming'),
      color: p?.color ?? (/^#[0-9a-f]{6}$/i.test(color) ? color : '#0f766e'),
    },
    treasury: purse === 'own' ? start.treasury : purse === 'vast' ? VAST : OPENING, debt: start.debt, influence: 5, tax: 22,
    budget: Object.fromEntries(POST_IDS.map(k => [k, 5])),
    metrics: Object.fromEntries(Object.keys(METRICS).map(k => [k, start[k] ?? base[k]])),
    groups: { youth: 52, workers: 52, business: 52, retirees: 52, military: 55 },
    ministers: {}, pool: Object.fromEntries(POST_IDS.map(k => [k, []])), feud: null,
    ...freshPolitics(), ...freshTalk(), invest: freshInvest(), revenue: freshRevenue(), ...freshStaff(), ...freshReports(), ...freshWorld(LEVELS[level]?.press), life: freshLife(look === 'woman' ? 'woman' : 'man'), chronicle: [], ...freshForum(), papers: [], ...freshModes(seed), script, techs: [], research: null, points: 0, progress: {}, lab: freshLab(), market: 0,
    event: null, seen: {}, later: [], news: [], mail: [], history: [], prev: null,
    lowMonths: 0, spoke: false, over: null,
  };
  for (const k of POST_IDS) s.ministers[k] = makePerson(s, true);
  for (const k of POST_IDS) while (s.pool[k].length < 2) s.pool[k].push(makePerson(s));
  s.lives = Object.fromEntries(CITIZENS.map(c => [c.id, lifeStart(c, c.first, 0)]));
  s.regions = freshRegions(s);
  Object.assign(s, freshDrama(s)); setGoals(s);
  s.history.push(snapshot(s));
  s.news.push({ month: 0, text: `${s.country.leader}: بدء عهد جديد في ${s.country.name}` });
  s.event = { id: 'budgetwar', post: 'education' };
  s.seen.budgetwar = 0;
  return secret ? chooseSecret(s, secret) : s;
}

const freshModes = seed => ({ mega: freshMega(), regions: null, agenda: freshAgenda(), gov: freshGovernment(seed), since: 0, dynasty: [], scenario: null, script: null, week: null, shadow: null, arms: freshArsenal(), intel: freshIntel(), forge: freshForge(), did: {} });

/** Starts a ready scenario: a prepared country, one goal and a deadline. */
export function newScenario(id, { seed = 1, leader, look, level = 'normal' } = {}) {
  const x = scenarioOf(id);
  need(x, 'سيناريو غير معروف');
  const s = newGame({ mode: 'scenario', preset: x.preset, purse: 'own', level, look, seed });
  s.scenario = id; s.event = null;
  if (leader?.trim()) s.country.leader = leader.trim().slice(0, 30);
  x.setup(s);
  s.news = [{ month: 0, text: x.name }];
  return s;
}

/** The challenge of a week: the same country and the same events for every player. */
export function newWeekly(week, { leader, look } = {}) {
  const s = newGame({ mode: 'weekly', look, ...challenge(week) });
  s.week = week; s.event = null;
  if (leader?.trim()) s.country.leader = leader.trim().slice(0, 30);
  return s;
}

export const approval = approvalOf;
const snapshot = s => ({ approval: Math.round(approval(s)), treasury: Math.round(s.treasury), debt: Math.round(s.debt) });

/** Budget that turns into results: after theft, scaled by skill, cut by a feud. */
export function power(s, post) {
  const m = s.ministers[post];
  const stolen = (100 - m.honest) / 100 * 0.3;
  return s.budget[post] * (1 - stolen) * (0.55 + m.skill / 125) * (s.feud?.includes(post) ? 0.75 : 1) * (taskOf(s, post) ? 0.85 : 1);
}

/** What a ministry with an ordinary minister and budget delivers; better or worse shows as a gain or a loss. */
const NORM = 4;
/** Long-run effects of the ministries that work through people and streets rather than through one formula. */
function cabinetMod(s, k) {
  const v = p => (power(s, p) - NORM) * (POSTS[p].line ? 0.7 : 1);
  const add = { retirees: { social: 1.8, awqaf: 0.8, culture: 0.4 }, workers: { social: 1.3, labour: 1, agriculture: 0.4 }, youth: { housing: 1.2, sports: 1.3, culture: 0.4, telecom: 0.5 }, business: { transport: 0.6, tourism: 0.4, planning: 0.4 },
    unemployment: { social: -0.3, labour: -0.35, industry: -0.2 }, services: { housing: 2.2, transport: 0.9, energy: 1.1 }, inflation: { finance: -0.25, agriculture: -0.2 }, threat: { foreign: -1.2, tourism: -0.3 }, corruption: { interior: -0.4, planning: -0.3, awqaf: -0.3 },
    economy: { industry: 0.9, energy: 0.4, transport: 0.3 }, health: { environment: 0.9 }, trust: { culture: 0.7 }, education: { telecom: 0.3 } }[k];
  return add ? sum(Object.entries(add).map(([p, w]) => v(p) * w)) : 0;
}

/** Researched technologies and laws in force: both shift long-run levels. */
const perks = s => [...TECHS.filter(t => s.techs.includes(t.id)), ...LAWS.filter(l => s.laws.includes(l.id))];
/** Orders in force keep part of their effect; all orders together move a level by at most 12. */
const orderMod = (s, k) => clamp(sum(s.decrees.map(d => (d.fx[k] ?? 0) * 0.6)), -12, 12);
const mod = (s, k) => sum(perks(s).map(t => t.mods[k] ?? 0)) + orderMod(s, k) + investMod(s, k) + revenueMod(s, k) + staffMod(s, k) + worldMod(s, k) + (k === 'army' ? armyBonus(s) : 0) + cabinetMod(s, k) + regionMod(s, k) + megaMod(s, k);


/** Running a state gets dearer every year, and faster at harder levels. */
export const upkeep = s => 1 + (LEVELS[s.level].press - 1) * 0.12 + Math.min(0.6, s.month * 0.004 * LEVELS[s.level].press);

export function forecast(s) {
  const m = s.metrics;
  const purse = power(s, 'finance') - NORM; // a good treasury collects more and borrows cheaper
  const taxes = s.tax * (m.economy / 50) * (1 - m.corruption / 250) * (1 + purse * 0.025) * taxFactor(s);
  const resource = Math.max(0, RESOURCES[s.country.resource].income + s.market) * (1 + (power(s, 'energy') - NORM) * 0.05);
  const output = power(s, 'tourism') * 0.45 + power(s, 'telecom') * 0.3 + power(s, 'agriculture') * 0.3; // visitors, licences and surplus crops
  const research = sum(perks(s).map(t => t.income ?? 0));
  const ministries = sum(POST_IDS.map(k => s.budget[k] * POSTS[k].cost)) * upkeep(s) * (1 - (power(s, 'planning') - NORM) * 0.015);
  const interest = s.debt * (debtLimit(s) === RICH_LIMIT ? 0.006 : 0.012) * (1 - purse * 0.04);
  const team = salaries(s), lab = labSpend(s), fixed = 2, { income: projects, works } = flows(s), { levies, firms } = revenues(s), { pacts, tribute, war } = worldFlows(s), arsenal = s.arms.stock * UPKEEP, forge = forgeUpkeep(s), great = megaIncome(s), local = regionCost(s);
  return { taxes, resource, output, research, projects, levies, firms, ministries, interest, fixed, team, lab, works, pacts, tribute, war, arsenal, forge, great, local, net: taxes + resource + output + research + projects + levies + firms + works - ministries - interest - fixed - team - lab + pacts + tribute + war - arsenal - forge + great - local };
}

/** Three disloyal main ministers side together against the president. */
export function alliance(s) {
  const a = MAIN.filter(k => s.ministers[k].loyal < 35);
  return a.length > 2 ? a : null;
}

/** Coalition discipline: partners vote with the government more often than they would like to. */
const partner = (s, k) => (inCoalition(s, k) ? 10 : 0);

/** Expected parliament vote on a law; each bloc splits by its support plus its stance. */
export function votes(s, lawId) {
  const law = LAWS.find(l => l.id === lawId);
  const by = Object.fromEntries(BLOC_IDS.map(k => [k, Math.round(s.seats[k] * clamp((s.blocs[k] + law.stance[k] + partner(s, k) - 30) / 40, 0, 1))]));
  return { by, total: sum(Object.values(by)) };
}

/** Seats expected to stand by the president in a confidence vote. */
export function backing(s) {
  const by = Object.fromEntries(BLOC_IDS.map(k => [k, Math.round(s.seats[k] * clamp((s.blocs[k] + partner(s, k) - 15) / 60, 0, 1))]));
  return { by, total: sum(Object.values(by)) };
}

export const ministriesOf = (s, bloc) => MAIN.filter(k => s.ministers[k].bloc === bloc);

/** What a bloc asks for in return for a promise: a ministry while it holds fewer than four, otherwise a law. */
export function demandOf(s, bloc) {
  const law = LAWS.filter(l => !s.laws.includes(l.id) && l.stance[bloc] > 0).sort((a, b) => b.stance[bloc] - a.stance[bloc])[0];
  if (law && ministriesOf(s, bloc).length >= 4) return { kind: 'law', what: law.id };
  const promised = s.promises.map(p => p.what);
  const what = MAIN.filter(k => s.ministers[k].bloc !== bloc && !promised.includes(k)).sort((a, b) => s.ministers[a].loyal - s.ministers[b].loyal)[0];
  return what ? { kind: 'post', what } : null;
}

export function coupRisk(s) {
  const d = s.ministers.security;
  return clamp((50 - s.groups.military) * 1.2 + (50 - d.loyal) * 0.5 + (d.ambition - 50) * 0.25
    + (40 - approval(s)) * 0.5 + (alliance(s) ? 12 : 0) + (s.plot?.leader === 'security' ? 20 : 0) + (GOVS[s.country.gov].coup ?? 0) + 10);
}

export const eventOf = s => (s.event ? EVENTS.find(e => e.id === s.event.id) : null);

export function appoint(s, post, i) {
  const m = s.pool[post].splice(i, 1)[0], old = s.ministers[post].bloc;
  if (m.bloc !== old) { shiftBloc(s, old, -6); shiftBloc(s, m.bloc, 6); }
  if (s.plot?.leader === post) s.plot = null;
  s.ministers[post] = { ...m, loyal: clamp(m.loyal + 10) };
  s.pool[post].push(makePerson(s));
  if (s.feud?.includes(post)) s.feud = null;
  dropTask(s, post); clearDesk(s, post);
  s.reports = s.reports.filter(r => r.who !== post);
  delete s.chats[post]; // a new minister, a new conversation
}

function settlePromises(s) {
  s.promises = s.promises.filter(p => {
    const name = BLOCS[p.bloc].name;
    if (p.kind === 'post' ? s.ministers[p.what].bloc === p.bloc : s.laws.includes(p.what)) {
      shiftBloc(s, p.bloc, 8); report(s, `وفيت بوعدك: ${name} يشكرونك علنًا`);
      return false;
    }
    if (s.month < p.due) return true;
    shiftBloc(s, p.bloc, -32); s.metrics.trust = clamp(s.metrics.trust - 4);
    report(s, `وعد مكسور: ${name} يتهمونك بالخداع`);
    return false;
  });
}

function confidenceVote(s) {
  const got = Math.round(clamp(backing(s).total + between(s, -4, 4)));
  if (got < 50) { s.over = { type: 'ousted', win: false }; report(s, `حُجبت الثقة: ${got} صوتًا فقط معك`); return; }
  report(s, `نجوت من حجب الثقة بـ${got} صوتًا`);
  s.influence = clamp(s.influence + 2, 0, 10);
  if (s.plot) appoint(s, s.plot.leader, 0);
  s.plot = null;
}

/** Harder levels make the damage of a decision worse; money and gains stay as shown. */
function harsher(s, fx) {
  const k = 1 + (LEVELS[s.level].press - 1) * 0.3;
  return Object.fromEntries(Object.entries(fx).map(([key, d]) => [key, !['treasury', 'influence', 'debt'].includes(key) && goodness(key, d) < 0 ? d * k : d]));
}

export function setLevel(prev, level) { need(Object.hasOwn(LEVELS, level), 'مستوى غير معروف'); const s = copy(prev); s.level = level; return s; }

export function choose(prev, i) {
  playable(prev);
  const c = eventOf(prev)?.choices[i];
  need(c, 'اختيار غير صالح');
  const s = copy(prev), post = s.event.post;
  applyFx(s, harsher(s, c.fx), post);
  if (['war', 'tribute', 'mediate', 'levy', 'indemnity', 'pardon', 'crush', 'ease', 'free'].includes(c.act)) answerUltimatum(s, c.act, s.event.nation);
  if (['deny', 'amends', 'own'].includes(c.act)) answerExposed(s, c.act, nationOf(s.event.nation) ? s.event.nation : 'castor');
  if (REGIONAL.includes(c.act)) regionAct(s, c.act, s.event.region);
  if (POLITICAL.includes(c.act)) politicalAct(s, c.act, s.event.bloc);
  if (c.later) s.later.push({ month: s.month + c.later.in, fx: c.later.fx, post });
  if (c.next) s.later.push({ month: s.month + c.next.in, fx: {}, post, event: c.next.id });
  if (c.act === 'fire') appoint(s, post, 0);
  if (c.act === 'tame') s.ministers[post].ambition = clamp(s.ministers[post].ambition - 25);
  if (c.act === 'tame' && s.plot?.leader === post) s.plot = null;
  if (c.act === 'delay') delayWork(s, 3);
  if (c.act === 'spy' && s.plot) s.plot.known = true;
  if (c.act === 'defuse') s.plot = null;
  report(s, c.news);
  chronicle(s, `${eventOf(prev).title.replace('{وزير}', prev.ministers[post]?.name ?? '').replace('{وزارة}', POSTS[post].name).replace('{جارة}', nationOf(prev.event.nation)?.name ?? 'دولة مجاورة').replace('{كتلة}', BLOCS[prev.event.bloc]?.name ?? 'الشركاء').replace('{إقليم}', regionOf(prev.event.region)?.name ?? 'بعيد')}: ${c.label}`);
  s.event = null;
  if (c.act === 'confidence') confidenceVote(s);
  settlePromises(s);
  return s;
}

export function setBudget(prev, post, v) {
  playable(prev); need(post in prev.budget, 'وزارة غير معروفة');
  const s = copy(prev); s.budget[post] = clamp(Math.round(v), 0, 10); return s;
}
export function setTax(prev, v) { playable(prev); const s = copy(prev); s.tax = clamp(Math.round(v), 5, 45); return s; }

export function research(prev, id) {
  playable(prev);
  const t = TECHS.find(x => x.id === id);
  need(t && !prev.techs.includes(id) && (!t.needs || prev.techs.includes(t.needs)), 'هذا البحث غير متاح');
  const s = copy(prev); begin(s, id); return s;
}

/** Loan sizes on offer, in billions; no size means the smallest. */
const loan = a => ({ '': 10, 10: 10, 50: 50, 100: 100 })[a];

export const ACTIONS = {
  speech: { influence: 2, no: s => s.spoke && 'خطاب واحد في الشهر',
    run: s => { const v = 2 + s.metrics.trust / 23; applyFx(s, Object.fromEntries(Object.keys(s.groups).map(k => [k, v]))); s.spoke = true; report(s, 'خطاب رئاسي متلفز إلى الشعب'); } },
  reward: { influence: 1, post: true, run: (s, p) => { s.ministers[p].loyal = clamp(s.ministers[p].loyal + 12); } },
  investigate: { influence: 2, post: true, no: (s, p) => s.ministers[p].known && 'اكتمل',
    run: (s, p) => {
      const m = s.ministers[p], dirty = m.honest < 50;
      m.known = true; m.loyal = clamp(m.loyal - (dirty ? 18 : 8));
      s.metrics.corruption = clamp(s.metrics.corruption - (dirty ? 6 : 1));
      report(s, dirty ? `تحقيق يكشف مخالفات لدى ${m.name}` : `التحقيق ينتهي ببراءة ${m.name}`);
    } },
  appoint: { influence: 2, post: true, no: (s, p, i) => !s.pool[p][i] && 'مرشح غير موجود',
    run: (s, p, i) => { const old = s.ministers[p].name; appoint(s, p, i); report(s, `${s.ministers[p].name} بدلًا من ${old} في وزارة ${POSTS[p].name}`); } },
  reconcile: { influence: 2, no: s => !s.feud && 'لا يوجد خلاف الآن',
    run: s => { for (const p of s.feud) s.ministers[p].loyal = clamp(s.ministers[p].loyal + 5); s.feud = null; report(s, 'مصالحة بين وزيرين متخاصمين'); } },
  side: { no: (s, p) => !s.feud?.includes(p) && 'ليس طرفًا في خلاف',
    run: (s, p) => {
      const other = s.feud.find(k => k !== p);
      applyFx(s, { [`loyal:${p}`]: 12, [`loyal:${other}`]: -16, [`bloc:${s.ministers[other].bloc}`]: -4 });
      s.feud = null; report(s, `الحاكم ينحاز إلى ${s.ministers[p].name}`);
    } },
  woo: { influence: 2, no: (s, b) => !(b in BLOCS) && 'كتلة غير معروفة', run: (s, b) => { shiftBloc(s, b, 10); report(s, `عشاء رئاسي مع ${BLOCS[b].of}`); } },
  promise: {
    no: (s, b) => (!(b in BLOCS) && 'كتلة غير معروفة') || (s.promises.some(p => p.bloc === b) && 'لديهم وعد قائم') || (!demandOf(s, b) && 'لا مطالب لديهم'),
    run: (s, b) => {
      const d = demandOf(s, b);
      s.promises.push({ bloc: b, ...d, due: s.month + PROMISE_MONTHS });
      if (d.kind === 'post' && !s.pool[d.what].some(m => m.bloc === b)) s.pool[d.what][0] = { ...makePerson(s), bloc: b };
      shiftBloc(s, b, 18);
    } },
  propose: { influence: 2,
    no: (s, id) => (!LAWS.some(l => l.id === id) && 'قانون غير معروف') || (s.laws.includes(id) && 'قانون نافذ') || (s.month - s.lawAt < LAW_GAP && 'البرلمان في استراحة'),
    run: (s, id) => {
      const law = LAWS.find(l => l.id === id), got = Math.round(clamp(votes(s, id).total + between(s, -5, 5)));
      s.lawAt = s.month;
      if (got <= 50) { s.metrics.trust = clamp(s.metrics.trust - 2); s.lastBill = { id, got, pass: false }; report(s, `البرلمان يسقط ${law.name} بـ${got} صوتًا مؤيدًا`); return; }
      s.laws = [...s.laws.filter(x => x !== law.ends), id];
      for (const k of BLOC_IDS) shiftBloc(s, k, law.stance[k] / 4);
      s.lastBill = { id, got, pass: true };
      report(s, `البرلمان يقر ${law.name} بـ${got} صوتًا`); chronicle(s, `أقررت ${law.name}`);
    } },
  spy: { influence: 1, no: s => (s.spied && 'تقرير واحد في الشهر') || (s.plot?.known && 'المؤامرة مكشوفة'),
    run: s => {
      s.spied = true;
      if (s.plot) { s.plot.known = true; report(s, `الاستخبارات: ${s.ministers[s.plot.leader].name} يجمع الأصوات ضدك`); }
      else report(s, 'الاستخبارات: لا مؤامرة داخل الحكومة الآن');
    } },
  expose: { influence: 2, no: s => !s.plot?.known && 'لا مؤامرة مكشوفة',
    run: s => { const p = s.plot.leader, m = s.ministers[p]; appoint(s, p, 0); applyFx(s, { trust: 3, [`bloc:${m.bloc}`]: -5 }); report(s, `كشف مؤامرة ${m.name} وإنهاء مهامه الوزارية`); } },
  buyoff: { treasury: 7, no: s => !s.plot?.known && 'لا مؤامرة مكشوفة',
    run: s => { const m = s.ministers[s.plot.leader]; m.loyal = clamp(m.loyal + 28); m.ambition = clamp(m.ambition - 20); s.plot = null; applyFx(s, { corruption: 3 }); } },
  drill: { treasury: 5, run: s => applyFx(s, { army: 3, threat: -9, military: 3 }) },
  raise: { treasury: 6, run: s => applyFx(s, { military: 11 }) },
  shuffle: { influence: 3, run: s => { applyFx(s, { 'loyal:security': 18, military: -5 }); report(s, 'تغييرات في قيادة الجيش'); } },
  campaign: { treasury: 5, run: s => { applyFx(s, { health: 6, retirees: 3 }); report(s, 'حملة صحية تصل إلى القرى'); } },
  audit: { influence: 2, run: s => {
    applyFx(s, { corruption: -5 });
    for (const p of POST_IDS) if (p !== 'justice' && s.ministers[p].honest < 50) s.ministers[p].loyal = clamp(s.ministers[p].loyal - 7);
    report(s, 'حملة نزاهة تراجع عقود الوزارات'); } },
  press: { influence: 1, no: s => s.pressed && 'مؤتمر واحد في الشهر', run: s => { applyFx(s, { trust: 6, 'loyal:media': 3 }); s.pressed = true; report(s, 'مؤتمر صحفي بأسئلة مفتوحة'); } },
  collect: { influence: 1, once: true, run: s => { s.treasury += 14; applyFx(s, { business: -4 }); report(s, 'تحصيل مستحقات متأخرة بقيمة 14 مليارًا'); } },
  sweep: { treasury: 5, once: true, run: s => { applyFx(s, { security: 5, youth: -2, corruption: -1 }); report(s, 'حملة أمنية تصل إلى الأحياء الصعبة'); } },
  tour: { influence: 1, treasury: 3, once: true, run: s => { for (const [id, n] of Object.entries(s.nations)) if (s.war?.nation !== id) n.relation = clamp(n.relation + 4); report(s, 'جولة لوزير الخارجية على العواصم المجاورة'); } },
  aid: { treasury: 7, once: true, run: s => { applyFx(s, { retirees: 5, workers: 4 }); report(s, 'مساعدات عاجلة للأسر المحتاجة'); } },
  fix: { treasury: 7, once: true, run: s => { applyFx(s, { services: 5, youth: 2 }); report(s, 'فرق الصيانة تعمل ليلًا ونهارًا'); } },
  align: { influence: 2, once: true, run: s => { for (const m of Object.values(s.ministers)) m.loyal = clamp(m.loyal + 4); report(s, 'جلسة تنسيق تهدئ الخلافات داخل الحكومة'); } },
  grid: { treasury: 6, once: true, run: s => { applyFx(s, { services: 5, business: 2 }); report(s, 'محطات احتياطية تنهي انقطاع الكهرباء'); } },
  lines: { treasury: 8, once: true, run: s => { applyFx(s, { economy: 2, unemployment: -0.7 }); report(s, 'خطوط إنتاج إضافية تعمل في المصانع'); } },
  harvest: { treasury: 6, once: true, run: s => { applyFx(s, { inflation: -0.8, workers: 3 }); report(s, 'دعم موسم الحصاد يخفض أسعار الغذاء'); } },
  season: { influence: 1, once: true, run: s => { s.treasury += 10; applyFx(s, { business: 2, security: -1 }); report(s, 'موسم سياحي يجلب 10 مليارات'); } },
  review: { influence: 1, once: true, run: s => { s.treasury += 6; applyFx(s, { corruption: -2 }); report(s, 'مراجعة المشاريع المتعثرة تستعيد 6 مليارات'); } },
  roads: { treasury: 5, once: true, run: s => { applyFx(s, { services: 3, business: 2 }); report(s, 'فتح طرق كانت مغلقة منذ سنين'); } },
  wifi: { treasury: 5, once: true, run: s => { applyFx(s, { education: 2, youth: 3 }); report(s, 'إنترنت مجاني في كل المدارس'); } },
  clean: { treasury: 4, once: true, run: s => { applyFx(s, { health: 3, youth: 1 }); report(s, 'حملة نظافة تصل إلى الشواطئ والأودية'); } },
  fair: { treasury: 5, once: true, run: s => { applyFx(s, { unemployment: -0.8, youth: 2 }); report(s, 'معرض توظيف يجمع الشباب والشركات'); } },
  festival: { treasury: 5, once: true, run: s => { applyFx(s, { youth: 3, trust: 2, retirees: 1 }); report(s, 'مهرجان وطني يملأ الساحات'); } },
  cup: { treasury: 5, once: true, run: s => { applyFx(s, { youth: 6 }); report(s, 'بطولة وطنية تشغل شباب البلاد كلها'); } },
  charity: { treasury: 4, once: true, run: s => { applyFx(s, { retirees: 3, workers: 2, trust: 1 }); report(s, 'يوم للتكافل يصل إلى كل حي'); } },
  borrow: { no: (s, a) => (!loan(a) && 'مبلغ غير متاح') || (s.debt + loan(a) > debtLimit(s) * 0.8 && 'لا أحد يقبل إقراضك'),
    run: (s, a) => { s.treasury += loan(a); s.debt += loan(a) * 1.05; } },
  repay: { no: (s, a) => (!loan(a) && 'مبلغ غير متاح') || (s.treasury < loan(a) && `يحتاج ${loan(a)} مليار`) || (s.debt < loan(a) && 'الدين أقل من ذلك'),
    run: (s, a) => { s.treasury -= loan(a); s.debt -= loan(a); } },
  fund: { treasury: BOOST.cost, no: s => (!s.research && 'ابدأ بحثًا أولًا') || ((s.funded ?? 0) >= BOOST.max && 'اكتمل تمويل هذا الشهر'),
    run: s => { advance(s, BOOST.points); s.funded = (s.funded ?? 0) + 1; } },
  retire: { no: s => s.mode !== 'open' && 'متاح في الحكم المفتوح فقط', run: s => { s.over = { type: 'retired', win: true }; } },
};

function parse(arg) { const [post, i] = String(arg ?? '').split(':'); return [post, Number(i)]; }

const OWN_FILES = ['pmstar', 'pmclash', 'pmrebel', 'partners', 'confidence', 'ultimatum', 'victory', 'exposed', 'revolt', 'secede'];
export function cannotDelegate(s) {
  if (s.over) return 'انتهت اللعبة';
  if (!s.event) return 'لا ملف على مكتبك';
  if (!premierOf(s)) return 'لا رئيس وزراء الآن';
  return OWN_FILES.includes(s.event.id) ? 'هذا الملف قرره بنفسك' : null;
}
/** Hands the file on the desk to the prime minister, who usually finds the sensible answer, and gets the credit. */
export function delegate(prev) {
  const why = cannotDelegate(prev);
  need(!why, why);
  const t = copy(prev), pm = premierOf(t), order = eventOf(t).choices.map((c, i) => [i, sum(Object.entries(c.fx).map(([k, d]) => (k.startsWith('loyal') || k === 'influence' ? 0 : k === 'treasury' ? d * 0.4 : goodness(k, d))))]).sort((a, b) => b[1] - a[1]);
  const i = order[rnd(t) < 0.35 + pm.skill / 160 ? 0 : 1][0], label = eventOf(t).choices[i].label, s = choose(t, i), p = premierOf(s);
  if (p) { p.loyal = clamp(p.loyal + 2); s.gov.fame = clamp(s.gov.fame + 4); report(s, `${p.name} يحسم الملف: ${label}`); }
  return s;
}

/** Why an action is unavailable, or null when it can be taken. */
export function cannot(s, id, arg) {
  const a = ACTIONS[id];
  if (!a) return 'إجراء غير معروف';
  if (s.over) return 'انتهت اللعبة';
  const [post, i] = parse(arg);
  if (a.post && !(post in s.ministers)) return 'وزارة غير معروفة';
  if ((a.influence ?? 0) > s.influence) return `يحتاج ${a.influence} نفوذ`;
  if ((a.treasury ?? 0) > s.treasury) return `يحتاج ${a.treasury} مليار`;
  if (a.once && s.did[id] === s.month) return 'مرة واحدة في الشهر';
  return a.no?.(s, post, i) || null;
}

export function act(prev, id, arg) {
  const why = cannot(prev, id, arg);
  need(!why, why);
  const s = copy(prev), a = ACTIONS[id];
  s.influence -= a.influence ?? 0;
  s.treasury -= a.treasury ?? 0;
  if (a.once) s.did[id] = s.month;
  a.run(s, ...parse(arg));
  settlePromises(s);
  return s;
}

/**
 * Turns a proposed order (from Claude or from the ready list) into one the game accepts, or null.
 * The engine sets the price floor, so an order is never a free gift: benefits cost money, harm lowers the price.
 */
export function normalizeOrder(s, post, raw) {
  if (!raw || typeof raw.title !== 'string' || !raw.title.trim() || !raw.fx || typeof raw.fx !== 'object') return null;
  const fx = boundFx(raw.fx);
  const asked = Number.isFinite(raw.cost) ? raw.cost : -Infinity;
  return { title: raw.title.trim().slice(0, 80), fx, cost: Math.round(clamp(Math.max(asked, priceOf(fx)), -15, 60)) };
}

export function cannotOrder(s, post) {
  if (s.over) return 'انتهت اللعبة';
  if (!Object.hasOwn(s.ministers, post)) return 'وزارة غير معروفة';
  return s.ordered[post] === s.month ? 'نفذت هذه الوزارة أمرًا هذا الشهر' : null;
}

/** An order is always carried out: a skilled minister gets more from it, and an empty treasury turns into debt. */
export function issue(prev, post, raw) {
  const why = cannotOrder(prev, post);
  need(!why, why);
  const s = copy(prev), o = normalizeOrder(s, post, raw);
  need(o, 'أمر غير صالح');
  const skill = 0.7 + s.ministers[post].skill / 200;
  for (const k in o.fx) if (goodness(k, o.fx[k]) > 0) o.fx[k] *= skill;
  applyFx(s, o.fx);
  s.treasury -= o.cost;
  s.ordered[post] = s.month;
  s.serial += 1;
  const mine = s.decrees.filter(d => d.post === post), oldest = mine.length > 1 ? mine.at(-1).id : null;
  s.decrees = [{ id: s.serial, post, title: o.title, fx: o.fx, cost: o.cost, month: s.month }, ...s.decrees.filter(d => d.id !== oldest)];
  report(s, `أمر نافذ لوزارة ${POSTS[post].name}: ${o.title}`);
  const met = s.demands.find(d => d.id === raw.demand);
  if (met) {
    s.demands = s.demands.filter(d => d !== met);
    applyFx(s, { [met.group]: 6 });
    report(s, `استجابة لمطلب: ${met.title}`);
  }
  return s;
}

export function revoke(prev, id) { playable(prev); const s = copy(prev); s.decrees = s.decrees.filter(d => d.id !== id); return s; }

/** Group a contact speaks for: a named citizen's group, or the group itself. */
export const groupOf = id => (Object.hasOwn(GROUPS, id) ? id : CITIZENS.find(c => c.id === id)?.group ?? null);

export function cannotTalk(s, id) {
  if (s.over) return 'انتهت اللعبة';
  if (Object.hasOwn(s.ministers, id) || Object.hasOwn(GROUPS, id) || s.staff.some(p => `staff:${p.id}` === id) || s.invest.bids.some(b => `bid:${b.id}` === id)) return null;
  const c = CITIZENS.find(x => x.id === id);
  if (!c) return 'جهة غير معروفة';
  const life = s.lives[id];
  return c.story[life.node].gone && (life.end || life.asked !== null) ? 'لا يمكن الوصول إلى هذا الشخص' : null;
}

export function say(prev, id, me, text) {
  const s = copy(prev);
  s.chats[id] = [...(s.chats[id] ?? []), { me: !!me, text: String(text).slice(0, 1200), month: s.month }].slice(-THREAD);
  return s;
}

/** What a conversation changes: the group's mood, once a month per person, and one open demand per person. */
export function hear(prev, id, { mood = 0, demand = null } = {}) {
  const s = copy(prev), group = groupOf(id);
  if (group && s.heard[id] !== s.month) { s.heard[id] = s.month; applyFx(s, { [group]: clamp(mood, -2, 2) }); }
  if (group && demand && s.demands.length < 8 && !s.demands.some(d => d.who === id)) {
    s.serial += 1;
    s.demands.push({ id: s.serial, who: id, group, post: demand.post, title: demand.title.slice(0, 80), due: s.month + DEMAND_MONTHS });
  }
  return s;
}

function stepTalk(s) {
  s.decrees = s.decrees.filter(d => s.month - d.month < DECREE_MONTHS);
  for (const d of s.demands.filter(d => d.due <= s.month)) {
    applyFx(s, { [d.group]: -3 });
    report(s, `مطلب بلا جواب من ${GROUPS[d.group].of}: ${d.title}`);
  }
  s.demands = s.demands.filter(d => d.due > s.month);
}

// ---------- Reports from the team ----------

/** Figures the reports need but cannot work out themselves. */
export const reportFacts = s => ({ coup: coupRisk(s), backing: backing(s).total, limit: debtLimit(s), letters: waiting(s).length });
const openReport = (s, id) => s.reports.find(r => r.id === Number(id) && r.status === 'open');

/** Why a recommendation cannot be carried out now, or null. */
export function cannotFollow(s, id) {
  if (s.over) return 'انتهت اللعبة';
  const r = openReport(s, id);
  if (!r?.do) return 'لا توصية مفتوحة في هذا التقرير';
  if (r.do.mission) return cannotAssign(s, r.who, r.do.mission);
  if (r.do.act) return cannot(s, r.do.act);
  if (r.do.budget) return s.budget[r.do.budget] >= 10 ? 'الميزانية في أعلى حد' : null;
  return null;
}

/** Closes a report; its author takes approval or rejection personally. */
function close(prev, id, status) {
  const s = copy(prev), r = s.reports.find(x => x.id === Number(id)), p = r && personOf(s, r.who);
  if (!r) return s;
  if (p && r.do) p.loyal = clamp(p.loyal + (status === 'approved' ? 2 : -2));
  r.status = status;
  return s;
}

export function reopen(prev, id) { const s = copy(prev), r = s.reports.find(x => x.id === Number(id)); need(r, 'التقرير غير موجود'); r.status = 'open'; return s; }

export function cannotRequest(s, who) {
  if (s.over) return 'انتهت اللعبة';
  if (!personOf(s, who)) return 'لا أحد في هذا المنصب';
  return s.reports.some(r => r.asked && r.who === who && r.month === s.month) ? 'كتب لك تقريرًا هذا الشهر' : null;
}

/** Orders a report from a minister or an official about their field. */
export function requestReport(prev, who) {
  const why = cannotRequest(prev, who);
  need(!why, why);
  const s = copy(prev), p = personOf(s, who);
  writeRequested(s, { who, name: p.name, title: p.title ?? `وزارة ${POSTS[who].name}` }, fieldOf(s, who), reportFacts(s));
  return s;
}

export function follow(prev, id) {
  const why = cannotFollow(prev, id);
  need(!why, why);
  const { who, do: todo } = openReport(prev, id);
  const s = todo.mission ? assign(prev, who, todo.mission) : todo.act ? act(prev, todo.act) : todo.budget ? setBudget(prev, todo.budget, prev.budget[todo.budget] + 1) : prev;
  return close(s, id, 'approved');
}

export const ignore = (prev, id) => close(prev, id, 'rejected');

function stepMetrics(s) {
  const m = s.metrics, eco = power(s, 'economy'), sec = power(s, 'security'), home = power(s, 'interior'), edu = power(s, 'education');
  const med = power(s, 'health'), law = power(s, 'justice'), voice = power(s, 'media');
  const res = RESOURCES[s.country.resource];
  const deficit = Math.max(0, -forecast(s).net);
  const theft = sum(POST_IDS.map(k => (100 - s.ministers[k].honest) * s.budget[k])) / Math.max(1, sum(Object.values(s.budget)));
  const target = {
    economy: 28 + eco * 5 + m.education * 0.25 - Math.max(0, s.tax - 20) * 1.1 - m.corruption * 0.2 - Math.max(0, m.inflation - 4) * 1.2 + m.security * 0.12,
    unemployment: 29 - m.economy * 0.25 - m.education * 0.1 + (res.unemployment ?? 0),
    inflation: 3 + deficit * 0.5 + (s.debt / debtLimit(s)) * 3 + (res.inflation ?? 0),
    services: 20 + eco * 6,
    health: 16 + med * 7 + (m.services - 45) * 0.15,
    education: 12 + edu * 9,
    security: 26 + sec * 2 + home * 4 - m.corruption * 0.12 - Math.max(0, m.unemployment - 10),
    corruption: 12 + theft * 0.65 - m.education * 0.05 - law * 1.9,
    trust: 32 + voice * 5 - m.corruption * 0.2,
    army: 14 + sec * 8,
    threat: 58 - m.army * 0.4 + between(s, -25, 25),
  };
  const speed = { economy: 0.08, unemployment: 0.12, inflation: 0.15, services: 0.09, health: 0.09, trust: 0.09, education: 0.045, security: 0.1, corruption: 0.07, army: 0.07, threat: 0.12 };
  const next = {};
  for (const k in target) next[k] = clamp(m[k] + (clamp(target[k] + mod(s, k)) - m[k]) * speed[k]);
  s.metrics = next;
}

/** People get used to what they have: the bar rises month by month. */
export const expectations = s => Math.min(16, reign(s) * 0.13 * LEVELS[s.level].press);

/** Long-run satisfaction flattens above 62, and sooner feels like enough at easier levels. */
const content = (s, v) => (v <= 62 ? v : 62 + (v - 62) * (0.5 / Math.sqrt(LEVELS[s.level].press)));

function stepGroups(s) {
  const m = s.metrics, hope = expectations(s);
  const target = {
    youth: 54 + (m.education - 45) * 0.5 - (m.unemployment - 11) * 2.2 - (m.corruption - 35) * 0.2 + (m.trust - 45) * 0.15,
    workers: 54 - (m.unemployment - 11) * 1.8 - (m.inflation - 4) * 2.5 - (s.tax - 22) * 1.1 + (m.services - 45) * 0.2 + (m.health - 45) * 0.15,
    business: 54 + (m.economy - 48) * 0.7 - (s.tax - 22) * 1.6 - (m.corruption - 35) * 0.35 + (m.security - 48) * 0.3,
    retirees: 54 + (m.services - 45) * 0.3 + (m.health - 45) * 0.45 - (m.inflation - 4) * 2.8 + (m.security - 48) * 0.35,
    military: 54 + (s.budget.security - 5) * 6 + (m.army - 45) * 0.5 - (m.threat - 35) * 0.15,
  };
  for (const k in target) s.groups[k] = clamp(s.groups[k] + (clamp(content(s, target[k] + mod(s, k) - hope)) - s.groups[k]) * 0.16);
}

function stepPolitics(s) {
  const calm = GOVS[s.country.gov].loyalty ?? 0, happy = approval(s), office = power(s, 'state') - NORM;
  for (const k of POST_IDS) {
    const m = s.ministers[k];
    m.loyal = clamp(m.loyal + (k === 'state' ? 0 : office * 0.3) - m.ambition / 62 + calm + (happy - 50) * 0.03 + (s.budget[k] - 5) * 0.25);
    if (m.loyal < 8) {
      report(s, `استقالة ${m.name} من وزارة ${POSTS[k].name}`);
      appoint(s, k, 0);
      if (!POSTS[k].line) s.influence = clamp(s.influence - 1, 0, 10);
    }
  }
  if (!s.feud && rnd(s) < 0.09) {
    const [a, b] = MAIN.slice().sort((x, y) => s.ministers[y].ambition - s.ministers[x].ambition);
    if (s.ministers[a].ambition + s.ministers[b].ambition > 130) {
      s.feud = [a, b];
      report(s, `خلاف علني بين ${s.ministers[a].name} و${s.ministers[b].name} يعطل وزارتيهما`);
    }
  }
}

function stepParliament(s) {
  const m = s.metrics;
  const target = {
    reform: 50 + (m.trust - 46) * 0.4 + (35 - m.corruption) * 0.5 + (m.education - 45) * 0.3,
    guard: 50 + (m.security - 48) * 0.5 + (s.groups.military - 54) * 0.4 + (s.budget.security - 5) * 2,
    market: 50 - (s.tax - 22) * 2 + (m.economy - 50) * 0.5 + (s.groups.business - 52) * 0.3,
  };
  for (const k of BLOC_IDS) shiftBloc(s, k, (clamp(target[k] + (ministriesOf(s, k).length - 4) * 4) - s.blocs[k]) * 0.08);
}

function stepPlot(s) {
  if (!s.plot) {
    const leader = MAIN.filter(k => s.ministers[k].loyal < 48 && s.ministers[k].ambition > 50).sort((a, b) => s.ministers[b].ambition - s.ministers[a].ambition)[0];
    if (leader && rnd(s) < 0.07 * Math.sqrt(LEVELS[s.level].press)) s.plot = { leader, progress: 10, known: false, called: false };
    return;
  }
  const p = s.plot, was = p.progress;
  if (s.ministers[p.leader].loyal > 68) { s.plot = null; return; }
  // Plotters work on parliament while they gather votes, their own bloc most of all.
  for (const k of BLOC_IDS) shiftBloc(s, k, k === s.ministers[p.leader].bloc ? -3 : -1.4);
  const friends = MAIN.filter(k => s.ministers[k].loyal < 48).length;
  p.progress = clamp(p.progress + 4 + friends * 0.5 + (50 - backing(s).total) * 0.15);
  if (!p.known && was < 55 && p.progress >= 55) report(s, 'همسات في أروقة البرلمان عن تحرك ضد الحاكم');
  if (p.progress >= 100 && !p.called) {
    p.called = true;
    s.later.unshift({ month: s.month, fx: {}, post: p.leader, event: 'confidence' });
  }
}

/** Adds points to the current research; what is left over after finishing starts the next one. */
function advance(s, points) {
  const t = TECHS.find(x => x.id === s.research), now = (s.progress[t.id] ?? 0) + points;
  if (now < t.cost) { s.progress[t.id] = now; return; }
  delete s.progress[t.id];
  s.points = now - t.cost; s.techs.push(t.id); s.research = null;
  report(s, `إنجاز وطني: ${t.name}`);
}

/** Stolen files push the current research (or the next one) most of the way. */
function stealResearch(s) {
  const t = TECHS.find(x => x.id === s.research) ?? nextTech(s);
  if (!t) return;
  if (!s.research) begin(s, t.id);
  if (s.research) advance(s, t.cost * 0.6);
}

/** Research points earned each month. */
export const researchRate = s => (1 + (power(s, 'telecom') - NORM) * 0.02) * (0.8 + power(s, 'education') * s.metrics.education / 70) * (1 + (chiefOf(s)?.skill ?? 0) / 130);

/** The official in charge of research, or null. */
export const chiefOf = s => s.staff.find(p => p.office === 'research') ?? null;

const openTechs = s => TECHS.filter(t => !s.techs.includes(t.id) && (!t.needs || s.techs.includes(t.needs)));

/** What the chief would start next: work already begun first, then the cheapest in the chosen field. */
export function nextTech(s) {
  const open = openTechs(s), mine = open.filter(t => t.branch === s.lab.focus);
  return (mine.length ? mine : open).sort((a, b) => progressOf(s, b.id) - progressOf(s, a.id) || a.cost - b.cost)[0] ?? null;
}

/** Monthly boosts the chief pays for; none when the treasury cannot cover them. */
export function labSpend(s) {
  const cost = s.lab.fund * BOOST.cost;
  return chiefOf(s) && s.treasury >= cost && (s.research || (s.lab.auto && nextTech(s))) ? cost : 0;
}

export function setLab(prev, { auto = prev.lab.auto, focus = prev.lab.focus, fund = prev.lab.fund }) {
  playable(prev);
  need(focus === 'all' || TECHS.some(t => t.branch === focus), 'مجال غير معروف');
  need(Number.isFinite(fund), 'تمويل غير صالح');
  const s = copy(prev); s.lab = { auto: !!auto, focus, fund: clamp(Math.round(fund), 0, BOOST.max) }; return s;
}

/** Points a month with the chief's paid boosts included. */
export const researchPace = s => researchRate(s) + (labSpend(s) / BOOST.cost) * BOOST.points;

function begin(s, id) {
  s.research = id;
  const left = s.points; s.points = 0;
  if (left) advance(s, left);
}

/** Real progress of one technology, from 0 to 100. */
export const progressOf = (s, id) => (s.techs.includes(id) ? 100 : Math.min(100, ((s.progress[id] ?? 0) / TECHS.find(t => t.id === id).cost) * 100));

/** Months until a technology is finished at today's pace. */
export function researchEta(s, id = s.research) {
  const t = TECHS.find(x => x.id === id);
  return Math.max(1, Math.ceil((t.cost - (s.progress[id] ?? 0)) / researchPace(s)));
}

/** Progress of a branch, or of all research, weighted by cost. */
export function overallProgress(s, branch) {
  const list = TECHS.filter(t => !branch || t.branch === branch);
  return sum(list.map(t => (t.cost * progressOf(s, t.id)) / 100)) / sum(list.map(t => t.cost)) * 100;
}

function stepResearch(s, paid) {
  const managed = chiefOf(s) && s.lab.auto, pick = () => { if (managed && !s.research && nextTech(s)) begin(s, nextTech(s).id); };
  pick();
  if (s.research) advance(s, researchRate(s) + (paid / BOOST.cost) * BOOST.points);
  pick();
}

const storyOf = id => CITIZENS.find(c => c.id === id).story;
const lifeStart = (c, node, month) => ({ node, due: month + (c.story[node].after ?? 0), asked: null, end: null, log: [] });

/** Citizens whose letter is open and needs a reply. */
export const waiting = s => CITIZENS.map(c => c.id).filter(id => s.lives[id].asked !== null);

/** How many finished stories ended well or badly. */
export function fates(s) {
  const ends = Object.values(s.lives).map(l => l.end);
  return { good: ends.filter(e => e === 'good').length, bad: ends.filter(e => e === 'bad').length };
}

function goTo(s, id, node) {
  const life = s.lives[id];
  life.node = node; life.asked = null;
  life.due = s.month + (storyOf(id)[node].after ?? 0);
}

/** Opens the chapter that is due; branches and immediate chapters resolve in the same month. */
function openChapter(s, id) {
  const life = s.lives[id];
  while (!life.end && life.asked === null && life.due <= s.month) {
    const n = storyOf(id)[life.node];
    if (n.if) { goTo(s, id, n.if(s) ? n.yes : n.no); continue; }
    life.log.push({ month: s.month, text: n.text });
    if (n.fx) applyFx(s, n.fx);
    if (n.end) life.end = n.end;
    else if (n.choices) life.asked = s.month;
    else goTo(s, id, n.to);
  }
}

function stepStories(s) {
  for (const { id } of CITIZENS) {
    const life = s.lives[id];
    if (life.asked !== null && s.month - life.asked >= REPLY_MONTHS) {
      life.log.push({ month: s.month, silent: true });
      goTo(s, id, storyOf(id)[life.node].silent);
    }
    openChapter(s, id);
  }
}

export function cannotReply(s, id, i) {
  if (s.over) return 'انتهت اللعبة';
  if (!s.lives[id] || s.lives[id].asked === null) return 'لا رسالة تنتظر الرد';
  const c = storyOf(id)[s.lives[id].node].choices[i];
  if (!c) return 'رد غير صالح';
  if (-(c.fx.influence ?? 0) > s.influence) return `يحتاج ${-c.fx.influence} نفوذ`;
  if (-(c.fx.treasury ?? 0) > s.treasury) return `يحتاج ${-c.fx.treasury} مليار`;
  return null;
}

export function reply(prev, id, i) {
  const why = cannotReply(prev, id, i);
  need(!why, why);
  const s = copy(prev), c = storyOf(id)[s.lives[id].node].choices[i];
  applyFx(s, c.fx);
  if (c.act === 'warn' && s.plot) s.plot.known = true;
  s.lives[id].log.push({ month: s.month, you: c.label });
  goTo(s, id, c.to);
  return s;
}

/** Everyday mail from people whose story is still open and who are not waiting for an answer. */
function stepMail(s) {
  if (s.month % 2) return;
  const open = CITIZENS.filter(c => !s.lives[c.id].end && s.lives[c.id].asked === null);
  if (!open.length) return;
  const c = open[(s.month / 2) % open.length], g = c.feel ? c.feel(s) : s.groups[c.group];
  s.mail = [{ month: s.month, who: c.id, text: c.says[g < 45 ? 0 : g < 62 ? 1 : 2] }, ...s.mail].slice(0, 24);
}

function pickEvent(s) {
  const due = s.later.find(l => l.event && l.month <= s.month);
  if (due) {
    s.later = s.later.filter(l => l !== due);
    if (due.event === 'confidence' && !s.plot) return pickEvent(s); // the plot ended before the vote
    if (due.event === 'exposed' && s.war?.nation === due.nation) return pickEvent(s);
    if (due.event === 'secede' && s.regions[due.region]?.lost) return pickEvent(s);
    if (due.event === 'pmrebel' && !premierOf(s)) return pickEvent(s);
    if (due.event === 'partners' && !inCoalition(s, due.bloc)) return pickEvent(s);
    if (due.event === 'ultimatum' && s.war) return pickEvent(s);
    if (due.event === 'revolt' && (s.war || !s.nations[due.nation]?.tribute)) return pickEvent(s);
    s.event = { id: due.event, post: due.post, ...(due.nation ? { nation: due.nation } : {}), ...(due.bloc ? { bloc: due.bloc } : {}), ...(due.region ? { region: due.region } : {}) };
    s.seen[due.event] = s.month;
    return;
  }
  if (s.script) { const id = s.script.events[s.month]; if (id) { s.event = { id, post: MAIN[(s.month * 7) % MAIN.length] }; s.seen[id] = s.month; } return; }
  if (rnd(s) > 0.78) return;
  const bag = EVENTS.filter(e => s.seen[e.id] === undefined || s.month - s.seen[e.id] >= REPEAT_GAP).map(e => [e, e.w(s)]).filter(x => x[1] > 0);
  let r = rnd(s) * sum(bag.map(x => x[1]));
  const e = bag.find(x => (r -= x[1]) < 0)?.[0];
  if (!e) return;
  const by = f => MAIN.slice().sort((a, b) => f(s.ministers[a]) - f(s.ministers[b]))[0];
  const post = e.post === 'crooked' ? by(m => m.honest) : e.post === 'plotter' ? by(m => m.loyal) : MAIN[Math.floor(rnd(s) * MAIN.length)];
  s.event = { id: e.id, post };
  s.seen[e.id] = s.month;
}

export function visionMet(s) {
  const v = VISIONS[s.vision], x = s.metrics[v.metric];
  return v.below ? x <= v.target : x >= v.target;
}

function checkEnd(s) {
  const end = (type, win = false) => { s.over = { type, win }; };
  if (s.over) return; // a lost war or the ruler's death already ended it
  s.lowMonths = approval(s) < 22 ? s.lowMonths + 1 : 0;
  if (s.debt > debtLimit(s)) return end('bankrupt');
  if (s.lowMonths >= 3) return end('revolution');
  if (fallenApart(s)) return end('dissolved');
  const risk = coupRisk(s);
  if (reign(s) > 5 && risk > 55 && rnd(s) < (risk - 50) / 150) return end('coup');
  if (s.metrics.threat > 72 && s.metrics.army < 25 && rnd(s) < 0.25) return end('invaded');
  if (s.mode === 'vision') {
    if (visionMet(s)) return end('vision', true);
    if (reign(s) >= VISION_MONTHS) return end('timeout');
  }
  if (s.mode === 'weekly' && s.month >= CHALLENGE_MONTHS) return end('weekly', true);
  if (s.mode === 'scenario') {
    const x = scenarioOf(s.scenario), f = { net: forecast(s).net, backing: backing(s).total }, late = s.month >= x.months;
    if (x.fail?.(s)) return end('missed');
    if ((!x.atEnd || late) && reached(s, f)) { s.stars = starsFor(s, f); return end('mission', true); }
    if (late) return end('missed');
  }
  if (s.mode === 'election' && reign(s) % TERM === 0) {
    const vote = clamp(voteFor(s) + between(s, -2, 2));
    s.lastVote = Math.round(vote * 10) / 10;
    if (vote < 50) return end('lost');
    s.terms += 1;
    report(s, `فوز في الانتخابات بنسبة ${s.lastVote}%`);
    if (s.terms >= 2) return end('elected', true);
    s.influence = clamp(s.influence + 3, 0, 10);
    const [top, , low] = BLOC_IDS.slice().sort((a, b) => s.blocs[b] - s.blocs[a]);
    s.seats[top] += 6; s.seats[low] -= 6;
  }
}

/** The foreign ministry warms or cools every neighbour a little each month. */
function stepDiplomats(s) {
  const v = (power(s, 'foreign') - NORM) * 0.16;
  for (const [id, n] of Object.entries(s.nations)) if (s.war?.nation !== id) n.relation = clamp(n.relation + v);
}

export function nextMonth(prev) {
  playable(prev);
  need(!prev.event, 'هناك ملف ينتظر قرارك');
  const s = copy(prev);
  s.prev = { metrics: { ...s.metrics }, groups: { ...s.groups }, blocs: { ...s.blocs }, approval: approval(s) };
  const paid = labSpend(s);
  s.treasury += forecast(s).net;
  s.month += 1; s.spoke = false; s.pressed = false; s.spied = false; s.funded = 0;
  const swing = RESOURCES[s.country.resource].swing;
  s.market = clamp(s.market * 0.8 + between(s, -swing, swing) * 0.6, -swing, swing);
  stepMetrics(s); stepGroups(s); stepPolitics(s); stepParliament(s); stepPlot(s); settlePromises(s); stepResearch(s, paid);
  for (const l of s.later.filter(l => !l.event && l.month <= s.month)) applyFx(s, l.fx, l.post);
  s.later = s.later.filter(l => l.event || l.month > s.month); // due events wait for pickEvent
  stepArsenal(s); if (!s.shadow) { stepGovernment(s); stepAgenda(s, p => power(s, p)); stepRegions(s); stepMega(s); }
  stepForge(s); stepIntel(s, { steal: stealResearch, design: stealDesign, watch: power(s, 'interior') }); stepWorld(s); stepDiplomats(s); stepDrama(s); stepTalk(s); stepInvest(s); stepRevenue(s); stepStaff(s);
  if (s.treasury < 0) { s.debt += -s.treasury * 1.05; s.treasury = 0; report(s, 'الخزينة فارغة: الدولة تقترض لتغطية العجز'); }
  s.debt = Math.max(0, s.debt);
  stepLife(s);
  s.influence = clamp(s.influence + (0.4 + approval(s) / 80) * (0.55 + s.life.health / 180) + (GOVS[s.country.gov].influence ?? 0) + (power(s, 'state') - NORM) * 0.05, 0, 10);
  stepStories(s); stepMail(s); stepReports(s, reportFacts(s));
  s.history = [...s.history, snapshot(s)].slice(-120);
  checkEnd(s);
  if (!s.over) { pickEvent(s); if (!s.shadow) stepPaper(s); }
  return s;
}

/** Legacy score from 0 to 100. */
export function score(s) {
  const m = s.metrics;
  return Math.round(clamp(approval(s) * 0.35 + (m.economy + m.education + m.services + m.security + m.health) / 5 * 0.45
    + (100 - m.corruption) * 0.1 + Math.min(10, s.month / 6) + Math.min(10, s.techs.length) - (s.debt / debtLimit(s)) * 12 + (fates(s).good - fates(s).bad) * 0.35 + (LEVELS[s.level].press - 1) * 12 - Math.min(20, s.arms.used * 4) + s.badges.length * 0.7 + s.wars.won * 3 + (s.crises.won - s.crises.lost) * 1.5 - lostCount(s) * 4 + Object.values(s.mega.works).filter(w => w.opened !== null).length * 2));
}

/** Version 1 had three ministries, version 2 had no parliament, version 3 no branching stories, version 4 no orders or conversations, version 5 no investments, version 6 no direct revenue, version 7 no officials or missions, version 8 one shared research pool, version 9 eight citizens and no research chief, version 10 no reports, version 11 no neighbours, crises or opposition, version 12 reports that could not be edited, version 13 no private life, version 14 no scenarios or successors, version 15 no arsenal or intelligence agency, version 16 six ministries and no weapons industry, version 17 no line ministries, version 18 no head of appointments, version 19 no vast treasury, version 20 no prime minister, coalition or ministers' programmes, version 21 no regions or great projects: add what is missing, keep everything else. */
function upgrade(old) {
  const s = { ...freshPolitics(), ...freshTalk(), invest: freshInvest(), revenue: freshRevenue(), ...freshStaff(), ...freshReports(), ...freshWorld(LEVELS.hard.press), life: freshLife(), chronicle: [], ...freshForum(), papers: [], ...freshModes(old.seed), level: 'hard', progress: {}, lab: freshLab(), ...copy(old), v: VERSION };
  if (!s.rival) { Object.assign(s, freshDrama(s)); s.crises.last = s.month; }
  if (old.v < 9 && s.research) { s.progress[s.research] = s.points; s.points = 0; } // points used to be one shared pool
  for (const m of [...Object.values(s.ministers), ...Object.values(s.pool).flat()]) m.bloc ??= anyBloc(s);
  s.metrics = { ...BASE, ...s.metrics };
  for (const k of POST_IDS) {
    if (k in s.ministers) continue;
    s.budget[k] = 5; s.pool[k] = [];
    s.ministers[k] = makePerson(s, true);
    while (s.pool[k].length < 2) s.pool[k].push(makePerson(s));
  }
  s.intel = { ...freshIntel(), ...s.intel };
  if (old.v < 18) report(s, `حقائب جديدة في الحكومة: ${POST_IDS.filter(k => !(k in old.ministers)).map(k => POSTS[k].short).join('، ')}`);
  if (old.v === 1) report(s, 'ثلاث وزارات جديدة تنضم إلى الحكومة: الصحة والعدل والإعلام');
  modernize(s);
  // Citizens the player already knows resume; the others introduce themselves.
  s.lives = Object.fromEntries(CITIZENS.map(c => [c.id, s.lives?.[c.id] ?? lifeStart(c, s.month > 6 ? c.resume : c.first, s.month)]));
  s.regions ??= freshRegions(s);
  if (!s.goals.length) setGoals(s);
  if (old.v < 20 && !s.over && !s.scenario && s.week === null && !s.shadow) { // a gift to every free rule under way; challenges keep their own money
    s.treasury += VAST;
    report(s, 'رصد جديد: 100,000 مليار تدخل الخزينة');
  }
  if (old.v < 8) { // every rule now opens with this grant, including one already under way
    s.treasury += OPENING;
    report(s, `رصد افتتاحي: ${OPENING} مليار للخزينة`);
  }
  if (old.v < 3) report(s, 'البرلمان يفتتح دورته الأولى بثلاث كتل');
  return s;
}

/** Turns stored data into a playable state, or null when it cannot be trusted. */
export function loadSave(raw) {
  try {
    const s = raw?.v >= 1 && raw.v < VERSION ? upgrade(raw) : raw;
    return isValidSave(s) ? s : null;
  } catch { return null; }
}

/** Guards the loader: a save from another version or edited by hand is rejected, not rendered. */
export function isValidSave(s) {
  const nums = (o, keys) => !!o && keys.every(k => Number.isFinite(o[k]));
  try {
    return s.v === VERSION && nums(s, ['seed', 'month', 'treasury', 'debt', 'influence', 'tax', 'points', 'market', 'lowMonths', 'terms'])
      && nums(s.metrics, Object.keys(METRICS)) && nums(s.groups, Object.keys(GROUPS)) && nums(s.budget, POST_IDS)
      && POST_IDS.every(k => [s.ministers[k], ...s.pool[k]].every(m => typeof m.name === 'string' && m.bloc in BLOCS && nums(m, ['skill', 'honest', 'loyal', 'ambition'])))
      && s.mode in MODES && s.vision in VISIONS && s.country.gov in GOVS && s.country.resource in RESOURCES
      && typeof s.country.name === 'string' && typeof s.country.leader === 'string' && /^#[0-9a-f]{6}$/i.test(s.country.color)
      && (s.event === null || (!!eventOf(s) && s.event.post in POSTS))
      && (s.research === null || TECHS.some(t => t.id === s.research)) && (s.lab.focus === 'all' || TECHS.some(t => t.branch === s.lab.focus)) && Number.isInteger(s.lab.fund) && typeof s.lab.auto === 'boolean' && Object.entries(s.progress).every(([id, n]) => TECHS.some(t => t.id === id) && Number.isFinite(n)) && s.techs.every(id => TECHS.some(t => t.id === id))
      && (s.feud === null || s.feud.every(k => k in POSTS))
      && nums(s.blocs, BLOC_IDS) && nums(s.seats, BLOC_IDS) && Number.isFinite(s.lawAt) && s.laws.every(id => LAWS.some(l => l.id === id))
      && s.promises.every(p => p.bloc in BLOCS && Number.isFinite(p.due) && (p.kind === 'post' ? p.what in POSTS : LAWS.some(l => l.id === p.what)))
      && (s.plot === null || (s.plot.leader in POSTS && Number.isFinite(s.plot.progress)))
      && CITIZENS.every(c => { const l = s.lives[c.id]; return l.node in c.story && Number.isFinite(l.due) && Array.isArray(l.log) && (l.asked === null || !!c.story[l.node].choices); })
      && Object.values(s.chats).every(t => t.every(m => typeof m.text === 'string' && Number.isFinite(m.month) && (m.notes ?? []).every(n => typeof n === 'string')))
      && s.decrees.every(d => d.post in POSTS && typeof d.title === 'string' && Number.isFinite(d.month) && Number.isFinite(d.cost) && Object.entries(d.fx).every(([k, v]) => ORDER_KEYS.includes(k) && Number.isFinite(v)))
      && s.demands.every(d => d.post in POSTS && d.group in GROUPS && groupOf(d.who) && typeof d.title === 'string' && Number.isFinite(d.due))
      && validInvest(s) && validRevenue(s) && validStaff(s) && validReports(s) && Object.hasOwn(LEVELS, s.level) && validWorld(s) && validDrama(s) && Array.isArray(s.chronicle) && validLife(s) && validForum(s) && validPapers(s) && validModes(s) && validArsenal(s) && validIntel(s) && validForge(s) && validAgenda(s) && validRegions(s) && validMega(s) && validGovernment(s) && !!s.did && !!s.ordered && !!s.heard && Number.isFinite(s.serial)
      && [s.news, s.mail, s.history, s.later].every(Array.isArray)
      && s.later.every(l => Number.isFinite(l.month) && (l.event === undefined || EVENTS.some(e => e.id === l.event))) && s.mail.every(x => CITIZENS.some(c => c.id === x.who));
  } catch { return false; }
}
