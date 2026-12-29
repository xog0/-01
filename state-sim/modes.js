// Other ways to play: ready scenarios, the weekly challenge, and ruling on as the successor.
import { EVENTS, PRESETS, approvalOf } from './data.js';
import { CRISES, LEVELS } from './trials.js';
import { SECRETS } from './lifedata.js';
import { freshLife } from './life.js';
import { rivalOf, newCrisis, voteFor, setGoals } from './drama.js';
import { clamp, copy, need, applyFx, report, debtLimit, makePerson, rnd } from './core.js';

// ---------- Scenarios ----------
// `setup` changes a new game; `now` measures the goal; `atEnd` goals are judged only when time runs out; `fail` ends it early.
export const SCENARIOS = [
  { id: 'broke', name: 'ورثت دولة مفلسة', text: 'سلفك ترك لك رسالة من سطر واحد: «آسف». في الخزينة 8 مليارات، والدائنون في غرفة الانتظار.', months: 24, preset: 'riwa', hard: 'متوسط',
    goal: 'خفض الدين إلى 70 مليارًا', target: 70, up: false, now: s => s.debt, setup: s => { s.treasury = 8; s.debt = 128; Object.assign(s.metrics, { economy: 45, unemployment: 15, trust: 38 }); } },
  { id: 'aftercoup', name: 'اليوم الأول بعد الانقلاب', text: 'الدبابات ما زالت في الشوارع، والجنرالات الذين أجلسوك على الكرسي ينتظرون الشكر. والناس ينتظرون أن ترحل.', months: 18, preset: 'tilal', hard: 'صعب',
    goal: 'الوصول إلى تأييد 55%', target: 55, up: true, now: s => approvalOf(s), setup: s => { s.laws = ['emergency']; Object.assign(s.metrics, { trust: 18, security: 60 }); Object.assign(s.groups, { youth: 26, workers: 34, business: 36, retirees: 38, military: 80 }); Object.assign(s.blocs, { reform: 16, guard: 70, market: 40 }); s.treasury = 160; } },
  { id: 'siege', name: 'العدو على مشارف العاصمة', text: 'استيقظت حاكمًا في اليوم الذي سقطت فيه المدينة الحدودية الثالثة.', months: 12, preset: 'tilal', hard: 'صعب',
    goal: 'إنهاء الحرب بنصر أو هدنة', target: 1, up: true, now: s => (s.war ? 0 : 1), setup: s => { s.war = { nation: 'castor', front: -38, plan: 'hold', since: 0, armed: false }; s.nations.castor.relation = 5; s.metrics.army = 48; s.treasury = 260; s.influence = 7; } },
  { id: 'fever', name: 'مئة يوم من الوباء', text: 'المستشفيات أغلقت أبوابها لأن الأسرّة نفدت، لا لأن المرضى انتهوا.', months: 8, preset: 'riwa', hard: 'متوسط', fail: s => s.crises.lost > 0,
    goal: 'احتواء الوباء قبل الكارثة', target: 1, up: true, now: s => s.crises.won, setup: s => { s.crisis = { ...newCrisis('plague', 0), severity: 72 }; s.metrics.health = 33; s.treasury = 190; } },
  { id: 'mafia', name: 'الدولة التي ابتلعها الفساد', text: 'اكتشفت أن سائقك يعمل لثلاث جهات. وأنه الأكثر نزاهة في القصر.', months: 24, preset: 'sadar', hard: 'متوسط',
    goal: 'خفض الفساد إلى 32', target: 32, up: false, now: s => s.metrics.corruption, setup: s => { s.metrics.corruption = 80; s.metrics.trust = 24; for (const p of ['economy', 'finance', 'justice', 'security', 'interior', 'housing']) Object.assign(s.ministers[p], { honest: 8, known: false }); s.treasury = 170; } },
  { id: 'lastyear', name: 'سنة واحدة قبل الصناديق', text: 'الاستطلاعات أعلنت وفاتك السياسية. خصمك بدأ يختار ستائر المكتب.', months: 12, preset: 'riwa', hard: 'صعب', atEnd: true,
    goal: 'كسب 50% من الأصوات يوم الاقتراع', target: 50, up: true, now: s => voteFor(s), setup: s => { s.rival.support = 58; Object.assign(s.groups, { youth: 38, workers: 40, business: 44, retirees: 45 }); s.treasury = 150; } },
  { id: 'dry', name: 'آخر برميل', text: 'المهندس قالها بهدوء: «سيدي، البئر جافة.» كل موازنة كتبتها هذه الدولة منذ أربعين سنة كانت كذبة جميلة.', months: 30, preset: 'riwa', hard: 'متوسط',
    goal: 'صافي دخل 15 مليارًا في الشهر', target: 15, up: true, now: (s, f) => f.net, setup: s => { s.treasury = 130; s.debt = 40; s.metrics.economy = 44; } },
  { id: 'wolves', name: 'أصغر من جلس على الكرسي', text: 'حكومة كاملة، وكل واحد فيها يعتقد أن الكرسي يناسبه أكثر. وأحدهم بدأ يعد الأصوات.', months: 18, preset: 'sadar', hard: 'صعب', atEnd: true,
    goal: 'البقاء، ومعك 60 مقعدًا في البرلمان', target: 60, up: true, now: (s, f) => f.backing, setup: s => { for (const m of Object.values(s.ministers)) Object.assign(m, { loyal: 36, ambition: 82 }); s.plot = { leader: 'security', progress: 25, known: false, called: false }; s.influence = 3; Object.assign(s.blocs, { reform: 40, guard: 38, market: 40 }); s.treasury = 180; } },
];
export const scenarioOf = id => SCENARIOS.find(x => x.id === id) ?? null;
export const reached = (s, f) => { const x = scenarioOf(s.scenario), v = x.now(s, f); return x.up ? v >= x.target : v <= x.target; };
/** Three stars for finishing in 60% of the time, two in 85%. Goals judged at the end give stars for the margin. */
export function starsFor(s, f) {
  const x = scenarioOf(s.scenario);
  if (x.atEnd) { const extra = Math.abs(x.now(s, f) - x.target); return extra >= 12 ? 3 : extra >= 5 ? 2 : 1; }
  return s.month <= x.months * 0.6 ? 3 : s.month <= x.months * 0.85 ? 2 : 1;
}

