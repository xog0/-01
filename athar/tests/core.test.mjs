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
  const order = ['20:30', '23:58', '00:10', '01:56', '06:10'].map((t) => C.timeKey(t));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.equal(C.timeKey('bad'), Number.MAX_SAFE_INTEGER);
});

test('timeKey orders a day when the case starts its day early', () => {
  const order = ['07:40', '11:15', '12:30', '16:05', '23:50', '01:10'].map((t) => C.timeKey(t, 5));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.equal(C.timeKey('11:00', 99), C.timeKey('11:00'), 'a bad day start falls back to noon');
  const cs = { dayStart: 5, evidence: [{ id: 'e', facts: [{ id: 'b', t: '14:00', text: 'b' }, { id: 'a', t: '09:30', text: 'a' }] }], scene: { notes: [] }, people: [] };
  const got = C.collectFacts(cs, { seen: { 'ev:e': true }, asked: {} }).map((f) => f.id);
  assert.deepEqual(got, ['a', 'b']);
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

test('to12 shows a clock time in 12-hour form', () => {
  const NB = ' ';
  assert.equal(C.to12('21:40'), `9:40${NB}م`);
  assert.equal(C.to12('00:44'), `12:44${NB}ص`);
  assert.equal(C.to12('12:05'), `12:05${NB}م`);
  assert.equal(C.to12('07:00'), `7:00${NB}ص`);
  assert.equal(C.to12('19:00', true), `7${NB}م`);
  assert.equal(C.to12('19:30', true), `7:30${NB}م`);
  assert.equal(C.to12('bad'), 'bad');
  assert.equal(C.to12('25:00'), '25:00');
});

test('dayMonth names the month of each bank row', () => {
  assert.equal(C.dayMonth('12/03', 'نوفمبر'), '3 ديسمبر');
  assert.equal(C.dayMonth('11/28', 'ديسمبر'), '28 نوفمبر');
  assert.equal(C.dayMonth('09/01'), '1 سبتمبر');
  assert.equal(C.dayMonth('13/01', 'مارس'), '1 مارس');
  assert.equal(C.dayMonth('أمس', 'مارس'), 'أمس');
});

test('times12 rewrites times inside text and leaves durations alone', () => {
  const NB = ' ';
  assert.equal(C.times12('بين 22:30 و23:30'), `بين 10:30${NB}م و11:30${NB}م`);
  assert.equal(C.times12('13:42–13:46'), `1:42${NB}م–1:46${NB}م`);
  assert.equal(C.times12('(22:10)'), `(10:10${NB}م)`);
  // already carries a day part: only the hour changes
  assert.equal(C.times12('06:05 فجراً'), '6:05 فجراً');
  assert.equal(C.times12('20:45 مساءً'), '8:45 مساءً');
  assert.equal(C.times12('«11:42 مساءً»'), '«11:42 مساءً»');
  assert.equal(C.times12('اجتماع 7:00 ص».'), 'اجتماع 7:00 ص».');
  assert.equal(C.times12('20:30 من المساء'), `8:30${NB}م من المساء`);
  // not clock times
  assert.equal(C.times12('1:30:12'), '1:30:12');
  assert.equal(C.times12('مقياس 1:50000'), 'مقياس 1:50000');
  assert.equal(C.times12(null), '');
});
