// The ruler as a person: health, stress, family, a buried secret, and the little time that is left.
import { CARE, SECRETS, SCENES } from './lifedata.js';
import { clamp, copy, sum, rnd, between, need, playable, applyFx, report, pressure, chronicle } from './core.js';
import { approvalOf } from './data.js';

export const STEPS = 2, SCENE_MONTHS = 2;
const LIFE = ['health', 'stress', 'spouse', 'kids'];

export const freshLife = (look = 'man') => ({ look, health: 82, stress: 28, spouse: 68, kids: 66, alone: false, secret: null, scene: null, later: [], seen: {}, steps: STEPS, spent: [], log: [] });
export const spouseName = s => (s.life.look === 'woman' ? 'آدم' : 'ليلى');
export const sceneOf = s => (s.life.scene ? SCENES.find(x => x.id === s.life.scene.id) : null);

/** Applies mixed effects: `l:` keys belong to the ruler's life, the rest to the state. */
export function applyLife(s, fx) {
  const state = {}, v = s.life;
  for (const [key, d] of Object.entries(fx)) {
    if (!key.startsWith('l:')) { state[key] = d; continue; }
    const id = key.slice(2);
    if (id === 'risk') { if (v.secret?.state === 'hidden') v.secret.risk = clamp(v.secret.risk + d); } else if (id === 'rival') s.rival.support = clamp(s.rival.support + d, 3, 90);
    else if (id === 'spouse' && v.alone) continue;
    else v[id] = clamp(v[id] + d);
  }
  applyFx(s, state);
}

const remember = (s, text) => { s.life.log = [{ month: s.month, text }, ...s.life.log].slice(0, 30); };

// ---------- The secret ----------

export function chooseSecret(prev, id) {
  playable(prev);
  need(Object.hasOwn(SECRETS, id) && !prev.life.secret, 'اخترت ماضيك من قبل');
  const s = copy(prev);
  s.life.secret = { id, risk: 12, state: 'hidden', told: [] };
  applyFx(s, SECRETS[id].gift);
  return s;
}

function confess(s) {
  const x = s.life.secret; if (x?.state !== 'hidden') return;
  const w = SECRETS[x.id].weight;
  x.state = 'confessed';
  applyFx(s, { trust: -7 * w, youth: -4 * w, workers: -4 * w, retirees: -5 * w, 'bloc:guard': -5 * w });
  s.later.push({ month: s.month + 4, fx: { trust: 12, youth: 6, workers: 5, retirees: 6 }, post: 'media' }); // honesty is slow to pay
  report(s, `اعتراف على الهواء: ${SECRETS[x.id].name}`); chronicle(s, `اعترفت للناس بسرك: ${SECRETS[x.id].name}`, 'secret');
}

function expose(s) {
  const x = s.life.secret; if (x?.state !== 'hidden') return;
  const w = SECRETS[x.id].weight;
  x.state = 'exposed';
  applyFx(s, { trust: -20 * w, youth: -11 * w, workers: -9 * w, retirees: -11 * w, business: -6 * w, 'bloc:reform': -14 * w, 'bloc:guard': -10 * w });
  s.rival.support = clamp(s.rival.support + 14 * w, 3, 90); s.life.stress = clamp(s.life.stress + 22);
  report(s, `الفضيحة على الصفحة الأولى: ${SECRETS[x.id].name}`); chronicle(s, `انكشف سرك: ${SECRETS[x.id].name}`, 'secret');
}

// ---------- Scenes ----------

export function cannotLive(s, i) {
  if (s.over) return 'انتهت اللعبة';
  const c = sceneOf(s)?.choices[i];
  if (!c) return 'لا موقف ينتظرك';
  if (-(c.fx.influence ?? 0) > s.influence) return `يحتاج ${-c.fx.influence} نفوذ`;
  return -(c.fx.treasury ?? 0) > s.treasury ? `يحتاج ${-c.fx.treasury} مليار` : null;
}

export function live(prev, i) {
  const why = cannotLive(prev, i);
  need(!why, why);
  const s = copy(prev), x = sceneOf(s), c = x.choices[i];
  applyLife(s, c.fx);
  if (c.act === 'confess') confess(s);
  if (c.act === 'expose') expose(s);
  if (c.act === 'alone') { s.life.alone = true; s.life.spouse = 0; }
  if (c.act === 'reveal' && s.plot) { s.plot.known = true; report(s, `التحقيق يقود إلى مكتب ${s.ministers[s.plot.leader].name}`); }
  if (c.next) s.life.later.push({ month: s.month + c.next.in, id: c.next.id });
  s.life.scene = null;
  remember(s, `${x.title}: ${c.label}`); chronicle(s, `${x.title}: ${c.label}`, 'family');
  return s;
}

