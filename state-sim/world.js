// Neighbouring countries: relations, pacts, alliances and wars.
import { NATIONS, PLANS_OF_WAR } from './trials.js';
import { shielded } from './forge.js';
import { clamp, copy, sum, rnd, between, need, playable, applyFx, report, pressure, chronicle } from './core.js';

export const nationOf = id => NATIONS.find(n => n.id === id);
export const freshWorld = (press = 1) => ({ nations: Object.fromEntries(NATIONS.map(n => [n.id, { relation: n.relation, power: Math.round(n.power + (press - 1) * 14), pact: false, ally: false, tribute: 0, beaten: false, dealt: -1 }])), war: null, wars: { won: 0, lost: 0 } });
const allies = s => Object.values(s.nations).filter(n => n.ally).length;
/** Defeated by this country, in this rule or an earlier one. */
export const beaten = (s, id) => !!s.nations[id]?.beaten || s.chronicle.some(c => c.text === `انتصرت على ${nationOf(id).name}`);
export const TRIBUTE = { 1: 'خفيفة', 2: 'متوسطة', 3: 'ثقيلة' };
/** Billions a month a defeated country pays at a level. */
export const tributeOf = (id, level, ruin = 0) => Math.round(level * 2.6 * nationOf(id).wealth * (1 - ruin * 0.25) * 10) / 10;
const PACT_INCOME = 2.2, ARMS = { cost: 35, army: 6 };

export const DEALS = {
  gift: { name: 'هدية ومساعدات', treasury: 15, note: 'العلاقة +10' },
  pact: { name: 'اتفاق تجاري', influence: 2, min: 55, note: `دخل ${PACT_INCOME} مليار شهريًا` },
  ally: { name: 'تحالف دفاعي', influence: 3, min: 72, note: 'يقاتل معك في الحرب' },
  warn: { name: 'تحذير شديد', influence: 1, note: 'يخفض قوتها إن كان جيشك أقوى' },
  declare: { name: 'إعلان الحرب', influence: 3, max: 45, note: 'لا عودة سهلة بعدها' },
};

export function worldFlows(s) {
  const pacts = sum(Object.entries(s.nations).filter(([id, n]) => n.pact && s.war?.nation !== id).map(() => PACT_INCOME));
  const tribute = sum(Object.entries(s.nations).filter(([id, n]) => n.tribute > 0 && s.war?.nation !== id).map(([id, n]) => tributeOf(id, n.tribute, n.ruin)));
  return { pacts, tribute, war: s.war ? 0 - PLANS_OF_WAR[s.war.plan].cost : 0 };
}

/** Hostile neighbours raise the long-run threat; allies lower it. War strains everything at home. */
export function worldMod(s, k) {
  if (k === 'threat') return clamp((40 - Math.min(...Object.values(s.nations).map(n => n.relation))) * 0.35, -4, 14) - allies(s) * 4 + (s.war ? 15 : 0);
  const banned = s.arms.sanctions > 0 ? { economy: -7, unemployment: 1.5, inflation: 1.5, business: -5 }[k] ?? 0 : 0; // sanctions after a nuclear strike
  if (!s.war) return banned;
  return banned + ({ economy: -4, unemployment: 1, inflation: 1.2, youth: -5, workers: -3, business: -5, military: s.war.front / 10 }[k] ?? 0);
}

// ---------- Diplomacy ----------

export function cannotDeal(s, id, kind) {
  const n = s.nations[id], d = Object.hasOwn(DEALS, kind) && DEALS[kind];
  if (s.over) return 'انتهت اللعبة';
  if (!Object.hasOwn(s.nations, id) || !d) return 'خطوة غير معروفة';
  if (s.war?.nation === id) return 'أنتما في حرب';
  if (kind === 'declare' && s.war) return 'أنت في حرب أخرى';
  if (n[kind]) return 'اتفاق قائم';
  if (n.tribute > 0 && ['pact', 'ally'].includes(kind)) return 'تدفع لك الجزية. أسقطها أولًا';
  if (n.dealt === s.month) return 'خطوة واحدة مع كل دولة في الشهر';
  if (d.min && n.relation < d.min) return `يحتاج علاقة ${d.min}`;
  if (d.max && n.relation > d.max) return 'لا سبب للحرب مع دولة صديقة';
  if ((d.influence ?? 0) > s.influence) return `يحتاج ${d.influence} نفوذ`;
  return (d.treasury ?? 0) > s.treasury ? `يحتاج ${d.treasury} مليار` : null;
}

