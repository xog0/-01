// The capitalist side of the state: tenders, price offers, negotiation, contracts, share sales and exports.
import { PROJECTS, COMPANIES, MODELS, EXPORTS, BUYERS } from './data.js';
import { clamp, copy, sum, rnd, between, need, playable, applyFx, report } from './core.js';

export const MAX_WORKS = 3, MAX_DEALS = 3, BID_MONTHS = 4;
const MAX_EXTRA = 0.15, SOLD_PART = 0.49;
/** A span of months in correct Arabic. */
export const span = n => (n === 1 ? 'شهر واحد' : n === 2 ? 'شهران' : n <= 10 ? `${n} أشهر` : `${n} شهرًا`);
const tenth = v => Math.round(v * 10) / 10;

export const freshInvest = () => ({ tenders: [], bids: [], works: [], deals: [], offers: [], vetted: {}, serial: 0 });
export const projectOf = id => PROJECTS.find(p => p.id === id);
export const companyOf = id => COMPANIES.find(c => c.id === id);
export const exportOf = id => EXPORTS.find(x => x.id === id);
const active = s => s.invest.works.filter(w => !w.done);
const allowed = (s, x) => (!x.resource || x.resource === s.country.resource) && (!x.tech || s.techs.includes(x.tech));
const bidOf = (s, id) => s.invest.bids.find(b => b.id === Number(id));
const pick = (s, list) => list[Math.floor(rnd(s) * list.length)];
const nextId = s => { s.invest.serial += 1; return s.invest.serial; };

/** The state's cut of a project's income under a contract type, including any extra share won in talks. */
export const shareOf = (model, extra = 0) => Math.min(1, MODELS[model].share + (model === 'build' ? 0 : extra));

/** Monthly income of one finished project for the state. */
export function workIncome(s, w) {
  return projectOf(w.project).income * w.share * (0.75 + w.quality / 200) * (0.6 + s.metrics.economy / 125) * (w.sold ? 1 - SOLD_PART : 1);
}
const installment = w => (w.done ? 0 : Math.min(w.due / w.plan, w.due - w.paid));

/** What investments add to and take from the treasury this month. */
export function flows(s) {
  const { works, deals } = s.invest;
  return { income: sum(works.filter(w => w.done).map(w => workIncome(s, w))) + sum(deals.map(d => d.monthly)), works: 0 - sum(works.map(installment)) };
}

/** Finished projects, exports and building sites shift long-run levels. */
export function investMod(s, k) {
  const { works, deals } = s.invest;
  let v = sum(works.filter(w => w.done).map(w => projectOf(w.project).mods[k] ?? 0)) + sum(deals.map(d => exportOf(d.item).mods[k] ?? 0));
  if (k === 'unemployment') v -= sum(works.map(w => (w.done ? 0.1 : 0.4) * (w.hiring ? 2 : 1)));
  return v;
}

// ---------- Tenders and offers ----------

export function cannotTender(s, id) {
  const p = projectOf(id), v = s.invest;
  if (!p) return 'مشروع غير معروف';
  if (s.over) return 'انتهت اللعبة';
  if (v.works.some(w => w.project === id)) return 'تم التعاقد عليه';
  if (v.tenders.some(t => t.project === id) || v.bids.some(b => b.project === id)) return 'المناقصة مفتوحة';
  if (p.resource && p.resource !== s.country.resource) return 'يحتاج موردًا ليس في بلدك';
  if (p.tech && !s.techs.includes(p.tech)) return 'يحتاج بحثًا سابقًا';
  if (v.tenders.length + new Set(v.bids.map(b => b.project)).size >= 3) return 'ثلاث مناقصات مفتوحة، وهذا الحد';
  return s.influence < 1 ? 'يحتاج 1 نفوذ' : null;
}

export function tender(prev, id) {
  const why = cannotTender(prev, id);
  need(!why, why);
  const s = copy(prev);
  s.influence -= 1;
  s.invest.tenders.push({ project: id, month: s.month });
  report(s, `طرح مناقصة: ${projectOf(id).name}`);
  return s;
}

