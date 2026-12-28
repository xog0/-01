// Direct state revenue: levies, national companies and the sovereign fund.
import { LEVIES, FIRMS, POLICIES, PLANS } from './data.js';
import { debtLimit, clamp, copy, sum, between, need, playable, applyFx, report } from './core.js';

export const MAX_LEVEL = 3;
export const freshRevenue = () => ({ levies: {}, firms: {}, fund: { balance: 0, plan: 'balanced', last: 0 } });
const levyOf = id => LEVIES.find(l => l.id === id);
export const firmOf = id => FIRMS.find(f => f.id === id);
export const levelOf = (s, id) => s.revenue.levies[id] ?? 0;
const tenth = v => Math.round(v * 10) / 10;

/** Monthly income of a levy at a level; corruption leaks part of it. */
export const levyIncome = (s, id, level = levelOf(s, id)) => levyOf(id).income * level * (s.metrics.economy / 50) * (1 - s.metrics.corruption / 250);

export function firmIncome(s, id) {
  const x = s.revenue.firms[id];
  return x ? firmOf(id).income * x.level * POLICIES[x.policy].profit * (0.75 + s.ministers.economy.skill / 230) * (1 - s.metrics.corruption / 220) : 0;
}

export function revenues(s) {
  return { levies: sum(Object.keys(s.revenue.levies).map(id => levyIncome(s, id))), firms: sum(Object.keys(s.revenue.firms).map(id => firmIncome(s, id))) };
}

export function revenueMod(s, k) {
  const { levies, firms } = s.revenue;
  return sum(Object.entries(levies).map(([id, n]) => (levyOf(id).mods[k] ?? 0) * n))
    + sum(Object.entries(firms).map(([id, x]) => (firmOf(id).serve[k] ?? 0) * POLICIES[x.policy].serve * x.level));
}

export function cannotLevy(s, id) {
  const l = levyOf(id);
  if (!l) return 'مصدر غير معروف';
  if (s.over) return 'انتهت اللعبة';
  return l.resource && l.resource !== s.country.resource ? 'لدول النفط فقط' : null;
}

export function setLevy(prev, id, level) {
  const why = cannotLevy(prev, id);
  need(!why, why);
  need(Number.isFinite(level), 'مستوى غير صالح');
  const s = copy(prev);
  s.revenue.levies[id] = clamp(Math.round(level), 0, MAX_LEVEL);
  return s;
}

// ---------- National companies ----------

export const expandCost = (s, id) => tenth(firmOf(id).cost * (0.7 + 0.3 * s.revenue.firms[id].level));
export const firmValue = (s, id) => tenth(firmOf(id).cost * (0.55 + 0.3 * s.revenue.firms[id].level) * (0.6 + s.metrics.economy / 180));
const owned = (s, id) => need(Object.hasOwn(s.revenue.firms, id), 'الدولة لا تملك هذه الشركة');

/** Billions missing from the treasury to found a company. */
export const shortfall = (s, id) => Math.max(0, firmOf(id).cost - Math.max(0, s.treasury));

export function cannotFound(s, id) {
  if (s.over) return 'انتهت اللعبة';
  if (!firmOf(id) || Object.hasOwn(s.revenue.firms, id)) return 'لا يمكن تأسيس هذه الشركة';
  const gap = shortfall(s, id);
  return gap && s.debt + gap > debtLimit(s) * 0.8 ? `ينقصك ${tenth(gap)} مليار، ولا أحد يقبل إقراضك` : null;
}

/** Pays from the treasury first and borrows whatever is missing. */
export function found(prev, id) {
  const why = cannotFound(prev, id);
  need(!why, why);
  const f = firmOf(id), s = copy(prev), gap = shortfall(prev, id);
  s.treasury -= f.cost - gap; s.debt += gap * 1.05;
  s.revenue.firms[id] = { level: 1, policy: 'mixed' };
  report(s, `تأسيس ${f.name}`);
  return s;
}

export function expand(prev, id) {
  playable(prev); owned(prev, id);
  need(prev.revenue.firms[id].level < MAX_LEVEL, 'وصلت إلى أكبر حجم');
  const cost = expandCost(prev, id);
  need(prev.treasury >= cost, `يحتاج ${cost} مليار`);
  const s = copy(prev);
  s.treasury -= cost; s.revenue.firms[id].level += 1;
  report(s, `توسعة ${firmOf(id).name}`);
  return s;
}

export function setPolicy(prev, id, policy) {
  playable(prev); owned(prev, id);
  need(Object.hasOwn(POLICIES, policy), 'سياسة غير معروفة');
  const s = copy(prev); s.revenue.firms[id].policy = policy; return s;
}

export function sellFirm(prev, id) {
  playable(prev); owned(prev, id);
  const s = copy(prev), cash = firmValue(prev, id);
  delete s.revenue.firms[id];
  s.treasury += cash;
  applyFx(s, { business: 4, workers: -4, 'bloc:market': 5 });
  report(s, `خصخصة ${firmOf(id).name} مقابل ${cash} مليار`);
  return s;
}

// ---------- Sovereign fund ----------

const amount = v => need(Number.isFinite(v) && v > 0, 'مبلغ غير صالح');

export function deposit(prev, v) {
  playable(prev); amount(v);
  need(prev.treasury >= v, `يحتاج ${v} مليار`);
  const s = copy(prev); s.treasury -= v; s.revenue.fund.balance += v; return s;
}

export function withdraw(prev, v) {
  playable(prev); amount(v);
  need(prev.revenue.fund.balance >= v, 'رصيد الصندوق لا يكفي');
  const s = copy(prev); s.treasury += v; s.revenue.fund.balance -= v; return s;
}

export function setPlan(prev, plan) {
  playable(prev); need(Object.hasOwn(PLANS, plan), 'خطة غير معروفة');
  const s = copy(prev); s.revenue.fund.plan = plan; return s;
}

/** The fund earns its monthly return, then covers an empty treasury before the state borrows. */
export function stepRevenue(s) {
  const f = s.revenue.fund, plan = PLANS[f.plan];
  f.last = f.balance > 0 ? f.balance * (plan.rate + between(s, -plan.swing, plan.swing)) : 0;
  f.balance = Math.max(0, f.balance + f.last);
  if (s.treasury < 0 && f.balance > 0) {
    const used = Math.min(f.balance, -s.treasury);
    f.balance -= used; s.treasury += used;
    report(s, `الصندوق السيادي يغطي عجزًا قدره ${tenth(used)} مليار`);
  }
}

export function validRevenue(s) {
  const r = s.revenue;
  return !!r && Object.entries(r.levies).every(([id, n]) => levyOf(id) && Number.isInteger(n) && n >= 0 && n <= MAX_LEVEL)
    && Object.entries(r.firms).every(([id, x]) => firmOf(id) && Number.isInteger(x.level) && x.level >= 1 && x.level <= MAX_LEVEL && Object.hasOwn(POLICIES, x.policy))
    && Number.isFinite(r.fund.balance) && Number.isFinite(r.fund.last) && Object.hasOwn(PLANS, r.fund.plan);
}