// ---------- Weekly challenge ----------

export const CHALLENGE_MONTHS = 24;
/** Week number since 1970, weeks starting on Monday (UTC), so it is the same for everyone. */
export const weekOf = ms => Math.floor((ms / 864e5 + 3) / 7);
export const weekStart = week => (week * 7 - 3) * 864e5;

/** Everything about a week's challenge follows from its number: country, secret, and what happens in which month. */
export function challenge(week) {
  const r = { seed: (week * 2654435761) | 0 }, pick = list => list[Math.floor(rnd(r) * list.length)], pool = EVENTS.filter(e => !e.chained && !['sitestrike', 'plot', 'defector', 'pmstar', 'pmclash'].includes(e.id)).map(e => e.id);
  const events = Array.from({ length: CHALLENGE_MONTHS + 1 }, (_, m) => (m === 0 || rnd(r) < 0.2 ? null : pool.splice(Math.floor(rnd(r) * pool.length), 1)[0]));
  const first = 5 + Math.floor(rnd(r) * 4), second = 15 + Math.floor(rnd(r) * 4), a = pick(CRISES).id, b = pick(CRISES.filter(c => c.id !== a)).id;
  return { seed: Math.floor(rnd(r) * 2 ** 31), preset: pick(PRESETS).id, secret: pick(Object.keys(SECRETS)), level: 'hard', purse: 'own', script: { events, crises: { [first]: a, [second]: b } } };
}

// ---------- The successor ----------

// What each kind of ending leaves behind.
const AFTERMATH = {
  bankrupt: s => { s.debt = Math.min(s.debt, debtLimit(s) * 0.55); s.treasury = 12; applyFx(s, { services: -10, business: -10, trust: -6 }); return 'شُطب نصف الدين بشروط قاسية'; },
  revolution: s => { applyFx(s, { security: -14, youth: 18, workers: 14, business: -8, 'bloc:guard': -12 }); return 'الشارع منتصر، والمؤسسات منهارة'; },
  coup: s => { applyFx(s, { military: 14, trust: -14, youth: -10, 'bloc:reform': -14 }); return 'الجيش أعاد الحكم إلى المدنيين، وترك عينًا على القصر'; },
  ousted: s => { for (const k of Object.keys(s.blocs)) s.blocs[k] = clamp(s.blocs[k] + 8); return 'البرلمان أقوى من أي وقت'; },
  invaded: s => { s.treasury = Math.round(s.treasury * 0.4); if (s.war) { s.nations[s.war.nation].relation = 28; s.war = null; } applyFx(s, { army: -20, economy: -12, trust: -8, threat: 10, military: -10 }); return 'سلام مفروض، وعاصمة نصف مهدمة'; },
};