/** A skilled economy minister gets better prices; corruption makes everything dearer. */
function makeBid(s, p, c) {
  const market = (1.1 - s.ministers.economy.skill / 600) * (1 + s.metrics.corruption / 350);
  const price = tenth(p.cost * c.price * market * between(s, 0.95, 1.12));
  return {
    id: nextId(s), project: p.id, company: c.id, month: s.month, price, first: price,
    floor: tenth(price * (0.72 + c.greed / 600 + between(s, 0, 0.05))),
    months: Math.max(2, Math.round(p.months * (1.35 - c.quality / 250) * between(s, 0.9, 1.1))), fastest: Math.max(2, Math.round(p.months * 0.75)),
    hiring: !!c.local, extra: 0, patience: c.greed > 60 ? 2 : 3, answer: '',
  };
}

export function vet(prev, company) {
  playable(prev);
  need(companyOf(company) && !prev.invest.vetted[company], 'لا حاجة إلى فحص جديد');
  need(prev.influence >= 1, 'يحتاج 1 نفوذ');
  const s = copy(prev); s.influence -= 1; s.invest.vetted[company] = true; return s;
}

const number = v => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/**
 * One round of talks. `ask` may hold price (billions), months, share (percent points) and hiring.
 * The company moves part of the way, never past its secret floor. An insulting price costs double patience
 * and may end the talks.
 */
export function negotiate(prev, id, ask) {
  playable(prev);
  const old = bidOf(prev, id);
  need(old, 'هذا العرض لم يعد قائمًا');
  need(old.patience > 0, 'هذا آخر عرض لديهم');
  const price = number(ask?.price), months = number(ask?.months), share = number(ask?.share);
  const wants = { price: price !== null && price < old.price, months: months !== null && months < old.months, share: share !== null && share > 0, hiring: ask?.hiring === true && !old.hiring };
  const count = Object.values(wants).filter(Boolean).length;
  need(count, 'اطلب سعرًا أقل أو مدة أقصر أو حصة أكبر أو توظيفًا محليًا');
  const s = copy(prev), b = bidOf(s, id), c = companyOf(b.company), notes = [];
  const insult = wants.price && price < b.floor * 0.7;
  b.patience -= insult ? 2 : 1;
  if (b.patience < 0) {
    dropBid(s, b.id);
    report(s, `${c.name} تنسحب من مفاوضات ${projectOf(b.project).name}`);
    return s;
  }
  const give = between(s, 0.45, 0.85) * (1.15 - c.greed / 200) / Math.sqrt(count);
  if (wants.price) {
    const next = tenth(Math.max(b.floor, b.price - (b.price - Math.max(price, b.floor)) * (insult ? 0.15 : give)));
    notes.push(next < b.price ? `السعر من ${b.price} إلى ${next} مليار` : 'لا مجال لخفض السعر أكثر');
    b.price = next;
  }
  if (wants.months) {
    const next = Math.max(b.fastest, Math.min(b.months - (b.months > b.fastest ? 1 : 0), Math.round(b.months - (b.months - Math.max(months, b.fastest)) * give)));
    notes.push(next < b.months ? `المدة من ${b.months} إلى ${span(next)}` : 'لا يمكن التسليم أسرع');
    b.months = next;
  }
  if (wants.share) {
    const next = Math.min(MAX_EXTRA, b.extra + Math.min(share / 100, 0.1) * give);
    notes.push(next > b.extra ? `حصة الدولة +${Math.round(next * 100)}% في الشراكة أو الامتياز` : 'لا حصة إضافية');
    b.extra = next;
  }
  if (wants.hiring) { b.hiring = true; notes.push('توظيف محلي في المشروع'); }
  b.answer = notes.join('، ');
  return s;
}

function dropBid(s, id) {
  s.invest.bids = s.invest.bids.filter(b => b.id !== id);
  delete s.chats[`bid:${id}`];
}

export function dismiss(prev, project) {
  playable(prev);
  const s = copy(prev);
  for (const b of s.invest.bids.filter(b => b.project === project)) dropBid(s, b.id);
  return s;
}

