// Direct state revenue: levies, national companies and the sovereign fund.
import { LEVIES, FIRMS, POLICIES, PLANS } from './data.js';
import { debtLimit, clamp, copy, sum, between, need, playable, applyFx, report } from './core.js';

export const MAX_LEVEL = 3, FIRM_LEVEL = 10;
export const freshRevenue = () => ({ levies: {}, firms: {}, fund: { balance: 0, plan: 'balanced', last: 0 } });
const levyOf = id => LEVIES.find(l => l.id === id);
export const firmOf = id => FIRMS.find(f => f.id === id);
export const levelOf = (s, id) => s.revenue.levies[id] ?? 0;
/** Value added tax, in percent, at each level of its levy. */
export const VAT = [0, 5, 10, 15];
export const vatRate = s => VAT[levelOf(s, 'vat')];
const tenth = v => Math.round(v * 10) / 10;

/** Monthly income of a levy at a level; corruption leaks part of it. */
export const levyIncome = (s, id, level = levelOf(s, id)) => levyOf(id).income * level * (s.metrics.economy / 50) * (1 - s.metrics.corruption / 250);

export function firmIncome(s, id) {
  const x = s.revenue.firms[id];
  return x ? firmOf(id).income * x.level * stateShare(s, id) * POLICIES[x.policy].profit * (0.75 + s.ministers.economy.skill / 230) * (1 - s.metrics.corruption / 220) : 0;
}

export function revenues(s) {
  return { levies: sum(Object.keys(s.revenue.levies).map(id => levyIncome(s, id))), firms: sum(Object.keys(s.revenue.firms).map(id => firmIncome(s, id))) };
}

