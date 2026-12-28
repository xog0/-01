// Rooms where the ruler talks to several people or to an equal: the cabinet meeting and the summit.
import { POSTS, METRICS } from './data.js';
import { NATIONS } from './trials.js';
import { nationOf, forces } from './world.js';
import { clamp, copy, rnd, need, applyFx, report, boundFx, priceOf, goodness, chronicle } from './core.js';

export const freshForum = () => ({ council: null, summit: null, met: { council: -1 } });
const POST_IDS = Object.keys(POSTS);

// Ready topics. `sides` says who leans which way when Claude is not in the room: 1 for, -1 against.
// Each option: which ministry carries it out, its effects, and who is pleased (`yes`) or not (`no`).
export const TOPICS = [
  { id: 'war', title: 'هل نستعد للحرب؟', sides: { interior: 1, foreign: -1, finance: -1, social: -1, housing: -1, state: 0.4, security: 1, economy: -1, media: -1, justice: -1, health: -1, education: -1 }, options: [
    { label: 'رفع التسليح إلى أقصى درجة', post: 'security', fx: { army: 7, military: 5, threat: 3, workers: -3 }, yes: ['security'], no: ['economy', 'health'] },
    { label: 'دفاع هادئ ودبلوماسية نشطة', post: 'security', fx: { threat: -6, army: 2, military: -2 }, yes: ['economy', 'media'], no: ['security'] },
    { label: 'تحويل المال إلى الجبهة الداخلية', post: 'economy', fx: { services: 5, workers: 4, army: -4, military: -5 }, yes: ['health', 'education'], no: ['security'] } ] },
  { id: 'prices', title: 'الأسعار ترتفع، فماذا نفعل؟', sides: { finance: -1, social: 1, housing: 0.5, interior: 0.6, foreign: 0, state: 0.5, economy: -1, media: 1, health: 1, justice: 1, security: 1, education: 1 }, options: [
    { label: 'دعم واسع للسلع', post: 'economy', fx: { inflation: -2.5, workers: 5, retirees: 5 }, yes: ['media', 'health'], no: ['economy'] },
    { label: 'ملاحقة المحتكرين', post: 'justice', fx: { inflation: -1, corruption: -3, business: -6, workers: 3 }, yes: ['justice', 'media'], no: ['economy'] },
    { label: 'ترك السوق يصحح نفسه', post: 'economy', fx: { economy: 3, business: 4, workers: -6, retirees: -4 }, yes: ['economy'], no: ['media', 'health'] } ] },
  { id: 'press', title: 'كم حرية نعطي الصحافة؟', sides: { interior: -1, state: -0.4, foreign: 1, social: 0.5, finance: 0, housing: 0, media: 1, justice: 1, education: 1, security: -1, economy: 1, health: 1 }, options: [
    { label: 'رفع الرقابة كاملة', post: 'media', fx: { trust: 8, youth: 5, corruption: -2, 'bloc:guard': -6 }, yes: ['media', 'justice', 'education'], no: ['security'] },
    { label: 'خطوط حمراء للأمن فقط', post: 'media', fx: { trust: 3, security: 2 }, yes: ['media', 'security'], no: [] },
    { label: 'تشديد الرقابة', post: 'security', fx: { trust: -8, security: 5, youth: -6, 'bloc:guard': 5 }, yes: ['security'], no: ['media', 'justice', 'education'] } ] },
  { id: 'health', title: 'المستشفيات أم المدارس أولًا؟', sides: { social: 1, finance: -1, housing: -0.5, interior: 0, foreign: 0, state: 0, health: 1, education: -1, economy: -1, media: 1, justice: 1, security: -1 }, options: [
    { label: 'سنة المستشفيات', post: 'health', fx: { health: 8, retirees: 5, youth: -2 }, yes: ['health'], no: ['education'] },
    { label: 'سنة المدارس', post: 'education', fx: { education: 7, youth: 5, retirees: -2 }, yes: ['education'], no: ['health'] },
    { label: 'نصف لكل منهما', post: 'health', fx: { health: 4, education: 3 }, yes: ['economy'], no: [] } ] },
  { id: 'graft', title: 'كيف نواجه الفساد؟', sides: { finance: 1, interior: -1, state: -0.6, social: 0.5, housing: -1, foreign: 0, justice: 1, media: 1, economy: -1, security: -1, education: 1, health: 1 }, options: [
    { label: 'فتح كل الملفات مهما كانت الأسماء', post: 'justice', fx: { corruption: -8, trust: 5, business: -5 }, yes: ['justice', 'media'], no: ['economy', 'security'] },
    { label: 'عفو مقابل إعادة الأموال', post: 'justice', fx: { corruption: -3, trust: -4, business: 4 }, yes: ['economy'], no: ['justice', 'media'] },
    { label: 'إصلاح هادئ بلا ضجيج', post: 'justice', fx: { corruption: -4 }, yes: ['security'], no: ['media'] } ] },
  { id: 'youth', title: 'الشباب غاضبون، كيف نكسبهم؟', sides: { social: 1, housing: 1, interior: -1, finance: -1, foreign: 0, state: 0, education: 1, media: 1, economy: 1, security: -1, health: 1, justice: 1 }, options: [
    { label: 'صندوق لمشاريع الشباب', post: 'economy', fx: { youth: 7, unemployment: -1.5, economy: 1 }, yes: ['economy', 'education'], no: [] },
    { label: 'مجلس شباب يشارك في القرار', post: 'education', fx: { youth: 6, trust: 4, 'bloc:guard': -4 }, yes: ['education', 'media'], no: ['security'] },
    { label: 'خدمة وطنية تعلمهم الانضباط', post: 'security', fx: { army: 5, youth: -5, retirees: 4 }, yes: ['security'], no: ['education', 'media'] } ] },
  { id: 'smoke', title: 'مصنع ضخم على ضفة النهر، نبنيه أم لا؟', sides: { industry: 1, economy: 1, planning: 1, labour: 1, finance: 0.8, environment: -1, health: -1, agriculture: -1, tourism: -1, culture: -0.6 }, options: [
    { label: 'بناء المصنع كما هو', post: 'industry', fx: { economy: 5, unemployment: -2, health: -5, retirees: -3 }, yes: ['industry', 'labour'], no: ['environment', 'health', 'agriculture'] },
    { label: 'مصنع أصغر بمرشحات حديثة', post: 'industry', fx: { economy: 3, unemployment: -1, health: -1 }, yes: ['planning'], no: ['finance'] },
    { label: 'محمية طبيعية وفنادق بدل المصنع', post: 'tourism', fx: { health: 3, youth: 3, business: -3, trust: 2 }, yes: ['environment', 'tourism', 'culture'], no: ['industry'] } ] },
  { id: 'water', title: 'الجفاف يقترب، من يشرب أولًا؟', sides: { agriculture: 1, social: 1, awqaf: 1, health: 1, industry: -1, tourism: -1, energy: -1, economy: -0.8, housing: 0.3 }, options: [
    { label: 'الماء للبيوت والمزارع أولًا', post: 'agriculture', fx: { workers: 5, health: 3, business: -5, economy: -2 }, yes: ['agriculture', 'social', 'awqaf'], no: ['industry', 'tourism'] },
    { label: 'محطات تحلية عاجلة', post: 'energy', fx: { services: 6, health: 2 }, yes: ['energy', 'health'], no: ['finance'] },
    { label: 'رفع سعر الماء على الجميع', post: 'finance', fx: { services: 3, workers: -5, retirees: -5, corruption: -1 }, yes: ['finance', 'economy'], no: ['social', 'awqaf'] } ] },
];

