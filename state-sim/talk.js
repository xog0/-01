// Conversations with ministers and citizens. Claude writes the words and proposes; the engine decides what happens.
// Everything here is pure: prompts out, validated answers in, plus an offline voice for when Claude is not available.
import { POSTS, METRICS, GROUPS, BLOCS, TECHS, CITIZENS, RESOURCES, ORDERS, CONCERNS, PROJECTS, MODELS, LEVIES, MISSIONS, DOMAINS } from './data.js';
import * as G from './engine.js';
import * as I from './invest.js';
import * as R from './revenue.js';
import * as S from './staff.js';
import * as W from './world.js';
import * as D from './drama.js';
import * as V from './government.js';
import * as J from './agenda.js';
import * as P from './reports.js';

const ACTS = { drill: 'مناورات عسكرية', raise: 'زيادة رواتب العسكريين', campaign: 'حملة صحية', audit: 'حملة نزاهة', press: 'مؤتمر صحفي', fund: 'تمويل البحث الحالي' };
const DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** Folds Arabic spelling variants so matching ignores diacritics, hamza and digit style. */
export const norm = t => String(t).replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[٠-٩]/g, d => DIGITS.indexOf(d)).trim();

export const ordersOf = (s, post) => ORDERS[post].filter(o => !o.oil || s.country.resource === 'oil');

// ---------- Validation of answers ----------

const text = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
const isObject = v => !!v && typeof v === 'object';

export function readMinister(raw) {
  const reply = isObject(raw) ? text(raw.reply, 900) : null;
  if (!reply) return null;
  return { reply, mission: isObject(raw.mission) ? raw.mission : typeof raw.mission === 'string' ? raw.mission : null, order: isObject(raw.order) ? raw.order : null, controls: Array.isArray(raw.controls) ? raw.controls.filter(isObject).slice(0, 6) : [] };
}

export function readPerson(raw) {
  const reply = isObject(raw) ? text(raw.reply, 900) : null;
  if (!reply) return null;
  const title = isObject(raw.demand) ? text(raw.demand.title, 80) : null;
  return { reply, mood: Number.isFinite(raw.mood) ? raw.mood : 0, demand: title && Object.hasOwn(POSTS, raw.demand.post) ? { title, post: raw.demand.post } : null };
}

export function readDealer(raw) {
  const reply = isObject(raw) ? text(raw.reply, 900) : null;
  return reply && { reply, ask: isObject(raw.ask) ? { price: raw.ask.price, months: raw.ask.months, share: raw.ask.share, hiring: raw.ask.hiring === true } : null };
}

// ---------- Applying answers ----------

function control(s, c) {
  if (c.do === 'budget' && Object.hasOwn(POSTS, c.post) && Number.isFinite(c.level)) {
    const n = G.setBudget(s, c.post, c.level);
    return [n, `ميزانية ${POSTS[c.post].short} الآن ${n.budget[c.post]}`];
  }
  if (c.do === 'tax' && Number.isFinite(c.rate)) { const n = G.setTax(s, c.rate); return [n, `الضريبة الآن ${n.tax}%`]; }
  if (c.do === 'levy' && Number.isFinite(c.level)) { const n = R.setLevy(s, c.id, c.level), l = LEVIES.find(x => x.id === c.id); return [n, `${l.name}: المستوى ${R.levelOf(n, l.id)} من 3`]; }
  if (c.do === 'research' && TECHS.some(t => t.id === c.id)) return [G.research(s, c.id), `بدأ بحث: ${TECHS.find(t => t.id === c.id).name}`];
  if (c.do === 'act' && Object.hasOwn(ACTS, c.id)) return [G.act(s, c.id), `نُفّذ: ${ACTS[c.id]}`];
  return [s, null];
}

/** Starts the mission in an answer, if there is one, and notes what happened. */
function sendOff(state, who, mission, notes) {
  if (!mission) return state;
  const why = S.cannotAssign(state, who, mission);
  if (why) { notes.push(why); return state; }
  const n = S.assign(state, who, mission), t = S.taskOf(n, who);
  notes.push(`مهمة جارية: ${t.title}، وتنتهي بعد ${I.span(t.end - t.start)}`);
  return n;
}

