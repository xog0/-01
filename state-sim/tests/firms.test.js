import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../engine.js';
import * as R from '../revenue.js';
import { FIRMS } from '../data.js';

const game = (o = {}) => ({ ...G.newGame({ mode: 'open', seed: 7, preset: 'riwa' }), event: null, treasury: 900, debt: 0, ...o });
const save = s => G.loadSave(JSON.parse(JSON.stringify(s)));
const states = { rich: {}, empty: { treasury: 0 }, drowned: { treasury: 0, debt: 148 }, below: { treasury: -5, debt: 148 } };

test('in every money situation each company can be founded and grown to full size', () => {
  for (const [name, o] of Object.entries(states)) for (const f of FIRMS) {
    let s = game(o); const way = () => (R.cannotFound(s, f.id) ? 'partner' : 'state'); s = R.found(s, f.id, way()); assert.equal(s.revenue.firms[f.id].level, 1, `${name} ${f.id}`);
    while (s.revenue.firms[f.id].level < R.FIRM_LEVEL) { s = { ...s, month: s.month + 1 }; const was = s.revenue.firms[f.id].level; s = R.expand(s, f.id, R.cannotExpand(s, f.id) ? 'partner' : 'state'); assert.equal(s.revenue.firms[f.id].level, was + 1); }
    assert.ok(R.cannotExpand(s, f.id) && R.firmIncome(s, f.id) > 0); assert.ok(save(s), name); assert.ok(s.debt <= Math.max(o.debt ?? 0, G.debtLimit(s) * 0.85), 'never pushed into bankruptcy');
  }
});

test('expanding borrows what the treasury lacks, as founding does', () => {
  const s = { ...R.found(game(), 'airline'), treasury: 10 }, n = R.expand(s, 'airline'); assert.equal(n.revenue.firms.airline.level, 2); assert.equal(n.treasury, 0); assert.ok(n.debt > s.debt);
  const full = R.expand({ ...s, treasury: 500 }, 'airline'); assert.equal(full.debt, s.debt); assert.ok(R.cannotExpand({ ...s, treasury: 0, debt: 148 }, 'airline'));
});

test('a private partner pays everything and takes a share, which can be bought back', () => {
  const own = R.found(game(), 'bank'), half = R.found(game(), 'bank', 'partner'); assert.equal(half.treasury, 900); assert.equal(half.debt, 0);
  assert.ok(Math.abs(R.firmIncome(half, 'bank') - R.firmIncome(own, 'bank') / 2) < 0.02); assert.ok(R.firmValue(half, 'bank') < R.firmValue(own, 'bank'));
  assert.ok(R.cannotPartner(half, 'bank'), 'one deal a month'); assert.ok(half.metrics.corruption > own.metrics.corruption); const grown = R.expand({ ...half, month: 1 }, 'bank', 'partner'); assert.ok(R.stateShare(grown, 'bank') < 0.5 && R.firmIncome(grown, 'bank') > R.firmIncome(half, 'bank'), 'growing with a partner still pays');
  const back = R.buyBack(grown, 'bank'); assert.equal(R.stateShare(back, 'bank'), 1); assert.ok(back.treasury < grown.treasury); assert.throws(() => R.buyBack(back, 'bank')); assert.throws(() => R.buyBack({ ...grown, treasury: 0, debt: 148 }, 'bank'));
  assert.throws(() => R.found(game(), 'bank', 'x')); assert.throws(() => R.expand(own, 'bank', 'x'));
});

test('selling to a partner-funded round trip never makes free money', () => {
  let s = R.found(game(), 'energyco', 'partner'); const cash = R.firmValue(s, 'energyco'), sold = R.sellFirm(s, 'energyco'); assert.ok(cash < FIRMS.find(f => f.id === 'energyco').cost * 0.3); assert.ok(sold.groups.workers < s.groups.workers);
  assert.ok(R.cannotFound(sold, 'energyco') || R.cannotPartner(sold, 'energyco'), 'the same company cannot be founded and sold again at once');
});

test('a bigger company serves more, but not without limit', () => {
  const at = level => { const s = R.setPolicy(R.found(game(), 'pharma'), 'pharma', 'serve'); s.revenue.firms.pharma.level = level; return R.revenueMod(s, 'health'); }; assert.ok(at(10) > at(3) && at(10) < at(3) * 2);
});

test('older saves without shares still work; impossible shares and sizes are refused', () => {
  const s = R.found(game(), 'telco'); s.revenue.firms.telco = { level: 3, policy: 'mixed' }; assert.ok(save(s)); assert.equal(R.stateShare(s, 'telco'), 1); assert.equal(R.expand(s, 'telco').revenue.firms.telco.level, 4);
  for (const bad of [{ share: 0 }, { share: 2 }, { level: 99 }, { level: 1.5 }]) { const x = structuredClone(s); Object.assign(x.revenue.firms.telco, bad); assert.equal(save(x), null, JSON.stringify(bad)); }
});
