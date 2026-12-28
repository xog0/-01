import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../engine.js';
import { TECHS } from '../data.js';

const game = (o = {}) => ({ ...G.newGame({ mode: 'open', seed: 7, ...o }), event: null });
const month = s => ({ ...G.nextMonth({ ...s, event: null }), event: null, over: null });

test('the percentage rises every month by the stated speed', () => {
  const s = G.research(game(), 'factories'), rate = G.researchRate(s), cost = TECHS.find(t => t.id === 'factories').cost;
  assert.equal(G.progressOf(s, 'factories'), 0);
  const n = month(s);
  assert.ok(rate > 0 && G.progressOf(n, 'factories') > 0);
  assert.ok(Math.abs(G.progressOf(n, 'factories') - (rate / cost) * 100) < 1);
});

test('the promised time is right within a month', () => {
  let s = G.research(game(), 'grid'); const eta = G.researchEta(s); let n = 0;
  while (!s.techs.includes('grid')) { s = month(s); n += 1; }
  assert.ok(Math.abs(n - eta) <= 1, `${n} vs ${eta}`);
  assert.equal(G.progressOf(s, 'grid'), 100);
});

test('switching keeps the progress already made', () => {
  const s = month(G.research(game(), 'grid')), kept = G.progressOf(s, 'grid');
  const n = month(G.research(s, 'clinics'));
  assert.equal(G.progressOf(n, 'grid'), kept);
  assert.ok(G.progressOf(n, 'clinics') > 0);
});

test('funding raises the percentage at once and can finish the research', () => {
  let s = G.research(game(), 'grid');
  s = G.act(s, 'fund'); assert.equal(G.progressOf(s, 'grid'), 50);
  s = G.act(s, 'fund'); assert.ok(s.techs.includes('grid') && s.research === null);
  assert.ok(G.cannot(s, 'fund'));
});

test('overall progress counts finished and partial research, from 0 to 100', () => {
  const s = game(); assert.equal(G.overallProgress(s), 0);
  const p = G.act(G.research(s, 'grid'), 'fund'); assert.ok(G.overallProgress(p) > 0);
  assert.equal(G.overallProgress({ ...s, techs: TECHS.map(t => t.id) }), 100);
  assert.ok(G.overallProgress(p, 'الطاقة') > G.overallProgress(p));
});

test('a version 8 save keeps the points already earned', () => {
  const old = JSON.parse(readFileSync(new URL('./save-v8.json', import.meta.url))), s = G.loadSave(old);
  assert.ok(s); assert.equal(s.treasury, old.treasury + G.VAST);
  assert.ok(Math.abs(G.progressOf(s, 'grid') - (old.points / 20) * 100) < 1e-9);
  assert.equal(G.loadSave({ ...s, progress: { zzz: 1 } }), null);
});
