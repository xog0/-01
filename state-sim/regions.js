// The country's six regions: their moods, governors, demands, and what happens when one wants to leave.
import { clamp, copy, need, playable, rnd, sum, between, applyFx, report, chronicle, makePerson } from './core.js';
import { approvalOf, BLOCS } from './data.js';

// `share` of the people, `wealth` in taxes, `cares` about levels, and a `rival` who counts every billion spent on the others. `path` and `at` draw the map.
export const REGIONS = [
  { id: 'coast', name: 'الساحل', share: 0.2, wealth: 1.4, cares: ['economy', 'corruption'], rival: 'south', note: 'موانئ وتجار. يقولون إنهم يدفعون عن الجميع', path: 'M40 62L232 28 252 130 120 172 48 142z', at: [140, 98] },
  { id: 'mountains', name: 'الجبال', share: 0.12, wealth: 0.5, cares: ['health', 'education'], rival: 'capital', note: 'قرى بعيدة. آخر من تصله الكهرباء وأول من ينقطع عنه الطريق', path: 'M232 28L420 38 432 140 252 130z', at: [334, 86] },
  { id: 'east', name: 'الشرق', share: 0.13, wealth: 0.7, cares: ['security', 'threat'], rival: 'plains', note: 'إقليم الحدود. ينامون على صوت الطائرات', path: 'M420 38L562 92 552 232 442 222 432 140z', at: [494, 142] },
  { id: 'capital', name: 'العاصمة', share: 0.26, wealth: 1.3, cares: ['services', 'trust'], rival: 'mountains', note: 'كل شيء هنا، وكل الغضب أيضًا', path: 'M120 172L252 130 432 140 442 222 300 252 150 242z', at: [290, 192] },
  { id: 'plains', name: 'السهول', share: 0.14, wealth: 0.8, cares: ['inflation', 'health'], rival: 'east', note: 'خبز البلاد. يزرعون لغيرهم ويشترون الغالي', path: 'M48 142L120 172 150 242 130 332 38 282z', at: [94, 238] },
  { id: 'south', name: 'الجنوب', share: 0.15, wealth: 1.5, cares: ['services', 'unemployment'], rival: 'coast', note: 'الصحراء والثروة. يخرج منها كل شيء ولا يعود إليها شيء', path: 'M150 242L300 252 442 222 552 232 502 352 280 372 130 332z', at: [340, 306] },
];
export const regionOf = id => REGIONS.find(r => r.id === id);
export const FUNDS = [{ name: 'منسي', mood: -12, cost: -1 }, { name: 'عادي', mood: 0, cost: 0 }, { name: 'مدعوم', mood: 8, cost: 2 }, { name: 'مدلل', mood: 15, cost: 5 }];
export const STEPS = {
  visit: { name: 'زيارة رسمية', influence: 1, note: 'يرونك بينهم', mood: 8 },
  build: { name: 'مشروع عاجل', treasury: 20, note: 'مستشفى أو طريق أو مدرسة. الإقليم المنافس يغار', mood: 11 },
  troops: { name: 'إرسال الأمن', treasury: 5, note: 'يهدأ الشارع، ولا ينسى', mood: -6 },
};
// What a region may ask for.
const DEMANDS = [
  { id: 'hospital', title: 'مستشفى يغنينا عن طريق الأربع ساعات', cost: 18, fx: { health: 2 } }, { id: 'road', title: 'طريق معبد إلى القرى', cost: 14, fx: { services: 2 } },
  { id: 'jobs', title: 'وظائف لأبنائنا قبل الغرباء', cost: 12, fx: { unemployment: -0.5 } }, { id: 'uni', title: 'جامعة لا يهاجر من أجلها أولادنا', cost: 24, fx: { education: 2, youth: 1 } },
  { id: 'police', title: 'مركز شرطة يفتح ليلًا', cost: 9, fx: { security: 2 } }, { id: 'share', title: 'نصيب من الضرائب التي ندفعها', cost: 26, fx: { business: 2 } },
  { id: 'water', title: 'ماء في الصنابير كل يوم', cost: 16, fx: { services: 2, health: 1 } }, { id: 'judge', title: 'قاضٍ لا يعرف أحدًا هنا', cost: 7, fx: { corruption: -2 } },
];
const PATIENCE = 5, LEAVE = 100, REUNITE = { treasury: 60, influence: 2, approval: 58 }, SPLIT = 3;
export const demandText = d => DEMANDS.find(x => x.id === d.id);

