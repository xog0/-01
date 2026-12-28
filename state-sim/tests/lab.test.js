import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../engine.js';
import * as S from '../staff.js';
import { TECHS, CITIZENS } from '../data.js';

const game = () => ({ ...G.newGame({ mode: 'open', seed: 7 }), event: null, influence: 10 });
const month = s => ({ ...G.nextMonth({ ...s, event: null }), event: null, over: null });
const led = (lab = {}) => G.setLab(S.hire(S.search(game(), 'research'), 0), { auto: true, fund: 0, focus: 'all', ...lab });

test('the research chief makes scientists faster', () => {
  const s = led(); assert.ok(G.researchRate(s) > G.researchRate({ ...s, staff: [] }) * 1.15);
});

test('with a chief, research starts by itself and never stops', () => {
  let s = month(led()); assert.ok(s.research);
  for (let i = 0; i < 24; i++) { s = month(s); assert.ok(s.research, `month ${i}`); }
  assert.ok(s.techs.length >= 2);
  assert.equal(month(led({ auto: false })).research, null);
  assert.equal(month(game()).research, null);
});

test('the chief follows the chosen field, then moves on when it is finished', () => {
  const s = month(led({ focus: 'الدفاع' }));
  assert.equal(TECHS.find(t => t.id === s.research).branch, 'الدفاع');
  const all = TECHS.filter(t => t.branch === 'الدفاع').map(t => t.id);
  assert.notEqual(TECHS.find(t => t.id === month({ ...led({ focus: 'الدفاع' }), techs: all }).research).branch, 'الدفاع');
});

test('monthly funding speeds research, is in the forecast, and stops when money is short', () => {
  const a = led({ fund: 3 }), b = led();
  assert.ok(Math.abs(G.forecast(b).net - G.forecast(a).net - 24) < 1e-9);
  const n = G.nextMonth(a); assert.ok(Math.abs(n.treasury - a.treasury - G.forecast(a).net) < 1e-9);
  const run = s => { for (let i = 0; i < 6; i++) s = month(s); return G.overallProgress(s); };
  assert.ok(run(a) > run(b) + 5);
  const r = month(a); assert.ok(G.researchEta(r, 'nuclear') < G.researchEta({ ...r, lab: { ...r.lab, fund: 0 } }, 'nuclear'), 'time left counts the funding');
  assert.equal(G.forecast({ ...a, treasury: 5 }).lab, 0);
  assert.equal(G.forecast({ ...a, staff: [] }).lab, 0);
});

test('lab settings are bounded', () => {
  assert.equal(led({ fund: 99 }).lab.fund, 3);
  assert.throws(() => led({ focus: 'سحر' })); assert.throws(() => led({ fund: NaN }));
});

test('when everything is researched the lab rests without charging', () => {
  const s = month({ ...led({ fund: 2 }), techs: TECHS.map(t => t.id) });
  assert.equal(s.research, null); assert.equal(G.forecast(s).lab, 0);
});

test('a version 9 save keeps old friends and meets twenty new people', () => {
  const old = JSON.parse(readFileSync(new URL('./save-v9.json', import.meta.url))), s = G.loadSave(old);
  assert.ok(s);
  for (const id of Object.keys(old.lives)) assert.deepEqual(s.lives[id], old.lives[id]);
  assert.equal(Object.keys(s.lives).length, CITIZENS.length);
  assert.equal(G.loadSave({ ...s, lab: { fund: 'x' } }), null);
});
