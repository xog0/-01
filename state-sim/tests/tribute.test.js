import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../engine.js';
import * as W from '../world.js';
import { NATIONS } from '../trials.js';

const id = 'castor';
const game = (o = {}) => ({ ...G.newGame({ mode: 'open', seed: 7, ...o }), event: null, influence: 10, treasury: 500 });
const month = s => ({ ...G.nextMonth({ ...s, event: null }), crisis: null, over: null });
const terms = i => { const s = game(); s.nations[id].beaten = true; return G.choose({ ...s, event: { id: 'victory', post: 'security', nation: id } }, i); };
const save = s => G.loadSave(JSON.parse(JSON.stringify(s)));

test('winning a war asks the player for terms', () => {
  let s = game(); s.war = { nation: id, front: 99, plan: 'push', since: 0, armed: false }; s.metrics.army = 100; s.groups.military = 90;
  for (let i = 0; i < 6 && s.war; i++) { s = G.nextMonth({ ...s, event: null }); }
  assert.equal(s.war, null); assert.equal(s.event.id, 'victory'); assert.equal(s.event.nation, id); assert.ok(s.nations[id].beaten);
});

test('three terms: monthly tribute, one payment, or an honourable peace', () => {
  const t = terms(0), p = terms(1), k = terms(2), base = G.forecast(game()).net;
  assert.ok(G.forecast(t).tribute > 0 && G.forecast(t).net > base); assert.ok(p.treasury >= 640 && G.forecast(p).tribute === 0); assert.ok(k.nations[id].relation > 55 && k.nations[id].pact);
  assert.ok(t.nations[id].relation < p.nations[id].relation && p.nations[id].relation < k.nations[id].relation); for (const x of [t, p, k]) assert.ok(save(x));
});

test('heavier tribute pays more and breeds more hatred; it can be eased or lifted', () => {
  const s = terms(0), heavy = W.setTribute(s, id, 3), light = W.setTribute(s, id, 1);
  assert.ok(G.forecast(heavy).tribute > G.forecast(light).tribute * 2.5);
  const run = x => { for (let i = 0; i < 8; i++) x = month(x); return x.nations[id]; }; assert.ok(run(heavy).relation < run(light).relation && run(heavy).power > run(light).power);
  assert.equal(G.forecast(W.setTribute(s, id, 0)).tribute, 0); assert.throws(() => W.setTribute(s, id, 9)); assert.throws(() => W.setTribute(s, 'alder', 2), 'only defeated countries pay');
});

test('richer countries pay more; a paying country is no ally or partner', () => {
  const pay = n => { const s = game(); s.nations[n].beaten = true; return G.forecast(W.setTribute(s, n, 2)).tribute; }; assert.ok(pay('alder') > pay('castor'));
  const s = terms(0); s.nations[id].relation = 95; assert.ok(W.cannotDeal(s, id, 'ally') && W.cannotDeal(s, id, 'pact')); assert.ok(NATIONS.every(n => n.wealth > 0));
});

test('a squeezed country with an army of its own rebels, and the player answers', () => {
  let hits = 0; for (let seed = 1; seed <= 20; seed++) { let s = game({ seed, level: 'hard' }); s.nations[id].beaten = true; s = W.setTribute(s, id, 3); s.nations[id].relation = 6; s.nations[id].power = 70; s.metrics.army = 30; for (let i = 0; i < 14; i++) { s = G.nextMonth({ ...s, event: null, over: null, crisis: null }); if (s.event?.id === 'revolt') { hits++; break; } } } assert.ok(hits >= 12, String(hits));
  const at = i => { const s = terms(0); return G.choose({ ...s, event: { id: 'revolt', post: 'security', nation: id } }, i); };
  assert.equal(at(0).war.nation, id); assert.equal(at(0).nations[id].tribute, 0); assert.equal(at(1).nations[id].tribute, 1); assert.equal(at(2).nations[id].tribute, 0); assert.ok(at(2).nations[id].relation > at(1).nations[id].relation);
});

test('a strong army keeps a light tribute quiet', () => {
  let s = W.setTribute(terms(0), id, 1); for (let i = 0; i < 18; i++) { s.metrics.army = 85; s.nations[id].relation = Math.max(s.nations[id].relation, 20); s = G.nextMonth({ ...s, event: null, over: null, crisis: null }); assert.notEqual(s.event?.id, 'revolt'); } assert.equal(s.nations[id].tribute, 1);
});

test('a country beaten before tribute existed can still be made to pay', () => {
  const s = game(); s.chronicle = [{ month: 3, text: 'انتصرت على جمهورية كاستور', kind: 'war' }]; assert.ok(G.forecast(W.setTribute(s, id, 2)).tribute > 0);
});

test('a save with an impossible tribute is refused, and one from before tribute still loads', () => {
  const s = terms(0), bad = structuredClone(s), old = structuredClone(game()); bad.nations[id].tribute = 999; assert.equal(save(bad), null);
  for (const n of Object.values(old.nations)) { delete n.tribute; delete n.beaten; } const l = save(old); assert.ok(l); assert.ok(Number.isFinite(G.forecast(l).net)); assert.ok(Number.isFinite(G.nextMonth({ ...l, event: null }).nations[id].relation));
});