/** Governors are drawn from a separate stream of chance, so adding the map did not change anything else about a rule. */
export function freshRegions(s) {
  const r = { ...s, seed: s.seed ^ 0x2f6e2b1, regions: {} };
  for (const { id } of REGIONS) r.regions[id] = { mood: Math.round(between(r, 46, 60)), unrest: 0, fund: 1, autonomy: false, lost: false, governor: makePerson(r), demand: null, stepped: -1, asked: -99 };
  return r.regions;
}

const TASTE = { unemployment: v => (11.5 - v) * 1.4, inflation: v => (4.5 - v) * 2, corruption: v => (36 - v) * 0.3, threat: v => (38 - v) * 0.3 };
const taste = (s, k) => (TASTE[k] ?? (v => (v - 47) * 0.32))(s.metrics[k]);
/** Where a region's mood is heading, with everything that pulls it. */
export function aim(s, id) {
  const r = regionOf(id), x = s.regions[id];
  return clamp(52 + (approvalOf(s) - 50) * 0.55 + sum(r.cares.map(k => taste(s, k))) / 2 + FUNDS[x.fund].mood + (x.governor.skill - 55) * 0.12 + (x.autonomy ? 14 : 0) - Math.max(0, s.tax - 22) * r.wealth * 0.5 + (Object.entries(s.mega?.works ?? {}).some(([k, w]) => w.opened !== null && w.region === id) ? 10 : 0));
}

/** The part of its taxes a region really pays. */
const pays = x => (x.lost ? 0 : (x.autonomy ? 0.8 : 1) * (x.unrest >= 50 ? 0.7 : x.mood < 30 ? 0.9 : x.mood > 68 ? 1.05 : 1));
export const taxFactor = s => { if (!s.regions) return 1; const all = sum(REGIONS.map(r => r.share * r.wealth)); return sum(REGIONS.map(r => r.share * r.wealth * pays(s.regions[r.id]))) / all; };
export const regionCost = s => sum(REGIONS.map(r => (s.regions?.[r.id].lost ? 0 : FUNDS[s.regions?.[r.id].fund ?? 1].cost)));
export const lostCount = s => REGIONS.filter(r => s.regions?.[r.id].lost).length;
export function regionMod(s, k) {
  if (!s.regions) return 0;
  const hot = REGIONS.filter(r => !s.regions[r.id].lost && s.regions[r.id].unrest >= 50).length;
  return (k === 'security' ? hot * -2.5 : k === 'trust' ? hot * -1.5 : 0) + ({ economy: -2, trust: -3, business: -3 }[k] ?? 0) * lostCount(s);
}

function lift(s, id, d) { const x = s.regions[id]; x.mood = clamp(x.mood + d); }
const envy = (s, id, d) => { const r = regionOf(id).rival; if (!s.regions[r].lost) lift(s, r, -d); };
const here = (s, id) => (s.over ? 'انتهت اللعبة' : !regionOf(id) ? 'إقليم غير معروف' : s.regions[id].lost ? 'انفصل هذا الإقليم' : null);