/** Carries out an official's answer: words, and a mission when one was given. */
export function applyStaff(s, who, out) {
  const notes = [], state = sendOff(G.say(s, who, false, out.reply), who, out.mission, notes);
  state.chats[who].at(-1).notes = notes;
  return state;
}

/** Carries out a minister's answer. Returns the new state and short notes on what was executed. */
export function applyMinister(s, post, out, demand) {
  const notes = [];
  let state = G.say(s, post, false, out.reply);
  for (const c of out.controls ?? []) {
    try { const [n, note] = control(state, c); state = n; if (note) notes.push(note); } catch (e) { notes.push(e.message); }
  }
  if (out.order && G.normalizeOrder(state, post, out.order)) {
    const why = G.cannotOrder(state, post);
    if (why) notes.push(`${why}. أعد الأمر الشهر القادم`);
    else { state = G.issue(state, post, { ...out.order, demand }); notes.push(`أمر نافذ: ${state.decrees[0].title}`); }
  }
  state = sendOff(state, post, out.mission, notes);
  state.chats[post].at(-1).notes = notes;
  return { state, notes };
}

const DO_KINDS = ['mission', 'act', 'budget'];
/** Claude names a recommendation as `kind:id`; anything else is dropped. */
export function readAuthor(raw) {
  const reply = isObject(raw) ? text(raw.reply, 900) : null;
  if (!reply) return null;
  const v = isObject(raw.revise) ? raw.revise : null, [kind, id] = typeof v?.do === 'string' ? v.do.split(':') : [];
  const change = { ...(text(v?.text, P.MAX_TEXT) ? { text: text(v.text, P.MAX_TEXT) } : {}), ...(DO_KINDS.includes(kind) && id ? { do: { [kind]: id } } : {}) };
  return { reply, revise: Object.keys(change).length ? change : null };
}

/** Adds the author's answer to the discussion and saves the new version, if there is one. */
export function applyAuthor(s, id, out) {
  let state = P.discuss(s, id, false, out.reply);
  if (!out.revise) return state;
  const allowed = P.optionsFor(state, P.reportOf(state, id)), change = { ...out.revise };
  if (change.do && !allowed.some(d => JSON.stringify(d) === JSON.stringify(change.do))) delete change.do;
  if (!Object.keys(change).length) return state;
  try { state = P.revise(state, id, change); } catch { /* the report was closed meanwhile: keep only the answer */ }
  return state;
}

export const applyPerson = (s, id, out) => G.hear(G.say(s, id, false, out.reply), id, out);

export const bidFor = (s, id) => s.invest.bids.find(b => `bid:${b.id}` === id) ?? null;

/** Runs one round of talks for a company's answer; the engine decides the new offer. */
export function applyDealer(s, id, out) {
  let state = G.say(s, id, false, out.reply);
  const b = bidFor(state, id), note = n => { state.chats[id].at(-1).notes = [n]; };
  if (!b || !out.ask || (Number.isFinite(out.ask.price) && out.ask.price <= 0)) return state;
  try {
    state = I.negotiate(state, b.id, out.ask);
    if (state.chats[id]) note(`العرض الجديد: ${bidFor(state, id).answer}`);
  } catch (e) { note(e.message); }
  return state;
}

// ---------- Offline voice ----------

const number = t => { const m = norm(t).match(/\d+(\.\d+)?/); return m ? Number(m[0]) : null; };

/** Finds a ready mission in the player's words; the person's own field wins a tie. */
function missionIn(s, who, message) {
  const t = norm(message), field = S.fieldOf(s, who), hits = MISSIONS.filter(m => t.includes(norm(m.title)) || new RegExp(m.words).test(t));
  return hits.find(m => t.includes(norm(m.title))) ?? hits.find(m => m.domain === field) ?? hits[0] ?? null;
}

export function offlineStaff(s, who, message) {
  const p = S.personOf(s, who), m = missionIn(s, who, message);
  if (m) return { reply: p.loyal > 55 ? `تشرفني ثقتك. سأبدأ فورًا: ${m.title}.` : `سأتولى الأمر: ${m.title}.`, mission: m.id };
  const own = MISSIONS.filter(x => x.domain === p.domain).map(x => x.title);
  return { reply: `أنا في خدمتك بصفتي ${p.title}. يمكنك أن توكلني مثلًا بـ: ${own.slice(0, 2).join('، أو ')}.`, mission: null };
}