export function deal(prev, id, kind) {
  const why = cannotDeal(prev, id, kind);
  need(!why, why);
  const s = copy(prev), n = s.nations[id], d = DEALS[kind], name = nationOf(id).name;
  s.influence -= d.influence ?? 0; s.treasury -= d.treasury ?? 0; n.dealt = s.month;
  const warm = v => { n.relation = clamp(n.relation + v); };
  if (kind === 'gift') { warm(10); report(s, `مساعدات إلى ${name} تلين المواقف`); }
  if (kind === 'pact') { n.pact = true; warm(5); report(s, `اتفاق تجاري مع ${name}`); }
  if (kind === 'ally') { n.ally = true; warm(6); report(s, `تحالف دفاعي مع ${name}`); }
  if (kind === 'warn') {
    const strong = s.metrics.army > n.power;
    warm(-12); if (strong) n.power = clamp(n.power - 7); applyFx(s, { military: 2, threat: strong ? -5 : 5 });
    report(s, strong ? `${name} تتراجع أمام تحذيرك` : `${name} تسخر من تحذيرك`);
  }
  if (kind === 'declare') startWar(s, id);
  return s;
}

/** Sets what a defeated country pays each month: 0 lifts the tribute, 3 squeezes it. */
export function cannotTribute(s, id) {
  if (s.over) return 'انتهت اللعبة';
  if (!nationOf(id) || !beaten(s, id)) return 'الجزية على من هزمته فقط';
  return s.war?.nation === id ? 'أنتما في حرب' : null;
}
export function setTribute(prev, id, level) {
  const why = cannotTribute(prev, id);
  need(!why, why);
  need(Number.isInteger(level) && level >= 0 && level <= 3, 'مقدار غير معروف');
  const s = copy(prev), n = s.nations[id], was = n.tribute ?? 0;
  if (level === was) return s;
  levyOn(s, id, level); n.relation = clamp(n.relation + (was - level) * 5);
  report(s, level ? `الجزية على ${nationOf(id).name} الآن ${TRIBUTE[level]}` : `إسقاط الجزية عن ${nationOf(id).name}`);
  return s;
}
export function levyOn(s, id, level) {
  const n = s.nations[id]; n.tribute = level;
  if (level) { n.pact = false; n.ally = false; n.beaten = true; }
}

// ---------- War ----------

export function startWar(s, id) {
  if (s.war) return;
  const n = s.nations[id];
  n.pact = false; n.ally = false; n.tribute = 0; n.relation = Math.min(n.relation, 8);
  s.war = { nation: id, front: 0, plan: 'hold', since: s.month, armed: false };
  applyFx(s, { military: 5, business: -5, trust: 2 });
  report(s, `الحرب بدأت مع ${nationOf(id).name}`); chronicle(s, `دخلت الحرب مع ${nationOf(id).name}`, 'war');
}

/** Fighting strength of each side this month. */
export function forces(s) {
  return { ours: s.metrics.army * (0.7 + s.groups.military / 200) * (1 + allies(s) * 0.12), theirs: s.nations[s.war.nation].power * (0.85 + pressure(s) * 0.15) * (1 - shielded(s)) };
}

export function setPlan(prev, plan) {
  playable(prev);
  need(prev.war && Object.hasOwn(PLANS_OF_WAR, plan), 'لا حرب، أو خطة غير معروفة');
  const s = copy(prev); s.war.plan = plan; return s;
}