const FOR = ['هذا هو الوقت المناسب، والتأخير سيكلفنا أكثر.', 'أدعم الفكرة، ووزارتي جاهزة منذ الغد.', 'الناس ينتظرون خطوة كهذه، ولن ينسوا من خطاها.', 'لو ترددنا اليوم فسنُجبر عليها غدًا بشروط أسوأ.', 'أوقّع عليها الآن، وعلى مسؤوليتي.', 'سمعت الاعتراضات. لا أرى فيها إلا الخوف.'];
const AGAINST = ['مع كامل الاحترام، هذه مغامرة لا نملك ثمنها.', 'سنندم على هذا. الأرقام لا تسمح.', 'أعترض. سيخرج الناس إلى الشارع قبل أن نرى أي فائدة.', 'ومن سيشرح هذا للعائلات؟ ليس أنا.', 'جربنا شيئًا مشابهًا من قبل، وما زلنا ندفع ثمنه.', 'كلام جميل على الورق، والواقع في مكان آخر.'];

export function cannotMeet(s) {
  if (s.over) return 'انتهت اللعبة';
  if (s.council && !s.council.decided) return 'الجلسة منعقدة';
  return s.met.council === s.month ? 'جلسة واحدة في الشهر' : null;
}

/** An option the player may approve: effects are bounded and priced by the game, whoever wrote it. */
function option(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.label !== 'string' || !raw.label.trim() || !raw.fx || typeof raw.fx !== 'object') return null;
  const fx = boundFx(raw.fx), ids = x => (Array.isArray(x) ? x.filter(p => Object.hasOwn(POSTS, p)) : []);
  if (!Object.keys(fx).length) return null;
  return { label: raw.label.trim().slice(0, 90), post: Object.hasOwn(POSTS, raw.post) ? raw.post : 'economy', fx, cost: Math.max(0, Math.round(priceOf(fx))), yes: ids(raw.yes), no: ids(raw.no) };
}
const line = x => (x && Object.hasOwn(POSTS, x.post) && typeof x.say === 'string' && x.say.trim() ? { post: x.post, stance: ['for', 'against', 'mixed'].includes(x.stance) ? x.stance : 'mixed', text: x.say.trim().slice(0, 500) } : null);

