// The intelligence agency: networks and secret operations abroad, foreign spies at home, and what happens when an operation is exposed.
import { NATIONS } from './trials.js';
import { clamp, copy, need, rnd, applyFx, report, chronicle, pressure } from './core.js';
import { nationOf, startWar, forces } from './world.js';
import { threatOdds } from './arsenal.js';

export const MONTHS = 2, TRAINING = { cost: 20, skill: 8 }, AMENDS = 45, MAX_NET = 3, MAX_GUARD = 4;
export const freshIntel = () => ({ skill: 35, trained: -1, wins: 0, ops: [], log: [], net: Object.fromEntries(NATIONS.map(n => [n.id, 0])), guard: 0, spies: [], hits: 0 });

// `hard` lowers the chance of success, `risk` raises the chance of being exposed, `net` is the network an operation needs.
export const OPS = {
  steal: { name: 'سرقة بحث', cost: 18, hard: 6, risk: 1, note: 'يقفز بحثك الحالي 60%', done: 'وصلت الملفات في حقيبة طبيب أسنان', run: (s, n, h) => h.steal(s) },
  design: { name: 'سرقة تصميم سلاح', cost: 32, hard: 14, risk: 1.2, note: 'جيل جديد لأحد أسلحتك', done: 'خرج المخطط مطويًا داخل كتاب طبخ', run: (s, n, h) => h.design(s) },
  back: { name: 'دعم المعارضة', cost: 25, hard: 10, risk: 1.2, note: 'قوتها −12، ولا إنذارات من الجيران لمدة سنة', done: 'امتلأت ساحات عاصمتهم بالمتظاهرين', run: (s, n) => { n.power = clamp(n.power - 12, 12); s.seen.ultimatum = s.month; } },
  uncover: { name: 'كشف مؤامرة', cost: 12, hard: 0, risk: 0.7, note: 'يفضح من يتآمر عليك في الداخل، والأمن +5', done: 'عميلهم في قصرك كان يحضّر قهوتك', run: s => { if (s.plot) { s.plot.known = true; s.plot.progress = Math.max(0, s.plot.progress - 30); } applyFx(s, { security: 5, threat: -6 }); } },
  sabotage: { name: 'تخريب مصانع السلاح', cost: 30, hard: 16, risk: 1.5, note: 'قوتها −20', done: 'توقفت خطوط الإنتاج لديهم ليلة العيد الوطني', run: (s, n) => { n.power = clamp(n.power - 20, 12); } },
  file: { name: 'ملف على حاكمهم', cost: 22, hard: 12, risk: 1.1, note: 'العلاقة +20 فجأة', done: 'صار حاكمهم لطيفًا معك على غير عادته', run: (s, n) => { n.relation = clamp(n.relation + 20); } },
  heist: { name: 'اختراق بنكهم المركزي', cost: 28, hard: 20, risk: 1.4, net: 1, note: 'من 56 إلى 90 مليارًا في خزينتك', done: 'اختفت الأرقام من شاشاتهم في أربع دقائق', run: (s, n, h, id) => { s.treasury += Math.round(62 * nationOf(id).wealth); n.relation = clamp(n.relation - 4); } },
  supply: { name: 'قطع خطوط الإمداد', cost: 24, hard: 8, risk: 0.6, war: true, note: 'أثناء الحرب: الجبهة +22 وقوتها −8', done: 'ثلاثة جسور سقطت، ولم يمر خلفها أحد', run: (s, n, h, id) => { n.power = clamp(n.power - 8, 8); if (s.war?.nation === id) s.war.front = Math.min(96, s.war.front + 22); } },
  regime: { name: 'تغيير الحكم من الداخل', cost: 80, hard: 28, risk: 1.7, net: 2, note: 'حاكم جديد صديق لك: العلاقة 78 وقوتها −15', done: 'أفاقت عاصمتهم على حاكم جديد، وأول اتصال أجراه كان بك', run: (s, n, h, id) => { n.relation = 78; n.power = clamp(n.power - 15, 12); if (s.war?.nation === id) s.war = null; chronicle(s, `أوصلت حاكمًا جديدًا إلى كرسي ${nationOf(id).name}`, 'war'); } },
};

