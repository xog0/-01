// The prime minister, the governing coalition, and the leaders of the three blocs.
import { BLOCS, POSTS, approvalOf } from './data.js';
import { clamp, copy, need, playable, rnd, sum, between, applyFx, report, chronicle, makePerson, shiftBloc } from './core.js';
import { appoint, backing, ministriesOf } from './engine.js';
import { dropPerson } from './staff.js';

const BLOC_IDS = Object.keys(BLOCS);
// How much the prime minister may do alone. `work` helps programmes; `rise` feeds ambition and `fame` the public standing.
export const POWERS = {
  light: { name: 'تنسيق فقط', note: 'ينظم الجلسات، ولا يكبر عليك', work: 0.03, hold: 0.6, rise: 0, fame: -0.4 },
  shared: { name: 'إدارة الحكومة', note: 'يتابع الوزراء يوميًا', work: 0.08, hold: 1, rise: 0.2, fame: 0.3 },
  full: { name: 'صلاحيات كاملة', note: 'أقوى أثرًا، وأخطر طموحًا', work: 0.14, hold: 1.4, rise: 0.7, fame: 1.2 },
};
// Each bloc is led by one of three people. Character decides what works on them.
export const TRAITS = { idealist: 'صاحب مبدأ: لا يُشترى، والصفقات تغضبه', dealer: 'تاجر صفقات: لكل شيء ثمن', hawk: 'متصلب: الضغط يزيده عنادًا' };
export const LEADERS = {
  reform: [{ name: 'د. نهلة الصاوي', trait: 'idealist', say: 'لا أطلب منك شيئًا لنفسي. وهذا ما يخيفك.' }, { name: 'المحامي بدر الكيلاني', trait: 'dealer', say: 'المبادئ جميلة. وماذا عن مستشفى مدينتي؟' }, { name: 'رجاء العسلي', trait: 'hawk', say: 'سجنني من كان قبلك مرتين. جرّب أنت.' }],
  guard: [{ name: 'اللواء المتقاعد حاتم زهران', trait: 'hawk', say: 'أقسمت للعلم، لا لك.' }, { name: 'الشيخ عمران البادي', trait: 'idealist', say: 'كلمتي واحدة منذ أربعين سنة.' }, { name: 'منيرة الصقال', trait: 'dealer', say: 'قل لي ما تريد، وأقول لك كم يكلف.' }],
  market: [{ name: 'فؤاد الجمّال', trait: 'dealer', say: 'لا أصدقاء في السوق، بل مواعيد استحقاق.' }, { name: 'لارا مكاوي', trait: 'idealist', say: 'السوق الحر لا يعني سوق أصدقائك.' }, { name: 'توفيق رسلان', trait: 'hawk', say: 'ارفع الضريبة نقطة واحدة، وسترى.' }],
};
export const MEETINGS = {
  deal: { name: 'صفقة لمناطقهم', treasury: 12, note: 'مشاريع لناخبيهم مقابل أصواتهم' },
  press: { name: 'الضغط بملف قديم', influence: 1, note: 'قد يلين، وقد ينقلب عليك' },
  poach: { name: 'استقطاب نواب منهم', treasury: 10, influence: 1, note: 'مقاعد تنتقل إلى أقرب كتلة إليك' },
};
const SHARE = 3, JOIN = 45, BLAME_GAP = 10, SNAP_GAP = 18, REBEL_GAP = 12;

export const freshGovernment = (seed = 1) => ({ powers: 'shared', fame: 40, picks: [], coalition: [], leaders: Object.fromEntries(BLOC_IDS.map((b, i) => [b, ((seed >>> (i * 3)) & 7) % 3])), met: {}, warned: {}, blamed: -99, snapped: -99, rebelled: -99 });
export const premierOf = s => s.staff.find(p => p.office === 'premier') ?? null;
export const leaderOf = (s, b) => LEADERS[b][s.gov.leaders[b]];
export const inCoalition = (s, b) => s.gov.coalition.includes(b);
/** What a working prime minister adds to the chance of every ministry's programme. */
export const workBonus = s => { const p = premierOf(s); return p ? POWERS[s.gov.powers].work * (p.skill / 70) : 0; };

