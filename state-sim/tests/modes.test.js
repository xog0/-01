import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../engine.js';
import * as M from '../modes.js';
import * as O from '../opposition.js';
import * as N from '../paper.js';
import { GROUPS, BLOCS, EVENTS, METRICS } from '../data.js';

const rule = (s, n, pick = () => 0) => { for (let i = 0; i < n && !s.over; i++) { if (s.event) s = G.choose(s, pick(s)); if (!s.over) s = G.nextMonth(s); } return s; };
const save = s => G.loadSave(JSON.parse(JSON.stringify(s)));
const known = k => k in METRICS || k in GROUPS || (k.startsWith('bloc:') && k.slice(5) in BLOCS);

test('every scenario starts in trouble, with its goal not yet met, and can be saved', () => {
  assert.ok(M.SCENARIOS.length >= 8);
  for (const x of M.SCENARIOS) { const s = G.newScenario(x.id, { seed: 3, leader: 'سلمان' }); assert.equal(s.country.leader, 'سلمان'); assert.equal(M.reached(s, { net: G.forecast(s).net, backing: G.backing(s).total }), false, x.id); assert.ok(save(s), x.id); assert.ok(x.months >= 8 && x.text.length > 40); }
  assert.throws(() => G.newScenario('x'));
});

test('reaching the goal wins with stars; running out of time or a disaster loses', () => {
  const s = G.newScenario('broke'); s.debt = 40; const w = G.nextMonth(s); assert.deepEqual([w.over.type, w.over.win, w.stars], ['mission', true, 3]);
  const late = G.newScenario('broke'); late.month = 23; late.debt = 140; assert.equal(G.nextMonth(late).over.type, 'missed');
  const f = G.newScenario('fever'); f.crises.lost = 1; f.crisis = null; assert.equal(G.nextMonth(f).over.type, 'missed');
  const y = G.newScenario('lastyear'); y.rival.support = 5; for (const g of Object.keys(y.groups)) y.groups[g] = 80; assert.equal(G.nextMonth(y).over, null, 'judged only on the day'); y.month = 11; assert.equal(G.nextMonth(y).over.type, 'mission');
});

test('scenarios are hard but not hopeless for a ruler who does nothing special', () => {
  for (const x of M.SCENARIOS) { let ends = 0; for (let seed = 1; seed <= 6; seed++) ends += !!rule(G.newScenario(x.id, { seed }), 40).over; assert.equal(ends, 6, `${x.id} always ends`); }
});

test('the weekly challenge is identical for everyone and different next week', () => {
  const a = G.newWeekly(2900, { leader: 'أ' }), b = G.newWeekly(2900, { leader: 'ب' });
  assert.deepEqual({ ...a, country: 0, news: 0 }, { ...b, country: 0, news: 0 }); assert.notDeepEqual(M.challenge(2900), M.challenge(2901));
  const seen = p => { let s = G.newWeekly(2900), l = []; while (!s.over) { if (s.event) { if (EVENTS.find(e => e.id === s.event.id).chained !== true) l.push(`${s.month}:${s.event.id}`); s = G.choose(s, p); } if (!s.over) s = G.nextMonth(s); } return [l, s]; };
  const [x, sx] = seen(0), [y] = seen(1), n = Math.min(x.length, y.length); assert.ok(n >= 8); const planned = M.challenge(2900).script.events; for (const e of [...x, ...y]) { const [m, id] = e.split(':'); assert.equal(planned[m], id); }
  if (sx.over.type === 'weekly') assert.equal(sx.month, 24);
  assert.ok(save(a)); for (let w = 2880; w < 2960; w++) assert.ok(M.challenge(w).script.events.filter(Boolean).length >= 12);
});

test('weeks start on Monday and are the same for the whole week', () => {
  const mon = Date.UTC(2026, 11, 28), sun = Date.UTC(2027, 0, 3, 23, 59); assert.equal(M.weekOf(mon), M.weekOf(sun)); assert.notEqual(M.weekOf(mon), M.weekOf(mon - 1)); assert.equal(M.weekStart(M.weekOf(sun)), mon);
});

test('a successor inherits debts, wars, laws, projects and people, with a fresh start of their own', () => {
  let s = rule(G.newGame({ mode: 'open', seed: 5, preset: 'riwa' }), 20); s = { ...s, event: null, over: { type: 'retired', win: true }, debt: 90, laws: ['wage'], techs: ['grid'], war: { nation: 'castor', front: 12, plan: 'hold', since: 10, armed: false } };
  const hs = M.heirs(s); assert.equal(hs.length, 3); const n = M.succeed(s, 'child', 61);
  assert.equal(n.country.leader, 'كريم'); assert.deepEqual([n.debt, n.laws, n.techs, n.war.front], [90, ['wage'], ['grid'], 12]); assert.equal(n.over, null); assert.equal(n.month, s.month); assert.equal(n.since, s.month);
  assert.deepEqual(n.dynasty[0], { leader: s.country.leader, from: 0, to: s.month, end: 'retired', score: 61 }); assert.ok(save(n)); assert.ok(G.expectations({ ...n, month: n.month + 1 }) < G.expectations({ ...s, month: s.month + 1 }));
  const again = rule(n, 6); assert.ok(again.month > n.month || again.over); assert.throws(() => M.succeed(n, 'child')); assert.ok(JSON.stringify(N.epilogue({ ...n, over: { type: 'died' } })).includes(s.country.leader));
});