const chief = s => s.staff.find(p => p.office === 'spymaster');
/** The agency's skill, with help from its director. */
export const skillOf = s => clamp(s.intel.skill + (chief(s)?.skill ?? 0) * 0.15);
export const maxOps = s => (s.intel.skill >= 70 ? 3 : 2);
const poor = (s, cost) => (cost > s.treasury ? `يحتاج ${cost} مليار` : null);

/** Chances in percent, shown to the player before they decide. */
export function odds(s, id, op) {
  const o = OPS[op], skill = skillOf(s), net = s.intel.net[id];
  return { success: Math.round(clamp(46 + skill * 0.5 + net * 7 - o.hard - s.nations[id].power * 0.12, 5, 95)), exposed: Math.round(clamp((34 - skill * 0.26) * o.risk * (1 - net * 0.13), 3, 60)) };
}

export function cannotLaunch(s, id, op) {
  if (s.over) return 'انتهت اللعبة';
  if (!nationOf(id) || !Object.hasOwn(OPS, op)) return 'عملية غير معروفة';
  if (s.intel.ops.some(o => o.nation === id)) return 'لديك عملية جارية هناك';
  if (s.intel.ops.length >= maxOps(s)) return s.intel.skill >= 70 ? 'ثلاث عمليات في وقت واحد كحد أقصى' : 'عمليتان في وقت واحد. كفاءة 70 تسمح بثالثة';
  if (OPS[op].war && s.war?.nation !== id) return 'في الحرب مع هذه الدولة فقط';
  if ((OPS[op].net ?? 0) > s.intel.net[id]) return `تحتاج شبكة من المستوى ${OPS[op].net} هناك`;
  return poor(s, OPS[op].cost);
}
export function launch(prev, id, op) {
  const why = cannotLaunch(prev, id, op);
  need(!why, why);
  const s = copy(prev);
  s.treasury -= OPS[op].cost; s.intel.ops.push({ nation: id, op, due: s.month + MONTHS });
  return s;
}

export const cannotTrain = s => (s.over ? 'انتهت اللعبة' : s.intel.trained === s.month ? 'مرة واحدة في الشهر' : s.intel.skill >= 100 ? 'الجهاز في أعلى كفاءة' : poor(s, TRAINING.cost));
export function train(prev) {
  const why = cannotTrain(prev);
  need(!why, why);
  const s = copy(prev);
  s.treasury -= TRAINING.cost; s.intel.trained = s.month; s.intel.skill = clamp(s.intel.skill + TRAINING.skill); return s;
}

// ---------- Networks abroad ----------

export const plantCost = (s, id) => 20 + s.intel.net[id] * 15;
export function cannotPlant(s, id) {
  if (s.over) return 'انتهت اللعبة';
  if (!nationOf(id)) return 'دولة غير معروفة';
  return s.intel.net[id] >= MAX_NET ? 'شبكتك هناك مكتملة' : poor(s, plantCost(s, id));
}
export function plant(prev, id) {
  const why = cannotPlant(prev, id);
  need(!why, why);
  const s = copy(prev);
  s.treasury -= plantCost(s, id); s.intel.net[id] += 1; return s;
}

