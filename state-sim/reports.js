// Reports that officials and ministers send on their own, each with a recommendation the player can follow.
import { DOMAINS, METRICS, GROUPS, POSTS, MISSIONS } from './data.js';
import { copy, need, rnd } from './core.js';

const QUIET = 5, PER_MONTH = 2, KEEP = 40, KEEP_LOG = 10, KEEP_TALK = 20;
export const MAX_TEXT = 1500;
const n = v => Math.round(v);
const lowest = s => Object.keys(GROUPS).sort((a, b) => s.groups[a] - s.groups[b])[0];

// `level` above 0 raises the alert, and higher goes first. `f` carries figures only the engine can work out.
// `do` is one of: mission (sent to whoever reported), act, budget (a ministry), tab (just opens a page).
export const ALERTS = [
  { id: 'border', title: 'تصاعد التهديد على الحدود', domain: 'security', level: s => s.metrics.threat - 48, text: s => `سيدي، التهديد على الحدود بلغ ${n(s.metrics.threat)}. الحشود المقابلة تزيد كل أسبوع، وأوصي برفع الجاهزية.`, do: { mission: 'frontier' } },
  { id: 'weakarmy', title: 'ضعف جاهزية الجيش', domain: 'security', level: s => 36 - s.metrics.army, text: s => `قوة الجيش ${n(s.metrics.army)} فقط. أوصي بمناورات قبل أن يختبرنا أحد.`, do: { act: 'drill' } },
  { id: 'morale', title: 'معنويات العسكريين', domain: 'security', level: s => 44 - s.groups.military, text: s => `معنويات العسكريين منخفضة (${n(s.groups.military)}). الرواتب هي حديث الثكنات كل ليلة.`, do: { act: 'raise' } },
  { id: 'coup', title: 'خطر داخل القيادة العسكرية', domain: 'security', level: (s, f) => (f.coup - 40) * 1.5, text: (s, f) => `هذا التقرير لعينيك فقط: خطر الانقلاب بلغ ${n(f.coup)}. أوصي بتغييرات في القيادة الآن.`, do: { act: 'shuffle' } },
  { id: 'whispers', title: 'اجتماعات سرية', domain: 'security', level: s => (s.plot && !s.plot.known ? 5 + s.plot.progress / 3 : 0), text: () => 'رصدنا اجتماعات ليلية بين نواب ومسؤول في الحكومة. لا أملك اسمًا بعد، وأحتاج إذنك بالتحقيق.', do: { mission: 'intel' } },
  { id: 'streets', title: 'تدهور الأمن في الأحياء', domain: 'security', level: s => 42 - s.metrics.security, text: s => `الأمن الداخلي عند ${n(s.metrics.security)}، والعصابات تتوسع في الأحياء القديمة.`, do: { mission: 'cleanup' } },
  { id: 'talks', title: 'فرصة للتفاوض مع الجيران', domain: 'diplomacy', level: s => s.metrics.threat - 42, text: () => 'وصلتني إشارة من دولة الجوار: هم مستعدون للجلوس معنا. النافذة لن تبقى مفتوحة طويلًا.', do: { mission: 'peace' } },
  { id: 'creditors', title: 'قلق الدائنين', domain: 'diplomacy', level: (s, f) => (s.debt / f.limit - 0.35) * 60, text: s => `الدائنون قلقون من دين بلغ ${n(s.debt)} مليارًا. أستطيع أن أطلب منهم تخفيفه.`, do: { mission: 'debts' } },
  { id: 'prices', title: 'ارتفاع الأسعار', domain: 'economy', level: s => (s.metrics.inflation - 6) * 5, text: s => `التضخم ${s.metrics.inflation.toFixed(1)}%. الناس يشعرون به قبل أن تقرأه أنت في التقارير.`, do: { tab: 'ministries' } },
  { id: 'jobless', title: 'ارتفاع البطالة', domain: 'economy', level: s => (s.metrics.unemployment - 11.5) * 4, text: s => `البطالة ${s.metrics.unemployment.toFixed(1)}%. أقترح حملة توظيف في كل المدن.`, do: { mission: 'jobsdrive' } },
  { id: 'empty', title: 'الخزينة على وشك النفاد', domain: 'economy', level: s => (s.treasury < 25 ? 30 - s.treasury / 2 : 0), text: s => `في الخزينة ${n(s.treasury)} مليار فقط. نحتاج مصدر دخل جديدًا هذا الشهر.`, do: { tab: 'invest' } },
  { id: 'idle', title: 'أموال بلا استثمار', domain: 'economy', level: s => (s.treasury > 300 && s.revenue.fund.balance < 50 ? 6 : 0), text: s => `${n(s.treasury)} مليار نائمة في الخزينة. لو أودعنا بعضها في الصندوق السيادي لعملت من أجلنا.`, do: { tab: 'invest' } },
  { id: 'graft', title: 'مخالفات في فواتير الوزارات', domain: 'justice', level: s => s.metrics.corruption - 34, text: s => `مؤشر الفساد ${n(s.metrics.corruption)}. عندي ثلاث وزارات لا تتطابق فواتيرها، وأطلب إذنًا بالتفتيش.`, do: { mission: 'inspect' } },
  { id: 'doubt', title: 'تراجع ثقة الناس', domain: 'media', level: s => 42 - s.metrics.trust, text: s => `ثقة الناس بالإعلام ${n(s.metrics.trust)}. الشائعات تسبقنا، ومؤتمر صحفي صريح قد يغيّر ذلك.`, do: { act: 'press' } },
  { id: 'wards', title: 'ازدحام المستشفيات', domain: 'health', level: s => 44 - s.metrics.health, text: s => `الصحة عند ${n(s.metrics.health)}، والمرضى في الممرات. أوصي بحملة صحية عاجلة.`, do: { act: 'campaign' } },
  { id: 'schools', title: 'ضعف مستوى التعليم', domain: 'education', level: s => (s.budget.education < 10 ? 42 - s.metrics.education : 0), text: s => `مستوى التعليم ${n(s.metrics.education)}. بميزانية أكبر سنرى الفرق خلال سنة.`, do: { budget: 'education' } },
  { id: 'labs', title: 'مختبرات بلا مشروع', domain: 'education', level: s => (s.research ? 0 : 8), text: () => 'المختبرات جاهزة والعلماء بلا مشروع. اختر لنا بحثًا نبدأ به.', do: { tab: 'research' } },
  { id: 'anger', title: 'فئة غاضبة', domain: 'people', level: s => 46 - s.groups[lowest(s)], text: s => `نزلت إلى الناس. أكثرهم ضيقًا هم ${GROUPS[lowest(s)].name} (${n(s.groups[lowest(s)])}). أقترح جولة لسماعهم.`, do: { mission: 'listen' } },
  { id: 'letters', title: 'رسائل مواطنين بلا رد', domain: 'people', level: (s, f) => (f.letters > 2 ? f.letters * 2 : 0), text: (s, f) => `على مكتبك ${f.letters} رسائل من مواطنين ينتظرون ردك. الصمت يصلهم جوابًا.`, do: { tab: 'people' } },
  { id: 'majority', title: 'أغلبية مهددة في البرلمان', domain: 'politics', level: (s, f) => (56 - f.backing) * 1.5, text: (s, f) => `معك ${f.backing} مقعدًا فقط. لو طُرح حجب الثقة غدًا فلا أضمن النتيجة.`, do: { mission: 'whip' } },
  { id: 'quarrel', title: 'خلاف بين الوزراء', domain: 'politics', level: s => (s.feud ? 10 : 0), text: s => `خلاف ${s.ministers[s.feud[0]].name} و${s.ministers[s.feud[1]].name} صار حديث المجلس. دعني أرتب مصالحة.`, do: { act: 'reconcile' } },
];

