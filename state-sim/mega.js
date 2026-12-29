// Projects of the century: years of work, trouble on the way, an opening day, and something that stays on the skyline.
import { clamp, copy, need, rnd, sum, applyFx, report, chronicle } from './core.js';

// `cost` in billions over `months` at a steady pace. `mods` and `income` begin with the opening, scaled by quality.
export const PROJECTS = {
  tower: { name: 'أعلى برج في العالم', region: 'capital', cost: 6000, months: 12, phases: ['الأساسات', 'الهيكل', 'القمة'], mods: { business: 4, trust: 2 }, income: 14, note: 'لا يحتاجه أحد، وسيلتقط الجميع صورة معه' },
  library: { name: 'مدينة العلم', region: 'mountains', cost: 8000, months: 15, phases: ['المعاهد', 'المختبرات', 'سكن الباحثين'], mods: { education: 9, health: 4, youth: 4 }, income: 12, note: 'جامعات ومختبرات في الجبال البعيدة' },
  sun: { name: 'حزام الشمس', region: 'south', cost: 9000, months: 12, phases: ['مد الألواح', 'خطوط النقل'], mods: { services: 6, health: 3, inflation: -0.8 }, income: 38, note: 'ألواح شمسية بعرض الصحراء تضيء البلاد كلها' },
  river: { name: 'النهر الصناعي', region: 'plains', cost: 15000, months: 18, phases: ['الحفر', 'محطات الضخ', 'أول المزارع'], mods: { inflation: -1.5, services: 5, workers: 5, health: 3 }, income: 32, note: 'ماء عبر الصحراء إلى أرض لم تُزرع قط' },
  space: { name: 'برنامج الفضاء', region: 'east', cost: 18000, months: 20, phases: ['مركز التدريب', 'منصة الإطلاق', 'أول رحلة مأهولة'], mods: { education: 7, trust: 6, youth: 8, army: 4 }, income: 20, note: 'رائد من بلدك ينظر إليها من فوق' },
  island: { name: 'الجزيرة والمرفأ العالمي', region: 'coast', cost: 20000, months: 24, phases: ['ردم البحر', 'الأرصفة', 'الأبراج', 'أول سفينة'], mods: { business: 8, economy: 6, unemployment: -1 }, income: 70, note: 'أرض جديدة من البحر، ومعها تجارة نصف العالم' },
  capital: { name: 'العاصمة الجديدة', region: 'plains', cost: 24000, months: 24, phases: ['الأرض والتخطيط', 'الطرق والشبكات', 'القصور والوزارات', 'انتقال السكان'], mods: { economy: 5, services: 6, unemployment: -2, youth: 4 }, income: 45, note: 'مدينة كاملة من الصفر. إما أن تُخلَّد بها أو تُدفن تحتها' },
};
export const PACES = {
  careful: { name: 'على مهل', note: 'أبطأ، وأجود', speed: 0.7, cost: 0.95, risk: 0.5, quality: 0.5 },
  steady: { name: 'خطة الجدول', note: 'كما رسمها المهندسون', speed: 1, cost: 1, risk: 1, quality: 0 },
  rush: { name: 'قبل العيد', note: 'أسرع وأغلى، والأخطاء أكثر', speed: 1.5, cost: 1.2, risk: 1.8, quality: -1 },
};
// Trouble on site. `cost` is a share of the project's price, `delay` in months, `q` changes quality.
export const TROUBLES = [
  { id: 'ruins', title: 'مدينة قديمة تحت الموقع', text: 'توقفت الحفارة على جدار عمره ثلاثة آلاف سنة، وعليه رسم لطفل يلوّح بيده.', choices: [{ label: 'تغيير المسار وحماية الموقع', delay: 2, q: 3, fx: { trust: 5, retirees: 3 } }, { label: 'متحف داخل المشروع', cost: 0.02, q: 5, fx: { retirees: 4 } }, { label: 'الحفر ليلًا، ولم يرَ أحد شيئًا', q: 0, fx: { trust: -7, youth: -4 } }] },
  { id: 'trapped', title: 'أربعة عشر عاملًا تحت الأرض', text: 'انهار النفق عند الفجر. يسمعون طرقًا على الأنبوب: ثلاث طرقات، ثم صمت، ثم ثلاث.', choices: [{ label: 'إيقاف كل شيء حتى يخرجوا جميعًا', delay: 2, q: 2, fx: { workers: 8, trust: 5 } }, { label: 'الإنقاذ مع استمرار العمل بعيدًا عنهم', delay: 1, q: 0, fx: { workers: -3 } }, { label: 'إبعاد الكاميرات أولًا', q: -4, fx: { trust: -9, workers: -7 } }] },
  { id: 'cement', title: 'فواتير إسمنت، ولا إسمنت', text: 'المقاول ابن عم أحدهم. والمستودع فيه أكياس مملوءة رملًا، مرتبة بعناية.', choices: [{ label: 'محاكمة المقاول وإعادة الصب', delay: 2, q: 9, fx: { corruption: -4, trust: 3 } }, { label: 'خصم من الفاتورة ونكمل', cost: -0.01, q: -7, fx: { corruption: 2 } }, { label: 'الصمت، فالافتتاح قريب', q: -13, fx: { corruption: 4 } }] },
  { id: 'cranes', title: 'العمال يجلسون فوق الرافعات', text: 'لا يهتفون. يجلسون فقط، وأقدامهم تتدلى فوق المدينة، ويشربون الشاي.', choices: [{ label: 'رفع الأجور كما طلبوا', cost: 0.02, q: 3, fx: { workers: 7 } }, { label: 'التفاوض أسبوعًا بعد أسبوع', delay: 2, q: 0, fx: { workers: 2 } }, { label: 'استبدالهم بعمال أرخص', q: -8, fx: { workers: -9, youth: -3 } }] },
  { id: 'engineer', title: 'رسالة من مهندسة لم تنم', text: '«راجعت الحساب إحدى عشرة مرة. الأساس لا يحتمل. أرجو أن أكون مخطئة، لكنني لست مخطئة.»', choices: [{ label: 'إيقاف العمل وإعادة الفحص', delay: 2, cost: 0.02, q: 15, fx: { trust: 2 } }, { label: 'تقرير ثانٍ من خبير متفائل', cost: 0.005, q: -9, fx: {} }, { label: 'نقلها إلى الأرشيف', q: -14, fx: { trust: -3, corruption: 2 } }] },
  { id: 'village', title: 'قرية ترفض الرحيل', text: 'سبعة وثلاثون بيتًا ومقبرة. كبيرهم يقول: «انقلوا البرج. نحن هنا قبله.»', choices: [{ label: 'مسار جديد حول القرية', delay: 1, cost: 0.01, q: 0, fx: { trust: 5, retirees: 5 } }, { label: 'بيوت أفضل وتعويض مضاعف', cost: 0.02, q: 0, fx: { retirees: 1, workers: 2 } }, { label: 'الجرافات قبل الفجر', q: 0, fx: { trust: -9, youth: -6, retirees: -6 } }] },
  { id: 'storm', title: 'العاصفة أخذت الشهر كله', text: 'ما بُني في الربيع صار ينقصه جدار. والبحر أعاد إلينا بعض رافعاتنا.', choices: [{ label: 'إعادة البناء أقوى مما كان', cost: 0.03, q: 8, fx: {} }, { label: 'ترميم سريع والمتابعة', delay: 1, q: -4, fx: {} }, { label: 'تحميل الشركة كل الخسائر', delay: 2, q: 0, fx: { business: -5 } }] },
  { id: 'bigger', title: 'جارتنا أعلنت مشروعًا أكبر بمتر واحد', text: 'متر واحد. قاسوه بعناية، ثم اتصل حاكمهم ليهنئك على «مشروعك اللطيف».', choices: [{ label: 'تكبير المشروع فورًا', cost: 0.06, delay: 1, q: 6, fx: { business: 3, youth: 3 } }, { label: 'الحجم ليس كل شيء', q: 0, fx: { trust: 3, military: -2 } }, { label: 'حملة: الأجمل لا الأكبر', cost: 0.004, q: 0, fx: { business: 1, trust: -1 } }] },
];
// How the opening is dedicated.
export const NAMES = [{ label: 'باسم الشعب', fx: { trust: 6, youth: 4, retirees: 4 } }, { label: 'باسمك أنت', fx: { influence: 2, trust: -4, youth: -3 } }, { label: 'باسم من بنوه', fx: { workers: 10, trust: 3, business: -2 } }];
const MAX = 2, RISK = 0.09, STAGE = p => p.months / p.phases.length;

