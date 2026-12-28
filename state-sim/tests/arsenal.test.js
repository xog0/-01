import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../engine.js';
import * as A from '../arsenal.js';
import * as I from '../intel.js';
import * as W from '../world.js';

const game = (o = {}) => ({ ...G.newGame({ mode: 'open', seed: 7, ...o }), event: null, influence: 10, treasury: 900 });
const month = s => ({ ...G.nextMonth({ ...s, event: null }), crisis: null, over: null });
const save = s => G.loadSave(JSON.parse(JSON.stringify(s)));
const armed = (n = 5, o) => { const s = game(o); s.arms.stock = n; return s; };

test('the player builds exactly the number they choose, paid now and delivered next month', () => {
  let s = A.build(game(), 7); assert.equal(s.treasury, 900 - 7 * A.PRICE); assert.equal(s.arms.stock, 0); assert.equal(A.building(s), 7);
  s = month(s); assert.equal(s.arms.stock, 7); assert.equal(A.building(s), 0); assert.ok(save(s));
  for (const n of [0, -1, 1.5, NaN, '3', 1e9]) assert.throws(() => A.build(game(), n), String(n));
  assert.equal(A.maxBuild({ ...game(), treasury: A.PRICE * 3 + 1 }), 3);
});

test('only the player ever has them', () => { let s = game(); for (let i = 0; i < 12; i++) s = month(s); assert.equal(s.arms.stock, 0); assert.ok(Object.values(s.nations).every(n => !('stock' in n))); });

test('they can be used at any time: in peace, against an ally, in war, more than once a month', () => {
  let s = armed(); s.nations.valmar.ally = true; s = A.strike(s, 'valmar', 1); assert.equal(s.arms.stock, 4); assert.equal(s.nations.valmar.ally, false);
  s = A.strike(s, 'alder', 1); assert.equal(s.arms.stock, 3); assert.equal(s.arms.used, 2); assert.ok(save(s));
  assert.throws(() => A.strike(s, 'alder', 4)); assert.throws(() => A.strike(s, 'nowhere', 1)); assert.throws(() => A.strike(s, 'alder', 0));
});

test('a strike turns a losing war around, and enough of them end it with terms to choose', () => {
  const s = armed(6); s.war = { nation: 'castor', front: -60, plan: 'hold', since: 0, armed: false };
  const one = A.strike(s, 'castor', 1); assert.ok(one.war.front > -30 && one.nations.castor.power < s.nations.castor.power);
  const all = A.strike(s, 'castor', 5); assert.equal(all.war, null); assert.equal(all.wars.won, 1); assert.ok(W.beaten(all, 'castor')); assert.equal(G.nextMonth(all).event?.id, 'victory');
});

test('in peace a strike means war unless the country surrenders', () => {
  assert.equal(A.strike(armed(), 'castor', 1).war.nation, 'castor'); const s = A.strike(armed(), 'castor', 4); assert.equal(s.war, null); assert.ok(W.beaten(s, 'castor'));
  const two = armed(); two.war = { nation: 'castor', front: 0, plan: 'hold', since: 0, armed: false }; assert.equal(A.strike(two, 'silva', 1).war.nation, 'castor', 'the first war goes on');
});

test('the world answers: neighbours turn away, sanctions bite and fade, a ruined country pays less', () => {
  const s = armed(); s.nations.alder.pact = true; const t = A.strike(s, 'castor', 4);
  assert.ok(t.nations.alder.relation < s.nations.alder.relation - 10 && !t.nations.alder.pact); assert.ok(t.metrics.trust < s.metrics.trust); assert.ok(t.arms.sanctions > 0); assert.ok(W.worldMod(t, 'economy') < 0);
  let u = t; for (let i = 0; i < 24; i++) u = month(u); assert.equal(u.arms.sanctions, 0);
  assert.ok(W.tributeOf('castor', 2, t.nations.castor.ruin) < W.tributeOf('castor', 2)); assert.ok(G.score(t) < G.score({ ...t, arms: { ...t.arms, used: 0 } }));
});

test('holding them costs upkeep and keeps enemies from ultimatums', () => {
  assert.ok(G.forecast(armed(10)).net < G.forecast(armed(0)).net);
  const count = n => { let hits = 0; for (let seed = 1; seed <= 30; seed++) { let s = armed(n, { seed, level: 'hard' }); s.month = 8; for (let i = 0; i < 8; i++) { s.nations.castor.relation = 5; s.nations.castor.power = 80; s.metrics.army = 30; s = G.nextMonth({ ...s, event: null, war: null, over: null, crisis: null }); if (s.event?.id === 'ultimatum') { hits++; break; } } } return hits; };
  assert.ok(count(3) < count(0) * 0.7);
});