/** What the agency knows about a neighbour: one more line for each level of its network. */
export function brief(s, id) {
  const n = s.nations[id], net = s.intel.net[id], ruler = nationOf(id).ruler, war = s.war?.nation === id;
  if (!net) return [];
  const plan = war ? 'كل ما يفكرون فيه هو الجبهة.' : n.tribute > 0 && n.relation < 8 + n.tribute * 5 ? 'يخططون لوقف دفع الجزية.' : !n.tribute && n.relation < 26 && n.power > s.metrics.army * 0.75 ? 'مسودة إنذار ضدك جاهزة على مكتبهم.' : !n.tribute && n.relation < 38 ? 'لا يثقون بك، لكنهم لم يقرروا شيئًا.' : n.relation > 70 ? 'مستعدون لتحالف إن طلبته.' : 'لا نية ضدك في الأشهر القادمة.';
  const lines = [`النية: ${plan}`];
  if (net >= 2) { const f = forces({ ...s, war: { ...(s.war ?? { front: 0 }), nation: id } }), r = f.ours / f.theirs; lines.push(`الميزان: ${r > 1.3 ? 'تهزمهم بسهولة' : r > 1.05 ? 'أنت أقوى قليلًا' : r > 0.85 ? 'القوتان متقاربتان' : 'هم أقوى منك الآن'} (${Math.round(f.ours)} مقابل ${Math.round(f.theirs)}).`); }
  if (net >= 3) lines.push(`${ruler}: ${s.arms.stock ? `احتمال أن يرضخ لتهديد نووي ${threatOdds(s, id)}%.` : `يحسب أن جيشه يحتاج ${Math.max(0, Math.ceil(s.metrics.army - n.power))} نقطة ليلحق بك.`}`);
  return lines;
}

// ---------- Foreign spies at home ----------

export const guardCost = s => 18 * (s.intel.guard + 1);
export const cannotGuard = s => (s.over ? 'انتهت اللعبة' : s.intel.guard >= MAX_GUARD ? 'مكافحة التجسس في أعلى مستوى' : poor(s, guardCost(s)));
export function guardUp(prev) {
  const why = cannotGuard(prev);
  need(!why, why);
  const s = copy(prev);
  s.treasury -= guardCost(s); s.intel.guard += 1; return s;
}

export const FATES = {
  swap: { name: 'مبادلته برجالنا', note: 'العلاقة +14' },
  trial: { name: 'محاكمة علنية', note: 'الثقة +4، والعلاقة −10' },
  turn: { name: 'تجنيده لحسابنا', note: '60%: شبكتك هناك +1 وكفاءة الجهاز +5' },
};
export function settle(prev, id, how) {
  const x = prev.intel.spies.find(p => p.id === id);
  need(!prev.over && x && Object.hasOwn(FATES, how), 'ملف مغلق');
  const s = copy(prev), n = s.nations[x.nation], { name } = nationOf(x.nation);
  s.intel.spies = s.intel.spies.filter(p => p.id !== id);
  if (how === 'swap') { n.relation = clamp(n.relation + 14); report(s, `تبادل سجناء مع ${name} على جسر حدودي`); }
  if (how === 'trial') { n.relation = clamp(n.relation - 10); applyFx(s, { trust: 4, retirees: 2 }); report(s, `محاكمة علنية لجاسوس ${name}`); }
  if (how === 'turn') {
    if (rnd(s) < 0.6) { s.intel.net[x.nation] = Math.min(MAX_NET, s.intel.net[x.nation] + 1); s.intel.skill = clamp(s.intel.skill + 5); report(s, `ملف سري: جاسوس ${name} يعمل لحسابنا الآن`); } else report(s, `ملف سري: جاسوس ${name} اختفى قبل أن يوقّع`);
  }
  return s;
}

