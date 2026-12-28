// Escalating crises, the opposition leader, yearly goals and badges.
import { LEVELS, CRISES, RIVALS, MOVES, FACE, GOALS, BADGES } from './trials.js';
import { approvalOf } from './data.js';
import { clamp, copy, rnd, between, need, applyFx, report, pressure } from './core.js';

export const crisisOf = id => CRISES.find(c => c.id === id);
export const newCrisis = (id, month) => ({ id, severity: 48, since: month, answered: false, used: {} });
const pickRival = s => ({ who: Math.floor(rnd(s) * RIVALS.length), support: 22, faced: -1, away: 0 });
export const rivalOf = s => RIVALS[s.rival.who];

export const freshDrama = s => ({ crisis: null, crises: { won: 0, lost: 0, last: 0 }, rival: pickRival(s), goals: [], verdict: null, badges: [] });

// ---------- Crises ----------

/** How much an answer lowers severity now: each repeat is a third weaker. */
export const cutOf = (s, i) => crisisOf(s.crisis.id).answers[i].cut * (1.08 - LEVELS[s.level].press * 0.13) * (2 / 3) ** (s.crisis.used[i] ?? 0);

export function cannotAnswer(s, i) {
  if (s.over) return 'انتهت اللعبة';
  const a = s.crisis && crisisOf(s.crisis.id).answers[i];
  if (!a) return 'لا أزمة الآن';
  if (s.crisis.answered) return 'اتخذت إجراءً هذا الشهر';
  if ((a.influence ?? 0) > s.influence) return `يحتاج ${a.influence} نفوذ`;
  return a.cost > s.treasury ? `يحتاج ${a.cost} مليار` : null;
}

export function answerCrisis(prev, i) {
  const why = cannotAnswer(prev, i);
  need(!why, why);
  const s = copy(prev), a = crisisOf(s.crisis.id).answers[i];
  s.treasury -= a.cost; s.influence -= a.influence ?? 0;
  s.crisis.severity -= cutOf(s, i);
  s.crisis.used[i] = (s.crisis.used[i] ?? 0) + 1;
  s.crisis.answered = true;
  applyFx(s, a.fx);
  report(s, `${crisisOf(s.crisis.id).name}: ${a.label}`);
  if (s.crisis.severity <= 0) endCrisis(s, true);
  return s;
}

function endCrisis(s, won) {
  const c = crisisOf(s.crisis.id);
  s.crisis = null; s.crises.last = s.month; s.crises[won ? 'won' : 'lost'] += 1;
  if (won) { applyFx(s, { influence: 2, trust: 5, youth: 3, workers: 3, retirees: 3 }); s.rival.support = clamp(s.rival.support - 5); report(s, `انتهت الأزمة: ${c.name}. الناس يتنفسون من جديد`); return; }
  applyFx(s, c.collapse); s.rival.support = clamp(s.rival.support + 12);
  report(s, `كارثة: ${c.name} خرج عن السيطرة`);
}

function stepCrisis(s) {
  const press = pressure(s);
  if (s.crisis) {
    const c = crisisOf(s.crisis.id), k = clamp(s.crisis.severity, 0, 100) / 100;
    applyFx(s, Object.fromEntries(Object.entries(c.hurt).map(([key, v]) => [key, v * k])));
    s.crisis.severity += (s.crisis.answered ? 5 : 10) * (0.72 + press * 0.28) + between(s, -2, 4);
    s.crisis.answered = false;
    if (s.crisis.severity >= 100) endCrisis(s, false);
    return;
  }
  if (s.script) { const id = s.script.crises[s.month]; if (id) { s.crisis = newCrisis(id, s.month); report(s, `أزمة كبرى: ${crisisOf(id).name}`); } return; }
  if (s.month < 5 || s.month - s.crises.last < 5 || rnd(s) > 0.085 * press) return;
  const bag = CRISES.map(c => [c, c.w(s)]); let r = rnd(s) * bag.reduce((a, x) => a + x[1], 0);
  const c = bag.find(x => (r -= x[1]) < 0)?.[0] ?? CRISES[0];
  s.crisis = newCrisis(c.id, s.month);
  report(s, `أزمة كبرى: ${c.name}`);
}

// ---------- Opposition ----------

/** Share of the vote: approval minus what a strong opponent takes. */
export const voteFor = s => clamp(approvalOf(s) - Math.max(0, s.rival.support - 30) * 0.45);

export function cannotFace(s, kind) {
  const f = Object.hasOwn(FACE, kind) && FACE[kind];
  if (!f) return 'خطوة غير معروفة';
  if (s.over) return 'انتهت اللعبة';
  if (s.rival.away > s.month) return 'هو في السجن الآن';
  if (s.rival.faced === s.month) return 'مواجهة واحدة في الشهر';
  return f.influence > s.influence ? `يحتاج ${f.influence} نفوذ` : null;
}

