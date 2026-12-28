// Reports that officials and ministers send on their own, each with a recommendation the player can follow.
import { DOMAINS, METRICS, GROUPS, POSTS } from './data.js';
import { rnd } from './core.js';

const QUIET = 5, PER_MONTH = 2, KEEP = 20;
const n = v => Math.round(v);
const lowest = s => Object.keys(GROUPS).sort((a, b) => s.groups[a] - s.groups[b])[0];

// `level` above 0 raises the alert, and higher goes first. `f` carries figures only the engine can work out.
// `do` is one of: mission (sent to whoever reported), act, budget (a ministry), tab (just opens a page).
export const ALERTS = [
  { id: 'border', domain: 'security', level: s => s.metrics.threat - 48, text: s => `سيدي، التهديد على الحدود بلغ ${n(s.metrics.threat)}. الحشود المقابلة تزيد كل أسبوع، وأوصي برفع الجاهزية.`, do: { mission: 'frontier' } },
  { id: 'weakarmy', domain: 'security', level: s => 36 - s.metrics.army, text: s => `قوة الجيش ${n(s.metrics.army)} فقط. أوصي بمناورات قبل أن يختبرنا أحد.`, do: { act: 'drill' } },
  { id: 'morale', domain: 'security', level: s => 44 - s.groups.military, text: s => `معنويات العسكريين منخفضة (${n(s.groups.military)}). الرواتب هي حديث الثكنات كل ليلة.`, do: { act: 'raise' } },
  { id: 'coup', domain: 'security', level: (s, f) => (f.coup - 40) * 1.5, text: (s, f) => `هذا التقرير لعينيك فقط: خطر الانقلاب بلغ ${n(f.coup)}. أوصي بتغييرات في القيادة الآن.`, do: { act: 'shuffle' } },
  { id: 'whispers', domain: 'security', level: s => (s.plot && !s.plot.known ? 5 + s.plot.progress / 3 : 0), text: () => 'رصدنا اجتماعات ليلية بين نواب ومسؤول في الحكومة. لا أملك اسمًا بعد، وأحتاج إذنك بالتحقيق.', do: { mission: 'intel' } },
  { id: 'streets', domain: 'security', level: s => 42 - s.metrics.security, text: s => `الأمن الداخلي عند ${n(s.metrics.security)}، والعصابات تتوسع في الأحياء القديمة.`, do: { mission: 'cleanup' } },
  { id: 'talks', domain: 'diplomacy', level: s => s.metrics.threat - 42, text: () => 'وصلتني إشارة من دولة الجوار: هم مستعدون للجلوس معنا. النافذة لن تبقى مفتوحة طويلًا.', do: { mission: 'peace' } },
  { id: 'creditors', domain: 'diplomacy', level: (s, f) => (s.debt / f.limit - 0.35) * 60, text: s => `الدائنون قلقون من دين بلغ ${n(s.debt)} مليارًا. أستطيع أن أطلب منهم تخفيفه.`, do: { mission: 'debts' } },
  { id: 'prices', domain: 'economy', level: s => (s.metrics.inflation - 6) * 5, text: s => `التضخم ${s.metrics.inflation.toFixed(1)}%. الناس يشعرون به قبل أن تقرأه أنت في التقارير.`, do: { tab: 'ministries' } },
  { id: 'jobless', domain: 'economy', level: s => (s.metrics.unemployment - 11.5) * 4, text: s => `البطالة ${s.metrics.unemployment.toFixed(1)}%. أقترح حملة توظيف في كل المدن.`, do: { mission: 'jobsdrive' } },
  { id: 'empty', domain: 'economy', level: s => (s.treasury < 25 ? 30 - s.treasury / 2 : 0), text: s => `في الخزينة ${n(s.treasury)} مليار فقط. نحتاج مصدر دخل جديدًا هذا الشهر.`, do: { tab: 'invest' } },
  { id: 'idle', domain: 'economy', level: s => (s.treasury > 300 && s.revenue.fund.balance < 50 ? 6 : 0), text: s => `${n(s.treasury)} مليار نائمة في الخزينة. لو أودعنا بعضها في الصندوق السيادي لعملت من أجلنا.`, do: { tab: 'invest' } },
  { id: 'graft', domain: 'justice', level: s => s.metrics.corruption - 34, text: s => `مؤشر الفساد ${n(s.metrics.corruption)}. عندي ثلاث وزارات لا تتطابق فواتيرها، وأطلب إذنًا بالتفتيش.`, do: { mission: 'inspect' } },
  { id: 'doubt', domain: 'media', level: s => 42 - s.metrics.trust, text: s => `ثقة الناس بالإعلام ${n(s.metrics.trust)}. الشائعات تسبقنا، ومؤتمر صحفي صريح قد يغيّر ذلك.`, do: { act: 'press' } },
  { id: 'wards', domain: 'health', level: s => 44 - s.metrics.health, text: s => `الصحة عند ${n(s.metrics.health)}، والمرضى في الممرات. أوصي بحملة صحية عاجلة.`, do: { act: 'campaign' } },
  { id: 'schools', domain: 'education', level: s => (s.budget.education < 10 ? 42 - s.metrics.education : 0), text: s => `مستوى التعليم ${n(s.metrics.education)}. بميزانية أكبر سنرى الفرق خلال سنة.`, do: { budget: 'education' } },
  { id: 'labs', domain: 'education', level: s => (s.research ? 0 : 8), text: () => 'المختبرات جاهزة والعلماء بلا مشروع. اختر لنا بحثًا نبدأ به.', do: { tab: 'research' } },
  { id: 'anger', domain: 'people', level: s => 46 - s.groups[lowest(s)], text: s => `نزلت إلى الناس. أكثرهم ضيقًا هم ${GROUPS[lowest(s)].name} (${n(s.groups[lowest(s)])}). أقترح جولة لسماعهم.`, do: { mission: 'listen' } },
  { id: 'letters', domain: 'people', level: (s, f) => (f.letters > 2 ? f.letters * 2 : 0), text: (s, f) => `على مكتبك ${f.letters} رسائل من مواطنين ينتظرون ردك. الصمت يصلهم جوابًا.`, do: { tab: 'people' } },
  { id: 'majority', domain: 'politics', level: (s, f) => (56 - f.backing) * 1.5, text: (s, f) => `معك ${f.backing} مقعدًا فقط. لو طُرح حجب الثقة غدًا فلا أضمن النتيجة.`, do: { mission: 'whip' } },
  { id: 'quarrel', domain: 'politics', level: s => (s.feud ? 10 : 0), text: s => `خلاف ${s.ministers[s.feud[0]].name} و${s.ministers[s.feud[1]].name} صار حديث المجلس. دعني أرتب مصالحة.`, do: { act: 'reconcile' } },
];