/** Checks a debate written by Claude. */
export function readDebate(raw, needOptions = true) {
  const lines = Array.isArray(raw?.lines) ? raw.lines.map(line).filter(Boolean).slice(0, 7) : [], options = Array.isArray(raw?.options) ? raw.options.map(option).filter(Boolean).slice(0, 3) : [];
  return lines.length && (!needOptions || options.length >= 2) ? { lines, options } : null;
}

/** A debate without Claude: a ready topic, argued by who the ministers are. */
export function offlineDebate(s, topic) {
  const words = String(topic), t = TOPICS.find(x => x.title === words) ?? TOPICS.find(x => x.title.split(' ').some(w => w.length > 4 && words.includes(w.replace('؟', '')))) ?? TOPICS[(s.month + words.length) % TOPICS.length];
  // Six speak: the strongest three on each side, then whoever cares most.
  const lean = p => (t.sides[p] ?? 0) + (s.ministers[p].ambition - 50) / 160, keen = POST_IDS.slice().sort((a, b) => Math.abs(lean(b)) - Math.abs(lean(a)));
  const six = [...new Set([...keen.filter(p => lean(p) > 0).slice(0, 3), ...keen.filter(p => lean(p) <= 0).slice(0, 3), ...keen])].slice(0, 6);
  const lines = POST_IDS.filter(p => six.includes(p)).map((p, i) => {
    const v = lean(p), stance = v > 0.25 ? 'for' : v < -0.25 ? 'against' : 'mixed';
    const own = { economy: `الخزينة فيها ${Math.round(s.treasury)} مليار.`, security: `التهديد على الحدود ${Math.round(s.metrics.threat)}.`, education: `التعليم عند ${Math.round(s.metrics.education)}.`, health: `الصحة عند ${Math.round(s.metrics.health)}.`, justice: `الفساد عند ${Math.round(s.metrics.corruption)}.`, media: `ثقة الناس ${Math.round(s.metrics.trust)}.`, finance: `الدين ${Math.round(s.debt)} مليار.`, interior: `الأمن في المدن ${Math.round(s.metrics.security)}.`, foreign: 'السفراء ينتظرون موقفنا.', social: `رضا المتقاعدين ${Math.round(s.groups.retirees)}.`, housing: `الخدمات عند ${Math.round(s.metrics.services)}.`, state: 'والقصر سيُسأل عن النتيجة.' }[p] ?? `هذا رأي وزارة ${POSTS[p].name}.`;
    return { post: p, stance, say: `${stance === 'for' ? FOR[(i + s.month) % 6] : stance === 'against' ? AGAINST[(i + s.month) % 6] : 'أرى وجاهة في الرأيين، وأترك القرار لك.'} ${own}` };
  });
  return readDebate({ lines, options: t.options });
}

