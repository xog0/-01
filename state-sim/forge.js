// The weapons industry: factories, production orders, new designs, the armoury, the front and exports.
import { NATIONS } from './trials.js';
import { clamp, copy, need, sum, rnd, applyFx, report } from './core.js';
import { nationOf } from './world.js';

// Per unit: `cost` in billions, `might` for the army in peace, `front` it pushes when sent to war, `breaks` enemy strength, `loss` share that never returns.
export const TYPES = {
  armour: { name: 'مدرعات', unit: 'كتيبة', cost: 6, might: 1, front: 2.6, breaks: 0.3, loss: 0.5, note: 'العمود الفقري للهجوم' },
  drones: { name: 'مسيّرات', unit: 'سرب', cost: 4, might: 0.6, front: 1.9, breaks: 0.35, loss: 0.7, note: 'رخيصة، ومطلوبة في التصدير' },
  guns: { name: 'مدفعية', unit: 'بطارية', cost: 5, might: 0.8, front: 1.9, breaks: 0.3, loss: 0.3, note: 'تعود من الجبهة سالمة غالبًا' },
  missiles: { name: 'صواريخ بعيدة', unit: 'منصة', cost: 8, might: 1.2, front: 2.2, breaks: 1.3, loss: 1, note: 'تحطم قوة العدو، ولا تُستعمل مرتين' },
  shield: { name: 'دفاع جوي', unit: 'منظومة', cost: 9, might: 1, front: 0, breaks: 0, loss: 0, note: 'يخفض قوة العدو عليك تلقائيًا، ولا يُرسل' },
  jets: { name: 'مقاتلات', unit: 'سرب', cost: 14, might: 2.6, front: 5.4, breaks: 1, loss: 0.25, note: 'الأقوى والأغلى' },
};
const IDS = Object.keys(TYPES), GEN = [0, 1, 1.35, 1.75];
export const MAX_LEVEL = 5, MAX_BONUS = 24, MAX_GEN = 3, DESIGN_MONTHS = 4;
const MARGIN = 1.25, CONTRACT_MONTHS = 6, REFUND = 0.7;
const fill = v => Object.fromEntries(IDS.map(k => [k, v]));
export const freshForge = () => ({ level: 0, queue: [], stock: fill(0), gen: fill(1), design: null, sold: {}, offers: [], contracts: [], exported: 0 });
const f = s => s.forge;

/** Billions' worth of weapons the factories finish in a month. */
export const capacity = s => (12 + f(s).level * 11) * (0.7 + s.ministers.security.skill / 230) * (0.88 + s.ministers.industry.skill / 500);
export const strength = s => sum(IDS.map(k => f(s).stock[k] * TYPES[k].might * GEN[f(s).gen[k]]));
/** What the armoury adds to the army's long-run level; each extra unit adds less. */
export const armyBonus = s => MAX_BONUS * (1 - Math.exp(-strength(s) / 45));
/** Share of the enemy's strength that air defence stops. */
export const shielded = s => 0.3 * (1 - Math.exp((-f(s).stock.shield * GEN[f(s).gen.shield]) / 14));
export const forgeUpkeep = s => sum(IDS.map(k => f(s).stock[k] * TYPES[k].cost)) * 0.008;
export const unitPrice = (s, k) => TYPES[k].cost * MARGIN * (1 + (f(s).gen[k] - 1) * 0.15);

const whole = n => Number.isInteger(n) && n > 0;
const poor = (s, cost) => (cost > s.treasury ? `يحتاج ${Math.round(cost)} مليار` : null);
const known = k => Object.hasOwn(TYPES, k);

export function cannotMake(s, k, n) {
  if (s.over) return 'انتهت اللعبة';
  if (!known(k)) return 'سلاح غير معروف';
  return whole(n) ? poor(s, n * TYPES[k].cost) : 'حدد الكمية أولًا';
}
const attempt = (prev, why, run) => { need(!why, why); const s = copy(prev); run(s); return s; };

/** Paid in full now; the factory works through its orders one after another. */
export const make = (prev, k, n) => attempt(prev, cannotMake(prev, k, n), s => { s.treasury -= n * TYPES[k].cost; f(s).queue.push({ type: k, n, done: 0 }); });
/** Months until an order in the queue is finished. */
export const eta = (s, i) => Math.ceil(sum(f(s).queue.slice(0, i + 1).map(o => o.n * TYPES[o.type].cost - o.done)) / capacity(s));
export const cancel = (prev, i) => attempt(prev, f(prev).queue[i] ? null : 'طلب غير موجود', s => { const [o] = f(s).queue.splice(i, 1); s.treasury += Math.max(0, o.n * TYPES[o.type].cost - o.done) * REFUND; });