const MINISTER_FIELDS = { security: 'security', economy: 'economy', justice: 'justice', media: 'media', health: 'health', education: 'education' };
const HEADLINE = { diplomacy: 'threat', security: 'security', economy: 'economy', justice: 'corruption', media: 'trust', health: 'health', education: 'education', people: 'services', politics: 'trust' };

export const freshReports = () => ({ reports: [], told: {} });

/** The most capable loyal official in a field, else its minister. Disloyal people keep bad news to
 * themselves, and nobody reports the plot they lead. */
function speaker(s, domain) {
  const p = s.staff.filter(x => x.domain === domain && x.loyal >= 35).sort((a, b) => b.skill - a.skill)[0];
  if (p) return { who: `staff:${p.id}`, name: p.name, title: p.title };
  const post = MINISTER_FIELDS[domain], m = post && s.ministers[post];
  return m && m.loyal >= 35 && s.plot?.leader !== post ? { who: post, name: m.name, title: `وزارة ${POSTS[post].name}` } : null;
}

function send(s, from, alert, text, urgent, todo) {
  s.serial += 1;
  s.reports = [{ id: s.serial, alert, ...from, month: s.month, text, urgent, do: todo, done: false }, ...s.reports].slice(0, KEEP);
  s.chats[from.who] = [...(s.chats[from.who] ?? []), { me: false, text, month: s.month }].slice(-24);
}

export function stepReports(s, f) {
  const due = ALERTS.map(a => ({ a, level: a.level(s, f), from: speaker(s, a.domain) }))
    .filter(x => x.from && x.level > 0 && (s.told[x.a.id] === undefined || s.month - s.told[x.a.id] >= QUIET))
    .sort((x, y) => y.level - x.level).slice(0, PER_MONTH);
  for (const { a, from, level } of due) { s.told[a.id] = s.month; send(s, from, a.id, a.text(s, f), level > 8, a.do); }
  if (due.length || s.month % 3 || !s.staff.length) return;
  // Nothing wrong: one official sends a routine note.
  const p = s.staff[Math.floor(rnd(s) * s.staff.length)], k = HEADLINE[p.domain], now = s.metrics[k], was = s.prev?.metrics[k] ?? now;
  send(s, { who: `staff:${p.id}`, name: p.name, title: p.title }, 'routine', `تقرير دوري عن ${DOMAINS[p.domain].name}: ${METRICS[k].name} الآن ${n(now)}، ${Math.abs(now - was) < 0.3 ? 'بلا تغير يذكر' : (now - was) * METRICS[k].good > 0 ? 'والاتجاه يتحسن' : 'والاتجاه يسوء قليلًا'}. لا شيء عاجل.`, false, null);
}

export function validReports(s) {
  return Array.isArray(s.reports) && !!s.told && s.reports.every(r => [r.text, r.name, r.title, r.who].every(x => typeof x === 'string') && Number.isFinite(r.id) && Number.isFinite(r.month)
    && (r.do === null || ALERTS.some(a => a.id === r.alert)));
}