// ---------- Choosing a prime minister ----------

export const cannotNominate = s => (s.over ? 'انتهت اللعبة' : premierOf(s) ? 'رئيس الوزراء في منصبه' : null);
export function nominate(prev) {
  const why = cannotNominate(prev);
  need(!why, why);
  const s = copy(prev), [from, m] = Object.entries(s.ministers).filter(([k]) => !POSTS[k].line && s.plot?.leader !== k).sort((a, b) => b[1].skill + b[1].loyal * 0.5 - a[1].skill - a[1].loyal * 0.5)[0], picks = [{ ...m, from }];
  for (const bloc of BLOC_IDS) { let p; do p = makePerson(s); while (picks.some(x => x.name === p.name)); picks.push({ ...p, skill: Math.max(p.skill, 45), bloc, from: null }); }
  s.gov.picks = picks; return s;
}
/** Votes a candidate can expect; the real count may differ by four. */
export const support = (s, p) => sum(BLOC_IDS.map(k => Math.round(s.seats[k] * clamp((s.blocs[k] + (p.bloc === k ? 30 : 0) + (inCoalition(s, k) ? 12 : 0) + (p.skill - 55) * 0.25 - 22) / 58, 0, 1))));
export const cannotConfirm = s => cannotNominate(s) ?? (s.influence < 1 ? 'يحتاج 1 نفوذ' : null);
export function confirm(prev, i) {
  const why = cannotConfirm(prev), pick = prev.gov.picks[i];
  need(!why, why); need(pick, 'مرشح غير موجود');
  const s = copy(prev), { from, ...p } = s.gov.picks[i], got = Math.round(clamp(support(s, p) + between(s, -4, 4)));
  s.influence -= 1;
  if (got <= 50) { s.gov.picks.splice(i, 1); shiftBloc(s, p.bloc, -4); report(s, `البرلمان يرفض ${p.name} رئيسًا للوزراء: ${got} صوتًا`); return s; }
  if (from) appoint(s, from, 0);
  s.serial += 1; s.gov.picks = []; s.gov.fame = Math.round(32 + p.skill * 0.15);
  s.staff.push({ ...p, id: s.serial, office: 'premier', title: 'رئيس الوزراء', domain: 'politics', since: s.month, loyal: clamp(p.loyal + 10) });
  for (const b of BLOC_IDS) shiftBloc(s, b, b === p.bloc ? 8 : -2);
  report(s, `البرلمان يمنح الثقة لحكومة ${p.name}: ${got} صوتًا`); chronicle(s, `اخترت ${p.name} رئيسًا للوزراء`);
  return s;
}
export function setPowers(prev, k) {
  playable(prev); need(Object.hasOwn(POWERS, k), 'صلاحيات غير معروفة'); need(premierOf(prev), 'لا رئيس وزراء الآن');
  const s = copy(prev), p = premierOf(s), up = Object.keys(POWERS).indexOf(k) - Object.keys(POWERS).indexOf(s.gov.powers);
  s.gov.powers = k; p.loyal = clamp(p.loyal + up * 6); return s;
}
export const cannotHonour = s => (s.over ? 'انتهت اللعبة' : !premierOf(s) ? 'لا رئيس وزراء الآن' : s.influence < 1 ? 'يحتاج 1 نفوذ' : s.gov.met.premier === s.month ? 'مرة واحدة في الشهر' : null);
export function honour(prev) {
  const why = cannotHonour(prev);
  need(!why, why);
  const s = copy(prev), p = premierOf(s); s.influence -= 1; s.gov.met.premier = s.month; p.loyal = clamp(p.loyal + 12); report(s, `تكريم ${p.name} أمام الحكومة`); return s;
}
function leave(s, cost) { const p = premierOf(s); if (!p) return null; dropPerson(s, p.id); shiftBloc(s, p.bloc, cost); s.gov.powers = 'shared'; return p; }
export function dismiss(prev) {
  playable(prev); need(premierOf(prev), 'لا رئيس وزراء الآن');
  const s = copy(prev), p = leave(s, -8); report(s, `إقالة ${p.name} من رئاسة الوزراء`); return s;
}
export function cannotBlame(s) {
  if (s.over) return 'انتهت اللعبة';
  if (!premierOf(s)) return 'لا رئيس وزراء الآن';
  const wait = s.gov.blamed + BLAME_GAP - s.month;
  return wait > 0 ? `الناس لن يصدقوها مرة أخرى الآن. بعد ${wait} أشهر` : null;
}
/** He takes the blame and goes. The angrier the street, the more it helps. */
export function blame(prev) {
  const why = cannotBlame(prev);
  need(!why, why);
  const s = copy(prev), lift = 3 + Math.max(0, 50 - approvalOf(s)) * 0.4, p = leave(s, -14);
  s.gov.blamed = s.month; applyFx(s, { youth: lift, workers: lift, retirees: lift, business: lift * 0.6, trust: 2 });
  for (const m of Object.values(s.ministers)) m.loyal = clamp(m.loyal - 3);
  report(s, `${p.name} يتحمل المسؤولية ويرحل`); chronicle(s, `حمّلت ${p.name} أخطاء الحكومة وأقلته`); return s;
}