/** The minister who speaks for a field when no official covers it. */
const MINISTER_FIELDS = { diplomacy: 'foreign', people: 'social', politics: 'state', security: 'security', economy: 'economy', justice: 'justice', media: 'media', health: 'health', education: 'education' };
const HEADLINE = { diplomacy: 'threat', security: 'security', economy: 'economy', justice: 'corruption', media: 'trust', health: 'health', education: 'education', people: 'services', politics: 'trust' };

// The figures each field reports on, and the actions it may recommend besides its missions.
const FIGURES = { diplomacy: ['threat', 'army', 'trust'], security: ['security', 'army', 'threat'], economy: ['economy', 'unemployment', 'inflation'], justice: ['corruption', 'trust', 'security'],
  media: ['trust', 'corruption', 'services'], health: ['health', 'services', 'trust'], education: ['education', 'economy', 'unemployment'], people: ['services', 'unemployment', 'health'], politics: ['trust', 'corruption', 'economy'] };
const ACTS = { diplomacy: [], security: ['drill', 'raise', 'shuffle'], economy: [], justice: ['audit'], media: ['press'], health: ['campaign'], education: [], people: ['speech'], politics: ['reconcile'] };
const PRICE = { drill: 5, raise: 6, shuffle: 0, audit: 0, press: 0, campaign: 5, speech: 0, reconcile: 0 };
const ACT_NAMES = { drill: 'مناورات عسكرية', raise: 'زيادة رواتب العسكريين', shuffle: 'تغيير القيادات', audit: 'حملة نزاهة', press: 'مؤتمر صحفي', campaign: 'حملة صحية', speech: 'خطاب إلى الشعب', reconcile: 'مصالحة الوزيرين' };
const PAGES = { ministries: 'الوزارات', invest: 'الدخل والاستثمار', research: 'الأبحاث', people: 'الشعب' };