export function offlineMinister(s, post, message) {
  if (/مهم[هت]/.test(norm(message))) {
    const job = missionIn(s, post, message);
    if (job) return { reply: `سأتولى المهمة بنفسي: ${job.title}. وسيدير الوكيل عمل الوزارة حتى أعود.`, order: null, controls: [], mission: job.id };
  }
  const t = norm(message), n = number(message), list = ordersOf(s, post), m = s.ministers[post];
  if (/ميزاني/.test(t) && n !== null) {
    const target = Object.keys(POSTS).find(k => t.includes(norm(POSTS[k].short))) ?? post;
    return { reply: `أمرك نافذ. ميزانية ${POSTS[target].name} ستصبح ${Math.min(10, Math.round(n))} من 10.`, order: null, controls: [{ do: 'budget', post: target, level: n }] };
  }
  const levy = LEVIES.find(l => t.includes(l.word) && !R.cannotLevy(s, l.id));
  if (post === 'economy' && levy && n !== null) return { reply: 'أمرك نافذ. يبدأ التحصيل بالمستوى الجديد هذا الشهر.', order: null, controls: [{ do: 'levy', id: levy.id, level: n }] };
  if (/ضريب/.test(t) && n !== null) return { reply: 'أمرك نافذ. النسبة الجديدة تُطبق من هذا الشهر.', order: null, controls: [{ do: 'tax', rate: n }] };
  const asked = CONCERNS.find(c => c.post === post && t.includes(norm(c.title))); // a citizen's demand passed on
  const order = list.find(o => norm(o.title) === t || o.id === asked?.order) ?? list.find(o => new RegExp(o.words).test(t));
  if (order) {
    const tone = m.loyal > 65 ? 'أمرك نافذ، وسأشرف على التنفيذ بنفسي.' : m.loyal > 40 ? 'أمرك نافذ. سأبدأ اليوم.' : 'سيُنفذ الأمر، وإن كان لي رأي آخر.';
    return { reply: `${tone} (${order.title})`, order, controls: [] };
  }
  const other = Object.keys(POSTS).find(k => k !== post && ordersOf(s, k).some(o => new RegExp(o.words).test(t)));
  return { reply: other ? `هذا من اختصاص وزارة ${POSTS[other].name}. راسلها وسيُنفذ الأمر هناك.` : `أنا في خدمتك. أستطيع أن أنفذ مثلًا: ${list.slice(0, 3).map(o => o.title).join('، أو ')}.`, order: null, controls: [] };
}

export function offlineDealer(s, id, message) {
  const b = bidFor(s, id), t = norm(message), n = number(message), ask = {};
  if (n !== null && /%|٪|بالمي|خصم/.test(t)) ask.price = b.price * (1 - Math.min(90, n) / 100);
  else if (n !== null && /شهر|اشهر|شهور/.test(t)) ask.months = n;
  else if (n !== null && /مليار|ادفع|سعر|ب ?\d/.test(t)) ask.price = n;
  else if (/سعر|خصم|ارخص|غالي|اقل|خفض|تخفيض/.test(t)) ask.price = b.price * 0.88;
  if (/اسرع|سريع|بسرعه|مده|عجل/.test(t) && !ask.months) ask.months = b.months - 2;
  if (/وظف|توظيف|محلي|ابناء|عماله/.test(t)) ask.hiring = true;
  if (/حصه|نسبه|شراكه|ارباح/.test(t)) ask.share = 10;
  const any = Object.keys(ask).length > 0;
  return { reply: any ? (b.patience > 1 ? 'مفهوم. راجعنا الحسابات من جديد، وهذا ما نستطيع تقديمه.' : 'نقترب من آخر ما لدينا.') : `عرضنا لمشروع ${I.projectOf(b.project).name} قائم. هل تريد الحديث عن السعر أم المدة أم الحصة أم توظيف أبناء البلد؟`, ask: any ? ask : null };
}

