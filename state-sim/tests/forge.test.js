import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../engine.js';
import * as F from '../forge.js';
import * as A from '../arsenal.js';
import * as W from '../world.js';

const game = (o = {}) => ({ ...G.newGame({ mode: 'open', seed: 7, ...o }), event: null, influence: 10, treasury: 900 });
const month = s => ({ ...G.nextMonth({ ...s, event: null }), crisis: null, over: null });
const save = s => G.loadSave(JSON.parse(JSON.stringify(s)));
const stocked = (type, n, o) => { const s = game(o); s.forge.stock[type] = n; return s; };
const atWar = s => { s.war = { nation: 'castor', front: 0, plan: 'hold', since: 0, armed: false }; return s; };

test('the player orders any number; the factory delivers as fast as it can', () => {
  let s = F.make(game(), 'armour', 20); assert.equal(s.treasury, 900 - 20 * F.TYPES.armour.cost); assert.equal(s.forge.stock.armour, 0);
  s = month(s); const first = s.forge.stock.armour; assert.ok(first > 0 && first < 20); assert.ok(save(s));
  for (let i = 0; i < 24; i++) s = month(s); assert.equal(s.forge.stock.armour, 20); assert.equal(s.forge.queue.length, 0);
  for (const n of [0, -2, 1.5, NaN, 1e9]) assert.throws(() => F.make(game(), 'armour', n)); assert.throws(() => F.make(game(), 'x', 1));
});

test('a bigger factory and a better defence minister build faster; an order can be cancelled', () => {
  const s = game(); assert.ok(F.capacity(F.expand(s)) > F.capacity(s)); const t = structuredClone(s); t.ministers.security.skill = 99; s.ministers.security.skill = 20; assert.ok(F.capacity(t) > F.capacity(s));
  const o = F.make(s, 'jets', 10), c = F.cancel(o, 0); assert.equal(c.forge.queue.length, 0); assert.ok(c.treasury > o.treasury && c.treasury < s.treasury);
  let m = s; for (let i = 0; i < F.MAX_LEVEL; i++) m = F.expand({ ...m, treasury: 900 }); assert.ok(F.cannotExpand({ ...m, treasury: 900 }));
});

test('stock makes the army stronger, with less from each extra unit, and costs upkeep', () => {
  assert.ok(F.strength(stocked('armour', 10)) > 0); const gain = n => F.armyBonus(stocked('armour', n)); assert.ok(gain(20) > gain(10) && gain(20) < 2 * gain(10)); assert.ok(gain(5000) <= F.MAX_BONUS);
  assert.ok(G.forecast(stocked('jets', 20)).net < G.forecast(game()).net); let a = stocked('jets', 20), b = game(); for (let i = 0; i < 8; i++) { a = month(a); b = month(b); } assert.ok(a.metrics.army > b.metrics.army + 3);
});

test('new generations take months and make every unit better', () => {
  let s = F.develop(stocked('drones', 10), 'drones'); assert.ok(F.cannotDevelop(s, 'jets'), 'one design at a time'); assert.equal(s.forge.gen.drones, 1); const was = F.strength(s); for (let i = 0; i < F.DESIGN_MONTHS; i++) s = month(s); assert.equal(s.forge.gen.drones, 2); assert.ok(F.strength(s) > was);
});

test('weapons sent to the front push it, and are partly lost', () => {
  for (const [t, x] of Object.entries(F.TYPES)) { if (!x.front) { assert.ok(F.cannotDeploy(atWar(stocked(t, 5)), t, 5)); continue; } const s = atWar(stocked(t, 10)), n = F.deploy(s, t, 10); assert.ok(n.war.front > 5, t); assert.ok(n.forge.stock[t] < 10); assert.ok(save(n)); }
  assert.ok(F.cannotDeploy(stocked('armour', 5), 'armour', 5), 'no war'); assert.ok(F.cannotDeploy(atWar(stocked('armour', 5)), 'armour', 6)); assert.ok(F.deploy(atWar(stocked('armour', 900)), 'armour', 900).war.front < 100, 'the war is won on the ground, not in one tap');
  assert.ok(W.forces(atWar(stocked('shield', 12))).theirs < W.forces(atWar(game())).theirs, 'air defence blunts the enemy');
});

test('exports pay a profit, warm relations and strengthen the buyer; demand is limited', () => {
  const s = stocked('drones', 100); s.nations.valmar.relation = 60; const n = F.sell(s, 'drones', 3, 'valmar'); assert.ok(n.treasury - s.treasury > 3 * F.TYPES.drones.cost); assert.ok(n.nations.valmar.power > s.nations.valmar.power && n.nations.valmar.relation > 60);
  assert.ok(F.cannotSell(s, 'drones', 100, 'valmar')); s.nations.castor.relation = 10; assert.ok(F.cannotSell(s, 'drones', 1, 'castor'));
});

test('foreign orders arrive, pay above the market when delivered, and sour relations when late', () => {
  let s = game(), o = null; for (let i = 0; i < 80 && !o; i++) { for (const n of Object.values(s.nations)) n.relation = 65; s = month(s); o = s.forge.offers[0]; } assert.ok(o); assert.ok(o.price > o.n * F.TYPES[o.type].cost * 1.3);
  const t = F.accept(s, o.id); assert.ok(F.cannotDeliver(t, o.id)); t.forge.stock[o.type] = o.n; const d = F.deliver(t, o.id); assert.equal(Math.round(d.treasury - t.treasury), Math.round(o.price)); assert.equal(d.forge.contracts.length, 0);
  let late = F.accept(s, o.id); const rel = late.nations[o.nation].relation; for (let i = 0; i < 12 && late.forge.contracts.length; i++) late = month(late); assert.equal(late.forge.contracts.length, 0); assert.ok(late.nations[o.nation].relation < rel);
});

test('a nuclear threat can win tribute or a truce without a shot, and can fail', () => {
  const at = (seed, war) => { const s = game({ seed }); s.arms.stock = 5; s.metrics.army = 60; if (war) atWar(s); return A.threaten(s, 'castor'); }; const seeds = Array.from({ length: 30 }, (_, i) => i + 1);
  const won = seeds.filter(x => at(x).nations.castor.tribute > 0).length; assert.ok(won > 5 && won < 30); assert.ok(seeds.some(x => at(x, true).war === null) && seeds.some(x => at(x, true).war));
  assert.equal(at(1).arms.stock, 5); assert.ok(A.cannotThreaten(at(1), 'castor')); assert.ok(A.cannotThreaten(game(), 'castor'), 'needs a warhead');
});

test('a broken factory in a save is refused', () => {
  const s = game(); for (const bad of [{}, { ...s.forge, level: 99 }, { ...s.forge, stock: { armour: -1 } }, { ...s.forge, queue: [{ type: 'x', n: 1, done: 0 }] }, { ...s.forge, offers: [{ id: 1, nation: 'x' }] }]) assert.equal(G.loadSave({ ...s, forge: bad }), null, JSON.stringify(bad).slice(0, 80));
});