// ---------- Coalition and bloc leaders ----------

export const fairShare = (s, b) => ministriesOf(s, b).length >= SHARE || premierOf(s)?.bloc === b;
export function cannotInvite(s, b) {
  if (s.over) return 'انتهت اللعبة';
  if (!Object.hasOwn(BLOCS, b)) return 'كتلة غير معروفة';
  if (inCoalition(s, b)) return 'شركاء في الائتلاف';
  if (s.blocs[b] < JOIN) return `يحتاج دعمًا منهم لا يقل عن ${JOIN}`;
  if (!fairShare(s, b)) return `يشترطون ${SHARE} وزارات رئيسية أو رئاسة الوزراء، ولهم الآن ${ministriesOf(s, b).length}`;
  return s.influence < 1 ? 'يحتاج 1 نفوذ' : null;
}
export function invite(prev, b) {
  const why = cannotInvite(prev, b);
  need(!why, why);
  const s = copy(prev); s.influence -= 1; s.gov.coalition.push(b); s.gov.warned[b] = 0; shiftBloc(s, b, 10);
  report(s, `${BLOCS[b].name} شركاء في الائتلاف الحاكم`); chronicle(s, `تحالفت مع ${BLOCS[b].of}`); return s;
}
function part(s, b, cost) { s.gov.coalition = s.gov.coalition.filter(x => x !== b); shiftBloc(s, b, cost); }
export function expel(prev, b) {
  playable(prev); need(inCoalition(prev, b), 'ليسوا في الائتلاف');
  const s = copy(prev); part(s, b, -12); report(s, `خروج ${BLOCS[b].of} من الائتلاف`); return s;
}