export function offlineAuthor(s, id, message) {
  const r = P.reportOf(s, id), t = norm(message), options = P.optionsFor(s, r).filter(d => !d.tab), by = (a, b) => P.costOf(a) - P.costOf(b);
  const named = MISSIONS.find(m => t.includes(norm(m.title))) ?? options.map(d => MISSIONS.find(m => m.id === d.mission)).find(m => m && new RegExp(m.words).test(t));
  const change = (reply, revise) => ({ reply, revise });
  if (/ارخص|اقل تكلف|تكلفه اقل|وفر|اوفر/.test(t)) { const d = [...options].sort(by)[0]; return change(`راجعت الأرقام. أقل خيار تكلفة لدينا هو: ${P.doName(d)}.`, { do: d }); }
  if (/اقوي|اقوى|حاسم|اسرع|اشد/.test(t)) { const d = [...options].sort(by).at(-1); return change(`إن أردت حسمًا فهذا أقوى ما عندي: ${P.doName(d)}. تكلفته ${P.costOf(d)} مليار.`, { do: d }); }
  if (/تفاصيل|فصل|وضح|اشرح|اكثر|اطول/.test(t)) return change('أضفت التفاصيل إلى التقرير.', { text: `${r.text}\n\nتفاصيل إضافية: ${P.reading(s, r.domain)} الخيارات المتاحة: ${options.slice(0, 4).map(d => `${P.doName(d)} (${P.costOf(d)} مليار)`).join('، ')}.` });
  if (/حدث|تحديث|الارقام/.test(t)) return change('حدّثت الأرقام حتى هذا الشهر.', { text: `${r.text}\n\nتحديث: ${P.reading(s, r.domain)}` });
  if (/اختصر|مختصر|اقصر/.test(t)) return change('اختصرته إلى الخلاصة.', { text: r.text.replace(/([.؟!])\s/g, '$1\u0001').split('\u0001').slice(0, 2).join(' ') });
  if (named && options.some(d => d.mission === named.id)) return change(`عدلت التوصية كما طلبت: ${named.title}.`, { do: { mission: named.id } });
  return change(`التقرير مبني على هذه الأرقام: ${r.figures.map(([n, v]) => `${n} ${v}`).join('، ')}. هل أفصّل أكثر، أم أبحث عن خيار أرخص أو أقوى؟`, null);
}

/** The most pressing concern of a group right now. */
export const concernOf = (s, group) => CONCERNS.filter(c => c.groups.includes(group)).sort((a, b) => b.level(s) - a.level(s))[0];

export function offlinePerson(s, id) {
  const c = concernOf(s, G.groupOf(id)), pain = c.level(s);
  const open = pain > 12 ? 'بصراحة، تعبنا.' : pain > 3 ? 'شكرًا لأنك تسأل.' : 'الحال أفضل من قبل، والحمد لله. ومع ذلك،';
  return { reply: `${open} ${c.say} مطلبنا: ${c.title}.`, mood: 1, demand: { title: c.title, post: c.post } };
}

// ---------- Prompts ----------

const MISSION_SHAPE = `معرّف مهمة جاهزة إن طابقت الطلب: ${MISSIONS.map(m => `"${m.id}" (${m.title})`).join('، ')}. وإلا فكائن {"title":"اسم المهمة","domain":"${Object.entries(DOMAINS).map(([k, d]) => `${k} (${d.name})`).join('|')}","months":1-8,"cost":رقم,"fx":{"مفتاح":رقم من -8 إلى 8}}`;
const fxKeys = () => `${Object.entries(METRICS).map(([k, x]) => `${k}=${x.name}`).join('، ')}، ${Object.entries(GROUPS).map(([k, g]) => `${k}=رضا ${g.of}`).join('، ')}، ${Object.entries(BLOCS).map(([k, b]) => `bloc:${k}=دعم ${b.of}`).join('، ')}. انتبه: خفض البطالة والتضخم والفساد والتهديد قيمته سالبة.`;

const round = v => Math.round(v * 10) / 10;
const turns = (s, id) => (s.chats[id] ?? []).slice(-10).map(m => ({ role: m.me ? 'user' : 'assistant', content: m.text }));