export function openCouncil(prev, topic, debate) {
  const why = cannotMeet(prev);
  need(!why, why);
  need(debate, 'لم ينعقد المجلس');
  const s = copy(prev);
  s.council = { topic: String(topic).trim().slice(0, 160), month: s.month, lines: debate.lines, options: debate.options, decided: null };
  s.met.council = s.month;
  report(s, `جلسة لمجلس الوزراء: ${s.council.topic}`);
  return s;
}

/** The ruler speaks in the room and the ministers answer; new options may replace the old ones. */
/** Ministers named by the ruler answer back; when nobody is named, the most opposed one does. */
export function offlineAnswer(s, text) {
  const last = p => s.council.lines.findLast(l => l.post === p)?.stance ?? 'mixed', named = POST_IDS.filter(p => String(text).includes(POSTS[p].short));
  const who = (named.length ? named : [POST_IDS.find(p => last(p) === 'against') ?? 'economy']).slice(0, 2), n = s.council.lines.length;
  const more = { for: ['ما زلت عند رأيي. أعطني أسبوعًا وسأريك النتيجة.', 'سؤال في محله، وجوابي: نعم، نستطيع.'], against: ['لن أغيّر رأيي لأجامل أحدًا في هذه القاعة.', 'إن قررت المضي فسأنفذ، لكن سجّل اعتراضي في المحضر.'], mixed: ['بصراحة، سأدعم ما تقرره أنت.', 'لو خففنا الخطة قليلًا فلن أعترض.'] };
  return { lines: who.map((p, i) => ({ post: p, stance: last(p), text: more[last(p)][(n + i) % 2] })), options: [] };
}

export function speakCouncil(prev, text, debate) {
  need(prev.council && !prev.council.decided, 'لا جلسة منعقدة');
  const s = copy(prev);
  s.council.lines = [...s.council.lines, { post: null, stance: 'mixed', text: String(text).trim().slice(0, 500) }, ...(debate?.lines ?? [])].slice(-24);
  if (debate?.options.length >= 2) s.council.options = debate.options;
  return s;
}

export function cannotDecide(s, i) {
  if (s.over) return 'انتهت اللعبة';
  const o = s.council && !s.council.decided && s.council.options[i];
  if (!o) return 'لا قرار مطروح';
  return o.cost > s.treasury ? `يحتاج ${o.cost} مليار` : null;
}

export function decide(prev, i) {
  const why = cannotDecide(prev, i);
  need(!why, why);
  const s = copy(prev), o = s.council.options[i];
  s.treasury -= o.cost;
  const skill = 0.7 + s.ministers[o.post].skill / 200;
  const fx = Object.fromEntries(Object.entries(o.fx).map(([k, d]) => [k, goodness(k, d) > 0 ? d * skill : d]));
  applyFx(s, fx);
  s.gains.push({ fx, until: s.month + 12 });
  for (const p of o.yes) s.ministers[p].loyal = clamp(s.ministers[p].loyal + 5);
  for (const p of o.no) s.ministers[p].loyal = clamp(s.ministers[p].loyal - 6);
  s.council.decided = o.label;
  report(s, `قرار مجلس الوزراء: ${o.label}`); chronicle(s, `في مجلس الوزراء، «${s.council.topic}»: ${o.label}`);
  return s;
}

