import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../engine.js';
import { EVENTS, TECHS, POSTS, PRESETS } from '../data.js';

const game = (o = {}) => G.newGame({ mode: 'open', seed: 7, ...o });
const quiet = s => ({ ...s, event: null });
/** Plays n months; `pick` chooses an event option, `plan` runs before each month. */
function play(s, n, pick = () => 0, plan = x => x) {
  for (let i = 0; i < n && !s.over; i++) {
    if (s.event) s = G.choose(s, pick(s));
    if (s.over) break;
    s = G.nextMonth(plan(s));
  }
  return s;
}

test('same seed and same decisions give the same history', () => {
  assert.deepEqual(play(game(), 12), play(game(), 12));
});

test('actions never mutate the previous state', () => {
  const s = quiet(game()), before = structuredClone(s);
  G.nextMonth(s); G.setBudget(s, 'education', 9); G.act(s, 'speech');
  assert.deepEqual(s, before);
});

test('state survives a JSON round trip (saving)', () => {
  const s = play(game(), 5);
  assert.ok(G.isValidSave(JSON.parse(JSON.stringify(s))));
  for (const bad of [null, {}, { v: 1 }, 'x', { ...s, metrics: { economy: 'a' } }, { ...s, event: { id: 'nope' } }])
    assert.equal(G.isValidSave(bad), false);
});

test('a pending event blocks the next month', () => {
  const s = { ...game(), event: { id: EVENTS[0].id, post: 'economy' } };
  assert.throws(() => G.nextMonth(s));
});

test('every choice of every event applies and keeps values in range', () => {
  for (const e of EVENTS) for (let i = 0; i < e.choices.length; i++) {
    const s = { ...game(), event: { id: e.id, post: 'security' } };
    const n = G.choose(s, i);
    assert.equal(n.event, null, e.id);
    for (const v of [...Object.values(n.metrics), ...Object.values(n.groups)])
      assert.ok(Number.isFinite(v) && v >= 0 && v <= 100, e.id);
    assert.ok(Number.isFinite(n.treasury));
  }
});

test('the forecast matches the balance actually booked', () => {
  const s = quiet(game()), n = G.nextMonth(s);
  assert.ok(Math.abs(n.treasury - s.treasury - G.forecast(s).net) < 1e-9);
});

test('overspending turns into debt, and too much debt is bankruptcy', () => {
  const s = { ...quiet(game()), treasury: -20 };
  const n = G.nextMonth(s);
  assert.ok(n.treasury >= 0 && n.debt > s.debt);
  assert.equal(G.nextMonth({ ...quiet(game()), debt: 400 }).over.type, 'bankrupt');
});

test('education spending pays off slowly', () => {
  const run = b => play(G.setBudget(game(), 'education', b), 24, () => 0).metrics.education;
  assert.ok(run(9) > run(1) + 10);
});

test('budget and tax are clamped', () => {
  assert.equal(G.setBudget(game(), 'education', 99).budget.education, 10);
  assert.equal(G.setTax(game(), 0).tax, 5);
  assert.throws(() => G.setBudget(game(), 'nope', 3));
});

test('investigating reveals honesty; appointing replaces the minister', () => {
  let s = { ...quiet(game()), influence: 10 };
  s = G.act(s, 'investigate', 'economy');
  assert.equal(s.ministers.economy.known, true);
  const next = s.pool.economy[0].name;
  s = G.act(s, 'appoint', 'economy:0');
  assert.equal(s.ministers.economy.name, next);
  assert.equal(s.pool.economy.length, 2);
});

test('actions without enough influence are refused with a reason', () => {
  const s = { ...quiet(game()), influence: 0 };
  assert.ok(G.cannot(s, 'speech'));
  assert.throws(() => G.act(s, 'speech'));
});

test('a feud lowers effectiveness until reconciled', () => {
  const s = { ...quiet(game()), influence: 10, feud: ['economy', 'education'] };
  const n = G.act(s, 'reconcile');
  assert.equal(n.feud, null);
  assert.ok(G.power(n, 'economy') > G.power(s, 'economy'));
});

