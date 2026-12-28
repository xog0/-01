import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../engine.js';
import * as W from '../world.js';
import * as D from '../drama.js';
import { CRISES, NATIONS, LEVELS, GOALS, BADGES, MOVES } from '../trials.js';
import { METRICS, GROUPS, BLOCS, TECHS } from '../data.js';

const game = (o = {}) => ({ ...G.newGame({ mode: 'open', seed: 7, ...o }), event: null, influence: 10 });
const month = s => ({ ...G.nextMonth({ ...s, event: null }), event: null, over: null });
const known = k => k in METRICS || k in GROUPS || ['treasury', 'influence'].includes(k) || (k.startsWith('bloc:') && k.slice(5) in BLOCS);
const nation = NATIONS[0].id;
const atWar = (o = {}) => ({ ...game(), war: { nation, front: 0, plan: 'hold', since: 0, armed: false, ...o } });

test('content is consistent', () => {
  assert.ok(CRISES.length >= 7 && NATIONS.length === 4 && GOALS.length >= 8 && BADGES.length >= 12);
  for (const c of CRISES) { assert.ok(c.answers.length >= 3); for (const fx of [c.hurt, c.collapse, ...c.answers.map(a => a.fx)]) assert.ok(Object.keys(fx).every(known), c.id); }
  for (const m of MOVES) assert.ok(Object.keys(m.fx).every(known), m.id);
});

test('harder levels push harder, and pressure grows with time', () => {
  const p = level => G.pressure(game({ level }));
  assert.ok(p('easy') < p('normal') && p('normal') < p('hard') && p('hard') < p('legend'));
  assert.ok(G.pressure({ ...game(), month: 48 }) > G.pressure(game()));
  assert.equal(game({ level: 'x' }).level, 'normal');
  assert.equal(G.setLevel(game(), 'legend').level, 'legend');
});

test('a crisis escalates when ignored and ends in disaster', () => {
  let s = { ...game(), crisis: D.newCrisis('plague', 0) }; const before = s.crisis.severity;
  s = month(s); assert.ok(s.crisis.severity > before);
  for (let i = 0; i < 24 && s.crisis; i++) s = month(s);
  assert.equal(s.crisis, null); assert.equal(s.crises.lost, 1);
});

test('steady answers contain a crisis, one answer a month, weaker when repeated', () => {
  let s = { ...game(), treasury: 1000, crisis: D.newCrisis('plague', 0) };
  const n = D.answerCrisis(s, 0); assert.ok(n.crisis.severity < s.crisis.severity && n.treasury < s.treasury);
  assert.ok(D.cannotAnswer(n, 1));
  assert.ok(D.cutOf({ ...n, crisis: { ...n.crisis, answered: false } }, 0) < D.cutOf(s, 0));
  for (let i = 0; i < 20 && s.crisis; i++) { const k = s.crisis ? [0, 1, 2].sort((a, b) => D.cutOf(s, b) - D.cutOf(s, a)).find(k => !D.cannotAnswer(s, k)) : -1; if (k >= 0) s = D.answerCrisis(s, k); s = { ...month({ ...s, influence: 10 }), influence: 10 }; }
  assert.equal(s.crises.won, 1);
});

test('neighbours: gifts warm relations, pacts pay, alliances need trust, one move a month', () => {
  const s = { ...game(), treasury: 500 }, g = W.deal(s, nation, 'gift');
  assert.ok(g.nations[nation].relation > s.nations[nation].relation);
  assert.ok(W.cannotDeal(g, nation, 'gift'));
  assert.ok(W.cannotDeal({ ...s, nations: { ...s.nations, [nation]: { ...s.nations[nation], relation: 20 } } }, nation, 'pact'));
  const warm = { ...s, nations: { ...s.nations, [nation]: { ...s.nations[nation], relation: 90 } } }, p = W.deal(warm, nation, 'pact');
  assert.ok(G.forecast(p).net > G.forecast(warm).net);
  assert.equal(W.deal(warm, nation, 'ally').nations[nation].ally, true);
});

test('war: strength moves the front, victory and defeat are real', () => {
  const run = army => { let s = atWar(); for (let i = 0; i < 40 && s.war; i++) { s.metrics.army = army; s.groups.military = 70; const n = G.nextMonth({ ...s, event: null, crisis: null }); if (n.over?.type === 'invaded') return 'lost'; s = { ...n, event: null, over: null }; } return s.war ? 'open' : 'won'; };
  assert.equal(run(98), 'won'); assert.equal(run(5), 'lost');
});

