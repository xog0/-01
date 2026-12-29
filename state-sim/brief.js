// The morning brief: the few things that need the ruler this month, what got done, and what is getting close to danger.
import { POSTS, BLOCS, PROJECTS as WORKS } from './data.js';
import * as G from './engine.js';
import * as D from './drama.js';
import * as N from './regions.js';
import * as X from './mega.js';
import { nationOf } from './world.js';
import { premierOf } from './government.js';
import { recruiterOf, vacancies } from './staff.js';

/** Pages an item may point to; `page:part` opens a part of one. */
export const PLACES = ['office', 'court', 'ministries', 'staff', 'reports', 'talk', 'invest', 'politics', 'regions', 'people', 'army', 'research'];
const months = n => (n <= 1 ? 'هذا الشهر' : n === 2 ? 'خلال شهرين' : `خلال ${n} أشهر`);

// Each source gives an item or nothing. `level` orders them: 90 and above can end a rule.
const URGENT = [
  s => s.war && { id: 'war', level: s.war.front < -40 ? 99 : 82, title: `الحرب مع ${nationOf(s.war.nation).name}`, text: s.war.front < -40 ? 'العدو يقترب من العاصمة. سلاح أو هدنة الآن.' : `الجبهة عند ${Math.round(s.war.front)} من 100.`, to: 'army:army' },
  s => s.plot?.known && { id: 'plot', level: 88 + s.plot.progress / 12, title: `${s.ministers[s.plot.leader].name} يجمع الأصوات ضدك`, text: `وصل إلى ${Math.round(s.plot.progress)}%. عند 100 يُطرح حجب الثقة.`, to: 'politics:parl' },
  s => s.crisis && { id: 'crisis', level: 70 + s.crisis.severity / 4, title: D.crisisOf(s.crisis.id).name, text: s.crisis.answered ? 'اتخذت إجراء هذا الشهر.' : `الشدة ${Math.round(s.crisis.severity)}%. عند 100 تقع الكارثة.`, to: 'office:crisis' },
  s => s.lowMonths > 0 && { id: 'street', level: 97, title: 'الشارع على وشك الانفجار', text: 'التأييد أقل من 22%. ثلاثة أشهر هكذا تعني الثورة.', to: 'people' },
  s => s.event && { id: 'file', level: 78, title: 'ملف عاجل على مكتبك', text: 'لن ينتقل الشهر قبل أن تحسمه.', to: 'office:file' },
  s => s.treasury < 12 && { id: 'empty', level: 76, title: 'الخزينة شبه فارغة', text: `بقي ${Math.round(Math.max(0, s.treasury))} مليار. بعدها تقترض الدولة وحدها.`, to: 'ministries' },
  s => { const p = premierOf(s); return p && p.loyal < 42 && s.gov.fame > G.approval(s) + 4 && { id: 'premier', level: 80, title: 'رئيس وزرائك أشهر منك', text: `ولاؤه ${Math.round(p.loyal)}. كرّمه أو قلّص صلاحياته.`, to: 'politics:gov' }; },
  s => { const b = s.gov.coalition.find(x => (s.gov.warned[x] ?? 0) > 0); return b && { id: 'ally', level: 68, title: `${BLOCS[b].name} يفكرون في الانسحاب`, text: 'حصتهم في الائتلاف أقل مما وعدتهم.', to: 'politics:gov' }; },
  s => { const p = s.promises.find(x => x.due - s.month <= 2); return p && { id: 'promise', level: 66, title: `وعدك لكتلة ${BLOCS[p.bloc].name} ينتهي`, text: `الموعد ${months(p.due - s.month)}. كسره يهدم دعمهم.`, to: 'politics:parl' }; },
  s => { const [id, w] = Object.entries(s.mega.works).find(([, w]) => w.trouble) ?? []; return id && { id: 'site', level: 64, title: `${X.megaOf(id).name}: العمل متوقف`, text: X.troubleOf(w).title, to: 'invest:great' }; },
  s => { const [id] = Object.entries(s.mega.works).find(([, w]) => w.ready && w.opened === null) ?? []; return id && { id: 'opening', level: 62, title: `${X.megaOf(id).name} جاهز للافتتاح`, text: 'لن يبدأ نفعه قبل أن تقص الشريط.', to: 'invest:great' }; },
  s => { const r = N.REGIONS.find(x => s.regions[x.id].demand && !s.regions[x.id].lost); return r && { id: 'demand', level: 48 + (s.regions[r.id].mood < 40 ? 14 : 0), title: `إقليم ${r.name} يطلب منك`, text: N.demandText(s.regions[r.id].demand).title, to: `regions:${r.id}` }; },
  s => s.life.scene && { id: 'home', level: 60, title: 'أمر في القصر ينتظرك', text: 'موقف من حياتك الخاصة.', to: 'office:home' },
  s => s.intel.spies.length && { id: 'spies', level: 46, title: 'جاسوس في قبضتك', text: 'بادله، أو حاكمه، أو جنّده.', to: 'army:intel' },
  s => { const c = s.forge.contracts.find(x => x.due - s.month <= 2); return c && { id: 'arms', level: 52, title: 'عقد سلاح يقترب موعده', text: `التسليم إلى ${nationOf(c.nation).name} ${months(c.due - s.month)}.`, to: 'army:forge' }; },
  s => s.forge.offers.length && { id: 'offer', level: 30, title: 'طلبية سلاح من الخارج', text: `${nationOf(s.forge.offers[0].nation).name} تعرض ${s.forge.offers[0].price} مليار.`, to: 'army:forge' },
  s => { const n = s.reports.filter(r => r.status === 'open' && r.urgent).length; return n && { id: 'reports', level: 44, title: 'تقارير عاجلة', text: `عددها ${n}، ومع كل تقرير توصية جاهزة.`, to: 'reports' }; },
  s => { const n = G.waiting(s).length; return n > 2 && { id: 'letters', level: 34, title: 'رسائل مواطنين بلا رد', text: `عددها ${n}. الصمت يصلهم جوابًا.`, to: 'people' }; },
  s => !premierOf(s) && { id: 'nopm', level: 28, title: 'منصب رئيس الوزراء شاغر', text: 'رئيس الوزراء يتابع الوزراء عنك.', to: 'politics:gov' },
  s => !s.research && G.nextTech(s) && { id: 'lab', level: 27, title: 'المختبرات بلا بحث', text: 'العلماء ينتظرون قرارك.', to: 'research' },
  s => recruiterOf(s) && !s.hiring.auto && vacancies(s).length > 2 && { id: 'posts', level: 22, title: 'مناصب شاغرة في فريقك', text: `عددها ${vacancies(s).length}.`, to: 'staff' },
];