export function cannotMeet(s, b, kind) {
  const m = Object.hasOwn(MEETINGS, kind) && MEETINGS[kind];
  if (s.over) return 'انتهت اللعبة';
  if (!Object.hasOwn(BLOCS, b) || !m) return 'لقاء غير معروف';
  if (s.gov.met[b] === s.month) return 'لقاء واحد مع كل زعيم في الشهر';
  if ((m.influence ?? 0) > s.influence) return `يحتاج ${m.influence} نفوذ`;
  if (kind === 'poach' && s.seats[b] <= 12) return 'لم يبقَ من يقبل';
  return (m.treasury ?? 0) > s.treasury ? `يحتاج ${m.treasury} مليار` : null;
}
export const pressOdds = (s, b) => Math.round(clamp(38 + s.intel.skill * 0.35 + { dealer: 10, idealist: 0, hawk: -20 }[leaderOf(s, b).trait], 5, 90));
export function meet(prev, b, kind) {
  const why = cannotMeet(prev, b, kind);
  need(!why, why);
  const s = copy(prev), { name, trait } = leaderOf(s, b), m = MEETINGS[kind];
  s.influence -= m.influence ?? 0; s.treasury -= m.treasury ?? 0; s.gov.met[b] = s.month;
  if (kind === 'deal') { const v = { dealer: 14, hawk: 7, idealist: -5 }[trait]; shiftBloc(s, b, v); applyFx(s, { corruption: 1 }); report(s, v > 0 ? `${name}: صفقة ترضي الناخبين` : `${name} ينشر تفاصيل العرض ويرفضه علنًا`); }
  if (kind === 'press') { const won = rnd(s) * 100 < pressOdds(s, b); shiftBloc(s, b, won ? 13 : -15); if (!won) applyFx(s, { trust: -2 }); report(s, won ? `${name} يخفف لهجته فجأة` : `${name} يفضح محاولة ابتزازه من على المنبر`); }
  if (kind === 'poach') { const n = Math.min(s.seats[b] - 10, 2 + Math.floor(rnd(s) * 3)), to = BLOC_IDS.filter(x => x !== b).sort((x, y) => s.blocs[y] - s.blocs[x])[0]; s.seats[b] -= n; s.seats[to] += n; shiftBloc(s, b, trait === 'hawk' ? -12 : -7); report(s, `${n} نواب يتركون ${BLOCS[b].of} إلى ${BLOCS[to].of}`); }
  return s;
}

/** Seats an election held today would give: half habit, half how the voters of each bloc feel. */
export function seatsIf(s) {
  const { groups: g, metrics: m } = s, feel = { reform: g.youth * 0.5 + m.trust * 0.3 + (100 - m.corruption) * 0.2, guard: g.military * 0.4 + m.security * 0.3 + g.retirees * 0.3, market: g.business * 0.6 + m.economy * 0.4 }, all = sum(BLOC_IDS.map(b => feel[b] ** 2));
  const out = Object.fromEntries(BLOC_IDS.map(b => [b, Math.max(10, Math.round(s.seats[b] * 0.4 + (feel[b] ** 2 / all) * 60))])), top = BLOC_IDS.slice().sort((a, b) => out[b] - out[a])[0];
  out[top] += 100 - sum(Object.values(out)); return out;
}
export function cannotSnap(s) {
  if (s.over) return 'انتهت اللعبة';
  const wait = s.gov.snapped + SNAP_GAP - s.month;
  return wait > 0 ? `بعد ${wait} شهرًا` : s.influence < 2 ? 'يحتاج 2 نفوذ' : s.treasury < 20 ? 'يحتاج 20 مليار' : null;
}
function redraw(s) {
  const was = s.seats; s.seats = seatsIf(s); s.gov.snapped = s.month;
  for (const b of BLOC_IDS) shiftBloc(s, b, clamp((s.seats[b] - was[b]) * 0.8, -8, 8));
  report(s, `انتخابات مبكرة: ${BLOC_IDS.map(b => `${BLOCS[b].name} ${s.seats[b]}`).join('، ')}`); chronicle(s, 'دعوت إلى انتخابات برلمانية مبكرة');
}
export function snap(prev) {
  const why = cannotSnap(prev);
  need(!why, why);
  const s = copy(prev); s.influence -= 2; s.treasury -= 20; redraw(s); return s;
}

// ---------- Month by month ----------