const spy = (skill, seed = 1) => { const s = game({ seed }); s.intel.skill = skill; return s; };
const finish = s => { for (let i = 0; i < 3; i++) s = G.nextMonth({ ...s, event: null, crisis: null, over: null }); return s; };
/** Runs one operation over many seeds and returns the finished games by outcome. */
const many = (op, skill, prep = () => {}) => { const won = [], lost = []; for (let seed = 1; seed <= 40; seed++) { const s = spy(skill, seed); prep(s); const t = month(month(I.launch(s, 'castor', op))); (t.intel.wins ? won : lost).push([s, t]); } return { won, lost }; };

test('an operation costs money, takes two months, and only two run at once', () => {
  let s = I.launch(spy(50), 'castor', 'steal'); assert.ok(s.treasury < 900); assert.ok(I.cannotLaunch(s, 'castor', 'back'), 'one per country'); s = I.launch(s, 'alder', 'back'); assert.ok(I.cannotLaunch(s, 'silva', 'steal')); assert.ok(save(s));
  assert.equal(month(s).intel.ops.length, 2); assert.equal(month(month(s)).intel.ops.length, 0); assert.throws(() => I.launch(spy(50), 'castor', 'x')); assert.throws(() => I.launch(spy(50), 'x', 'steal'));
});

test('stealing research moves the lab forward, backing the opposition weakens a rival, sabotage hurts its army', () => {
  const done = s => s.techs.length * 1000 + Object.values(s.progress).reduce((a, b) => a + b, 0);
  const st = many('steal', 90); assert.ok(st.won.length > 20); for (const [a, b] of st.won) assert.ok(done(b) > done(a) + 10);
  for (const op of ['back', 'sabotage']) for (const [a, b] of many(op, 90).won) assert.ok(b.nations.castor.power < a.nations.castor.power - 5, op);
});

test('uncovering a plot exposes the minister behind it', () => {
  const r = many('uncover', 90, s => { s.plot = { leader: 'economy', progress: 20, known: false, called: false }; }); assert.ok(r.won.length > 20); for (const [, b] of r.won) assert.ok(!b.plot || b.plot.known);
});

test('skill makes success likelier and exposure rarer; training and success raise it', () => {
  for (const op of Object.keys(I.OPS)) { const lo = I.odds(spy(20), 'castor', op), hi = I.odds(spy(90), 'castor', op); assert.ok(hi.success > lo.success && hi.exposed < lo.exposed, op); assert.ok(lo.success >= 5 && hi.success <= 95); }
  const s = I.train(spy(30)); assert.ok(s.intel.skill > 30); assert.ok(I.cannotTrain(s), 'once a month'); assert.ok(many('steal', 90).won.length > many('steal', 5).won.length);
});

test('an exposed operation becomes a scandal or a war, by what the player says', () => {
  let hit = null; for (let seed = 1; seed <= 60 && !hit; seed++) { let s = I.launch(spy(5, seed), 'castor', 'sabotage'); for (let i = 0; i < 4 && !hit; i++) { s = G.nextMonth({ ...s, event: null, crisis: null, over: null }); if (s.event?.id === 'exposed') hit = s; } } assert.ok(hit); assert.equal(hit.event.nation, 'castor');
  const at = (i, seed = 1, rel = 10) => { const s = spy(10, seed); s.nations.castor.relation = rel; return G.choose({ ...s, event: { id: 'exposed', post: 'security', nation: 'castor' } }, i); };
  const seeds = Array.from({ length: 30 }, (_, i) => i + 1), wars = rel => seeds.filter(x => at(0, x, rel).war).length;
  assert.ok(wars(10) > 5 && wars(10) < 25); assert.equal(wars(70), 0, 'a friendly country does not go to war over a lie'); assert.equal(at(1).war, null); assert.ok(at(1).treasury < 900); assert.equal(at(2).war.nation, 'castor');
});

test('a version 15 save is upgraded, and broken arsenals or agencies are refused', () => {
  const old = JSON.parse(readFileSync(new URL('./save-v15.json', import.meta.url))), s = G.loadSave(old); assert.ok(s); assert.equal(s.arms.stock, 0); assert.equal(s.nations.silva.tribute, 1); assert.ok(month(s).month === s.month + 1);
  for (const bad of [{ arms: {} }, { arms: { ...s.arms, stock: -1 } }, { arms: { ...s.arms, stock: 1.5 } }, { intel: {} }, { intel: { ...s.intel, ops: [{ nation: 'x', op: 'steal', due: 1 }] } }]) assert.equal(G.loadSave({ ...s, ...bad }), null, JSON.stringify(bad));
});

test('an ultimatum from a country that has just surrendered is dropped', () => {
  const s = armed(5); s.event = { id: 'ultimatum', post: 'security', nation: 'castor' }; const t = A.strike(s, 'castor', 5); assert.equal(t.event, null); assert.equal(G.nextMonth(t).event.id, 'victory');
});