export function faceRival(prev, kind) {
  const why = cannotFace(prev, kind);
  need(!why, why);
  const s = copy(prev), v = s.rival, { name } = rivalOf(s), shift = d => { v.support = clamp(v.support + d, 3, 90); };
  s.influence -= FACE[kind].influence; v.faced = s.month;
  if (kind === 'debate') {
    const win = rnd(s) < clamp(0.2 + s.metrics.trust / 220 + (approvalOf(s) - 45) / 90, 0.1, 0.88);
    shift(win ? -11 : 8); applyFx(s, win ? { trust: 4, youth: 2 } : { trust: -3 });
    report(s, win ? `فزت بالمناظرة أمام ${name}` : `${name} يتفوق في المناظرة، والمقطع ينتشر`);
  }
  if (kind === 'probe') {
    const found = rnd(s) < 0.55 - s.metrics.corruption / 250;
    shift(found ? -14 : 7); applyFx(s, found ? { corruption: -1 } : { trust: -4, youth: -2 });
    report(s, found ? `فضيحة تمويل تهز حملة ${name}` : `التحقيق مع ${name} يظهر كانتقام سياسي`);
  }
  if (kind === 'post') { shift(-16); applyFx(s, { 'bloc:guard': -5, 'bloc:market': -4, corruption: 1 }); report(s, `${name} يقبل رئاسة لجنة وطنية ويخفف لهجته`); }
  if (kind === 'arrest') {
    shift(-24); v.away = s.month + 4;
    applyFx(s, { trust: -12, youth: -9, workers: -4, 'bloc:reform': -16 });
    report(s, `اعتقال ${name} عند الفجر`);
  }
  return s;
}

function stepRival(s) {
  if (s.shadow) return; // the player is the opposition
  const v = s.rival, press = pressure(s), { name } = rivalOf(s);
  if (v.away && s.month >= v.away) { v.away = 0; v.support = clamp(v.support + 24, 3, 90); applyFx(s, { youth: -3 }); report(s, `خروج ${name} من السجن وسط حشود كبيرة`); }
  if (v.away) { v.support = clamp(v.support + 0.6, 3, 90); return; }
  v.support = clamp(v.support + (50 - approvalOf(s)) * 0.07 + (s.metrics.corruption - 32) * 0.02 + press * 0.35 + (30 - v.support) * 0.02, 3, 90);
  if (s.month > 2 && rnd(s) < 0.2 + press * 0.1) {
    const m = MOVES[Math.floor(rnd(s) * MOVES.length)];
    applyFx(s, Object.fromEntries(Object.entries(m.fx).map(([k, d]) => [k, d * (0.6 + press * 0.4)])));
    v.support = clamp(v.support + m.gain * (0.6 + press * 0.3), 3, 90);
    report(s, m.text);
  }
}

// ---------- Yearly goals and badges ----------

export const goalOf = id => GOALS.find(g => g.id === id);
export const goalMet = (s, g) => (goalOf(g.id).up ? goalOf(g.id).now(s) >= g.target : goalOf(g.id).now(s) <= g.target);
/** How far a goal has come, from 0 to 100. */
export const goalProgress = (s, g) => (goalMet(s, g) ? 100 : goalOf(g.id).keep ? clamp((goalOf(g.id).up ? goalOf(g.id).now(s) / g.target : g.target / goalOf(g.id).now(s)) * 100) : g.target === g.from ? 100 : clamp(((goalOf(g.id).now(s) - g.from) / (g.target - g.from)) * 100));

export function setGoals(s) {
  const pool = GOALS.slice(), k = 0.75 + pressure(s) * 0.25; s.goals = [];
  while (s.goals.length < 3 && pool.length) {
    const g = pool.splice(Math.floor(rnd(s) * pool.length), 1)[0], from = g.now(s), target = g.make(s, k);
    if (g.keep || (g.up ? target > from : target < from)) s.goals.push({ id: g.id, from, target });
  }
}

function judgeYear(s) {
  const met = s.goals.filter(g => goalMet(s, g)).length;
  s.verdict = { year: s.month / 12, met, missed: 3 - met, grade: 'DCBA'[met] };
  applyFx(s, met ? { treasury: met * 30, influence: met, trust: met * 2 } : {});
  if (met < 2) { applyFx(s, { youth: -4, workers: -4, business: -3, retirees: -3 }); s.rival.support = clamp(s.rival.support + 6, 3, 90); }
  report(s, `حصاد السنة ${s.verdict.year}: تحقق ${met} من 3 أهداف`);
  setGoals(s);
}

export function stepDrama(s) {
  stepCrisis(s); stepRival(s);
  if (s.month % 12 === 0) judgeYear(s);
  const f = { approval: approvalOf(s) };
  for (const b of BADGES) if (!s.badges.includes(b.id) && b.when(s, f)) { s.badges.push(b.id); applyFx(s, { influence: 1 }); report(s, `وسام جديد: ${b.name}`); }
}

export function validDrama(s) {
  const num = (o, ks) => ks.every(k => Number.isFinite(o[k]));
  return (s.crisis === null || (!!crisisOf(s.crisis.id) && num(s.crisis, ['severity', 'since']) && !!s.crisis.used)) && num(s.crises, ['won', 'lost', 'last'])
    && !!RIVALS[s.rival.who] && num(s.rival, ['support', 'faced', 'away'])
    && Array.isArray(s.goals) && s.goals.every(g => goalOf(g.id) && num(g, ['from', 'target'])) && Array.isArray(s.badges) && s.badges.every(id => BADGES.some(b => b.id === id))
    && (s.verdict === null || num(s.verdict, ['year', 'met', 'missed']));
}