export const expandCost = s => 45 * (f(s).level + 1);
export const cannotExpand = s => (s.over ? 'انتهت اللعبة' : f(s).level >= MAX_LEVEL ? 'المصانع في أقصى حجم' : poor(s, expandCost(s)));
export const expand = prev => attempt(prev, cannotExpand(prev), s => { s.treasury -= expandCost(s); f(s).level += 1; applyFx(s, { unemployment: -0.4 }); report(s, `توسعة مصانع السلاح إلى المستوى ${f(s).level}`); });

export const designCost = (s, k) => 40 * f(s).gen[k];
export const cannotDevelop = (s, k) => (s.over ? 'انتهت اللعبة' : !known(k) ? 'سلاح غير معروف' : f(s).gen[k] >= MAX_GEN ? 'أحدث جيل' : f(s).design ? 'المهندسون يعملون على تصميم آخر' : poor(s, designCost(s, k)));
export const develop = (prev, k) => attempt(prev, cannotDevelop(prev, k), s => { s.treasury -= designCost(s, k); f(s).design = { type: k, due: s.month + DESIGN_MONTHS }; });
/** A new generation is ready: from the engineers, or from someone else's safe. */
export function upgradeDesign(s, k) { f(s).gen[k] = Math.min(MAX_GEN, f(s).gen[k] + 1); report(s, `جيل جديد يدخل الإنتاج: ${TYPES[k].name}، الجيل ${f(s).gen[k]}`); }
export const stealDesign = s => { const k = IDS.filter(x => f(s).gen[x] < MAX_GEN).sort((a, b) => f(s).gen[a] - f(s).gen[b])[0]; if (k) upgradeDesign(s, k); };

export function cannotDeploy(s, k, n) {
  if (s.over) return 'انتهت اللعبة';
  if (!known(k)) return 'سلاح غير معروف';
  if (!TYPES[k].front) return 'يحمي المدن ولا يُرسل إلى الجبهة';
  if (!s.war) return 'لا حرب الآن';
  if (!whole(n)) return 'حدد الكمية أولًا';
  return n > f(s).stock[k] ? `لديك ${f(s).stock[k]} فقط` : null;
}
/** Sends weapons to the front at once. The more sent in one war, the less each one changes. */
export const deploy = (prev, k, n) => attempt(prev, cannotDeploy(prev, k, n), s => {
  const t = TYPES[k], g = GEN[f(s).gen[k]], sent = s.war.sent ?? 0, push = n * t.front * g, gain = 70 * Math.log((70 + sent + push) / (70 + sent)), foe = s.nations[s.war.nation];
  s.war.sent = sent + push; s.war.front = Math.min(Math.max(s.war.front, 96), s.war.front + gain);
  foe.power = clamp(foe.power - Math.min(30, n * t.breaks * g * 0.5), 8);
  f(s).stock[k] -= Math.ceil(n * t.loss);
  applyFx(s, { military: 2 }); report(s, `${TYPES[k].name} إلى الجبهة: ${n}`);
});

// ---------- Exports ----------

const DEMAND = 26;
/** Billions a neighbour will still spend this month. */
export const demand = (s, id) => Math.max(0, DEMAND * nationOf(id).wealth - (f(s).sold[id] ?? 0));
export function cannotSell(s, k, n, id) {
  if (s.over) return 'انتهت اللعبة';
  if (!nationOf(id) || !known(k)) return 'اختر المشتري';
  if (s.war?.nation === id) return 'أنتما في حرب';
  if (s.nations[id].relation < 40) return 'لا يشتري منك: يحتاج علاقة 40';
  if (!whole(n)) return 'حدد الكمية أولًا';
  if (n > f(s).stock[k]) return `لديك ${f(s).stock[k]} فقط`;
  return n * unitPrice(s, k) > demand(s, id) ? `ميزانيتهم هذا الشهر ${Math.floor(demand(s, id))} مليار` : null;
}
function hand(s, k, n, id, price) {
  const b = s.nations[id];
  s.treasury += price; f(s).stock[k] -= n; f(s).exported += price;
  b.relation = clamp(b.relation + 3); b.power = clamp(b.power + n * TYPES[k].might * 0.3, 0, 95);
}
export const sell = (prev, k, n, id) => attempt(prev, cannotSell(prev, k, n, id), s => { const price = n * unitPrice(s, k); f(s).sold[id] = (f(s).sold[id] ?? 0) + price; hand(s, k, n, id, price); report(s, `صفقة سلاح مع ${nationOf(id).name}: ${Math.round(price)} مليار`); });