export function facts(s) {
  const f = G.forecast(s);
  const heat = [s.crisis && `أزمة كبرى جارية: ${D.crisisOf(s.crisis.id).name} (الشدة ${Math.round(s.crisis.severity)} من 100)`, s.war && `حرب مع ${W.nationOf(s.war.nation).name}، والجبهة عند ${Math.round(s.war.front)} (100 نصر، -100 هزيمة)`, `زعيم المعارضة ${D.rivalOf(s).name}، وتأييده ${Math.round(s.rival.support)}%`].filter(Boolean).join('. ');
  return `${heat}.
الدولة: ${s.country.name}، والحاكم: ${s.country.leader}. المورد: ${RESOURCES[s.country.resource].name}. الشهر ${s.month + 1} من الحكم.
الخزينة ${round(s.treasury)} مليار، والدين ${round(s.debt)} من حد ${G.debtLimit(s)}، وصافي الشهر ${round(f.net)}، والضريبة ${s.tax}%.
المؤشرات (0-100): ${Object.entries(METRICS).map(([k, m]) => `${m.name} ${round(s.metrics[k])}`).join('، ')}.
رضا الفئات: ${Object.entries(GROUPS).map(([k, g]) => `${g.name} ${Math.round(s.groups[k])}`).join('، ')}.
مشاريع الدولة: ${s.invest.works.map(w => `${I.projectOf(w.project).name} (${w.done ? 'يعمل' : 'قيد الإنشاء'})`).join('، ') || 'لا شيء'}.
رئيس الوزراء: ${V.premierOf(s)?.name ?? 'المنصب شاغر'}. الائتلاف الحاكم: ${s.gov.coalition.map(b => BLOCS[b].name).join('، ') || 'لا ائتلاف'}.
آخر الأخبار: ${s.news.slice(0, 4).map(n => n.text).join(' | ')}`;
}

export const STYLE = 'اكتب بعربية بسيطة وطبيعية، من جملتين إلى أربع، بلا رموز تعبيرية ولا تنسيق. ابق داخل الشخصية. هذه لعبة محاكاة لدولة خيالية: لا تذكر دولًا أو أشخاصًا حقيقيين. لا تخترع أرقامًا تخالف الحقائق أعلاه.';

export function ministerPrompt(s, post, message) {
  const m = s.ministers[post], level = v => (v > 65 ? 'عالٍ' : v > 40 ? 'متوسط' : 'منخفض');
  const uneasy = `${s.plot?.leader === post ? 'تبدو متحفظًا ومراوغًا قليلًا عند السؤال عن ولائك.' : ''}${J.jobOf(s, post) ? ` تعمل وزارتك الآن على برنامج: ${J.jobOf(s, post).title}.` : ''}`;
  const free = TECHS.filter(t => !s.techs.includes(t.id) && (!t.needs || s.techs.includes(t.needs)));
  const rules = `أنت ${m.name}، على رأس وزارة ${POSTS[post].name} في لعبة محاكاة. تنتمي إلى ${BLOCS[m.bloc].of}. الكفاءة ${level(m.skill)}، والولاء ${level(m.loyal)}، والطموح ${level(m.ambition)}. ${uneasy}
${facts(s)}
ميزانية وزارتك ${s.budget[post]} من 10. أوامر نافذة لديك: ${s.decrees.filter(d => d.post === post).map(d => d.title).join('، ') || 'لا شيء'}.

${S.taskOf(s, post) ? `أنت الآن في مهمة: ${S.taskOf(s, post).title}.` : ''}
الحاكم يراسلك. كل أمر منه نافذ: نفذه دائمًا، ويمكنك أن تحذر من عواقبه بصدق وبحسب شخصيتك. إن كان سؤالًا أو حديثًا عاديًا فأجب فقط، ولا تنفذ شيئًا لم يأمر به.
حوّل الأمر إلى أثر واقعي فيه منافع وأضرار جانبية منطقية. الأمر القاسي أو الظالم له ثمن واضح في رضا الناس والثقة. لا تصف العنف بالتفصيل.
${STYLE}

أعد JSON فقط بهذا الشكل:
{"reply":"ردك","order":null أو {"title":"اسم الأمر في 3 إلى 7 كلمات","fx":{"مفتاح":رقم},"cost":رقم بالمليار},"controls":[],"mission":null}
إن أوكلك بمهمة تستغرق وقتًا (جولة أو تفاوض أو تحقيق مثلًا) فضعها في mission بدل order: ${MISSION_SHAPE}
مفاتيح fx (حتى 5، والقيمة من -8 إلى 8): ${fxKeys()}
استخدم controls بدل order حين يطلب الحاكم تغيير رقم أو إجراء محددًا:
{"do":"budget","post":"${Object.keys(POSTS).join('|')}","level":0-10}، {"do":"tax","rate":5-45}، {"do":"levy","id":"${LEVIES.filter(l => !R.cannotLevy(s, l.id)).map(l => `${l.id} (${l.name})`).join('|')}","level":0-3}، {"do":"research","id":"${free.map(t => `${t.id} (${t.name})`).join('|')}"}، {"do":"act","id":"${Object.entries(ACTS).map(([k, n]) => `${k} (${n})`).join('|')}"}.`;
  return [{ role: 'user', content: rules }, ...turns(s, post), { role: 'user', content: message }];
}

