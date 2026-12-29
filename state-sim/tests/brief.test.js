import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../engine.js';
import * as B from '../brief.js';
import * as Z from '../slots.js';
import * as X from '../mega.js';

const game = (o = {}) => ({ ...G.newGame({ mode: 'open', seed: 7, ...o }), event: null, influence: 10 });
const fake = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, size: () => m.size }; };

test('the brief lists at most three urgent matters, worst first, each with somewhere to go', () => {
  const s = game(); s.event = { id: 'budgetwar', post: 'education' }; s.war = { nation: 'castor', front: -70, plan: 'hold', since: 0, armed: false }; s.treasury = 2; s.intel.spies = [{ id: 1, nation: 'castor', month: 0 }]; s.promises = [{ bloc: 'reform', kind: 'law', what: 'agency', due: 1 }];
  const b = B.briefing(s); assert.equal(b.urgent.length, 3); assert.equal(b.urgent[0].id, 'war'); assert.ok(b.more >= 2); for (const x of [...b.urgent, ...b.watch]) { assert.ok(x.title && x.text && B.PLACES.includes(x.to.split(':')[0]), x.id); } assert.deepEqual(B.briefing(game()).urgent.filter(x => x.level >= 90), []);
});

test('it reports what ministers finished and what is getting close to danger', () => {
  let s = game(); for (let i = 0; i < 8; i++) s = { ...G.nextMonth({ ...s, event: null, crisis: null }), event: null, over: null }; assert.ok(B.briefing(s).done.length > 0); s.debt = G.debtLimit(s) * 0.9; s.regions.south.unrest = 80; const w = B.briefing(s).watch; assert.ok(w.some(x => x.id === 'debt') && w.some(x => x.id === 'region-south')); assert.ok(w.every(x => x.value >= 0 && x.value <= 100));
  const m = X.launch(game({ purse: 'vast' }), 'tower'); Object.assign(m.mega.works.tower, { ready: true }); assert.ok(B.briefing(m).urgent.some(x => x.to === 'invest:great'));
});

test('first steps tick themselves off as the player does them', () => {
  const a = B.guide(game()); assert.ok(a.length >= 6 && a.length <= 8); assert.ok(a.some(x => !x.done)); const s = game(); s.month = 1; s.research = 'grid'; const b = B.guide(s); assert.ok(b.find(x => x.id === 'research').done && b.find(x => x.id === 'next').done);
});

test('three slots keep three games apart, and an old save is the first of them', () => {
  const d = fake(); d.setItem('state-sim-save', JSON.stringify({ a: 1 })); assert.deepEqual(Z.loadSlot(d, 1), { a: 1 }); assert.equal(Z.activeSlot(d), 1); Z.saveSlot(d, 2, { b: 2 }); Z.setActive(d, 2); assert.equal(Z.activeSlot(d), 2); assert.deepEqual(Z.loadSlot(d, 1), { a: 1 }); Z.clearSlot(d, 1); assert.equal(Z.loadSlot(d, 1), null); assert.deepEqual(Z.loadSlot(d, 2), { b: 2 });
  d.setItem('state-sim-slot', '99'); assert.equal(Z.activeSlot(d), 1); d.setItem('state-sim-save', '{bad'); assert.equal(Z.loadSlot(d, 1), null); const broken = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); }, removeItem() { throw new Error('x'); } }; assert.equal(Z.loadSlot(broken, 1), null); Z.saveSlot(broken, 1, {});
});

test('a new game takes an empty slot, then a finished one, and never a game under way', () => {
  const live = { over: null }, done = { over: { type: 'died' } }; assert.equal(Z.freeSlot([live, null, null]), 2); assert.equal(Z.freeSlot([live, done, live]), 2); assert.equal(Z.freeSlot([done, live, null]), 3); assert.equal(Z.freeSlot([live, live, live]), null);
});