export const cannotArm = s => (s.over ? 'انتهت اللعبة' : !s.war ? 'لا حرب الآن' : s.war.armed ? 'شحنة واحدة في الشهر' : s.treasury < ARMS.cost ? `يحتاج ${ARMS.cost} مليار` : null);
export function arm(prev) {
  const why = cannotArm(prev);
  need(!why, why);
  const s = copy(prev); s.treasury -= ARMS.cost; s.war.armed = true;
  applyFx(s, { army: ARMS.army, military: 2 });
  report(s, 'جسر جوي ينقل السلاح إلى الجبهة');
  return s;
}

/** Money that comes (or goes) with a truce, by where the front stands. */
export const truceTerms = s => Math.round(s.war.front * 0.9 - 10);
export function cannotTruce(s) {
  if (s.over) return 'انتهت اللعبة';
  if (!s.war) return 'لا حرب الآن';
  if (s.month - s.war.since < 2) return 'من المبكر الحديث عن هدنة';
  if (s.influence < 2) return 'يحتاج 2 نفوذ';
  return s.treasury + truceTerms(s) < 0 ? `يحتاج ${-truceTerms(s)} مليار` : null;
}
/** The enemy accepts more readily when the war is going against it. */
export function truce(prev) {
  const why = cannotTruce(prev);
  need(!why, why);
  const s = copy(prev), name = nationOf(s.war.nation).name;
  s.influence -= 2;
  if (rnd(s) > 0.5 + s.war.front / 180) { report(s, `${name} ترفض الهدنة`); return s; }
  s.treasury += truceTerms(s); s.nations[s.war.nation].relation = 30; s.war = null;
  applyFx(s, { youth: 5, workers: 4, business: 4, military: -3 });
  report(s, `هدنة مع ${name} توقف القتال`);
  return s;
}

/** A country gives up: the war with it ends and its delegation comes to hear the player's terms. */
export function winWar(s, id) {
  const n = s.nations[id], { name } = nationOf(id);
  if (s.war?.nation === id) s.war = null;
  s.wars.won += 1; n.beaten = true; n.relation = 24; n.power = clamp(n.power - 22, 12);
  s.later = s.later.filter(l => l.nation !== id);
  s.later.unshift({ month: s.month, fx: {}, post: 'security', event: 'victory', nation: id });
  applyFx(s, { influence: 3, military: 14, threat: -25 });
  chronicle(s, `انتصرت على ${name}`, 'war');
  report(s, `${name} تستسلم، ووفدها ينتظر شروطك`);
}

function stepWar(s) {
  const w = s.war, n = s.nations[w.nation], plan = PLANS_OF_WAR[w.plan], { ours, theirs } = forces(s), name = nationOf(w.nation).name;
  const edge = (ours - theirs) * 0.75 - (pressure(s) - 1) * 2;
  w.front = clamp(w.front + edge * (edge > 0 ? plan.gain : plan.loss) + between(s, -plan.swing, plan.swing), -100, 100);
  w.armed = false;
  n.power = clamp(n.power - plan.gain * 0.9 + 0.4);
  applyFx(s, { army: -plan.wear, youth: -0.6, workers: -0.4 });
  if (w.front >= 100) {
    applyFx(s, { trust: 8, youth: 6, workers: 6, retirees: 6 });
    winWar(s, w.nation);
  } else if (w.front <= -100) {
    s.over = { type: 'invaded', win: false };
  } else if (Math.abs(w.front) > 55) report(s, w.front > 0 ? `قواتك تقترب من عاصمة ${name}` : `قوات ${name} على مشارف العاصمة`);
}

