import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readRows, publish } from '../board.js';

const doc = (id, weeks) => ({ id, data: () => ({ weeks }) });
test('rows from other players are checked, ranked and limited to the week', () => {
  const rows = readRows([doc('a', { 10: { score: 40, months: 24 } }), doc('b', { 10: { score: 70, months: 24 } }), doc('c', { 9: { score: 99, months: 24 } }), doc('d', { 10: { score: 9999, months: 24 } }), doc('e', { 10: { score: '<b>', months: 24 } }), { id: 'f', data: () => null }], 10);
  assert.deepEqual(rows.map(r => r.id), ['b', 'a']);
});
test('only a better result is saved, other weeks are kept, old ones are dropped', async () => {
  let saved = { weeks: { 1: { score: 1, months: 1 }, 5: { score: 50, months: 24 }, 6: { score: 1, months: 1 }, 7: { score: 1, months: 1 }, 8: { score: 1, months: 1 }, 9: { score: 1, months: 1 } } };
  const board = { id: 'me', db: { doc: p => { assert.equal(p, 'scores/me'); return { get: async () => ({ exists: true, data: () => saved }), set: async v => { saved = v; } }; } } };
  assert.equal(await publish(board, 5, { score: 40, months: 24 }), false); assert.equal(await publish(board, 10, { score: 66, months: 24 }), true);
  assert.equal(saved.weeks[10].score, 66); assert.equal(saved.weeks[5].score, 50); assert.equal(saved.weeks[1], undefined);
});