/** Dangers with a number: how close each one is, in percent. */
function watched(s) {
  const debt = (s.debt / G.debtLimit(s)) * 100, coup = G.coupRisk(s), left = s.mode === 'election' ? G.TERM - ((s.month - s.since) % G.TERM) : 99;
  return [
    debt > 60 && { id: 'debt', title: 'الدين يقترب من حد الإفلاس', text: 'سدد جزءًا منه، أو ارفع الدخل.', value: debt, to: 'ministries' },
    coup > 32 && { id: 'coup', title: 'همس في الثكنات', text: 'ارفع معنويات العسكريين وولاء وزير الدفاع.', value: coup, to: 'army:army' },
    left <= 4 && { id: 'vote', title: `الانتخابات ${months(left)}`, text: `لو كانت اليوم لحصلت على ${Math.round(D.voteFor(s))}%.`, value: 100 - D.voteFor(s), to: 'politics:rival' },
    s.life.health < 45 && { id: 'health', title: 'صحتك تتراجع', text: 'اختر راحة أو فحصًا من صفحة القصر.', value: 100 - s.life.health, to: 'court:life' },
    s.metrics.threat > 60 && s.metrics.army < 45 && { id: 'border', title: 'الحدود مكشوفة', text: 'التهديد عالٍ والجيش ضعيف.', value: s.metrics.threat, to: 'army:army' },
    ...N.REGIONS.filter(r => !s.regions[r.id].lost && s.regions[r.id].unrest > 25).map(r => ({ id: `region-${r.id}`, title: `اضطراب في إقليم ${r.name}`, text: 'عند 100 يطالب بالانفصال.', value: s.regions[r.id].unrest, to: `regions:${r.id}` })),
  ].filter(Boolean).map(x => ({ ...x, value: Math.min(100, Math.max(0, x.value)) })).sort((a, b) => b.value - a.value).slice(0, 4);
}

export function briefing(s) {
  const all = URGENT.map(f => f(s)).filter(Boolean).sort((a, b) => b.level - a.level);
  const done = [...s.agenda.log.filter(l => l.won && l.month === s.month).map(l => `${POSTS[l.post].short}: ${l.text}`), ...s.invest.works.filter(w => w.done && w.done === s.month).map(w => WORKS.find(p => p.id === w.project)?.name).filter(Boolean)];
  return { urgent: all.slice(0, 3), more: Math.max(0, all.length - 3), done, watch: watched(s) };
}

/** First steps for someone new; each one ticks itself when it is done. */
export const guide = s => [
  { id: 'file', title: 'احسم أول ملف على مكتبك', text: 'اقرأ الأثر المكتوب تحت كل خيار.', to: 'office:file', done: !s.event || s.month > 0 },
  { id: 'team', title: 'عيّن رئيس ديوان التعيينات واملأ فريقك', text: 'ضغطتان، ثم يعمل وحده.', to: 'staff', done: s.staff.filter(p => p.office !== 'premier').length >= 4 },
  { id: 'premier', title: 'اختر رئيسًا للوزراء', text: 'انظر إلى الأصوات المتوقعة قبل العرض.', to: 'politics:gov', done: !!premierOf(s) },
  { id: 'budget', title: 'ارفع ميزانية المالية والاقتصاد', text: 'المال يأتي منهما أولًا.', to: 'ministries', done: s.budget.finance > 5 || s.budget.economy > 5 },
  { id: 'research', title: 'ابدأ أول بحث', text: 'الطاقة ترفع حد الدين، والصحة ترضي الناس.', to: 'research', done: !!s.research || s.techs.length > 0 },
  { id: 'firm', title: 'أسس شركة وطنية', text: 'ربح كل شهر، وتكبر حتى الحجم 10.', to: 'invest:revenue', done: Object.keys(s.revenue.firms).length > 0 },
  { id: 'next', title: 'انتقل إلى الشهر التالي', text: 'الزر الأحمر أسفل الشاشة.', to: 'office', done: s.month > s.since },
];