// ---------- Contracts ----------

export function cannotSign(s, id) {
  if (s.over) return 'انتهت اللعبة';
  if (!bidOf(s, id)) return 'هذا العرض لم يعد قائمًا';
  return active(s).length >= MAX_WORKS ? 'ثلاثة مشاريع قيد الإنشاء، وهذا الحد' : null;
}

export function sign(prev, id, model) {
  const why = cannotSign(prev, id);
  need(!why, why);
  need(Object.hasOwn(MODELS, model), 'نوع عقد غير معروف');
  const s = copy(prev), b = bidOf(s, id), c = companyOf(b.company), p = projectOf(b.project);
  s.invest.works.push({
    id: b.id, project: p.id, company: c.id, model, price: b.price, due: b.price * MODELS[model].pay, paid: 0,
    plan: b.months, months: b.months, progress: 0, share: shareOf(model, b.extra), hiring: b.hiring, quality: c.quality, clean: c.clean, done: false, sold: false, month: s.month,
  });
  for (const x of s.invest.bids.filter(x => x.project === p.id)) dropBid(s, x.id);
  applyFx(s, { business: 2, ...(c.clean < 50 ? { corruption: 2 } : {}) });
  report(s, `توقيع عقد ${p.name} مع ${c.name} بقيمة ${b.price} مليار`);
  return s;
}

const penaltyOf = w => tenth(3 + w.price * 0.1);
export const cancelCost = penaltyOf;

export function cancel(prev, id) {
  playable(prev);
  const s = copy(prev), w = s.invest.works.find(x => x.id === Number(id) && !x.done);
  need(w, 'لا مشروع قيد الإنشاء بهذا الرقم');
  s.invest.works = s.invest.works.filter(x => x !== w);
  s.treasury -= penaltyOf(w);
  applyFx(s, { business: -5, trust: -2 });
  report(s, `إلغاء عقد ${projectOf(w.project).name} ودفع التعويض`);
  return s;
}

/** Cash raised by selling 49% of a finished project on the exchange. */
export const floatValue = (s, w) => tenth(workIncome(s, w) * SOLD_PART * 20 * (0.7 + s.groups.business / 170));

export function float(prev, id) {
  playable(prev);
  const w0 = prev.invest.works.find(x => x.id === Number(id));
  need(w0?.done && !w0.sold, 'لا حصة متاحة للبيع');
  const s = copy(prev), w = s.invest.works.find(x => x.id === w0.id), cash = floatValue(prev, w0);
  w.sold = true;
  s.treasury += cash;
  applyFx(s, { business: 4, workers: -2, 'bloc:market': 4 });
  report(s, `طرح 49% من ${projectOf(w.project).name} في البورصة مقابل ${cash} مليار`);
  return s;
}

/** Pushes back the first project under construction. */
export function delayWork(s, months) { const w = active(s)[0]; if (w) w.months += months; }

// ---------- Exports ----------

export function cannotAccept(s, id) {
  if (s.over) return 'انتهت اللعبة';
  if (!s.invest.offers.some(o => o.id === Number(id))) return 'العرض لم يعد قائمًا';
  return s.invest.deals.length >= MAX_DEALS ? 'ثلاثة عقود تصدير، وهذا الحد' : null;
}

export function accept(prev, id) {
  const why = cannotAccept(prev, id);
  need(!why, why);
  const s = copy(prev), o = s.invest.offers.find(x => x.id === Number(id));
  s.invest.offers = s.invest.offers.filter(x => x !== o);
  s.invest.deals.push({ id: o.id, item: o.item, buyer: o.buyer, monthly: o.monthly, until: s.month + o.months });
  report(s, `عقد تصدير ${exportOf(o.item).name} إلى ${o.buyer}`);
  return s;
}