test('war costs money every month, and arms can be bought once a month', () => {
  const s = { ...atWar(), treasury: 500 };
  assert.ok(G.forecast(s).war < 0);
  const n = W.arm(s); assert.ok(n.metrics.army > s.metrics.army && n.treasury < s.treasury); assert.ok(W.cannotArm(n));
  assert.equal(W.setPlan(s, 'push').war.plan, 'push'); assert.throws(() => W.setPlan(s, 'x')); assert.throws(() => W.setPlan(game(), 'hold'));
});

test('a truce is possible after the first months and its price follows the front', () => {
  assert.ok(W.cannotTruce(atWar()));
  assert.ok(W.truceTerms({ ...atWar({ front: 50 }), month: 4 }) > 0 && W.truceTerms({ ...atWar({ front: -50 }), month: 4 }) < 0);
});

test('an ultimatum from a hostile neighbour can lead to war or tribute', () => {
  const s = { ...game(), treasury: 500, event: { id: 'ultimatum', post: 'security', nation } };
  assert.equal(G.choose(s, 1).war.nation, nation);
  const paid = G.choose(s, 0); assert.equal(paid.war, null); assert.ok(paid.treasury < 500 && paid.nations[nation].relation > s.nations[nation].relation);
});

test('the opposition grows on low approval and eats into the vote', () => {
  const low = game(), high = game(); for (const g of Object.keys(GROUPS)) { low.groups[g] = 25; high.groups[g] = 85; }
  assert.ok(month(low).rival.support > month(high).rival.support);
  assert.ok(D.voteFor({ ...high, rival: { ...high.rival, support: 70 } }) < D.voteFor({ ...high, rival: { ...high.rival, support: 10 } }));
});

test('arresting the rival works today and backfires tomorrow', () => {
  const s = { ...game(), rival: { ...game().rival, support: 50 } }, n = D.faceRival(s, 'arrest');
  assert.ok(n.rival.support < 40 && n.metrics.trust < s.metrics.trust);
  let m = n; for (let i = 0; i < 6; i++) m = month(m);
  assert.ok(m.rival.support > n.rival.support + 8);
  assert.ok(D.cannotFace(n, 'debate')); assert.throws(() => D.faceRival(s, 'x'));
});

test('three goals every year, judged at the end of it', () => {
  const s = game(); assert.equal(s.goals.length, 3); assert.equal(new Set(s.goals.map(g => g.id)).size, 3);
  let e = { ...s, month: 11 }; const n = month(e);
  assert.equal(n.goals.length, 3); assert.ok(n.verdict && ['A', 'B', 'C', 'D'].includes(n.verdict.grade)); assert.equal(n.verdict.met + n.verdict.missed, 3);
});

test('badges are earned once', () => {
  const s = { ...game(), techs: ['grid', 'solar', 'clinics', 'radar', 'metro'] }, n = month(s);
  assert.ok(n.badges.length >= 1); assert.equal(new Set(month(n).badges).size, month(n).badges.length);
});

test('expectations rise: the same country is harder to please later and at harder levels', () => {
  const a = (level, m) => { const s = { ...game({ level }), month: m, crisis: null }; s.told = {}; return G.approval(month(s)); };
  assert.ok(a('normal', 1) > a('normal', 50)); assert.ok(a('easy', 50) > a('legend', 50));
});

test('booked balance still matches the forecast at war with a pact', () => {
  const s = { ...atWar(), treasury: 500 }; s.nations[NATIONS[1].id].pact = true;
  const n = G.nextMonth(s); if (n.war) assert.ok(Math.abs(n.treasury - s.treasury - G.forecast(s).net) < 1e-9);
});

test('a version 11 save is upgraded and moved to the hard level', () => {
  const old = JSON.parse(readFileSync(new URL('./save-v11.json', import.meta.url))), s = G.loadSave(old);
  assert.ok(s); assert.equal(s.level, 'hard'); assert.equal(s.goals.length, 3); assert.equal(s.treasury, old.treasury + G.VAST);
  for (const bad of [{ war: { nation: 'x' } }, { crisis: { id: 'x' } }, { nations: {} }, { level: 'x' }, { rival: null }, { goals: 4 }]) assert.equal(G.loadSave({ ...s, ...bad }), null, JSON.stringify(bad));
});

test('a country that already has everything still gets three goals', () => {
  const s = game(); for (const k of Object.keys(METRICS)) s.metrics[k] = METRICS[k].good > 0 ? 100 : 0;
  s.techs = TECHS.map(t => t.id); for (const l of Object.values(s.lives)) l.end = 'good';
  s.goals = []; D.setGoals(s);
  assert.equal(new Set(s.goals.map(g => g.id)).size, 3);
  for (const g of s.goals) { const p = D.goalProgress(s, g); assert.ok(p >= 0 && p <= 100); }
});