export function revenueMod(s, k) {
  const { levies, firms } = s.revenue;
  return sum(Object.entries(levies).map(([id, n]) => (levyOf(id).mods[k] ?? 0) * n))
    + sum(Object.entries(firms).map(([id, x]) => (firmOf(id).serve[k] ?? 0) * POLICIES[x.policy].serve * (Math.min(3, x.level) + Math.max(0, x.level - 3) * 0.3)));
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

const PARTNER_FOUND = 0.5, PARTNER_GROW = 0.2, PARTNER_PAUSE = 12, WAYS = ['state', 'partner'];
const has = (s, id) => Object.hasOwn(s.revenue.firms, id);
const owned = (s, id) => need(has(s, id), 'الدولة لا تملك هذه الشركة');
/** The part of a company's profit that is the state's; a private partner takes the rest. */
export const stateShare = (s, id) => s.revenue.firms[id]?.share ?? 1;
export const expandCost = (s, id) => tenth(firmOf(id).cost * (0.7 + 0.3 * s.revenue.firms[id].level));
const worth = (s, id) => firmOf(id).cost * (0.55 + 0.3 * s.revenue.firms[id].level) * (0.6 + s.metrics.economy / 180);
/** What a sale brings: a partner's money is paid back first, so shared companies sell for far less. */
export const firmValue = (s, id) => tenth(worth(s, id) * stateShare(s, id) ** 2);
export const buyBackCost = (s, id) => tenth(worth(s, id) * (1 - stateShare(s, id)) * 1.15);

/** Billions missing from the treasury for a payment. */
export const missing = (s, cost) => Math.max(0, cost - Math.max(0, s.treasury));
export const shortfall = (s, id) => missing(s, firmOf(id).cost);
function cannotPay(s, cost) {
  const gap = missing(s, cost);
  return gap && s.debt + gap * 1.05 > debtLimit(s) * 0.8 ? `ينقصك ${tenth(gap)} مليار، والدائنون يرفضون بسبب الديون` : null;
}
/** Takes from the treasury first and borrows whatever is missing. */
function pay(s, cost) { const gap = missing(s, cost); s.treasury -= cost - gap; s.debt += gap * 1.05; }

export function cannotFound(s, id) {
  if (s.over) return 'انتهت اللعبة';
  if (!firmOf(id)) return 'شركة غير معروفة';
  return has(s, id) ? 'الشركة قائمة' : cannotPay(s, firmOf(id).cost);
}
export function cannotExpand(s, id) {
  if (s.over) return 'انتهت اللعبة';
  if (!has(s, id)) return 'الدولة لا تملك هذه الشركة';
  return s.revenue.firms[id].level >= FIRM_LEVEL ? 'وصلت إلى أكبر حجم' : cannotPay(s, expandCost(s, id));
}
/** A private partner pays the whole cost, whatever the state's finances, for a share of the profit: one deal per company a month. */
export function cannotPartner(s, id) {
  if (s.over) return 'انتهت اللعبة';
  if (!firmOf(id)) return 'شركة غير معروفة';
  if (has(s, id)) return s.revenue.firms[id].level >= FIRM_LEVEL ? 'وصلت إلى أكبر حجم' : s.revenue.firms[id].deal === s.month ? 'صفقة واحدة مع الشريك كل شهر' : null;
  const wait = (s.revenue.sold?.[id] ?? -99) + PARTNER_PAUSE - s.month;
  return wait > 0 ? `بعتها قبل مدة قصيرة، والشركاء ينتظرون ${wait} شهرًا` : null;
}

/** Private partners expect favours, and workers notice. */
function partnerDeal(s, id) { s.revenue.firms[id].deal = s.month; applyFx(s, { corruption: 0.8, workers: -1, business: 1 }); }

export function found(prev, id, how = 'state') {
  need(WAYS.includes(how) && !has(prev, id), 'لا يمكن تأسيس هذه الشركة');
  const why = how === 'partner' ? cannotPartner(prev, id) : cannotFound(prev, id);
  need(!why, why);
  const s = copy(prev), f = firmOf(id);
  if (how === 'state') pay(s, f.cost);
  s.revenue.firms[id] = { level: 1, policy: 'mixed', share: how === 'partner' ? PARTNER_FOUND : 1 };
  if (how === 'partner') partnerDeal(s, id);
  report(s, `تأسيس ${f.name}${how === 'partner' ? ' مع شريك خاص' : ''}`);
  return s;
}

export function expand(prev, id, how = 'state') {
  owned(prev, id); need(WAYS.includes(how), 'طريقة غير معروفة');
  const why = how === 'partner' ? cannotPartner(prev, id) : cannotExpand(prev, id);
  need(!why, why);
  const s = copy(prev), x = s.revenue.firms[id];
  if (how === 'state') pay(s, expandCost(s, id));
  // The state owns all of what it pays for, and a fifth of what a partner pays for.
  x.share = (stateShare(prev, id) * x.level + (how === 'partner' ? PARTNER_GROW : 1)) / (x.level + 1);
  x.level += 1;
  if (how === 'partner') partnerDeal(s, id);
  report(s, `توسعة ${firmOf(id).name} إلى الحجم ${x.level}`);
  return s;
}

export const cannotBuyBack = (s, id) => (s.over ? 'انتهت اللعبة' : !has(s, id) || stateShare(s, id) >= 1 ? 'الشركة ملك الدولة كاملة' : cannotPay(s, buyBackCost(s, id)));
export function buyBack(prev, id) {
  const why = cannotBuyBack(prev, id);
  need(!why, why);
  const s = copy(prev);
  pay(s, buyBackCost(s, id)); s.revenue.firms[id].share = 1;
  report(s, `الدولة تستعيد ملكية ${firmOf(id).name} كاملة`);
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
  if (stateShare(prev, id) < 1) s.revenue.sold = { ...s.revenue.sold, [id]: s.month };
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
    && Object.entries(r.firms).every(([id, x]) => firmOf(id) && Number.isInteger(x.level) && x.level >= 1 && x.level <= FIRM_LEVEL && (x.share === undefined || (x.share > 0 && x.share <= 1)) && Object.hasOwn(POLICIES, x.policy))
    && Number.isFinite(r.fund.balance) && Number.isFinite(r.fund.last) && Object.hasOwn(PLANS, r.fund.plan);
}