export const doName = d => (d.mission ? `توكيل المهمة: ${MISSIONS.find(m => m.id === d.mission).title}` : d.act ? ACT_NAMES[d.act] : d.budget ? `رفع ميزانية ${POSTS[d.budget].short} درجة` : `فتح ${PAGES[d.tab]}`);
export const costOf = d => (d?.mission ? MISSIONS.find(m => m.id === d.mission).cost : d?.act ? PRICE[d.act] : 0);
const sameDo = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const validDo = d => !!d && ((typeof d.mission === 'string' && MISSIONS.some(m => m.id === d.mission)) || (typeof d.act === 'string' && Object.hasOwn(ACT_NAMES, d.act))
  || (typeof d.budget === 'string' && Object.hasOwn(POSTS, d.budget)) || (typeof d.tab === 'string' && Object.hasOwn(PAGES, d.tab)));

/** Everything a report in this field may recommend, the current choice first. */
export function optionsFor(s, r) {
  const list = [...(r.do ? [r.do] : []), ...MISSIONS.filter(m => m.domain === r.domain).map(m => ({ mission: m.id })), ...ACTS[r.domain].map(act => ({ act })), ...(Object.hasOwn(POSTS, r.domain) ? [{ budget: r.domain }] : [{ mission: 'listen' }])];
  return list.filter((d, i) => list.findIndex(x => sameDo(x, d)) === i);
}

const figures = (s, domain) => FIGURES[domain].map(k => [METRICS[k].name, Math.round(s.metrics[k] * 10) / 10]);

/** Plain reading of a field's figures: level, direction and what it means. */
export function reading(s, domain) {
  return FIGURES[domain].map(k => {
    const v = s.metrics[k], d = v - (s.prev?.metrics[k] ?? v), good = METRICS[k].good, unit = METRICS[k].unit ?? '';
    const bad = good > 0 ? v < 42 : v > (unit ? 11 : 45), fine = good > 0 ? v > 60 : v < (unit ? 6 : 25);
    return `${METRICS[k].name} عند ${v.toFixed(unit ? 1 : 0)}${unit}، ${Math.abs(d) < 0.2 ? 'مستقر' : d * good > 0 ? 'ويتحسن' : 'ويتراجع'}، ${bad ? 'وهذا مقلق' : fine ? 'وهذا جيد' : 'وهو في الوسط'}.`;
  }).join(' ');
}

export const freshReports = () => ({ reports: [], told: {} });

/** The most capable loyal official in a field, else its minister. Disloyal people keep bad news to
 * themselves, and nobody reports the plot they lead. */
function speaker(s, domain) {
  const p = s.staff.filter(x => x.domain === domain && x.loyal >= 35).sort((a, b) => b.skill - a.skill)[0];
  if (p) return { who: `staff:${p.id}`, name: p.name, title: p.title };
  const post = MINISTER_FIELDS[domain], m = post && s.ministers[post];
  return m && m.loyal >= 35 && s.plot?.leader !== post ? { who: post, name: m.name, title: `وزارة ${POSTS[post].name}` } : null;
}

function send(s, from, alert, text, urgent, todo, domain, subject, asked = false) {
  s.serial += 1;
  s.reports = [{ id: s.serial, alert, ...from, domain, subject, month: s.month, text, urgent, do: todo, asked, version: 1, figures: figures(s, domain), log: [], talk: [], status: 'open' }, ...s.reports].slice(0, KEEP);
  s.chats[from.who] = [...(s.chats[from.who] ?? []), { me: false, text, month: s.month }].slice(-24);
}

