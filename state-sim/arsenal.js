// The player's nuclear arsenal: no other country has one. Built in any number the treasury allows, usable at any time.
import { clamp, copy, need, sum, rnd, applyFx, report, chronicle, shiftBloc } from './core.js';
import { nationOf, startWar, winWar, levyOn } from './world.js';

export const PRICE = 40, UPKEEP = 0.3;
const FRONT = 45, POWER = 26, SURRENDER = 14, SANCTIONS = 5, MAX_SANCTIONS = 20;
export const freshArsenal = () => ({ stock: 0, orders: [], used: 0, sanctions: 0 });
export const building = s => sum(s.arms.orders.map(o => o.n));
export const maxBuild = s => Math.max(0, Math.floor(s.treasury / PRICE));

export function cannotBuild(s, n) {
  if (s.over) return 'انتهت اللعبة';
  if (!Number.isInteger(n) || n < 1) return 'حدد الكمية أولًا';
  return n * PRICE > s.treasury ? `يحتاج ${n * PRICE} مليار` : null;
}
export function build(prev, n) {
  const why = cannotBuild(prev, n);
  need(!why, why);
  const s = copy(prev);
  s.treasury -= n * PRICE; s.arms.orders.push({ n, due: s.month + 1 });
  report(s, `المصنع السري يبدأ إنتاج رؤوس نووية: ${n}`);
  return s;
}

export function cannotStrike(s, id, n) {
  if (s.over) return 'انتهت اللعبة';
  if (!nationOf(id)) return 'اختر الهدف';
  if (!Number.isInteger(n) || n < 1) return 'حدد عدد الرؤوس';
  return n > s.arms.stock ? (s.arms.stock ? `لديك ${s.arms.stock} فقط` : 'لا رؤوس جاهزة') : null;
}
/** Allowed in peace or war, on anyone. The price comes afterwards. */
export function strike(prev, id, n) {
  const why = cannotStrike(prev, id, n);
  need(!why, why);
  const s = copy(prev), t = s.nations[id], { name } = nationOf(id), hard = Math.min(n, 4);
  s.arms.stock -= n; s.arms.used += n; s.arms.sanctions = Math.min(MAX_SANCTIONS, s.arms.sanctions + SANCTIONS + hard);
  t.power = clamp(t.power - n * POWER); t.relation = 0; t.pact = false; t.ally = false; t.tribute = 0; t.ruin = Math.min(3, (t.ruin ?? 0) + n);
  for (const [k, o] of Object.entries(s.nations)) if (k !== id) { o.relation = clamp(o.relation - 12 - hard * 3); o.pact = false; if (o.relation < 50) o.ally = false; }
  applyFx(s, { trust: -5 - hard * 2, youth: -5 - hard * 2, workers: -3, business: -5, retirees: -3, military: 5 });
  shiftBloc(s, 'reform', -10);
  report(s, `ضربة نووية على ${name}. العالم يحبس أنفاسه`); chronicle(s, `أمرت بضربة نووية على ${name}`, 'war');
  if (s.war?.nation === id) s.war.front = clamp(s.war.front + n * FRONT, -100, 100);
  if (t.power < SURRENDER || (s.war?.nation === id && s.war.front >= 100)) {
    winWar(s, id);
    if (s.event?.nation === id) s.event = null; // its ultimatum or complaint no longer stands
  } else if (!s.war) { startWar(s, id); s.war.front = Math.min(90, n * FRONT); }
  return s;
}

const QUIET = 4;
export function cannotThreaten(s, id) {
  if (s.over) return 'انتهت اللعبة';
  if (!nationOf(id)) return 'اختر الهدف';
  if (!s.arms.stock) return 'لا رؤوس جاهزة';
  if (s.nations[id].tribute > 0) return 'تدفع لك الجزية أصلًا';
  return s.month - (s.nations[id].warned ?? -99) < QUIET ? 'هددتها قريبًا. التكرار يُضعف كلمتك' : null;
}
/** Chance, in percent, that a country gives in to the threat. Having used the weapon makes the word heavier. */
export const threatOdds = (s, id) => Math.round(clamp(28 + Math.min(20, s.arms.stock * 2.5) + (s.metrics.army - s.nations[id].power) * 0.5 + (s.arms.used ? 18 : 0), 8, 88));
/** In peace it asks for tribute, in war for a truce. The warheads stay where they are. */
export function threaten(prev, id) {
  const why = cannotThreaten(prev, id);
  need(!why, why);
  const s = copy(prev), n = s.nations[id], { name } = nationOf(id), yes = rnd(s) * 100 < threatOdds(s, id);
  n.warned = s.month;
  for (const [k, o] of Object.entries(s.nations)) if (k !== id) o.relation = clamp(o.relation - 4);
  applyFx(s, { trust: -3, military: 2 });
  if (!yes) { n.relation = clamp(n.relation - 15); n.power = clamp(n.power + 3, 0, 95); report(s, `${name} ترفض التهديد النووي وتستنفر جيشها`); return s; }
  if (s.war?.nation === id) { s.war = null; s.treasury += 60; n.relation = 14; report(s, `${name} توقف الحرب وتدفع 60 مليارًا بعد التهديد النووي`); } else { levyOn(s, id, 1); n.relation = Math.min(n.relation, 14); report(s, `${name} ترضخ وتقبل دفع الجزية`); }
  chronicle(s, `أخضعت ${name} بالتهديد النووي`, 'war');
  return s;
}

export function stepArsenal(s) {
  const a = s.arms, ready = sum(a.orders.filter(o => o.due <= s.month).map(o => o.n));
  if (ready) { a.stock += ready; a.orders = a.orders.filter(o => o.due > s.month); report(s, `دخلت الخدمة رؤوس نووية: ${ready}. المخزون الآن ${a.stock}`); }
  if (a.sanctions > 0 && --a.sanctions === 0) report(s, 'رفع العقوبات الدولية عن البلاد');
}

const whole = n => Number.isInteger(n) && n >= 0;
export const validArsenal = s => !!s.arms && [s.arms.stock, s.arms.used, s.arms.sanctions].every(whole) && Array.isArray(s.arms.orders) && s.arms.orders.every(o => whole(o.n) && Number.isFinite(o.due))
  && Object.values(s.nations).every(n => n.ruin === undefined || whole(n.ruin));