export function stepGovernment(s) {
  const g = s.gov, p = premierOf(s), P = POWERS[g.powers];
  if (p) {
    for (const m of Object.values(s.ministers)) m.loyal = clamp(m.loyal + (p.skill - 40) * 0.007 * P.hold);
    if (s.feud && rnd(s) < 0.0055 * p.skill) { s.feud = null; report(s, `${p.name} ينهي خلاف الوزيرين`); }
    p.ambition = clamp(p.ambition + P.rise);
    p.loyal = clamp(p.loyal - (p.ambition / 100) * (g.fame > approvalOf(s) ? 1.6 : 0.8) - P.rise * 0.9); // standing in a shadow wears loyalty down, and fame does it faster
    g.fame = clamp(g.fame + (approvalOf(s) - 50) * 0.04 + P.fame + (p.skill - 50) * 0.01);
    const busy = s.later.some(l => ['pmrebel', 'confidence'].includes(l.event));
    if (!busy && p.loyal < 42 && p.ambition > 55 && g.fame > approvalOf(s) + 4 && s.month - g.rebelled >= REBEL_GAP && rnd(s) < 0.35) { g.rebelled = s.month; s.later.push({ month: s.month, fx: {}, post: 'state', event: 'pmrebel' }); }
  }
  for (const b of g.coalition) {
    shiftBloc(s, b, 0.5);
    g.warned[b] = fairShare(s, b) && s.blocs[b] >= 30 ? Math.min(0, (g.warned[b] ?? 0) + 1) : (g.warned[b] ?? 0) + 1;
    if (g.warned[b] >= 2 && !s.later.some(l => l.event === 'partners')) { g.warned[b] = -4; s.later.push({ month: s.month, fx: {}, post: 'state', event: 'partners', bloc: b }); }
  }
}

export const ACTS = ['keepally', 'dropally', 'snap', 'sackpm', 'pmpowers', 'pmclip', 'pmvote', 'pmdeal'];
/** What decisions in political files do. Safe when there is no prime minister. */
export function politicalAct(s, act, bloc) {
  const p = premierOf(s), b = Object.hasOwn(BLOCS, bloc ?? '') ? bloc : s.gov.coalition[0];
  if (act === 'keepally' && b) { s.gov.warned[b] = -8; shiftBloc(s, b, 8); }
  if (act === 'dropally' && b) part(s, b, -14);
  if (act === 'snap') redraw(s);
  if (!p) return;
  if (act === 'sackpm') { leave(s, -10); report(s, `${p.name} يغادر رئاسة الوزراء`); }
  if (act === 'pmpowers') { s.gov.powers = 'full'; p.loyal = clamp(p.loyal + 22); s.gov.fame = clamp(s.gov.fame + 6); }
  if (act === 'pmclip') { s.gov.powers = 'light'; p.loyal = clamp(p.loyal - 10); s.gov.fame = clamp(s.gov.fame - 12); }
  if (act === 'pmdeal') { p.loyal = clamp(p.loyal + 28); p.ambition = clamp(p.ambition - 12); }
  if (act === 'pmvote') {
    const got = Math.round(clamp(backing(s).total + between(s, -5, 5)));
    if (got >= 50) { leave(s, -12); report(s, `البرلمان يقف معك: ${got} صوتًا، ورئيس الوزراء يرحل`); } else { s.gov.powers = 'full'; s.gov.fame = clamp(s.gov.fame + 10); s.influence = clamp(s.influence - 2, 0, 10); for (const k of BLOC_IDS) shiftBloc(s, k, -5); report(s, `${got} صوتًا فقط معك. ${p.name} يخرج أقوى`); }
  }
}

export function validGovernment(s) {
  const g = s.gov, nums = ['fame', 'blamed', 'snapped', 'rebelled'], person = p => typeof p.name === 'string' && Object.hasOwn(BLOCS, p.bloc) && ['skill', 'honest', 'loyal', 'ambition'].every(k => Number.isFinite(p[k])) && (p.from === null || Object.hasOwn(POSTS, p.from));
  return !!g && Object.hasOwn(POWERS, g.powers) && nums.every(k => Number.isFinite(g[k])) && Array.isArray(g.coalition) && g.coalition.every(b => Object.hasOwn(BLOCS, b)) && Array.isArray(g.picks) && g.picks.every(person)
    && !!g.met && !!g.warned && BLOC_IDS.every(b => !!LEADERS[b][g.leaders?.[b]]) && s.staff.filter(p => p.office === 'premier').length <= 1;
}
