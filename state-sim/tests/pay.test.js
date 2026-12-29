import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../engine.js';
import * as S from '../staff.js';
import * as R from '../revenue.js';

const game = (o = {}) => ({ ...G.newGame({ mode: 'open', seed: 7, ...o }), event: null, influence: 10 });

test('salaries are counted in millions: about one million a month each, ministers included', () => {
  for (const skill of [0, 50, 100]) { const m = S.salaryOf({ skill }) * 1000; assert.ok(m >= 0.4 && m <= 1.6, String(m)); } assert.ok(S.salaryOf({ skill: 90 }) > S.salaryOf({ skill: 30 }));
  const s = S.fillAll(S.appointBest(game(), 'recruiter')), all = [...s.staff, ...Object.values(s.ministers)]; assert.ok(Math.abs(S.salaries(s) - all.reduce((a, p) => a + S.salaryOf(p), 0)) < 1e-12); assert.ok(G.forecast(s).team < 0.1, 'the whole state payroll is under 100 million');
});

test('value added tax has clear rates, earns more at each one, and is felt by people', () => {
  assert.deepEqual(R.VAT, [0, 5, 10, 15]); let was = -1; R.VAT.forEach((rate, level) => { const s = R.setLevy(game(), 'vat', level); assert.equal(R.vatRate(s), rate); assert.ok(R.levyIncome(s, 'vat') > was); was = R.levyIncome(s, 'vat'); });
  const hi = R.setLevy(game(), 'vat', 3); assert.ok(R.revenueMod(hi, 'workers') < 0 && R.revenueMod(hi, 'inflation') > 0); assert.ok(G.forecast(hi).net > G.forecast(game()).net + 3);
});