export function setFund(prev, id, level) {
  const why = here(prev, id); need(!why, why); need(Number.isInteger(level) && !!FUNDS[level], 'مستوى غير معروف');
  const s = copy(prev); s.regions[id].fund = level; return s;
}
export function cannotAct(s, id, step) {
  const why = here(s, id), t = Object.hasOwn(STEPS, step) && STEPS[step];
  if (why || !t) return why ?? 'خطوة غير معروفة';
  if (s.regions[id].stepped === s.month) return 'خطوة واحدة لكل إقليم في الشهر';
  if ((t.influence ?? 0) > s.influence) return `يحتاج ${t.influence} نفوذ`;
  return (t.treasury ?? 0) > s.treasury ? `يحتاج ${t.treasury} مليار` : null;
}
export function act(prev, id, step) {
  const why = cannotAct(prev, id, step); need(!why, why);
  const s = copy(prev), t = STEPS[step], x = s.regions[id], { name } = regionOf(id);
  s.influence -= t.influence ?? 0; s.treasury -= t.treasury ?? 0; x.stepped = s.month; lift(s, id, t.mood);
  if (step === 'build') { envy(s, id, 4); report(s, `مشروع عاجل في إقليم ${name}`); }
  if (step === 'visit') report(s, `الحاكم في إقليم ${name} بين الناس`);
  if (step === 'troops') { x.unrest = Math.max(0, x.unrest - 35); applyFx(s, { trust: -1 }); report(s, `قوات الأمن تنتشر في إقليم ${name}`); }
  return s;
}
export function answer(prev, id, yes) {
  const why = here(prev, id), d = prev.regions[id]?.demand; need(!why, why); need(d, 'لا مطلب قائم');
  const t = demandText(d); need(!yes || prev.treasury >= t.cost, `يحتاج ${t.cost} مليار`);
  const s = copy(prev); s.regions[id].demand = null;
  if (yes) { s.treasury -= t.cost; applyFx(s, t.fx); lift(s, id, 14); envy(s, id, 4); report(s, `إقليم ${regionOf(id).name} ينال ما طلبه`); } else { lift(s, id, -8); report(s, `رفض مطلب إقليم ${regionOf(id).name}`); }
  return s;
}
export const cannotGovern = (s, id) => here(s, id) ?? (s.influence < 1 ? 'يحتاج 1 نفوذ' : null);
/** Sends the best of four people to run the region. */
export function newGovernor(prev, id) {
  const why = cannotGovern(prev, id); need(!why, why);
  const s = copy(prev), list = Array.from({ length: 4 }, () => makePerson(s)).sort((a, b) => b.skill + b.loyal * 0.4 - a.skill - a.loyal * 0.4), old = s.regions[id].governor; s.influence -= 1;
  s.regions[id].governor = list[0].skill > old.skill ? list[0] : { ...list[0], skill: Math.min(100, Math.round(old.skill + 5)) };
  report(s, `${s.regions[id].governor.name} محافظًا لإقليم ${regionOf(id).name} بدل ${old.name}`); return s;
}
export function setAutonomy(prev, id, on) {
  const why = here(prev, id); need(!why, why);
  const s = copy(prev), x = s.regions[id]; if (x.autonomy === !!on) return s;
  x.autonomy = !!on; lift(s, id, on ? 18 : -26); if (on) x.unrest = Math.max(0, x.unrest - 30);
  for (const b of Object.keys(BLOCS)) s.blocs[b] = clamp(s.blocs[b] + (on ? (b === 'guard' ? -4 : 1) : b === 'guard' ? 3 : -2));
  report(s, on ? `حكم ذاتي لإقليم ${regionOf(id).name}` : `إلغاء الحكم الذاتي في إقليم ${regionOf(id).name}`); return s;
}
export function cannotReunite(s, id) {
  if (s.over) return 'انتهت اللعبة';
  if (!regionOf(id) || !s.regions[id].lost) return 'الإقليم جزء من البلاد';
  if (approvalOf(s) < REUNITE.approval) return `يعودون إلى دولة ناجحة: يحتاج تأييدًا ${REUNITE.approval}%`;
  return s.influence < REUNITE.influence ? `يحتاج ${REUNITE.influence} نفوذ` : s.treasury < REUNITE.treasury ? `يحتاج ${REUNITE.treasury} مليار` : null;
}
export function reunite(prev, id) {
  const why = cannotReunite(prev, id); need(!why, why);
  const s = copy(prev); s.influence -= REUNITE.influence; s.treasury -= REUNITE.treasury;
  Object.assign(s.regions[id], { lost: false, autonomy: true, mood: 52, unrest: 0 }); applyFx(s, { trust: 6, youth: 4, retirees: 5, military: 4 });
  report(s, `إقليم ${regionOf(id).name} يعود إلى البلاد`); chronicle(s, `أعدت إقليم ${regionOf(id).name} إلى البلاد`); return s;
}

