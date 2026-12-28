import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../engine.js';
import * as O from '../opposition.js';
import * as A from '../arsenal.js';
import * as R from '../revenue.js';

const old = () => JSON.parse(readFileSync(new URL('./save-v19.json', import.meta.url)));
const save = s => G.loadSave(JSON.parse(JSON.stringify(s)));

test('a rule already under way receives 100,000 billion once, and says so', () => {
  const o = old(), s = G.loadSave(o); assert.equal(Math.round(s.treasury - o.treasury), 100000); assert.ok(s.news.some(n => n.text.includes('100,000')));
  assert.equal(save(s).treasury, s.treasury, 'loading again adds nothing'); assert.equal(s.month, o.month); assert.deepEqual(s.hiring, o.hiring);
});

test('scenarios, the weekly challenge, campaigns and finished rules keep their own money', () => {
  const at = s => ({ ...JSON.parse(JSON.stringify(s)), v: 19 }); for (const s of [G.newScenario('broke'), G.newWeekly(2900), O.newShadow({ seed: 2 }), { ...G.newGame({ seed: 2 }), over: { type: 'died', win: false } }]) { const l = G.loadSave(at(s)); assert.ok(l); assert.equal(l.treasury, s.treasury); }
  assert.ok(G.newScenario('broke').treasury < 100 && G.newWeekly(2900).treasury < 100);
});

test('a new rule can open with the vast treasury, the grant, or the country\'s own', () => {
  const at = purse => G.newGame({ seed: 1, preset: 'riwa', purse }).treasury; assert.deepEqual([at('vast'), at('grant'), at('own')], [100000, 1000, 30]);
});

test('a treasury this size plays on without breaking anything', () => {
  let s = { ...G.newGame({ mode: 'open', seed: 5, purse: 'vast' }), event: null }; s = A.build(s, 500); s = R.deposit(s, 50000);
  for (let i = 0; i < 30 && !s.over; i++) { if (s.event) s = G.choose(s, 0); if (!s.over) s = G.nextMonth(s); assert.ok(Number.isFinite(s.treasury) && Number.isFinite(G.score(s))); } assert.ok(save(s)); assert.ok(s.arms.stock >= 500);
});