/** Who may take the chair next. */
export function heirs(s) {
  const best = [...Object.values(s.ministers), ...s.staff].sort((a, b) => b.skill + b.loyal / 2 - a.skill - a.loyal / 2)[0], list = [];
  const rival = { id: 'rival', name: s.shadow?.name ?? rivalOf(s).name, title: 'زعيم المعارضة', note: 'الشباب والعمال معه، والتجار يحذرون منه' };
  if (s.shadow || ['lost', 'revolution', 'ousted', 'crowned'].includes(s.over?.type)) list.push(rival);
  if (s.over?.type === 'coup') list.push({ id: 'general', name: 'الفريق مروان الصقر', title: 'قائد الانقلاب', note: 'الجيش خلفه، والثقة ضده' });
  if (!s.shadow) list.push({ id: 'child', name: 'كريم', title: 'ابن الحاكم السابق', note: s.life.kids > 55 ? 'تعلم منك، والناس يعرفونه' : 'لم يسامحك، لكنه يعرف أخطاءك كلها' }, { id: 'aide', name: best.name, title: best.title ?? 'من داخل الحكومة', note: `الأكفأ في فريقك: كفاءة ${best.skill}` });
  if (!list.includes(rival) && list.length < 3) list.push(rival);
  return list.slice(0, 3);
}

/** The same country goes on under someone new: its money, debts, laws, projects, wars and people stay as they were left. */
export function succeed(prev, id, score = 0) {
  need(prev.over, 'لم ينتهِ الحكم بعد');
  const h = heirs(prev).find(x => x.id === id);
  need(h, 'خليفة غير معروف');
  const s = copy(prev), end = s.over.type, mess = AFTERMATH[end]?.(s);
  s.dynasty = [...s.dynasty, { leader: s.shadow ? 'الحاكم السابق' : s.country.leader, from: s.since, to: s.month, end, score }].slice(-12);
  s.since = s.month; s.over = null; s.shadow = null; s.scenario = null; s.script = null; s.week = null; s.mode = 'open'; s.terms = 0; s.lowMonths = 0;
  s.country.leader = h.name; s.influence = 5; s.event = null; s.plot = null; s.feud = null; s.promises = []; s.chats = {}; s.council = null; s.summit = null; s.crises = { won: 0, lost: 0, last: s.month }; s.wars = { won: 0, lost: 0 };
  s.later = s.later.filter(l => !l.event);
  for (const k of Object.keys(s.groups)) s.groups[k] = clamp(s.groups[k] + (54 - s.groups[k]) * 0.55); // a new face gets a hearing
  const kids = prev.life.kids; s.life = freshLife('man');
  if (id === 'child') { applyFx(s, kids > 55 ? { trust: 4, retirees: 4 } : { trust: -3, youth: 5 }); s.life.kids = 60; }
  if (id === 'rival') applyFx(s, { youth: 8, workers: 7, business: -6, 'bloc:reform': 8, 'bloc:guard': -6 });
  if (id === 'general') applyFx(s, { military: 14, security: 6, trust: -12, youth: -8 });
  if (id === 'aide') {
    applyFx(s, { influence: 1, business: 3 });
    const post = Object.keys(s.ministers).find(p => s.ministers[p].name === h.name); s.staff = s.staff.filter(p => p.name !== h.name);
    if (post) { s.ministers[post] = s.pool[post].shift(); s.pool[post].push(makePerson(s)); }
    s.tasks = s.tasks.filter(t => t.who !== post && !(String(t.who).startsWith('staff:') && !s.staff.some(p => `staff:${p.id}` === t.who)));
  }
  s.rival = { who: (prev.rival.who + 1) % 4, support: 20, faced: -1, away: 0 };
  s.verdict = null; s.goals = []; setGoals(s);
  report(s, `عهد جديد: ${h.name} يتولى الحكم${mess ? `. ${mess}` : ''}`);
  return s;
}

export const validModes = s => Object.values(s.nations).every(n => n.tribute === undefined || [0, 1, 2, 3].includes(n.tribute)) && Number.isFinite(s.since) && Array.isArray(s.dynasty) && s.dynasty.every(d => typeof d.leader === 'string' && [d.from, d.to, d.score].every(Number.isFinite))
  && (s.scenario === null || !!scenarioOf(s.scenario)) && (s.week === null || Number.isInteger(s.week)) && (s.script === null || (Array.isArray(s.script.events) && s.script.events.every(e => e === null || EVENTS.some(x => x.id === e)) && Object.values(s.script.crises).every(c => CRISES.some(x => x.id === c))))
  && (s.mode !== 'scenario' || !!s.scenario) && (s.shadow === null || (typeof s.shadow.name === 'string' && Object.hasOwn(LEVELS, s.shadow.level) && ['money', 'heat', 'credit', 'jail', 'jailed', 'acts'].every(k => Number.isFinite(s.shadow[k])) && Array.isArray(s.shadow.used) && Array.isArray(s.shadow.log)));