/** Relations drift, neighbours arm themselves, and a hostile strong one sends an ultimatum. */
export function stepWorld(s) {
  if (s.war) stepWar(s);
  if (s.over) return;
  const press = pressure(s), fear = s.arms.stock > 0 ? 0.3 : 1; // nobody rushes to threaten a nuclear power
  for (const { id, relation: home, name } of NATIONS) {
    const n = s.nations[id];
    if (s.war?.nation === id) continue;
    n.relation = clamp(n.relation + (home - n.relation) * 0.03 + (n.ally ? 0.8 : n.pact ? 0.4 : 0) - press * 0.35 - (n.tribute ?? 0) * 0.55 + between(s, -2.5, 2.5));
    n.power = clamp(n.power + 0.12 * press + (n.tribute ?? 0) * 0.16 + between(s, -0.6, 0.6), 15, 95);
    if (n.ally && n.relation < 50) { n.ally = false; report(s, `${name} تنسحب من التحالف`); }
    if (n.pact && n.relation < 38) { n.pact = false; report(s, `${name} تلغي الاتفاق التجاري`); }
  }
  // A squeezed country that hates you and can fight stops paying.
  if (!s.war && !s.later.some(l => ['revolt', 'victory'].includes(l.event))) {
    const angry = NATIONS.find(({ id }) => s.nations[id].tribute > 0 && s.nations[id].relation < 8 + s.nations[id].tribute * 5 && s.nations[id].power > s.metrics.army * 0.55);
    if (angry && rnd(s) < (0.05 + 0.05 * press * s.nations[angry.id].tribute) * fear) s.later.push({ month: s.month, fx: {}, post: 'security', event: 'revolt', nation: angry.id });
  }
  if (s.war || s.month < 6 || s.later.some(l => l.event === 'ultimatum') || s.month - (s.seen.ultimatum ?? -99) < 13) return;
  const foe = NATIONS.filter(({ id }) => !s.nations[id].tribute && s.nations[id].relation < 26 && s.nations[id].power > s.metrics.army * 0.75).sort((a, b) => s.nations[a.id].relation - s.nations[b.id].relation)[0];
  if (foe && rnd(s) < 0.14 * press * fear) s.later.push({ month: s.month, fx: {}, post: 'security', event: 'ultimatum', nation: foe.id });
}

/** What a decision about a neighbour does: ultimatums, terms after a victory, and revolts. */
export function answerUltimatum(s, act, from) {
  const id = nationOf(from) ? from : NATIONS.map(n => n.id).sort((a, b) => s.nations[a].relation - s.nations[b].relation)[0], n = s.nations[id];
  if (act === 'war' || act === 'crush') { n.tribute = 0; startWar(s, id); }
  if (act === 'levy') { levyOn(s, id, 2); n.relation = 18; chronicle(s, `فرضت الجزية على ${nationOf(id).name}`, 'war'); }
  if (act === 'indemnity') n.relation = 30;
  if (act === 'pardon') { n.relation = 62; n.pact = true; chronicle(s, `عقدت صلحًا كريمًا مع ${nationOf(id).name}`, 'war'); }
  if (act === 'ease') { levyOn(s, id, 1); n.relation = clamp(n.relation + 12); }
  if (act === 'free') { n.tribute = 0; n.relation = clamp(n.relation + 26); chronicle(s, `أسقطت الجزية عن ${nationOf(id).name}`, 'war'); }
  if (act === 'tribute') { s.treasury -= Math.round(30 + n.power * 0.8); n.relation = clamp(n.relation + 28); }
  if (act === 'mediate') {
    if (rnd(s) < 0.35 + s.metrics.trust / 250 + allies(s) * 0.12) { n.relation = clamp(n.relation + 22); report(s, 'الوساطة تنجح في اللحظة الأخيرة'); } else startWar(s, id);
  }
}

export function validWorld(s) {
  const num = (o, ks) => ks.every(k => Number.isFinite(o[k]));
  return NATIONS.every(({ id }) => num(s.nations[id], ['relation', 'power', 'dealt'])) && num(s.wars, ['won', 'lost'])
    && (s.war === null || (!!nationOf(s.war.nation) && Object.hasOwn(PLANS_OF_WAR, s.war.plan) && num(s.war, ['front', 'since'])));
}