test('how a rule ends shapes what the next one finds', () => {
  const at = type => { const s = G.newGame({ mode: 'open', seed: 5 }); s.event = null; s.debt = 180; s.war = type === 'invaded' ? { nation: 'castor', front: -100, plan: 'hold', since: 0, armed: false } : null; s.over = { type, win: false }; return s; };
  assert.ok(M.succeed(at('bankrupt'), 'child').debt < 180); assert.equal(M.succeed(at('invaded'), 'child').war, null); assert.equal(M.heirs(at('lost'))[0].id, 'rival'); assert.equal(M.heirs(at('coup'))[0].id, 'general');
  for (const type of ['bankrupt', 'revolution', 'coup', 'ousted', 'invaded', 'lost', 'timeout', 'died', 'mission', 'missed', 'weekly', 'retired']) for (const h of M.heirs(at(type))) { const n = M.succeed(at(type), h.id); assert.ok(save(n), `${type} ${h.id}`); const m = G.nextMonth(n); assert.ok(m.month === n.month + 1); assert.notEqual(m.over?.type, 'bankrupt', type); }
});

test('opposition: three moves a month, each once, and money matters', () => {
  let s = O.newShadow({ name: 'هالة', seed: 4 }); assert.ok(save(s)); const start = s.rival.support;
  s = O.move(s, 'rally'); assert.ok(s.rival.support > start && O.cannotAct(s, 'rally')); s = O.speech(s, O.topics(s)[0].title); s = O.visitGroup(s, 'youth'); assert.throws(() => O.courtBloc(s, 'reform')); assert.equal(O.shadowMonth(s).shadow.acts, O.ACTS);
  assert.throws(() => O.move({ ...O.newShadow(), shadow: { ...O.newShadow().shadow, money: 0 } }, 'strike')); for (const m of Object.values(O.MOVES_OUT)) assert.ok(m.name && Number.isFinite(m.heat)); assert.ok(known('bloc:reform'));
});

test('opposition: attacking good decisions costs credibility, attacking bad ones pays', () => {
  const at = quality => ({ ...O.newShadow({ seed: 4 }), shadow: { ...O.newShadow({ seed: 4 }).shadow, decision: { title: 'قرار', label: 'x', quality } } });
  assert.ok(O.respond(at(-9), 'attack').rival.support > O.respond(at(9), 'attack').rival.support); assert.ok(O.respond(at(9), 'attack').shadow.credit < 50 && O.respond(at(9), 'back').shadow.credit > 50); assert.throws(() => O.respond(O.newShadow(), 'attack'));
});

test('opposition: a speech lands best on what hurts most', () => {
  const s = O.newShadow({ seed: 4 }), l = O.topics(s).sort((a, b) => b.level - a.level); assert.ok(O.speech(s, l[0].title).rival.support > O.speech(s, l.at(-1).title).rival.support + 3);
});

test('opposition: a good campaign usually wins, doing nothing loses, and recklessness ends in exile', () => {
  const run = (plan, seed) => { let s = O.newShadow({ seed }); while (!s.over) { s = plan(s); s = O.shadowMonth(s); } return s.over.type; }, tryTo = (s, f) => { try { return f(s); } catch { return s; } };
  const good = s => { const d = s.shadow.decision; if (d) s = tryTo(s, x => O.respond(x, d.quality < 0 ? 'attack' : 'back')); if (s.shadow.heat > 55) s = tryTo(s, x => O.move(x, 'quiet')); s = tryTo(s, x => O.speech(x, O.topics(x).sort((a, b) => b.level - a.level)[0].title)); if (s.shadow.money < 14) s = tryTo(s, x => O.move(x, 'funds')); for (const m of ['rally', 'dig', 'plan']) s = tryTo(s, x => O.move(x, m)); return s; };
  const wild = s => { for (const m of ['rally', 'strike', 'dig']) s = tryTo(s, x => O.move(x, m)); s.shadow.money = 60; return s; };
  let g = 0, idle = 0, exile = 0; for (let i = 1; i <= 25; i++) { g += run(good, i) === 'crowned'; idle += run(x => x, i) === 'crowned'; exile += run(wild, i) === 'exiled'; }
  if (process.env.SHOW) console.log('shadow good', g, 'idle', idle, 'exiled', exile);
  assert.ok(g >= 13, `good ${g}`); assert.ok(idle <= 5, `idle ${idle}`); assert.ok(exile >= 5, `exile ${exile}`);
});

test('winning the chair from opposition leads straight into ruling that same country', () => {
  const s = O.newShadow({ name: 'هالة', seed: 4 }); s.event = null; s.over = { type: 'crowned', win: true }; assert.equal(M.heirs(s)[0].name, 'هالة');
  const n = M.succeed(s, 'rival'); assert.equal(n.country.leader, 'هالة'); assert.equal(n.shadow, null); assert.equal(n.mode, 'open'); assert.ok(save(n) && G.nextMonth(n).month === 1);
});

test('a version 14 save is upgraded and keeps its secret', () => {
  const old = JSON.parse(readFileSync(new URL('./save-v14.json', import.meta.url))), s = G.loadSave(old); assert.ok(s); assert.equal(s.since, 0); assert.deepEqual(s.life, old.life);
  for (const bad of [{ since: 'x' }, { scenario: 'x' }, { dynasty: [{}] }, { shadow: {} }, { mode: 'scenario' }]) assert.equal(G.loadSave({ ...s, ...bad }), null, JSON.stringify(bad));
});