export function closeCouncil(prev) { const s = copy(prev); s.council = null; return s; }

// ---------- Summit ----------

export const SUMMIT_GAP = 3;
export function cannotSummit(s, id) {
  if (s.over) return 'انتهت اللعبة';
  if (!nationOf(id)) return 'دولة غير معروفة';
  if (s.summit) return 'أنت في قمة الآن';
  if (s.month - (s.met[id] ?? -99) < SUMMIT_GAP) return 'التقيتما قريبًا. انتظر بضعة أشهر';
  return s.influence < 1 ? 'يحتاج 1 نفوذ' : null;
}

export function openSummit(prev, id) {
  const why = cannotSummit(prev, id);
  need(!why, why);
  const s = copy(prev), n = nationOf(id);
  s.influence -= 1; s.met[id] = s.month;
  s.summit = { nation: id, mood: 0, patience: 5, lines: [{ me: false, text: s.war?.nation === id ? 'جئت لأن جنودي متعبون مثل جنودك. تكلم، ولا تضيع وقتي.' : s.nations[id].relation > 60 ? 'أهلًا بصديق قديم. اجلس، ولنتحدث بلا أوراق.' : s.nations[id].relation < 30 ? 'لم أكن أنوي الحضور. لديك نصف ساعة.' : 'سعيد بلقائك. ما الذي يدور في ذهنك؟', notes: [] }] };
  report(s, `قمة مع ${n.ruler} من ${n.name}`);
  return s;
}

// What can be put on the table. `bar` is the goodwill needed: relation plus the mood of the talks.
export const TERMS = {
  peace: { name: 'إنهاء الحرب', bar: 0, words: 'سلام|هدنه|وقف القتال|انهاء الحرب|انهي الحرب' },
  pact: { name: 'اتفاق تجاري', bar: 46, words: 'تجار|سوق|جمارك|تبادل' },
  ally: { name: 'تحالف دفاعي', bar: 66, words: 'تحالف|حليف|دفاع مشترك' },
  border: { name: 'ترسيم الحدود وسحب القوات', bar: 50, words: 'حدود|انسحاب|سحب القوات|ترسيم' },
  aid: { name: 'قرض ميسّر منهم', bar: 60, words: 'قرض|مساعد|تمويل|دعم مالي' },
};
export const goodwill = s => s.nations[s.summit.nation].relation + s.summit.mood;

/** Puts a proposal to the other leader; the game decides, not the words. */
function propose(s, kind) {
  const { nation } = s.summit, n = s.nations[nation], who = nationOf(nation), t = TERMS[kind], will = goodwill(s) + (s.metrics.army - n.power) * 0.12;
  if (kind === 'peace') {
    if (s.war?.nation !== nation) return 'لا حرب بينكما';
    if (rnd(s) * 100 > 42 + s.war.front * 0.45 + s.summit.mood * 1.6) { s.summit.patience -= 1; return 'العرض مرفوض: لا وقف للحرب الآن'; }
    s.war = null; n.relation = 36; applyFx(s, { youth: 6, workers: 5, business: 5 }); chronicle(s, `أنهيت الحرب مع ${who.name} في غرفة مغلقة`, 'war');
    return 'اتفاق: توقف القتال من منتصف الليلة';
  }
  if (s.war?.nation === nation) return 'لا اتفاق آخر قبل وقف الحرب';
  if ((kind === 'pact' && n.pact) || (kind === 'ally' && n.ally)) return 'هذا الاتفاق قائم بينكما';
  if (will + (rnd(s) - 0.5) * 14 < t.bar) { s.summit.patience -= 1; s.summit.mood -= 2; return `العرض مرفوض: ${t.name}`; }
  if (kind === 'pact') n.pact = true;
  if (kind === 'ally') n.ally = true;
  if (kind === 'border') { applyFx(s, { threat: -14, military: -2 }); n.power = clamp(n.power - 5); }
  if (kind === 'aid') { s.treasury += 60; s.debt += 50; }
  n.relation = clamp(n.relation + 5); s.summit.mood -= 6;
  chronicle(s, `اتفقت مع ${who.name} على: ${t.name}`, 'war'); report(s, `اتفاق مع ${who.name}: ${t.name}`);
  return `اتفاق: ${t.name}`;
}

