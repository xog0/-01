// Simulation engine: pure functions over a JSON-serialisable state. No DOM, no Date, no Math.random.
import { POSTS, METRICS, GROUPS, GOVS, RESOURCES, PRESETS, VISIONS, MODES, TECHS, NAMES, EVENTS, CITIZENS, approvalOf } from './data.js';

export const VERSION = 2;
export const TERM = 24, VISION_MONTHS = 60, DEBT_LIMIT = 200, REPEAT_GAP = 13;
const POST_IDS = Object.keys(POSTS);
const clamp = (v, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, v));
const copy = s => structuredClone(s);
const sum = a => a.reduce((x, y) => x + y, 0);

const BASE = { economy: 48, unemployment: 12, inflation: 4, services: 45, health: 46, education: 44, security: 48, corruption: 35, trust: 46, army: 45, threat: 35 };

/** mulberry32 step; the seed lives in the state so saves replay identically. */
function rnd(s) {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const between = (s, a, b) => a + rnd(s) * (b - a);

function makeMinister(s, easy = false) {
  const used = new Set([...Object.values(s.ministers), ...Object.values(s.pool).flat()].map(m => m.name));
  const free = NAMES.filter(n => !used.has(n));
  return {
    name: free[Math.floor(rnd(s) * free.length)],
    skill: Math.round(between(s, easy ? 45 : 30, easy ? 70 : 95)),
    honest: Math.round(between(s, 20, 95)),
    loyal: Math.round(between(s, easy ? 55 : 45, 80)),
    ambition: Math.round(between(s, 20, 90)),
    known: false,
  };
}

export function newGame({ mode = 'open', vision = 'jobs', preset, name, leader, gov = 'republic', resource = 'farming', color = '#0f766e', seed = 1 } = {}) {
  const p = PRESETS.find(x => x.id === preset);
  const start = { treasury: 50, debt: 20, ...p?.start };
  const base = BASE;
  const s = {
    v: VERSION, seed: seed | 0, month: 0, mode: MODES[mode] ? mode : 'open', vision: VISIONS[vision] ? vision : 'jobs', terms: 0,
    country: {
      name: String(p?.name ?? name ?? '').trim().slice(0, 30) || 'دولتي',
      leader: String(p?.leader ?? leader ?? '').trim().slice(0, 30) || 'الرئيس',
      gov: p?.gov ?? (GOVS[gov] ? gov : 'republic'),
      resource: p?.resource ?? (RESOURCES[resource] ? resource : 'farming'),
      color: p?.color ?? (/^#[0-9a-f]{6}$/i.test(color) ? color : '#0f766e'),
    },
    treasury: start.treasury, debt: start.debt, influence: 5, tax: 22,
    budget: Object.fromEntries(POST_IDS.map(k => [k, 5])),
    metrics: Object.fromEntries(Object.keys(METRICS).map(k => [k, start[k] ?? base[k]])),
    groups: { youth: 52, workers: 52, business: 52, retirees: 52, military: 55 },
    ministers: {}, pool: Object.fromEntries(POST_IDS.map(k => [k, []])), feud: null,
    techs: [], research: null, points: 0, market: 0,
    event: null, seen: {}, later: [], news: [], mail: [], history: [], prev: null,
    lowMonths: 0, spoke: false, over: null,
  };
  for (const k of POST_IDS) s.ministers[k] = makeMinister(s, true);
  for (const k of POST_IDS) while (s.pool[k].length < 2) s.pool[k].push(makeMinister(s));
  s.history.push(snapshot(s));
  s.news.push({ month: 0, text: `${s.country.leader}: بدء عهد جديد في ${s.country.name}` });
  s.event = { id: 'budgetwar', post: 'education' };
  s.seen.budgetwar = 0;
  return s;
}

export const approval = approvalOf;
const snapshot = s => ({ approval: Math.round(approval(s)), treasury: Math.round(s.treasury), debt: Math.round(s.debt) });

/** Budget that turns into results: after theft, scaled by skill, cut by a feud. */
export function power(s, post) {
  const m = s.ministers[post];
  const stolen = (100 - m.honest) / 100 * 0.3;
  return s.budget[post] * (1 - stolen) * (0.55 + m.skill / 125) * (s.feud?.includes(post) ? 0.75 : 1);
}

const tech = s => TECHS.filter(t => s.techs.includes(t.id));
const mod = (s, k) => sum(tech(s).map(t => t.mods[k] ?? 0));

export function forecast(s) {
  const m = s.metrics;
  const taxes = s.tax * (m.economy / 50) * (1 - m.corruption / 250);
  const resource = Math.max(0, RESOURCES[s.country.resource].income + s.market);
  const research = sum(tech(s).map(t => t.income ?? 0));
  const ministries = sum(POST_IDS.map(k => s.budget[k] * POSTS[k].cost));
  const interest = s.debt * 0.012;
  const fixed = 2;
  return { taxes, resource, research, ministries, interest, fixed, net: taxes + resource + research - ministries - interest - fixed };
}

/** Two disloyal ministers side together against the president. */
export function alliance(s) {
  const a = POST_IDS.filter(k => s.ministers[k].loyal < 35);
  return a.length > 1 ? a : null;
}

export function coupRisk(s) {
  const d = s.ministers.security;
  return clamp((50 - s.groups.military) * 1.2 + (50 - d.loyal) * 0.5 + (d.ambition - 50) * 0.25
    + (40 - approval(s)) * 0.5 + (alliance(s) ? 12 : 0) + (GOVS[s.country.gov].coup ?? 0) + 10);
}

export const eventOf = s => (s.event ? EVENTS.find(e => e.id === s.event.id) : null);
const need = (ok, msg) => { if (!ok) throw new Error(msg); };
const playable = s => need(!s.over, 'انتهت اللعبة');

function applyFx(s, fx, post) {
  for (const [key, d] of Object.entries(fx)) {
    if (key === 'treasury' || key === 'debt') s[key] += d;
    else if (key === 'influence') s.influence = clamp(s.influence + d, 0, 10);
    else if (key in s.metrics) s.metrics[key] = clamp(s.metrics[key] + d);
    else if (key in s.groups) s.groups[key] = clamp(s.groups[key] + d);
    else if (key.startsWith('loyal:')) {
      const m = s.ministers[key === 'loyal:@' ? post : key.slice(6)];
      m.loyal = clamp(m.loyal + d);
    } else throw new Error(`unknown effect ${key}`);
  }
}

function report(s, text) { s.news = [{ month: s.month, text }, ...s.news].slice(0, 40); }

function appoint(s, post, i) {
  const m = s.pool[post].splice(i, 1)[0];
  s.ministers[post] = { ...m, loyal: clamp(m.loyal + 10) };
  s.pool[post].push(makeMinister(s));
  if (s.feud?.includes(post)) s.feud = null;
}

export function choose(prev, i) {
  playable(prev);
  const c = eventOf(prev)?.choices[i];
  need(c, 'اختيار غير صالح');
  const s = copy(prev), post = s.event.post;
  applyFx(s, c.fx, post);
  if (c.later) s.later.push({ month: s.month + c.later.in, fx: c.later.fx, post });
  if (c.next) s.later.push({ month: s.month + c.next.in, fx: {}, post, event: c.next.id });
  if (c.act === 'fire') appoint(s, post, 0);
  if (c.act === 'tame') s.ministers[post].ambition = clamp(s.ministers[post].ambition - 25);
  report(s, c.news);
  s.event = null;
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
  const s = copy(prev); s.research = id; return s;
}

export const ACTIONS = {
  speech: { influence: 2, no: s => s.spoke && 'خطاب واحد في الشهر',
    run: s => { for (const k in s.groups) s.groups[k] = clamp(s.groups[k] + 2 + s.metrics.trust / 23); s.spoke = true; report(s, 'خطاب رئاسي متلفز إلى الشعب'); } },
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
  drill: { treasury: 5, run: s => applyFx(s, { army: 3, threat: -9, military: 3 }) },
  raise: { treasury: 6, run: s => applyFx(s, { military: 11 }) },
  shuffle: { influence: 3, run: s => { applyFx(s, { 'loyal:security': 18, military: -5 }); report(s, 'تغييرات في قيادة الجيش'); } },
  campaign: { treasury: 5, run: s => { applyFx(s, { health: 6, retirees: 3 }); report(s, 'حملة صحية تصل إلى القرى'); } },
  audit: { influence: 2, run: s => {
    applyFx(s, { corruption: -5 });
    for (const p of POST_IDS) if (p !== 'justice' && s.ministers[p].honest < 50) s.ministers[p].loyal = clamp(s.ministers[p].loyal - 7);
    report(s, 'حملة نزاهة تراجع عقود الوزارات'); } },
  press: { influence: 1, no: s => s.pressed && 'مؤتمر واحد في الشهر', run: s => { applyFx(s, { trust: 6, 'loyal:media': 3 }); s.pressed = true; report(s, 'مؤتمر صحفي بأسئلة مفتوحة'); } },
  borrow: { no: s => s.debt + 10 > DEBT_LIMIT * 0.8 && 'لا أحد يقبل إقراضك', run: s => { s.treasury += 10; s.debt += 10.5; } },
  repay: { treasury: 10, no: s => s.debt < 10 && 'لا يوجد دين كافٍ للسداد', run: s => { s.debt -= 10; } },
  retire: { no: s => s.mode !== 'open' && 'متاح في الحكم المفتوح فقط', run: s => { s.over = { type: 'retired', win: true }; } },
};

function parse(arg) { const [post, i] = String(arg ?? '').split(':'); return [post, Number(i)]; }

/** Why an action is unavailable, or null when it can be taken. */
export function cannot(s, id, arg) {
  const a = ACTIONS[id];
  if (!a) return 'إجراء غير معروف';
  if (s.over) return 'انتهت اللعبة';
  const [post, i] = parse(arg);
  if (a.post && !(post in s.ministers)) return 'وزارة غير معروفة';
  if ((a.influence ?? 0) > s.influence) return `يحتاج ${a.influence} نفوذ`;
  if ((a.treasury ?? 0) > s.treasury) return `يحتاج ${a.treasury} مليار`;
  return a.no?.(s, post, i) || null;
}

export function act(prev, id, arg) {
  const why = cannot(prev, id, arg);
  need(!why, why);
  const s = copy(prev), a = ACTIONS[id];
  s.influence -= a.influence ?? 0;
  s.treasury -= a.treasury ?? 0;
  a.run(s, ...parse(arg));
  return s;
}

function stepMetrics(s) {
  const m = s.metrics, eco = power(s, 'economy'), sec = power(s, 'security'), edu = power(s, 'education');
  const med = power(s, 'health'), law = power(s, 'justice'), voice = power(s, 'media');
  const res = RESOURCES[s.country.resource];
  const deficit = Math.max(0, -forecast(s).net);
  const theft = sum(POST_IDS.map(k => (100 - s.ministers[k].honest) * s.budget[k])) / Math.max(1, sum(Object.values(s.budget)));
  const target = {
    economy: 28 + eco * 5 + m.education * 0.25 - Math.max(0, s.tax - 20) * 1.1 - m.corruption * 0.2 - Math.max(0, m.inflation - 4) * 1.2 + m.security * 0.12,
    unemployment: 29 - m.economy * 0.25 - m.education * 0.1 + (res.unemployment ?? 0),
    inflation: 3 + deficit * 0.5 + s.debt * 0.015 + (res.inflation ?? 0),
    services: 20 + eco * 6,
    health: 16 + med * 7 + (m.services - 45) * 0.15,
    education: 12 + edu * 9,
    security: 26 + sec * 6 - m.corruption * 0.12 - Math.max(0, m.unemployment - 10),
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

function stepGroups(s) {
  const m = s.metrics;
  const target = {
    youth: 54 + (m.education - 45) * 0.5 - (m.unemployment - 11) * 2.2 - (m.corruption - 35) * 0.2 + (m.trust - 45) * 0.15,
    workers: 54 - (m.unemployment - 11) * 1.8 - (m.inflation - 4) * 2.5 - (s.tax - 22) * 1.1 + (m.services - 45) * 0.2 + (m.health - 45) * 0.15,
    business: 54 + (m.economy - 48) * 0.7 - (s.tax - 22) * 1.6 - (m.corruption - 35) * 0.35 + (m.security - 48) * 0.3,
    retirees: 54 + (m.services - 45) * 0.3 + (m.health - 45) * 0.45 - (m.inflation - 4) * 2.8 + (m.security - 48) * 0.35,
    military: 54 + (s.budget.security - 5) * 6 + (m.army - 45) * 0.5 - (m.threat - 35) * 0.15,
  };
  for (const k in target) s.groups[k] = clamp(s.groups[k] + (clamp(target[k]) - s.groups[k]) * 0.16);
}

function stepPolitics(s) {
  const calm = GOVS[s.country.gov].loyalty ?? 0, happy = approval(s);
  for (const k of POST_IDS) {
    const m = s.ministers[k];
    m.loyal = clamp(m.loyal - m.ambition / 80 + calm + (happy - 50) * 0.03 + (s.budget[k] - 5) * 0.25);
    if (m.loyal < 8) {
      report(s, `استقالة ${m.name} من وزارة ${POSTS[k].name}`);
      appoint(s, k, 0);
      s.influence = clamp(s.influence - 1, 0, 10);
    }
  }
  if (!s.feud && rnd(s) < 0.09) {
    const [a, b] = POST_IDS.slice().sort((x, y) => s.ministers[y].ambition - s.ministers[x].ambition);
    if (s.ministers[a].ambition + s.ministers[b].ambition > 130) {
      s.feud = [a, b];
      report(s, `خلاف علني بين ${s.ministers[a].name} و${s.ministers[b].name} يعطل وزارتيهما`);
    }
  }
}

function stepResearch(s) {
  if (!s.research) return;
  s.points += 0.8 + power(s, 'education') * s.metrics.education / 70;
  const t = TECHS.find(x => x.id === s.research);
  if (s.points < t.cost) return;
  s.points -= t.cost; s.techs.push(t.id); s.research = null;
  report(s, `إنجاز وطني: ${t.name}`);
}

function stepMail(s) {
  const post = (c, text, story) => { s.mail = [{ month: s.month, who: c.id, text, story }, ...s.mail].slice(0, 24); };
  let told = false;
  for (const c of CITIZENS) {
    const b = c.beats.find(x => x.at === s.month);
    if (b) { post(c, b.test(s) ? b.yes : b.no, true); told = true; }
  }
  if (told || s.month % 2) return;
  const c = CITIZENS[(s.month / 2) % CITIZENS.length], g = s.groups[c.group];
  post(c, c.says[g < 42 ? 0 : g < 60 ? 1 : 2], false);
}

function pickEvent(s) {
  const due = s.later.find(l => l.event && l.month <= s.month);
  if (due) {
    s.later = s.later.filter(l => l !== due);
    s.event = { id: due.event, post: due.post };
    s.seen[due.event] = s.month;
    return;
  }
  if (rnd(s) > 0.78) return;
  const bag = EVENTS.filter(e => s.seen[e.id] === undefined || s.month - s.seen[e.id] >= REPEAT_GAP).map(e => [e, e.w(s)]).filter(x => x[1] > 0);
  let r = rnd(s) * sum(bag.map(x => x[1]));
  const e = bag.find(x => (r -= x[1]) < 0)?.[0];
  if (!e) return;
  const by = f => POST_IDS.slice().sort((a, b) => f(s.ministers[a]) - f(s.ministers[b]))[0];
  const post = e.post === 'crooked' ? by(m => m.honest) : e.post === 'plotter' ? by(m => m.loyal) : POST_IDS[Math.floor(rnd(s) * POST_IDS.length)];
  s.event = { id: e.id, post };
  s.seen[e.id] = s.month;
}

export function visionMet(s) {
  const v = VISIONS[s.vision], x = s.metrics[v.metric];
  return v.below ? x <= v.target : x >= v.target;
}

function checkEnd(s) {
  const end = (type, win = false) => { s.over = { type, win }; };
  s.lowMonths = approval(s) < 22 ? s.lowMonths + 1 : 0;
  if (s.debt > DEBT_LIMIT) return end('bankrupt');
  if (s.lowMonths >= 3) return end('revolution');
  const risk = coupRisk(s);
  if (s.month > 5 && risk > 55 && rnd(s) < (risk - 50) / 150) return end('coup');
  if (s.metrics.threat > 72 && s.metrics.army < 25 && rnd(s) < 0.25) return end('invaded');
  if (s.mode === 'vision') {
    if (visionMet(s)) return end('vision', true);
    if (s.month >= VISION_MONTHS) return end('timeout');
  }
  if (s.mode === 'election' && s.month % TERM === 0) {
    const vote = clamp(approval(s) + between(s, -2, 2));
    s.lastVote = Math.round(vote * 10) / 10;
    if (vote < 50) return end('lost');
    s.terms += 1;
    report(s, `فوز في الانتخابات بنسبة ${s.lastVote}%`);
    if (s.terms >= 2) return end('elected', true);
    s.influence = clamp(s.influence + 3, 0, 10);
  }
}

export function nextMonth(prev) {
  playable(prev);
  need(!prev.event, 'هناك ملف ينتظر قرارك');
  const s = copy(prev);
  s.prev = { metrics: { ...s.metrics }, groups: { ...s.groups }, approval: approval(s) };
  s.treasury += forecast(s).net;
  s.month += 1; s.spoke = false; s.pressed = false;
  const swing = RESOURCES[s.country.resource].swing;
  s.market = clamp(s.market * 0.8 + between(s, -swing, swing) * 0.6, -swing, swing);
  stepMetrics(s); stepGroups(s); stepPolitics(s); stepResearch(s);
  for (const l of s.later.filter(l => !l.event && l.month <= s.month)) applyFx(s, l.fx, l.post);
  s.later = s.later.filter(l => l.event || l.month > s.month); // due events wait for pickEvent
  if (s.treasury < 0) { s.debt += -s.treasury * 1.05; s.treasury = 0; report(s, 'الخزينة فارغة: الدولة تقترض لتغطية العجز'); }
  s.debt = Math.max(0, s.debt);
  s.influence = clamp(s.influence + 0.4 + approval(s) / 80 + (GOVS[s.country.gov].influence ?? 0), 0, 10);
  stepMail(s);
  s.history = [...s.history, snapshot(s)].slice(-120);
  checkEnd(s);
  if (!s.over) pickEvent(s);
  return s;
}

/** Legacy score from 0 to 100. */
export function score(s) {
  const m = s.metrics;
  return Math.round(clamp(approval(s) * 0.35 + (m.economy + m.education + m.services + m.security + m.health) / 5 * 0.45
    + (100 - m.corruption) * 0.1 + Math.min(10, s.month / 6) + s.techs.length - s.debt * 0.06));
}

/** Version 1 had three ministries: add the new ones, keep everything the player already did. */
function upgrade(old) {
  const s = copy(old);
  s.v = VERSION;
  s.metrics = { ...BASE, ...s.metrics };
  for (const k of POST_IDS) {
    if (k in s.ministers) continue;
    s.budget[k] = 5; s.pool[k] = [];
    s.ministers[k] = makeMinister(s, true);
    while (s.pool[k].length < 2) s.pool[k].push(makeMinister(s));
  }
  report(s, 'ثلاث وزارات جديدة تنضم إلى الحكومة: الصحة والعدل والإعلام');
  return s;
}

/** Turns stored data into a playable state, or null when it cannot be trusted. */
export function loadSave(raw) {
  try {
    const s = raw?.v === 1 ? upgrade(raw) : raw;
    return isValidSave(s) ? s : null;
  } catch { return null; }
}

/** Guards the loader: a save from another version or edited by hand is rejected, not rendered. */
export function isValidSave(s) {
  const nums = (o, keys) => !!o && keys.every(k => Number.isFinite(o[k]));
  try {
    return s.v === VERSION && nums(s, ['seed', 'month', 'treasury', 'debt', 'influence', 'tax', 'points', 'market', 'lowMonths', 'terms'])
      && nums(s.metrics, Object.keys(METRICS)) && nums(s.groups, Object.keys(GROUPS)) && nums(s.budget, POST_IDS)
      && POST_IDS.every(k => [s.ministers[k], ...s.pool[k]].every(m => typeof m.name === 'string' && nums(m, ['skill', 'honest', 'loyal', 'ambition'])))
      && s.mode in MODES && s.vision in VISIONS && s.country.gov in GOVS && s.country.resource in RESOURCES
      && typeof s.country.name === 'string' && typeof s.country.leader === 'string' && /^#[0-9a-f]{6}$/i.test(s.country.color)
      && (s.event === null || (!!eventOf(s) && s.event.post in POSTS))
      && (s.research === null || TECHS.some(t => t.id === s.research)) && s.techs.every(id => TECHS.some(t => t.id === id))
      && (s.feud === null || s.feud.every(k => k in POSTS))
      && [s.news, s.mail, s.history, s.later].every(Array.isArray)
      && s.later.every(l => Number.isFinite(l.month) && (l.event === undefined || EVENTS.some(e => e.id === l.event))) && s.mail.every(x => CITIZENS.some(c => c.id === x.who));
  } catch { return false; }
}