export function stepRegions(s) {
  for (const { id, name } of REGIONS) {
    const x = s.regions[id]; if (x.lost) continue;
    x.mood = clamp(x.mood + (aim(s, id) - x.mood) * 0.13 + between(s, -1.2, 1.2));
    const was = x.unrest; x.unrest = clamp(x.unrest + (x.mood < 32 ? (35 - x.mood) * 0.5 : -5));
    if (was < 50 && x.unrest >= 50) report(s, `احتجاجات واسعة في إقليم ${name}`);
    if (x.unrest >= LEAVE && s.month - x.asked >= 8 && !s.later.some(l => l.event === 'secede')) { x.asked = s.month; s.later.push({ month: s.month, fx: {}, post: 'interior', event: 'secede', region: id }); }
    if (x.demand && x.demand.due <= s.month) { x.demand = null; lift(s, id, -10); report(s, `إقليم ${name} ينتظر جوابًا لم يصل`); }
  }
  if (rnd(s) < 0.16) {
    const open = REGIONS.filter(r => !s.regions[r.id].lost && !s.regions[r.id].demand); if (!open.length) return;
    const r = open[Math.floor(rnd(s) * open.length)], d = DEMANDS[Math.floor(rnd(s) * DEMANDS.length)];
    s.regions[r.id].demand = { id: d.id, due: s.month + PATIENCE }; report(s, `إقليم ${r.name} يطالب: ${d.title}`);
  }
}

export const ACTS = ['regionfree', 'regionforce', 'regionvote'];
/** The answer to a region that wants to leave. */
export function regionAct(s, act, from) {
  const id = regionOf(from) ? from : REGIONS.map(r => r.id).sort((a, b) => s.regions[a].mood - s.regions[b].mood)[0], x = s.regions[id], { name } = regionOf(id);
  if (act === 'regionfree') { x.autonomy = true; x.unrest = 20; lift(s, id, 26); chronicle(s, `منحت إقليم ${name} حكمًا ذاتيًا`); }
  if (act === 'regionforce') { x.unrest = 25; lift(s, id, -8); chronicle(s, `أرسلت الدبابات إلى إقليم ${name}`); }
  if (act === 'regionvote') {
    const stay = clamp(34 + x.mood * 0.5 + between(s, -14, 14)); x.unrest = 10;
    if (stay >= 50) { lift(s, id, 24); report(s, `إقليم ${name} يختار البقاء بنسبة ${Math.round(stay)}%`); } else { x.lost = true; x.autonomy = false; x.demand = null; applyFx(s, { trust: -6, military: -8, business: -5 }); report(s, `إقليم ${name} يختار الانفصال بنسبة ${Math.round(100 - stay)}%`); chronicle(s, `انفصل إقليم ${name} في عهدك`); }
  }
}
export const fallenApart = s => lostCount(s) >= SPLIT;

export function validRegions(s) {
  const person = p => !!p && typeof p.name === 'string' && ['skill', 'loyal'].every(k => Number.isFinite(p[k]));
  return !!s.regions && REGIONS.every(({ id }) => { const x = s.regions[id]; return !!x && ['mood', 'unrest', 'stepped', 'asked'].every(k => Number.isFinite(x[k])) && !!FUNDS[x.fund] && typeof x.lost === 'boolean' && typeof x.autonomy === 'boolean' && person(x.governor) && (x.demand === null || (!!demandText(x.demand) && Number.isFinite(x.demand.due))); });
}