export const readSummit = raw => (raw && typeof raw.reply === 'string' && raw.reply.trim() ? { reply: raw.reply.trim().slice(0, 900), mood: Number.isFinite(raw.mood) ? clamp(raw.mood, -8, 8) : 0, offer: Object.hasOwn(TERMS, raw.offer) ? raw.offer : null } : null);

const plain = t => String(t).replace(/[\u064B-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
export function offlineSummit(s, text) {
  const t = plain(text), offer = Object.keys(TERMS).find(k => new RegExp(TERMS[k].words).test(t)) ?? null;
  const rude = /تهديد|سندمر|جبان|كاذب|اسحق|عدو|حقير/.test(t), warm = /شكر|احترام|صديق|جار|نقدر|سلام|اخوه|شعبين/.test(t);
  return { reply: rude ? 'جئت لأتفاوض، لا لأُهان. اختر كلماتك.' : offer ? `سمعتك. ${TERMS[offer].name}... دعني أفكر بصوت عالٍ أمام مستشاريّ.` : warm ? 'كلام طيب، والكلام الطيب نادر بين العواصم. ماذا تقترح تحديدًا؟' : 'أسمعك. لكنني لم أسمع عرضًا بعد.', mood: rude ? -8 : warm ? 5 : 1, offer };
}

export function talkSummit(prev, text, out) {
  need(prev.summit, 'لا قمة منعقدة');
  const s = copy(prev), m = s.summit;
  m.mood = clamp(m.mood + out.mood, -30, 30); m.patience -= out.mood < -4 ? 2 : 1;
  const notes = out.offer ? [propose(s, out.offer)] : [];
  m.lines = [...m.lines, { me: true, text: String(text).trim().slice(0, 500), notes: [] }, { me: false, text: out.reply, notes }].slice(-24);
  return s;
}

/** The mood of the room stays with the relationship. */
export function closeSummit(prev) {
  need(prev.summit, 'لا قمة منعقدة');
  const s = copy(prev), n = s.nations[s.summit.nation];
  if (s.war?.nation !== s.summit.nation) n.relation = clamp(n.relation + s.summit.mood * 0.4);
  s.summit = null;
  return s;
}

// ---------- Prompts ----------

const keys = () => `${Object.entries(METRICS).map(([k, m]) => `${k}=${m.name}`).join('، ')}، youth/workers/business/retirees/military=رضا الفئات، bloc:reform/bloc:guard/bloc:market=دعم الكتل`;

export function councilPrompt(s, facts, style, topic, said) {
  const who = POST_IDS.map(p => { const m = s.ministers[p]; return `${p}: ${m.name}، وزارة ${POSTS[p].name}، الولاء ${m.loyal > 60 ? 'عالٍ' : 'متوسط'}، الطموح ${m.ambition > 60 ? 'عالٍ' : 'عادي'}`; }).join('\n');
  const past = s.council ? `\nما قيل حتى الآن:\n${s.council.lines.slice(-14).map(l => `${l.post ? s.ministers[l.post].name : 'الحاكم'}: ${l.text}`).join('\n')}` : '';
  return `اكتب جلسة لمجلس الوزراء في لعبة محاكاة لدولة خيالية.
${facts}
الوزراء:
${who}
القضية: ${topic}${past}${said ? `\nالحاكم قال الآن: ${said}\nاكتب ردود من يهمهم الأمر فقط (2 إلى 4).` : ''}

كل وزير يتكلم بمصلحة وزارته وشخصيته، ويرد على زملائه بالاسم، ويختلفون بحدة أحيانًا. جملة أو اثنتان لكل واحد. ${style}

أعد JSON فقط:
{"lines":[{"post":"economy","stance":"for|against|mixed","say":"كلامه"}],"options":[{"label":"قرار في 3 إلى 8 كلمات","post":"الوزارة المنفذة","fx":{"مفتاح":رقم من -8 إلى 8},"yes":["من يرضيه"],"no":["من يغضبه"]}]}
${said ? 'اجعل options فارغة [] إن لم يغيّر كلام الحاكم الخيارات.' : 'أعد 5 أو 6 مداخلات لمن تعنيهم القضية فقط و3 قرارات مختلفة فعلًا، لكل منها منافع وأضرار.'}
مفاتيح fx: ${keys()}. خفض البطالة والتضخم والفساد والتهديد قيمته سالبة.`;
}

export function summitPrompt(s, facts, style, text) {
  const m = s.summit, n = NATIONS.find(x => x.id === m.nation), v = s.nations[m.nation], war = s.war?.nation === m.nation;
  const rules = `أنت ${n.ruler}، حاكم ${n.name} (${n.note})، في لعبة محاكاة لدول خيالية. أنت في قمة مغلقة مع ${s.country.leader}، حاكم ${s.country.name}.
العلاقة بينكما ${Math.round(v.relation)} من 100. قوتك العسكرية ${Math.round(v.power)}، وقوته ${Math.round(s.metrics.army)}. ${war ? `أنتما في حرب، والجبهة ${s.war.front > 0 ? 'تميل ضدك' : 'تميل لصالحك'} (${Math.round(forces(s).ours)} مقابل ${Math.round(forces(s).theirs)}).` : ''} ${v.pact ? 'بينكما اتفاق تجاري.' : ''} ${v.ally ? 'أنتما حليفان.' : ''} ${m.patience <= 1 ? 'صبرك نفد وتريد المغادرة.' : ''}
${facts}

تكلم كزعيم ذكي له مصالحه وكبرياؤه. اكشف أحيانًا ما يقلقك فعلًا. لا تقل إن اتفاقًا تم أو رُفض: النظام يحسم ذلك ويظهره تحت كلامك. ${style}

أعد JSON فقط: {"reply":"كلامك","mood":رقم من -8 إلى 8 لأثر كلامه عليك,"offer":null أو واحد مما اقترحه هو الآن: ${Object.entries(TERMS).map(([k, t]) => `"${k}" (${t.name})`).join('، ')}}`;
  return [{ role: 'user', content: rules }, ...m.lines.slice(-10).map(l => ({ role: l.me ? 'user' : 'assistant', content: l.text })), { role: 'user', content: text }];
}

export function validForum(s) {
  const fxOk = fx => !!fx && Object.keys(boundFx(fx)).length === Object.keys(fx).length, c = s.council, m = s.summit;
  return !!s.met && Number.isFinite(s.met.council) && (c === null || (typeof c.topic === 'string' && c.lines.every(l => typeof l.text === 'string' && (l.post === null || Object.hasOwn(POSTS, l.post))) && c.options.every(o => typeof o.label === 'string' && Number.isFinite(o.cost) && Object.hasOwn(POSTS, o.post) && fxOk(o.fx))))
    && (m === null || (!!nationOf(m.nation) && Number.isFinite(m.mood) && Number.isFinite(m.patience) && m.lines.every(l => typeof l.text === 'string')));
}