export function personPrompt(s, id, message) {
  const c = CITIZENS.find(x => x.id === id), group = G.groupOf(id), k = concernOf(s, group);
  const self = c
    ? `أنت ${c.name}، ${c.role}. ما حدث في حياتك حتى الآن:\n${s.lives[id].log.map(x => (x.text ? `- ${x.text}` : x.you ? `- ردّ الحاكم: ${x.you}` : '- لم يرد الحاكم على رسالتك.')).join('\n') || '- لم تكتب للحاكم من قبل.'}`
    : `أنت مواطن من فئة ${GROUPS[group].of} اختاره الناس ليتكلم باسمهم في مجلس مفتوح. تريد فئتك: ${GROUPS[group].wants}.`;
  const rules = `${self}
هذه لعبة محاكاة لدولة خيالية.
${facts(s)}
رضا فئتك ${Math.round(s.groups[group])} من 100. أكثر ما يؤلمها الآن: ${k.say}

الحاكم يتحدث معك مباشرة. تكلم بصراحة وكرامة، واشتك مما يضايقك فعلًا بحسب الأرقام، واربط كلامك بحياتك. إن كان الحال جيدًا فقل ذلك. لا تتملق، ولا تكرر ما قلته.
إن كان لديك مطلب محدد قابل للتنفيذ فضعه في demand، وإلا فاجعله null.
${STYLE}

أعد JSON فقط بهذا الشكل:
{"reply":"ردك","mood":رقم من -2 إلى 2 حسب أثر كلام الحاكم عليك,"demand":null أو {"title":"المطلب في 3 إلى 7 كلمات","post":"${Object.entries(POSTS).map(([p, x]) => `${p} (${x.name})`).join('|')}"}}
في post اكتب المعرّف الإنجليزي وحده.`;
  return [{ role: 'user', content: rules }, ...turns(s, id), { role: 'user', content: message }];
}

/** The secret floor is never sent: the company must not be able to give it away. */
export function dealerPrompt(s, id, message) {
  const b = bidFor(s, id), c = I.companyOf(b.company), p = PROJECTS.find(x => x.id === b.project);
  const rules = `أنت ${c.boss}، كبير مفاوضي ${c.name} (${c.home}) في لعبة محاكاة لدولة خيالية. تفاوض الحاكم على مشروع ${p.name}.
عرضك الحالي: ${b.price} مليار، خلال ${I.span(b.months)}، ${b.hiring ? 'مع توظيف محلي' : 'بلا التزام بالتوظيف المحلي'}. أنظمة التعاقد الممكنة: ${Object.values(MODELS).map(m => `${m.name} (${m.note})`).join('، ')}.
أسلوبك: ${c.greed > 60 ? 'صلب وواثق، تبيع الجودة ولا تحب المساومة' : c.greed > 40 ? 'عملي ومهذب، تتنازل بمقابل' : 'مرن ومتحمس للفوز بالعقد'}. ${b.patience <= 1 ? 'صبرك يوشك على النفاد.' : ''}
${facts(s)}

افهم ما يطلبه الحاكم ورد عليه كمفاوض. لا تعد بأرقام جديدة في ردك، ولا تقل إنك وافقت على رقم: العرض المعدل يحسبه النظام ويظهر تحت رسالتك. إن سئلت عن أقل سعر فراوغ بلباقة. ارفض أي حديث عن رشوة بأدب.
${STYLE}

أعد JSON فقط بهذا الشكل:
{"reply":"ردك","ask":null أو {"price":السعر الذي طلبه الحاكم بالمليار,"months":المدة التي طلبها,"share":نقاط مئوية إضافية طلبها لحصة الدولة,"hiring":true}}
ضع في ask ما طلبه الحاكم فقط واحذف الباقي. إن طلب خصمًا بنسبة فاحسب السعر الناتج، وإن طلب سعرًا أقل بلا رقم فضع ${Math.round(b.price * 0.88)}، وإن طلب السرعة بلا رقم فضع ${Math.max(1, b.months - 2)}. إن لم يطلب شيئًا فاجعل ask تساوي null.`;
  return [{ role: 'user', content: rules }, ...turns(s, id), { role: 'user', content: message }];
}