const HARM = [
  s => { const lost = Math.round(Math.min(30, s.treasury * 0.05)); s.treasury -= lost; return `اختفى ${lost} مليار من حسابات الدولة`; },
  s => { applyFx(s, { trust: -4, youth: -2 }); return 'مكالماتك الخاصة منشورة على كل شاشة'; },
  s => { if (s.forge.design) s.forge.design.due += 2; applyFx(s, { army: -3 }); return 'حريق غامض في مصانع السلاح'; },
  s => { s.influence = clamp(s.influence - 1, 0, 10); return 'نواب يصوتون كأن أحدًا يملي عليهم'; },
];
/** Each month the least friendly neighbour may send someone. The interior ministry and the guard stand in the way. */
function stepSpies(s, watch) {
  const foes = NATIONS.filter(n => s.nations[n.id].relation < 45).sort((a, b) => s.nations[a.id].relation - s.nations[b.id].relation), foe = foes[0];
  if (!foe || rnd(s) > (0.05 + (45 - s.nations[foe.id].relation) * 0.0035) * pressure(s)) return;
  if (rnd(s) * 100 < 8 + s.intel.guard * 17 + watch * 3) { s.serial += 1; s.intel.spies = [{ id: s.serial, nation: foe.id, month: s.month }, ...s.intel.spies].slice(0, 5); report(s, `القبض على جاسوس لصالح ${foe.name}`); return; }
  s.intel.hits += 1; report(s, `عملية معادية: ${HARM[Math.floor(rnd(s) * HARM.length)](s)}. الأصابع تشير إلى ${foe.name}`);
}

const note = (s, o, text, won) => { s.intel.log = [{ month: s.month, nation: o.nation, op: o.op, text, won }, ...s.intel.log].slice(0, 12); };

/** Finishes operations that are due. `help` holds what other parts own: `steal`, `design`, and `watch`, the interior ministry's strength. */
export function stepIntel(s, help) {
  const due = s.intel.ops.filter(o => o.due <= s.month);
  s.intel.ops = s.intel.ops.filter(o => o.due > s.month);
  for (const o of due) {
    const n = s.nations[o.nation], { success, exposed } = odds(s, o.nation, o.op), won = rnd(s) * 100 < success, seen = rnd(s) * 100 < exposed;
    if (won) { OPS[o.op].run(s, n, help, o.nation); s.intel.wins += 1; s.intel.skill = clamp(s.intel.skill + 3); }
    note(s, o, won ? OPS[o.op].done : seen ? 'انكشف رجالك قبل أن يصلوا' : 'عاد رجالك بلا شيء، وبلا أثر', won);
    report(s, `ملف سري: ${OPS[o.op].name} في ${nationOf(o.nation).name}، ${won ? 'نجحت' : 'فشلت'}`);
    if (seen) { s.intel.net[o.nation] = Math.max(0, s.intel.net[o.nation] - 1); s.later.push({ month: s.month, fx: {}, post: 'security', event: 'exposed', nation: o.nation }); }
  }
  if (!s.shadow) stepSpies(s, help.watch);
}

/** The player's answer once a country shows the proof. A lie works better with a strong agency. */
export function answerExposed(s, act, id) {
  const n = s.nations[id], name = nationOf(id).name;
  if (act === 'own') { startWar(s, id); return; }
  if (act === 'amends') { s.treasury -= AMENDS; n.relation = clamp(n.relation - 6); return; }
  if (rnd(s) * 100 < 30 + skillOf(s) * 0.35) { n.relation = clamp(n.relation - 8); report(s, `${name} لا تملك دليلًا كافيًا، والعالم ينسى`); return; }
  const angry = n.relation < 34;
  n.relation = clamp(n.relation - 26); applyFx(s, { trust: -9, youth: -4, 'bloc:reform': -8 });
  chronicle(s, `انكشفت عمليتك السرية في ${name}`, 'war');
  if (angry && !s.war) startWar(s, id); else report(s, `فضيحة دولية: ${name} تنشر التسجيلات كاملة`);
}

const level = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
export const validIntel = s => !!s.intel && ['skill', 'trained', 'wins', 'hits'].every(k => Number.isFinite(s.intel[k])) && Array.isArray(s.intel.ops) && Array.isArray(s.intel.log)
  && s.intel.ops.every(o => Number.isFinite(o.due)) && [...s.intel.ops, ...s.intel.log].every(o => !!nationOf(o.nation) && Object.hasOwn(OPS, o.op))
  && NATIONS.every(n => level(s.intel.net[n.id], MAX_NET)) && level(s.intel.guard, MAX_GUARD) && s.intel.spies.every(p => Number.isFinite(p.id) && !!nationOf(p.nation));
