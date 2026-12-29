// Playing the other side: the government runs itself, and the player leads the opposition to the next election.
import { GROUPS, BLOCS, CONCERNS, TECHS } from './data.js';
import { LEVELS } from './trials.js';
import * as G from './engine.js';
import { nationOf } from './world.js';
import { cannotAnswer, answerCrisis } from './drama.js';
import { clamp, copy, need, rnd, applyFx, report, goodness, reign } from './core.js';

export const ACTS = 3, CAMPAIGN = 24;
export function newShadow({ name, level = 'normal', seed = 1, preset = 'riwa' } = {}) {
  const s = G.newGame({ mode: 'shadow', level: 'easy', seed, preset, purse: 'own' });
  s.rival.support = 20;
  s.shadow = { name: String(name ?? '').trim().slice(0, 30) || 'زعيم المعارضة', level: Object.hasOwn(LEVELS, level) ? level : 'normal', money: 22, heat: 8, credit: 50, jail: 0, jailed: 0, acts: ACTS, used: [], decision: null, log: [] };
  return s;
}

/** Difficulty weighs on the opposition, not on the government it faces. */
const hard = s => LEVELS[s.shadow.level].press;
const groupKeys = Object.keys(GROUPS), blocKeys = Object.keys(BLOCS);
/** Actions: price in money, what they do, and how much police attention they bring. */
export const MOVES_OUT = {
  rally: { name: 'مهرجان في الساحة', money: 9, heat: 12, note: 'أقوى حين يكون الشارع غاضبًا', run: s => gain(s, 2 + (56 - G.approval(s)) * 0.16, { youth: -2, workers: -1 }) },
  dig: { name: 'كشف ملف فساد', money: 5, heat: 6, note: 'ينجح أكثر كلما زاد فساد الحكومة', run: s => (rnd(s) < 0.2 + s.metrics.corruption / 90 ? (credit(s, 5), gain(s, 7, { trust: -4, 'bloc:reform': -4 })) : (credit(s, -9), gain(s, -2))) },
  plan: { name: 'برنامج بديل بالأرقام', money: 6, heat: 0, note: 'يبني المصداقية ببطء', run: s => { credit(s, 9); return gain(s, 1.5); } },
  media: { name: 'مقابلة طويلة على الهواء', money: 5, heat: 2, note: 'أثرها من حرية الإعلام', run: s => gain(s, s.metrics.trust / 13) },
  strike: { name: 'تنظيم إضراب', money: 10, heat: 16, note: 'يؤلم الحكومة والناس معًا', run: s => { credit(s, -4); return gain(s, s.groups.workers < 50 ? 6 : 1, { economy: -2, services: -3, business: -2 }); } },
  funds: { name: 'عشاء لجمع التبرعات', money: -16, heat: 1, note: 'مال أكثر، وأسئلة أكثر', run: s => { credit(s, -4); return 0; } },
  quiet: { name: 'الابتعاد عن الأضواء', money: 0, heat: -20, note: 'تهدأ عين الأمن عنك', run: s => gain(s, -1) },
};
function gain(s, d, fx = {}) { const v = d > 0 ? d * 0.82 * (0.35 + s.shadow.credit / 85) * (s.rival.support > 62 ? 0.13 : s.rival.support > 50 ? 0.28 : s.rival.support > 36 ? 0.6 : 1) / hard(s) ** 0.45 : d; s.rival.support = clamp(s.rival.support + v, 3, 92); applyFx(s, fx); return v; }
const credit = (s, d) => { s.shadow.credit = clamp(s.shadow.credit + d); };

function spend(prev, key, money = 0) {
  const why = cannotAct(prev, key, money);
  need(!why, why);
  const s = copy(prev), o = s.shadow; o.money -= money; o.acts -= 1; o.used.push(key); return s;
}
export function cannotAct(s, key, money = 0) {
  const o = s.shadow;
  if (s.over || !o) return 'انتهت الحملة';
  if (o.jail > 0) return `أنت في السجن، بقي ${o.jail === 1 ? 'شهر واحد' : 'شهران'}`;
  if (o.used.includes(key)) return 'فعلتها هذا الشهر';
  if (o.acts <= 0) return 'انتهت تحركاتك هذا الشهر';
  return money > o.money ? `يحتاج ${money} مليونًا` : null;
}
const note = (s, text, d) => { s.shadow.log = [{ month: s.month, text, d: Math.round((d ?? 0) * 10) / 10 }, ...s.shadow.log].slice(0, 20); };

