import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../engine.js';
import * as R from '../revenue.js';
import * as T from '../talk.js';
import { LEVIES, FIRMS, METRICS, GROUPS } from '../data.js';

const game = (o = {}) => ({ ...G.newGame({ mode: 'open', seed: 7, ...o }), event: null, influence: 10, treasury: 200 });
const month = s => ({ ...G.nextMonth({ ...s, event: null }), event: null, over: null });
const run = (s, n) => { for (let i = 0; i < n; i++) s = month(s); return s; };

test('content is consistent', () => {
  assert.ok(LEVIES.length >= 8 && FIRMS.length >= 6);
  for (const x of [...LEVIES, ...FIRMS]) for (const k of Object.keys({ ...x.mods, ...x.serve })) assert.ok(k in METRICS || k in GROUPS, `${x.id}.${k}`);
});

test('each levy raises income and has a price in satisfaction or the economy', () => {
  for (const l of LEVIES) {
    const s = game({ resource: 'oil' }), n = R.setLevy(s, l.id, 3);
    assert.ok(G.forecast(n).net > G.forecast(s).net + 0.8, l.id);
    assert.ok(Object.entries(l.mods).some(([k, d]) => d * (METRICS[k]?.good ?? 1) < 0), l.id);
  }
  const heavy = LEVIES.reduce((s, l) => (R.cannotLevy(s, l.id) ? s : R.setLevy(s, l.id, 3)), game());
  assert.ok(G.approval(run(heavy, 12)) < G.approval(run(game(), 12)) - 5);
});

test('levels are clamped, unknown levies refused, oil output needs oil', () => {
  assert.equal(R.setLevy(game(), 'vat', 99).revenue.levies.vat, 3);
  assert.equal(R.setLevy(game(), 'vat', -4).revenue.levies.vat, 0);
  assert.throws(() => R.setLevy(game(), 'vat', NaN));
  assert.throws(() => R.setLevy(game(), '__proto__', 1));
  assert.ok(R.cannotLevy(game(), 'pump'));
});

test('a national company earns by policy, grows, and can be sold once', () => {
  const s = R.found(game(), 'airline'), f = x => R.firmIncome(x, 'airline');
  assert.ok(s.treasury < 200 && f(s) > 0);
  assert.ok(f(R.setPolicy(s, 'airline', 'profit')) > f(s) && f(R.setPolicy(s, 'airline', 'serve')) < f(s));
  assert.ok(f(R.expand(s, 'airline')) > f(s));
  const sold = R.sellFirm(s, 'airline');
  assert.ok(sold.treasury > s.treasury && sold.treasury < 200, 'no profit from founding and selling at once');
  assert.throws(() => R.sellFirm(sold, 'airline'));
  assert.throws(() => R.found(s, 'airline'));
  assert.throws(() => R.found({ ...s, treasury: 1, debt: 199 }, 'bank'));
  assert.throws(() => R.setPolicy(s, 'airline', 'x'));
});

test('the sovereign fund grows, covers a deficit before debt, and cannot be overdrawn', () => {
  const s = R.deposit(game(), 100);
  assert.equal(s.treasury, 100); assert.equal(s.revenue.fund.balance, 100);
  assert.ok(run({ ...s, treasury: 500 }, 24).revenue.fund.balance > 105);
  assert.throws(() => R.withdraw(s, 150)); assert.throws(() => R.deposit(s, 150)); assert.throws(() => R.deposit(s, -5));
  const poor = month({ ...s, treasury: -40 });
  assert.ok(poor.revenue.fund.balance < 100 && poor.debt <= s.debt && poor.treasury >= 0);
});

test('a bold plan swings more than a safe one', () => {
  const spread = plan => { const v = []; for (let seed = 1; seed < 30; seed++) v.push(month(R.setPlan(R.deposit(game({ seed }), 100), plan)).revenue.fund.last); return Math.max(...v) - Math.min(...v); };
  assert.ok(spread('bold') > spread('safe') + 3);
});

test('the forecast still matches the booked balance', () => {
  const s = R.setLevy(R.found(game(), 'bank'), 'vat', 2), n = G.nextMonth(s);
  assert.ok(Math.abs(n.treasury - s.treasury - G.forecast(s).net) < 1e-9);
});

test('the economy minister can be ordered to change a levy', () => {
  const s = game(), r = T.applyMinister(s, 'economy', T.offlineMinister(s, 'economy', 'ارفع الجمارك إلى 2')).state;
  assert.equal(r.revenue.levies.customs, 2);
  assert.equal(T.applyMinister(s, 'economy', { reply: 'نعم', controls: [{ do: 'levy', id: 'zzz', level: 2 }] }).state.revenue.levies.vat ?? 0, 0);
});

test('a version 6 save is upgraded and keeps its projects', () => {
  const old = JSON.parse(readFileSync(new URL('./save-v6.json', import.meta.url))), s = G.loadSave(old);
  assert.ok(s); assert.deepEqual(s.invest, old.invest);
  for (const bad of [{ levies: { vat: 'x' } }, { fund: null }, { firms: { zzz: { level: 1, policy: 'profit' } } }]) assert.equal(G.loadSave({ ...s, revenue: { ...s.revenue, ...bad } }), null);
});

test('a company can be founded on credit when the treasury is short, within the credit line', () => {
  const s = { ...game({ resource: 'oil' }), treasury: 12, debt: 0 };
  assert.equal(R.cannotFound(s, 'bank'), null);
  const n = R.found(s, 'bank');
  assert.equal(n.treasury, 0);
  assert.ok(Math.abs(n.debt - 33 * 1.05) < 1e-9 && n.revenue.firms.bank);
  assert.ok(R.cannotFound({ ...s, debt: 790 }, 'bank'));
  assert.throws(() => R.found({ ...s, debt: 790 }, 'bank'));
});
