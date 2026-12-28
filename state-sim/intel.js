// The intelligence agency: secret operations abroad, and what happens when one is exposed.
import { clamp, copy, need, rnd, applyFx, report, chronicle } from './core.js';
import { nationOf, startWar } from './world.js';

export const MONTHS = 2, MAX_OPS = 2, TRAINING = { cost: 20, skill: 8 }, AMENDS = 45;
export const freshIntel = () => ({ skill: 35, trained: -1, wins: 0, ops: [], log: [] });

// `hard` lowers the chance of success, `risk` raises the chance of being exposed.
export const OPS = {
  steal: { name: 'سرقة بحث', cost: 18, hard: 6, risk: 1, note: 'يقفز بحثك الحالي 60%', done: 'وصلت الملفات في حقيبة طبيب أسنان', run: (s, n, h) => h.steal(s) },
  back: { name: 'دعم المعارضة', cost: 25, hard: 10, risk: 1.2, note: 'قوتها −12، ولا إنذارات من الجيران لمدة سنة', done: 'امتلأت ساحات عاصمتهم بالمتظاهرين', run: (s, n) => { n.power = clamp(n.power - 12, 12); s.seen.ultimatum = s.month; } },
  uncover: { name: 'كشف مؤامرة', cost: 12, hard: 0, risk: 0.7, note: 'يفضح من يتآمر عليك في الداخل، والأمن +5', done: 'عميلهم في قصرك كان يحضّر قهوتك', run: s => { if (s.plot) { s.plot.known = true; s.plot.progress = Math.max(0, s.plot.progress - 30); } applyFx(s, { security: 5, threat: -6 }); } },
  sabotage: { name: 'تخريب مصانع السلاح', cost: 30, hard: 16, risk: 1.5, note: 'قوتها −20', done: 'توقفت خطوط الإنتاج لديهم ليلة العيد الوطني', run: (s, n) => { n.power = clamp(n.power - 20, 12); } },
  file: { name: 'ملف على حاكمهم', cost: 22, hard: 12, risk: 1.1, note: 'العلاقة +20 فجأة', done: 'صار حاكمهم لطيفًا معك على غير عادته', run: (s, n) => { n.relation = clamp(n.relation + 20); } },
};

/** Chances in percent, shown to the player before they decide. */
export function odds(s, id, op) {
  const o = OPS[op], skill = s.intel.skill;
  return { success: Math.round(clamp(46 + skill * 0.5 - o.hard - s.nations[id].power * 0.12, 5, 95)), exposed: Math.round(clamp((34 - skill * 0.26) * o.risk, 3, 60)) };
}

export function cannotLaunch(s, id, op) {
  if (s.over) return 'انتهت اللعبة';
  if (!nationOf(id) || !Object.hasOwn(OPS, op)) return 'عملية غير معروفة';
  if (s.intel.ops.some(o => o.nation === id)) return 'لديك عملية جارية هناك';
  if (s.intel.ops.length >= MAX_OPS) return 'عمليتان في وقت واحد كحد أقصى';
  return OPS[op].cost > s.treasury ? `يحتاج ${OPS[op].cost} مليار` : null;
}
export function launch(prev, id, op) {
  const why = cannotLaunch(prev, id, op);
  need(!why, why);
  const s = copy(prev);
  s.treasury -= OPS[op].cost; s.intel.ops.push({ nation: id, op, due: s.month + MONTHS });
  return s;
}

export const cannotTrain = s => (s.over ? 'انتهت اللعبة' : s.intel.trained === s.month ? 'مرة واحدة في الشهر' : s.intel.skill >= 100 ? 'الجهاز في أعلى كفاءة' : s.treasury < TRAINING.cost ? `يحتاج ${TRAINING.cost} مليار` : null);
export function train(prev) {
  const why = cannotTrain(prev);
  need(!why, why);
  const s = copy(prev);
  s.treasury -= TRAINING.cost; s.intel.trained = s.month; s.intel.skill = clamp(s.intel.skill + TRAINING.skill); return s;
}

const note = (s, o, text, won) => { s.intel.log = [{ month: s.month, nation: o.nation, op: o.op, text, won }, ...s.intel.log].slice(0, 12); };

/** Finishes operations that are due. `help.steal` belongs to the engine, which owns research. */
export function stepIntel(s, help) {
  const due = s.intel.ops.filter(o => o.due <= s.month);
  s.intel.ops = s.intel.ops.filter(o => o.due > s.month);
  for (const o of due) {
    const n = s.nations[o.nation], { success, exposed } = odds(s, o.nation, o.op), won = rnd(s) * 100 < success, seen = rnd(s) * 100 < exposed;
    if (won) { OPS[o.op].run(s, n, help); s.intel.wins += 1; s.intel.skill = clamp(s.intel.skill + 3); }
    note(s, o, won ? OPS[o.op].done : seen ? 'انكشف رجالك قبل أن يصلوا' : 'عاد رجالك بلا شيء، وبلا أثر', won);
    report(s, `ملف سري: ${OPS[o.op].name} في ${nationOf(o.nation).name}، ${won ? 'نجحت' : 'فشلت'}`);
    if (seen) s.later.push({ month: s.month, fx: {}, post: 'security', event: 'exposed', nation: o.nation });
  }
}

/** The player's answer once a country shows the proof. A lie works better with a strong agency. */
export function answerExposed(s, act, id) {
  const n = s.nations[id], name = nationOf(id).name;
  if (act === 'own') { startWar(s, id); return; }
  if (act === 'amends') { s.treasury -= AMENDS; n.relation = clamp(n.relation - 6); return; }
  if (rnd(s) * 100 < 30 + s.intel.skill * 0.35) { n.relation = clamp(n.relation - 8); report(s, `${name} لا تملك دليلًا كافيًا، والعالم ينسى`); return; }
  const angry = n.relation < 34;
  n.relation = clamp(n.relation - 26); applyFx(s, { trust: -9, youth: -4, 'bloc:reform': -8 });
  chronicle(s, `انكشفت عمليتك السرية في ${name}`, 'war');
  if (angry && !s.war) startWar(s, id); else report(s, `فضيحة دولية: ${name} تنشر التسجيلات كاملة`);
}

export const validIntel = s => !!s.intel && ['skill', 'trained', 'wins'].every(k => Number.isFinite(s.intel[k])) && Array.isArray(s.intel.ops) && Array.isArray(s.intel.log)
  && s.intel.ops.every(o => Number.isFinite(o.due)) && [...s.intel.ops, ...s.intel.log].every(o => !!nationOf(o.nation) && Object.hasOwn(OPS, o.op));