export function move(prev, id) {
  need(Object.hasOwn(MOVES_OUT, id), 'تحرك غير معروف');
  const m = MOVES_OUT[id], s = spend(prev, id, Math.max(0, m.money));
  if (m.money < 0) s.shadow.money -= m.money;
  s.shadow.heat = clamp(s.shadow.heat + m.heat);
  note(s, m.name, m.run(s)); return s;
}
/** Visiting a group works best when the government has made it unhappy. */
export function visitGroup(prev, g) {
  need(Object.hasOwn(GROUPS, g), 'فئة غير معروفة');
  const s = spend(prev, `visit`, 3); note(s, `زيارة ${GROUPS[g].of}`, gain(s, (58 - s.groups[g]) * 0.22, { [g]: -2 })); return s;
}
export function courtBloc(prev, b) {
  need(Object.hasOwn(BLOCS, b), 'كتلة غير معروفة');
  const s = spend(prev, 'bloc', 7); note(s, `استمالة نواب من ${BLOCS[b].of}`, gain(s, 1.5 + (52 - s.blocs[b]) * 0.08, { [`bloc:${b}`]: -7 })); return s;
}
/** Topics for a speech: the closer to what really hurts, the better it lands. */
export const topics = s => [...new Map(CONCERNS.map(c => [c.title, { title: c.title, say: c.say, level: c.level(s) }])).values()];
export function speech(prev, title) {
  const list = topics(prev), t = list.find(x => x.title === title);
  need(t, 'موضوع غير معروف');
  const s = spend(prev, 'speech', 2), worst = Math.max(...list.map(x => x.level)), hit = t.level >= worst - 4 ? 5.5 : t.level > 8 ? 2.5 : t.level > 0 ? 0.5 : -2;
  if (hit > 5) credit(s, 3); if (hit < 0) credit(s, -5);
  s.shadow.heat = clamp(s.shadow.heat + 3);
  note(s, `خطاب: ${title}${hit > 5 ? '. أصبت ما يؤلم الناس' : hit < 0 ? '. لم يهتم أحد' : ''}`, gain(s, hit)); return s;
}

export const REPLIES = { attack: 'مهاجمة القرار', back: 'تأييد القرار بشجاعة', offer: 'طرح حل أفضل' };
/** Answering what the government just did. Attacking a good decision, or backing a bad one, costs credibility. */
export function respond(prev, how) {
  const d = prev.shadow?.decision;
  need(d && Object.hasOwn(REPLIES, how), 'لا قرار للرد عليه');
  const s = spend(prev, 'respond', how === 'offer' ? 4 : 0), bad = d.quality < 0; let v;
  if (how === 'attack') { v = bad ? 5 : -2; credit(s, bad ? 3 : -7); s.shadow.heat = clamp(s.shadow.heat + 5); }
  if (how === 'back') { v = bad ? -4 : 1.5; credit(s, bad ? -8 : 8); }
  if (how === 'offer') { v = 2; credit(s, 5); }
  note(s, `${REPLIES[how]}: ${d.title}`, gain(s, v)); return s;
}

// Support in the street that gives an even race, by difficulty: harder rulers use the state against you.
const NEED = { easy: 45, normal: 53, hard: 58, legend: 63 };
/** Expected share of the vote for the player. */
export const share = s => clamp(50 + (s.rival.support - NEED[s.shadow.level]) * 1.1 + (42 - G.approval(s)) * 0.35);
export const monthsLeft = s => CAMPAIGN - reign(s);

