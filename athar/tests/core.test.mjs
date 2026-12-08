import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const C = require('../public/core.js');

const secret = {
  solution: { suspect: 's2', motive: 'm3', evidence: 'e1' },
  debrief: { headline: 'سرّ', summary: ['أ', 'ب'] }
};

test('timeKey orders a night: evening before after-midnight', () => {
  const order = ['20:30', '23:58', '00:10', '01:56', '06:10'].map(C.timeKey);
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.equal(C.timeKey('bad'), Number.MAX_SAFE_INTEGER);
});

test('normalizeDigits accepts Arabic-Indic and Persian digits', () => {
  assert.equal(C.normalizeDigits('١٤٠٧'), '1407');
  assert.equal(C.normalizeDigits(' ۱۴۰۷ '), '1407');
  assert.equal(C.normalizeDigits(null), '');
});

test('formatClock', () => {
  assert.equal(C.formatClock(75), '01:15');
  assert.equal(C.formatClock(3725), '1:02:05');
  assert.equal(C.formatClock(-5), '00:00');
});

test('sealed verdict: right answer opens the debrief', async () => {
  const sealed = await C.sealSolution(secret, undefined, 1000);
  assert.equal(JSON.stringify(sealed).includes('s2'), false);
  const r = await C.checkVerdict(sealed, secret.solution);
  assert.deepEqual([r.suspect, r.motive, r.evidence], [true, true, true]);
  assert.deepEqual(r.debrief, secret.debrief);
});

test('sealed verdict: wrong parts are reported without the debrief', async () => {
  const sealed = await C.sealSolution(secret, undefined, 1000);
  const partial = await C.checkVerdict(sealed, { suspect: 's2', motive: 'm1', evidence: 'e1' });
  assert.deepEqual([partial.suspect, partial.motive, partial.evidence, partial.debrief], [true, false, true, null]);
  const wrong = await C.checkVerdict(sealed, { suspect: 's1', motive: 'm3', evidence: 'e1' });
  assert.equal(wrong.suspect, false);
  assert.equal(wrong.debrief, null);
  assert.equal(await C.openDebrief(sealed, { suspect: 's1', motive: 'm3', evidence: 'e1' }), null);
});

test('scoring rules and ranks', () => {
  assert.equal(C.verdictDelta({ suspect: true, motive: true, evidence: true }), 50);
  assert.equal(C.verdictDelta({ suspect: false, motive: true, evidence: true }), -20);
  assert.equal(C.verdictDelta({ suspect: true, motive: false, evidence: true }), -10);
  assert.equal(C.rankFor(150), 'كبير المحققين');
  assert.equal(C.rankFor(110), 'محقق أول');
  assert.equal(C.rankFor(80), 'محقق');
  assert.equal(C.rankFor(10), 'محقق متدرّب');
});

test('mergeState survives junk and clamps the score', () => {
  assert.deepEqual(C.mergeState(null), C.defaultState());
  const s = C.mergeState({ score: -40, seen: 'x', pick: { suspect: 'a' } });
  assert.equal(s.score, 0);
  assert.deepEqual(s.seen, {});
  assert.deepEqual(s.pick, { suspect: 'a', motive: '', evidence: '' });
  assert.equal(C.mergeState({ score: 'NaN' }).score, 100);
});

test('isUnlocked needs the exact evidence–person link', () => {
  const q = { id: 'q', unlock: 'ev1' };
  assert.equal(C.isUnlocked({ id: 'free' }, 'p1', {}), true);
  assert.equal(C.isUnlocked(q, 'p1', {}), false);
  assert.equal(C.isUnlocked(q, 'p1', { ev1: ['p2'] }), false);
  assert.equal(C.isUnlocked(q, 'p1', { ev1: ['p2', 'p1'] }), true);
});

test('shuffled keeps every item and does not mutate', () => {
  const src = [1, 2, 3, 4, 5];
  const out = C.shuffled(src);
  assert.deepEqual([...out].sort(), src);
  assert.deepEqual(src, [1, 2, 3, 4, 5]);
});
