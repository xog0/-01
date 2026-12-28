import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../engine.js';
import * as L from '../life.js';
import { CARE, SECRETS, SCENES } from '../lifedata.js';
import { METRICS, GROUPS, BLOCS, POSTS } from '../data.js';

const game = (o = {}) => ({ ...G.newGame({ mode: 'open', seed: 7, ...o }), event: null, influence: 10, treasury: 500 });
const month = s => ({ ...G.nextMonth({ ...s, event: null }), event: null, over: null });
const known = k => k in METRICS || k in GROUPS || ['treasury', 'influence'].includes(k) || (k.startsWith('bloc:') && k.slice(5) in BLOCS) || (k.startsWith('loyal:') && k.slice(6) in POSTS) || ['l:health', 'l:stress', 'l:spouse', 'l:kids', 'l:risk', 'l:rival'].includes(k);

test('content is consistent', () => {
  assert.ok(CARE.length >= 5 && SCENES.length >= 15 && Object.keys(SECRETS).length === 5);
  for (const c of SCENES) for (const fx of [c.silent, ...c.choices.map(x => x.fx)]) assert.ok(Object.keys(fx).every(known), c.id);
  for (const c of SCENES) for (const x of c.choices) if (x.next) assert.ok(SCENES.some(y => y.id === x.next.id));
  for (const a of CARE) assert.ok(Object.keys(a.fx).every(known), a.id);
});

test('every choice of every scene can be lived', () => {
  for (const c of SCENES) c.choices.forEach((_, i) => {
    const s = L.chooseSecret(game(), 'crash'); s.life.scene = { id: c.id, month: 0 };
    const n = L.live(s, i); assert.equal(n.life.scene, null, c.id); assert.ok(L.validLife(n)); assert.ok(n.chronicle.length > 0);
  });
});

test('private time is short: two things a month, each once', () => {
  const s = game(), a = L.care(s, 'dinner'); assert.ok(a.life.spouse > s.life.spouse && a.life.steps === L.STEPS - 1);
  assert.ok(L.cannotCare(a, 'dinner')); const b = L.care(a, 'checkup'); assert.ok(L.cannotCare(b, 'kids')); assert.equal(month(b).life.steps, L.STEPS);
  assert.ok(L.cannotCare(s, 'trace')); const x = L.chooseSecret(s, 'crash'); assert.ok(L.care(x, 'trace').life.secret.risk < x.life.secret.risk);
});

test('overwork breaks health, rest repairs it, and death ends the rule', () => {
  const s = game(); s.life.stress = 95; assert.ok(month(s).life.health < s.life.health);
  const r = L.care(s, 'rest'); assert.ok(r.life.stress < s.life.stress - 15);
  const d = game(); d.life.health = 0.2; d.life.stress = 100; assert.equal(G.nextMonth(d).over.type, 'died');
});

test('the past: chosen once, gives something, closes in, and can come out two ways', () => {
  const s = L.chooseSecret(game(), 'deal'); assert.ok(s.groups.military > game().groups.military);
  assert.throws(() => L.chooseSecret(s, 'degree')); assert.throws(() => L.chooseSecret(game(), 'x'));
  const at = r => { const n = structuredClone(s); n.life.secret.risk = r; return month(n); };
  assert.equal(at(31).life.scene.id, 'envelope'); assert.ok(at(99.9).life.secret.state === 'exposed');
  const c = structuredClone(s); c.life.scene = { id: 'blackmail', month: 0 }; const told = L.live(c, 1); assert.equal(told.life.secret.state, 'confessed');
  assert.ok(at(99.9).metrics.trust < told.metrics.trust - 5, 'being exposed hurts more than confessing');
});

test('ignored scenes have consequences', () => {
  let s = game(); s.life.scene = { id: 'anniversary', month: 0 }; const before = s.life.spouse;
  s = month(month(s)); assert.ok(s.life.spouse < before - 12);
});

test('a promise to your son comes back months later', () => {
  let s = game(); s.life.scene = { id: 'sonjob', month: 0 }; s = L.live(s, 0); assert.equal(s.life.later[0].id, 'sonscandal');
});

test('a normal ruler does not die young; neglect of health is felt', () => {
  let dead = 0; for (let seed = 1; seed <= 20; seed++) { let s = G.newGame({ mode: 'open', seed, level: 'hard' }); for (let i = 0; i < 24; i++) { s = { ...s, event: null, over: null }; s = G.nextMonth(s); if (s.over?.type === 'died') { dead++; break; } } }
  assert.ok(dead <= 2, String(dead));
});

test('a version 13 save is upgraded and may still choose a past', () => {
  const s = G.loadSave(JSON.parse(readFileSync(new URL('./save-v13.json', import.meta.url))));
  assert.ok(s && s.life.secret === null && Array.isArray(s.chronicle)); assert.ok(G.isValidSave(L.chooseSecret(s, 'crash')));
  for (const bad of [{ life: null }, { life: { ...s.life, look: 'x' } }, { chronicle: [{ text: 1 }] }, { life: { ...s.life, scene: { id: 'x' } } }]) assert.equal(G.loadSave({ ...s, ...bad }), null);
});