/** One attempt to raise an export price: it works, fails, or the buyer walks away. */
export function haggle(prev, id) {
  playable(prev);
  const s = copy(prev), o = s.invest.offers.find(x => x.id === Number(id));
  need(o && !o.haggled, 'السعر نهائي');
  const luck = rnd(s);
  if (luck > 0.82) {
    s.invest.offers = s.invest.offers.filter(x => x !== o);
    report(s, `${o.buyer}: انسحاب من عقد ${exportOf(o.item).name} بعد طلب رفع السعر`);
    return s;
  }
  o.haggled = true;
  if (luck < 0.6) o.monthly = tenth(o.monthly * 1.2);
  return s;
}

// ---------- Every month ----------

export function stepInvest(s) {
  const v = s.invest;
  for (const w of v.works) {
    if (w.done) continue;
    w.paid += installment(w);
    if (rnd(s) < (100 - w.quality) / 280) { report(s, `تأخر العمل في ${projectOf(w.project).name}`); continue; }
    if (rnd(s) < (60 - w.clean) / 600) {
      const extra = tenth(w.price * 0.08);
      w.due += extra * MODELS[w.model].pay; w.price = tenth(w.price + extra);
      applyFx(s, { corruption: 1.5 });
      report(s, `${companyOf(w.company).name} ترفع فاتورة ${projectOf(w.project).name} بـ${extra} مليار`);
    }
    w.progress += 1;
    if (w.progress >= w.months) {
      s.treasury -= Math.max(0, w.due - w.paid); // an early finish settles what is left of the bill
      w.paid = Math.max(w.paid, w.due);
      w.done = true;
      applyFx(s, { influence: 1, business: 2, workers: w.hiring ? 3 : 1 });
      report(s, `افتتاح ${projectOf(w.project).name}، والدخل يبدأ من الشهر القادم`);
    }
  }
  for (const b of v.bids.filter(b => s.month - b.month >= BID_MONTHS)) dropBid(s, b.id);
  for (const t of v.tenders) {
    const p = projectOf(t.project), rivals = COMPANIES.filter(c => c.fields.includes(p.field));
    const others = COMPANIES.filter(c => !rivals.includes(c));
    for (let i = 0; i < 3; i++) {
      const c = pick(s, rivals.length ? rivals : others);
      (rivals.length ? rivals : others).splice((rivals.length ? rivals : others).indexOf(c), 1);
      v.bids.push(makeBid(s, p, c));
    }
    report(s, `وصلت عروض الأسعار: ${p.name}`);
  }
  v.tenders = [];
  v.deals = v.deals.filter(d => d.until > s.month);
  v.offers = v.offers.filter(o => o.until > s.month);
  if (v.offers.length < 3 && rnd(s) < 0.35) {
    const free = EXPORTS.filter(x => allowed(s, x) && ![...v.offers, ...v.deals].some(o => o.item === x.id));
    if (free.length) {
      const x = pick(s, free);
      v.offers.push({ id: nextId(s), item: x.id, buyer: pick(s, BUYERS), monthly: tenth(x.max * between(s, 0.55, 0.82)), months: Math.round(between(s, 8, 18)), until: s.month + 3, haggled: false });
      report(s, `عرض شراء من الخارج: ${x.name}`);
    }
  }
}

export function validInvest(s) {
  const v = s.invest, nums = (o, keys) => keys.every(k => Number.isFinite(o[k]));
  return !!v && !!v.vetted && Number.isFinite(v.serial) && [v.tenders, v.bids, v.works, v.deals, v.offers].every(Array.isArray)
    && v.tenders.every(t => projectOf(t.project))
    && v.bids.every(b => projectOf(b.project) && companyOf(b.company) && nums(b, ['id', 'month', 'price', 'first', 'floor', 'months', 'fastest', 'extra', 'patience']) && typeof b.answer === 'string')
    && v.works.every(w => projectOf(w.project) && companyOf(w.company) && Object.hasOwn(MODELS, w.model) && nums(w, ['id', 'price', 'due', 'paid', 'plan', 'months', 'progress', 'share', 'quality', 'clean']))
    && v.deals.every(d => exportOf(d.item) && typeof d.buyer === 'string' && nums(d, ['id', 'monthly', 'until']))
    && v.offers.every(o => exportOf(o.item) && typeof o.buyer === 'string' && nums(o, ['id', 'monthly', 'months', 'until']));
}