test('research needs prerequisites and finishes', () => {
  const s = quiet(game());
  const deep = TECHS.find(t => t.needs);
  assert.throws(() => G.research(s, deep.id));
  const done = play(G.research(s, deep.needs), 20);
  assert.ok(done.techs.includes(deep.needs));
});

test('a neglected army raises coup risk and can end the rule', () => {
  let s = quiet(game());
  const base = G.coupRisk(s);
  s.groups = { ...s.groups, military: 5 };
  s.ministers.security = { ...s.ministers.security, loyal: 5, ambition: 95 };
  assert.ok(G.coupRisk(s) > base + 30);
  const ends = Array.from({ length: 20 }, (_, i) =>
    play(G.setBudget(game({ seed: i + 1 }), 'security', 0), 60, st => 0).over?.type);
  assert.ok(ends.includes('coup'), String(ends));
});

test('collapse in approval causes a revolution', () => {
  let s = quiet(game());
  s.lowMonths = 2;
  for (const g of Object.keys(s.groups)) s.groups[g] = 2;
  s.groups.military = 90; s.ministers.security.loyal = 95;
  assert.equal(G.nextMonth(s).over.type, 'revolution');
});

test('elections: winning twice is victory, losing ends the game', () => {
  const at = (month, v, terms = 0) => {
    const s = quiet(game({ mode: 'election' }));
    s.month = month; s.terms = terms;
    for (const g of Object.keys(s.groups)) s.groups[g] = v;
    return G.nextMonth(s);
  };
  assert.equal(at(23, 25).over.type, 'lost');
  const first = at(23, 85);
  assert.equal(first.over, null); assert.equal(first.terms, 1);
  assert.equal(at(47, 85, 1).over.win, true);
});

test('vision mode: reaching the goal wins, running out of time loses', () => {
  const s = quiet(game({ mode: 'vision', vision: 'knowledge' }));
  s.metrics.education = 100;
  assert.equal(G.nextMonth(s).over.win, true);
  const late = quiet(game({ mode: 'vision', vision: 'knowledge' })); late.month = 59;
  assert.equal(G.nextMonth(late).over.type, 'timeout');
});

test('open mode allows retiring with a legacy score', () => {
  const s = G.act(quiet(game()), 'retire');
  assert.equal(s.over.type, 'retired');
  assert.ok(G.score(s) >= 0 && G.score(s) <= 100);
});

test('balance: careful play usually survives a term, neglect does not last', () => {
  const careful = s => {
    if (!s.research) { const t = TECHS.find(t => !s.techs.includes(t.id) && (!t.needs || s.techs.includes(t.needs))); if (t) s = G.research(s, t.id); }
    if (s.feud && !G.cannot(s, 'reconcile')) s = G.act(s, 'reconcile');
    for (const p of Object.keys(POSTS)) if (s.ministers[p].loyal < 35 && !G.cannot(s, 'reward', p)) s = G.act(s, 'reward', p);
    if (s.treasury < 15) s = G.setTax(s, s.tax + 1);
    return s;
  };
  let ok = 0, bad = 0, rows = [];
  for (const preset of [undefined, ...PRESETS.map(p => p.id)]) for (let i = 1; i <= 25; i++) {
    const a = play(game({ seed: i, preset }), 24, () => 0, careful);
    rows.push([preset, a.over?.type || Math.round(G.approval(a)), Math.round(a.debt)].join(':'));
    ok += !a.over;
    let z = game({ seed: i, preset });
    for (const p of Object.keys(POSTS)) z = G.setBudget(z, p, 0);
    bad += !!play(z, 48, s => G.eventOf(s).choices.length - 1).over;
  }
  if (process.env.SHOW) console.log(rows.join(' '), ok, bad);
  assert.ok(ok >= 70, `careful survived ${ok}/100`);
  assert.ok(bad >= 80, `neglect fell ${bad}/100`);
});