function bringScene(s, id) { s.life.scene = { id, month: s.month }; s.life.seen[id] = s.month; }

// ---------- Private time ----------

export function cannotCare(s, id) {
  if (s.over) return 'انتهت اللعبة';
  const a = CARE.find(x => x.id === id), v = s.life;
  if (!a) return 'نشاط غير معروف';
  if (id === 'trace' && v.secret?.state !== 'hidden') return 'لا سر تخفيه الآن';
  if (v.spent.includes(id)) return 'فعلتها هذا الشهر';
  if (v.steps <= 0) return 'لا وقت لك هذا الشهر';
  return -(a.fx.influence ?? 0) > s.influence ? `يحتاج ${-a.fx.influence} نفوذ` : null;
}

export function care(prev, id) {
  const why = cannotCare(prev, id);
  need(!why, why);
  const s = copy(prev), a = CARE.find(x => x.id === id);
  applyLife(s, a.fx);
  s.life.steps -= 1; s.life.spent.push(id);
  remember(s, a.label);
  return s;
}

// ---------- Every month ----------

export function stepLife(s) {
  if (s.shadow) return;
  const v = s.life, press = pressure(s);
  v.steps = STEPS; v.spent = [];
  const load = 26 + press * 8 + (s.crisis ? 12 : 0) + (s.war ? 15 : 0) + (approvalOf(s) < 45 ? 9 : 0) + (v.alone ? 8 : 0) - (v.spouse > 70 ? 6 : 0);
  v.stress = clamp(v.stress + (load - v.stress) * 0.13 + between(s, -1.5, 1.5));
  v.health = clamp(v.health + (52 - v.stress) * 0.055 - 0.35);
  v.spouse = v.alone ? 0 : clamp(v.spouse - 1.4); v.kids = clamp(v.kids - 1.1);
  if (v.health <= 0) { s.over = { type: 'died', win: false }; return; }
  const x = v.secret;
  if (x?.state === 'hidden') {
    x.risk = clamp(x.risk + 0.7 * press + s.rival.support * 0.018 + (s.laws.includes('press_law') ? 0.6 : 0));
    if (x.risk >= 100) expose(s);
  }
  if (v.scene) {
    if (s.month - v.scene.month < SCENE_MONTHS) return;
    const old = sceneOf(s); applyLife(s, old.silent); remember(s, `${old.title}: لم تفعل شيئًا`); chronicle(s, `${old.title}: لم تفعل شيئًا`, 'family');
    v.scene = null;
  }
  const due = v.later.find(l => l.month <= s.month);
  if (due) { v.later = v.later.filter(l => l !== due); return bringScene(s, due.id); }
  const stage = x?.state === 'hidden' && SCENES.find(c => c.at && x.risk >= c.at && !x.told.includes(c.id));
  if (stage) { x.told.push(stage.id); return bringScene(s, stage.id); }
  if (rnd(s) > 0.5) return;
  const bag = SCENES.filter(c => !c.at && !c.chained && (v.seen[c.id] === undefined || (['doctor', 'faint', 'anniversary', 'leaving'].includes(c.id) && s.month - v.seen[c.id] >= 9))).map(c => [c, c.w(s)]).filter(c => c[1] > 0);
  let r = rnd(s) * sum(bag.map(c => c[1]));
  const next = bag.find(c => (r -= c[1]) < 0)?.[0];
  if (next) bringScene(s, next.id);
}

export function validLife(s) {
  const v = s.life, num = Number.isFinite;
  return !!v && LIFE.every(k => num(v[k])) && num(v.steps) && ['man', 'woman'].includes(v.look) && (v.scene === null || !!sceneOf(s)) && Array.isArray(v.spent)
    && (v.secret === null || (Object.hasOwn(SECRETS, v.secret.id) && num(v.secret.risk) && ['hidden', 'confessed', 'exposed'].includes(v.secret.state) && Array.isArray(v.secret.told)))
    && v.later.every(l => num(l.month) && SCENES.some(c => c.id === l.id)) && [...v.log, ...s.chronicle].every(x => typeof x.text === 'string' && num(x.month)) && !!v.seen;
}