export const freshMega = () => ({ works: {} });
const works = s => s.mega?.works ?? {};
const active = s => Object.entries(works(s)).filter(([, w]) => w.opened === null);
export const megaOf = id => PROJECTS[id];
export const progress = (id, w) => clamp((w.done / PROJECTS[id].months) * 100);
export const phaseOf = (id, w) => Math.min(PROJECTS[id].phases.length - 1, Math.floor(w.done / STAGE(PROJECTS[id])));
export const monthly = (id, w) => (PROJECTS[id].cost / PROJECTS[id].months) * PACES[w.pace].speed * PACES[w.pace].cost;
const worth = w => clamp(w.quality / 70, 0.4, 1.35);
const opened = s => Object.entries(works(s)).filter(([, w]) => w.opened !== null);
export const megaMod = (s, k) => sum(opened(s).map(([id, w]) => { const v = PROJECTS[id].mods[k] ?? 0; return v * worth(w); }));
export const megaIncome = s => sum(opened(s).map(([id, w]) => PROJECTS[id].income * worth(w)));
export const megaSpend = s => sum(active(s).filter(([, w]) => !w.ready && !w.paused && !w.trouble).map(([id, w]) => monthly(id, w)));

export function cannotLaunch(s, id) {
  if (s.over) return 'انتهت اللعبة';
  if (!Object.hasOwn(PROJECTS, id)) return 'مشروع غير معروف';
  if (works(s)[id]) return 'بدأ هذا المشروع';
  if (active(s).length >= MAX) return 'مشروعان في وقت واحد كحد أقصى';
  const first = (PROJECTS[id].cost / PROJECTS[id].months) * 3;
  return s.treasury < first ? `يحتاج ${Math.round(first)} مليار للأشهر الثلاثة الأولى` : null;
}
const edit = (prev, id, ok, why, run) => { need(!prev.over, 'انتهت اللعبة'); const w = works(prev)[id]; need(w && ok(w), why); const s = copy(prev); run(s, s.mega.works[id], PROJECTS[id]); return s; };
export function launch(prev, id) {
  const why = cannotLaunch(prev, id); need(!why, why);
  const s = copy(prev), p = PROJECTS[id];
  s.mega.works[id] = { region: p.region, done: 0, paid: 0, pace: 'steady', quality: 72, trouble: null, met: [], delay: 0, paused: false, broke: false, ready: false, opened: null, dedicated: null, since: s.month };
  report(s, `وضع حجر الأساس: ${p.name}`); chronicle(s, `بدأت مشروع القرن: ${p.name}`); return s;
}
export const setPace = (prev, id, pace) => edit(prev, id, w => w.opened === null && Object.hasOwn(PACES, pace), 'وتيرة غير معروفة', (s, w) => { w.pace = pace; });
export const pause = (prev, id) => edit(prev, id, w => w.opened === null && !w.ready, 'لا يمكن إيقافه الآن', (s, w) => { w.paused = !w.paused; });
export const drop = (prev, id) => edit(prev, id, w => w.opened === null, 'المشروع مفتوح للناس', (s, w, p) => { delete s.mega.works[id]; applyFx(s, { trust: -4, business: -3 }); report(s, `إلغاء مشروع ${p.name} بعد إنفاق ${Math.round(w.paid)} مليار`); });
export const troubleOf = w => TROUBLES.find(t => t.id === w.trouble) ?? null;
export function cannotAnswer(s, id, i) { const w = works(s)[id], t = w && troubleOf(w), c = t?.choices[i]; return s.over ? 'انتهت اللعبة' : !c ? 'لا مشكلة قائمة' : (c.cost ?? 0) * PROJECTS[id].cost > s.treasury ? `يحتاج ${Math.round(c.cost * PROJECTS[id].cost)} مليار` : null; }
export function answer(prev, id, i) {
  const why = cannotAnswer(prev, id, i); need(!why, why);
  return edit(prev, id, w => !!w.trouble, 'لا مشكلة قائمة', (s, w, p) => {
    const t = troubleOf(w), c = t.choices[i], cost = Math.round((c.cost ?? 0) * p.cost);
    s.treasury -= cost; w.paid += cost; w.delay += c.delay ?? 0; w.quality = clamp(w.quality + (c.q ?? 0)); w.trouble = null; applyFx(s, c.fx ?? {}); report(s, `${p.name}: ${c.label}`);
  });
}
export const open = (prev, id, i) => edit(prev, id, w => w.ready && w.opened === null && !!NAMES[i], 'لم يكتمل بعد', (s, w, p) => {
  w.opened = s.month; w.dedicated = i; applyFx(s, NAMES[i].fx); if (s.regions?.[w.region] && !s.regions[w.region].lost) s.regions[w.region].mood = clamp(s.regions[w.region].mood + 15);
  report(s, `افتتاح ${p.name} ${NAMES[i].label}`); chronicle(s, `افتتحت ${p.name} ${NAMES[i].label}`);
});