export function stepReports(s, f) {
  const due = ALERTS.map(a => ({ a, level: a.level(s, f), from: speaker(s, a.domain) }))
    .filter(x => x.from && x.level > 0 && (s.told[x.a.id] === undefined || s.month - s.told[x.a.id] >= QUIET))
    .sort((x, y) => y.level - x.level).slice(0, PER_MONTH);
  for (const { a, from, level } of due) { s.told[a.id] = s.month; send(s, from, a.id, a.text(s, f), level > 8, a.do, a.domain, a.title); }
  if (due.length || s.month % 3 || !s.staff.length) return;
  // Nothing wrong: one official sends a routine note.
  const p = s.staff[Math.floor(rnd(s) * s.staff.length)], k = HEADLINE[p.domain], now = s.metrics[k], was = s.prev?.metrics[k] ?? now;
  send(s, { who: `staff:${p.id}`, name: p.name, title: p.title }, 'routine', `تقرير دوري عن ${DOMAINS[p.domain].name}: ${METRICS[k].name} الآن ${n(now)}، ${Math.abs(now - was) < 0.3 ? 'بلا تغير يذكر' : (now - was) * METRICS[k].good > 0 ? 'والاتجاه يتحسن' : 'والاتجاه يسوء قليلًا'}. لا شيء عاجل.`, false, null, p.domain, `تقرير دوري: ${DOMAINS[p.domain].name}`);
}

// ---------- Requesting, editing and discussing ----------

export const reportOf = (s, id) => s.reports.find(r => r.id === Number(id)) ?? null;
const editable = (s, id) => { const r = reportOf(s, id); need(r, 'التقرير غير موجود'); need(r.status === 'open', 'التقرير مغلق. أعد فتحه أولًا'); return r; };

/** The player orders a report. It comes at once, with the most pressing recommendation of the field. */
export function writeRequested(s, from, domain, f) {
  const hot = ALERTS.filter(a => a.domain === domain).map(a => [a, a.level(s, f)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1])[0]?.[0];
  const todo = hot?.do ?? optionsFor(s, { domain, do: null })[0];
  send(s, from, hot?.id ?? 'request', `${reading(s, domain)} ${hot ? hot.text(s, f) : `لا خطر عاجل في هذا المجال. أوصي بخطوة تثبّت التحسن: ${doName(todo)}.`}`, false, todo, domain, `تقرير بطلبك: ${DOMAINS[domain].name}`, true);
}

/** Saves a new version. `text` and `do` are optional, but one is required; the old version goes to the log. */
export function revise(prev, id, { text, do: todo, by = 'author' }) {
  const old = editable(prev, id);
  const body = text === undefined ? old.text : String(text).trim().slice(0, MAX_TEXT);
  need(body, 'اكتب نص التقرير');
  need(todo === undefined || validDo(todo), 'توصية غير معروفة');
  const s = copy(prev), r = reportOf(s, id);
  r.log = [{ version: r.version, month: s.month, by, text: r.text, do: r.do }, ...r.log].slice(0, KEEP_LOG);
  r.version += 1; r.text = body;
  if (todo) r.do = todo;
  if (by === 'author') r.figures = figures(s, r.domain);
  return s;
}

/** Brings an earlier version back as the newest one. */
export function restore(prev, id, version) {
  const old = editable(prev, id).log.find(v => v.version === Number(version));
  need(old, 'نسخة غير موجودة');
  const s = revise(prev, id, { text: old.text, by: 'you' });
  reportOf(s, id).do = old.do;
  return s;
}

export function discuss(prev, id, me, text) {
  const s = copy(prev), r = reportOf(s, id);
  need(r, 'التقرير غير موجود');
  r.talk = [...r.talk, { me: !!me, text: String(text).slice(0, 1200), month: s.month }].slice(-KEEP_TALK);
  return s;
}

/** Reports from before they could be edited get the missing parts. */
export function modernize(s) {
  s.reports = s.reports.map(r => {
    if (r.version) return r;
    const a = ALERTS.find(x => x.id === r.alert), domain = a?.domain ?? s.staff.find(p => `staff:${p.id}` === r.who)?.domain ?? POSTS[r.who]?.field ?? 'people';
    const { done, ...rest } = r;
    return { ...rest, domain, subject: a?.title ?? `تقرير دوري: ${DOMAINS[domain].name}`, asked: false, version: 1, figures: figures(s, domain), log: [], talk: [], status: done ? 'approved' : 'open' };
  });
}

export function validReports(s) {
  const str = (...x) => x.every(v => typeof v === 'string'), num = (...x) => x.every(Number.isFinite), maybeDo = d => d === null || validDo(d);
  return Array.isArray(s.reports) && !!s.told && s.reports.every(r => str(r.text, r.name, r.title, r.who, r.subject) && num(r.id, r.month, r.version) && maybeDo(r.do) && Object.hasOwn(DOMAINS, r.domain) && ['open', 'approved', 'rejected'].includes(r.status)
    && r.figures.every(([n, v]) => str(n) && num(v)) && r.log.every(v => str(v.text) && num(v.version, v.month) && maybeDo(v.do)) && r.talk.every(m => str(m.text) && num(m.month)));
}