const offer = (s, id) => f(s).offers.find(o => o.id === id), contract = (s, id) => f(s).contracts.find(o => o.id === id);
export const accept = (prev, id) => attempt(prev, offer(prev, id) ? null : 'عرض منتهٍ', s => { const o = offer(s, id); f(s).offers = f(s).offers.filter(x => x !== o); f(s).contracts.push({ ...o, due: s.month + CONTRACT_MONTHS }); report(s, `عقد تسليح مع ${nationOf(o.nation).name}`); });
export const refuse = (prev, id) => attempt(prev, offer(prev, id) ? null : 'عرض منتهٍ', s => { f(s).offers = f(s).offers.filter(o => o.id !== id); });
export const cannotDeliver = (s, id) => { const c = contract(s, id); return s.over ? 'انتهت اللعبة' : !c ? 'عقد منتهٍ' : f(s).stock[c.type] < c.n ? `جاهز ${f(s).stock[c.type]} من ${c.n}` : null; };
export const deliver = (prev, id) => attempt(prev, cannotDeliver(prev, id), s => { const c = contract(s, id); f(s).contracts = f(s).contracts.filter(x => x !== c); hand(s, c.type, c.n, c.nation, c.price); s.nations[c.nation].relation = clamp(s.nations[c.nation].relation + 5); report(s, `تسليم عقد السلاح إلى ${nationOf(c.nation).name}`); });

export function stepForge(s) {
  const x = f(s); let left = capacity(s);
  while (x.queue.length && left > 0) {
    const o = x.queue[0], cost = TYPES[o.type].cost, was = Math.floor(o.done / cost + 1e-9), work = Math.min(left, o.n * cost - o.done);
    o.done += work; left -= work;
    const finished = o.done >= o.n * cost - 1e-6;
    x.stock[o.type] += (finished ? o.n : Math.floor(o.done / cost + 1e-9)) - was;
    if (!finished) break;
    x.queue.shift(); report(s, `المصانع تسلّم طلبية: ${o.n} ${TYPES[o.type].name}`);
  }
  if (x.design && x.design.due <= s.month) { const k = x.design.type; x.design = null; upgradeDesign(s, k); }
  x.sold = {};
  for (const c of x.contracts.filter(c => c.due < s.month)) { s.nations[c.nation].relation = clamp(s.nations[c.nation].relation - 14); report(s, `${nationOf(c.nation).name} تلغي عقد السلاح: لم تسلّم في الموعد`); }
  x.contracts = x.contracts.filter(c => c.due >= s.month && s.war?.nation !== c.nation);
  x.offers = x.offers.filter(o => o.until >= s.month && s.war?.nation !== o.nation);
  if (x.offers.length + x.contracts.length < 3 && rnd(s) < 0.16) {
    const buyers = NATIONS.filter(n => s.nations[n.id].relation >= 45 && s.war?.nation !== n.id), n = buyers[Math.floor(rnd(s) * buyers.length)];
    if (!n) return;
    const type = IDS[Math.floor(rnd(s) * IDS.length)], count = Math.max(2, Math.round((30 + rnd(s) * 60) / TYPES[type].cost)); s.serial += 1;
    x.offers.push({ id: s.serial, nation: n.id, type, n: count, price: Math.round(count * TYPES[type].cost * (1.45 + rnd(s) * 0.3)), until: s.month + 2 });
  }
}

const count = n => Number.isInteger(n) && n >= 0;
export function validForge(s) {
  const x = s.forge, deal = o => Number.isFinite(o.id) && !!nationOf(o.nation) && known(o.type) && whole(o.n) && Number.isFinite(o.price);
  return !!x && count(x.level) && x.level <= MAX_LEVEL && IDS.every(k => count(x.stock[k]) && [1, 2, 3].includes(x.gen[k])) && x.queue.every(o => known(o.type) && whole(o.n) && Number.isFinite(o.done) && o.done >= 0)
    && (x.design === null || (known(x.design.type) && Number.isFinite(x.design.due))) && x.offers.every(o => deal(o) && Number.isFinite(o.until)) && x.contracts.every(o => deal(o) && Number.isFinite(o.due)) && !!x.sold && Number.isFinite(x.exported);
}