export function stepMega(s) {
  for (const [id, w] of Object.entries(works(s))) {
    const p = PROJECTS[id], pace = PACES[w.pace];
    if (w.opened !== null) { if (w.quality < 40 && rnd(s) < 0.02) { const fix = Math.round(p.cost * 0.03); s.treasury -= Math.min(fix, Math.max(0, s.treasury)); w.quality += 12; applyFx(s, { trust: -6 }); report(s, `شقوق في ${p.name} تكشف ما أُخفي أيام البناء`); } continue; }
    if (w.ready || w.paused || w.trouble) continue;
    if (w.delay > 0) { w.delay -= 1; continue; }
    const pay = Math.min(monthly(id, w), (p.cost / p.months) * (p.months - w.done) * pace.cost);
    w.broke = s.treasury < pay; if (w.broke) continue;
    const was = phaseOf(id, w); s.treasury -= pay; w.paid += pay; w.done = Math.min(p.months, w.done + pace.speed); w.quality = clamp(w.quality + pace.quality);
    if (w.done >= p.months - 1e-9) { w.ready = true; report(s, `اكتمل ${p.name}، وينتظر يوم الافتتاح`); continue; }
    if (phaseOf(id, w) > was) report(s, `${p.name}: بدأت مرحلة «${p.phases[phaseOf(id, w)]}»`);
    const left = TROUBLES.filter(t => !w.met.includes(t.id));
    if (left.length && rnd(s) < RISK * pace.risk * (24 / p.months) ** 0.5) { const t = left[Math.floor(rnd(s) * left.length)]; w.trouble = t.id; w.met.push(t.id); report(s, `${p.name}: ${t.title}`); }
  }
}

export function validMega(s) {
  return !!s.mega?.works && Object.entries(s.mega.works).every(([id, w]) => Object.hasOwn(PROJECTS, id) && ['done', 'paid', 'quality', 'delay', 'since'].every(k => Number.isFinite(w[k])) && Object.hasOwn(PACES, w.pace) && Array.isArray(w.met) && (w.trouble === null || !!troubleOf(w)) && (w.opened === null || Number.isFinite(w.opened)));
}