/** The government decides by itself: usually sensibly, sometimes badly. */
function govern(s) {
  if (s.event) {
    const e = G.eventOf(s), worth = e.choices.map((c, i) => [i, Object.entries(c.fx).reduce((a, [k, d]) => a + (k.startsWith('loyal') || k === 'influence' ? 0 : k === 'treasury' ? d * 0.4 : goodness(k, d)), 0)]).sort((a, b) => b[1] - a[1]), r = rnd(s), [i, quality] = worth[r < 0.4 ? 0 : r < 0.75 ? 1 : 2];
    const title = e.title.replace('{وزير}', s.ministers[s.event.post]?.name ?? '').replace('{جارة}', nationOf(s.event.nation)?.name ?? 'دولة مجاورة').replace('{كتلة}', 'الشركاء').replace('{إقليم}', 'بعيد').replace(/\{[^}]+\}/g, 'إحدى الوزارات');
    s = G.choose(s, i); if (s.over) return s;
    s.shadow.decision = { title, label: e.choices[i].label, quality };
  } else s.shadow.decision = null;
  if (s.crisis && rnd(s) < 0.85) { const i = [0, 1, 2].find(k => !cannotAnswer(s, k)); if (i !== undefined) s = answerCrisis(s, i); }
  if (!s.research) { const t = TECHS.find(x => !s.techs.includes(x.id) && (!x.needs || s.techs.includes(x.needs))); if (t) s = G.research(s, t.id); }
  if (reign(s) % 2 && !G.cannot(s, 'speech')) s = G.act(s, 'speech');
  if (s.treasury < 20 && s.tax < 34) s = G.setTax(s, s.tax + 2);
  return s;
}

export function shadowMonth(prev) {
  need(prev.shadow && !prev.over, 'انتهت الحملة');
  let s = govern(copy(prev));
  if (!s.over) s = G.nextMonth({ ...s, event: null });
  const o = s.shadow, before = s.rival.support;
  o.acts = ACTS; o.used = []; o.money += 6 + s.rival.support * 0.14; o.heat = clamp(o.heat - 4 + (s.rival.support > 45 ? 3 : 0));
  s.rival.support = clamp(before + (50 - G.approval(s)) * 0.04 + (o.credit - 50) * 0.02 - (before - 20) * 0.055, 3, 92);
  if (o.jail > 0) { o.jail -= 1; s.rival.support = clamp(s.rival.support + 2.5, 3, 92); if (!o.jail) { o.heat = 25; note(s, 'خرجت من السجن وسط الحشود', 5); } } else if (o.heat >= 75 && rnd(s) < 0.55) {
    o.jailed += 1; o.jail = 2; o.acts = 0; note(s, 'اعتقلوك عند الفجر', 0); report(s, `اعتقال ${o.name}`);
  } else if (rnd(s) < 0.2 + hard(s) * 0.1) {
    const hit = [['الحكومة تنشر تسجيلًا قديمًا لك', { credit: -7 }, -3], ['الأمن يفتش مقر حزبك', { heat: 9 }, 1], ['الحاكم يتبنى فكرة من برنامجك', {}, -3], ['نائب من حزبك ينشق إلى الحكومة', { credit: -4 }, -2]][Math.floor(rnd(s) * 4)];
    credit(s, hit[1].credit ?? 0); o.heat = clamp(o.heat + (hit[1].heat ?? 0)); s.rival.support = clamp(s.rival.support + hit[2], 3, 92); note(s, hit[0], hit[2]);
  }
  const end = (type, win = false) => { s.over = { type, win }; };
  if (o.jailed >= 3) end('exiled');
  else if (s.over) { const was = s.over.type; end(rnd(s) < (s.rival.support - 22) / 40 ? 'crowned' : 'passed'); s.over.win = s.over.type === 'crowned'; s.over.after = was; } else if (reign(s) >= CAMPAIGN) { s.lastVote = Math.round(clamp(share(s) + (rnd(s) - 0.5) * 4) * 10) / 10; end(s.lastVote >= 50 ? 'crowned' : 'beaten', s.lastVote >= 50); }
  return s;
}
export { groupKeys, blocKeys };