export function staffPrompt(s, who, message) {
  const p = S.personOf(s, who), task = S.taskOf(s, who), level = v => (v > 65 ? 'عالٍ' : v > 40 ? 'متوسط' : 'منخفض');
  const rules = `أنت ${p.name}، ومنصبك: ${p.title} (${DOMAINS[p.domain].name})، في لعبة محاكاة لدولة خيالية. الكفاءة ${level(p.skill)}، والولاء ${level(p.loyal)}، والطموح ${level(p.ambition)}.
${facts(s)}
${task ? `أنت الآن في مهمة: ${task.title}، وبقي ${I.span(Math.max(1, task.end - s.month))}.` : 'لا مهمة لديك الآن.'} نتائج سابقة: ${s.results.filter(r => r.name === p.name).map(r => `${r.title} (${{ win: 'نجاح', part: 'نجاح جزئي', fail: 'فشل' }[r.grade]})`).join('، ') || 'لا شيء'}.

الحاكم الذي عيّنك يراسلك. إن أوكلك بمهمة فاقبلها دائمًا وقل كيف ستنفذها، وحذر من مخاطرها بصدق. لا تعد بنتيجة مؤكدة. إن كان سؤالًا فأجب أو انصح بحسب مجالك، ولا تبدأ مهمة لم يطلبها.
${STYLE}

أعد JSON فقط بهذا الشكل: {"reply":"ردك","mission":null}
وعند التوكيل تكون mission: ${MISSION_SHAPE}
مفاتيح fx (حتى 5): ${fxKeys()}`;
  return [{ role: 'user', content: rules }, ...turns(s, who), { role: 'user', content: message }];
}

/** The author of a report defends it, explains it, or rewrites it on request. */
export function authorPrompt(s, id, message) {
  const r = P.reportOf(s, id), p = S.personOf(s, r.who), options = P.optionsFor(s, r).filter(d => !d.tab);
  const code = d => Object.entries(d)[0].join(':');
  const rules = `أنت ${r.name}، ${r.title}، في لعبة محاكاة لدولة خيالية. الولاء ${p && p.loyal > 60 ? 'عالٍ' : 'متوسط'}. كتبت للحاكم هذا التقرير:
العنوان: ${r.subject}
النص (النسخة ${r.version}): ${r.text}
الأرقام: ${r.figures.map(([n, v]) => `${n} ${v}`).join('، ')}
التوصية الحالية: ${r.do ? P.doName(r.do) : 'لا توصية'}
${facts(s)}

الحاكم يناقشك في التقرير. أجب عن أسئلته بالأرقام، ودافع عن رأيك باحترام. إن طلب تعديلًا فنفذه: أعد كتابة النص كاملًا في revise.text، أو غيّر التوصية في revise.do. لا تعدل ما لم يطلبه. النص المعدل بعربية رسمية واضحة، ولا يزيد عن 150 كلمة.
الاختيارات المسموحة في revise.do: ${options.map(d => `${code(d)} (${P.doName(d)}، ${P.costOf(d)} مليار)`).join('، ')}.
${STYLE}

أعد JSON فقط بهذا الشكل: {"reply":"ردك","revise":null أو {"text":"النص الجديد كاملًا","do":"النوع:المعرّف"}}
احذف text أو do إن لم يتغير.`;
  return [{ role: 'user', content: rules }, ...r.talk.slice(-10).map(m => ({ role: m.me ? 'user' : 'assistant', content: m.text })), { role: 'user', content: message }];
}
