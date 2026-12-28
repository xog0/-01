import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../engine.js';
import { EVENTS, POSTS } from '../data.js';

const game = (o = {}) => G.newGame({ mode: 'open', seed: 7, ...o });
const calm = s => ({ ...s, event: null });
const run = (s, n, plan = x => x) => { for (let i = 0; i < n && !s.over; i++) { if (s.event) s = G.choose(s, 0); if (!s.over) s = G.nextMonth(plan(s)); } return s; };

test('twenty-four ministries, each with a named minister and two distinct candidates', () => {
  for (let seed = 1; seed < 40; seed++) {
    const s = run(game({ seed }), 20);
    assert.equal(Object.keys(s.ministers).length, 24);
    const names = [...Object.values(s.ministers), ...Object.values(s.pool).flat()].map(m => m.name);
    assert.ok(names.every(Boolean));
    assert.equal(new Set(names).size, 72);
  }
});

test('health, justice and media budgets move their own metric', () => {
  // Averaged over several games: one unlucky event must not decide it.
  const at = (post, b, k) => { let sum = 0; for (let seed = 1; seed <= 8; seed++) sum += run(G.setBudget(game({ seed }), post, b), 18).metrics[k]; return sum / 8; };
  assert.ok(at('health', 9, 'health') > at('health', 1, 'health') + 10);
  assert.ok(at('justice', 9, 'corruption') < at('justice', 1, 'corruption') - 4);
  assert.ok(at('media', 9, 'trust') > at('media', 1, 'trust') + 8);
});

test('a speech works better when the media is trusted', () => {
  const gain = trust => { const s = calm(game()); s.metrics.trust = trust; return G.act(s, 'speech').groups.youth - s.groups.youth; };
  assert.ok(gain(90) > gain(10));
});

test('ministry tools change their metric', () => {
  const s = { ...calm(game()), influence: 10 };
  assert.ok(G.act(s, 'campaign').metrics.health > s.metrics.health);
  assert.ok(G.act(s, 'audit').metrics.corruption < s.metrics.corruption);
  assert.ok(G.act(s, 'press').metrics.trust > s.metrics.trust);
});

test('a chained event arrives after its delay and never at random', () => {
  const chains = EVENTS.flatMap(e => e.choices.map((c, i) => [e, c, i])).filter(([, c]) => c.next);
  assert.ok(chains.length >= 3);
  for (const [e, c, i] of chains) {
    const target = EVENTS.find(x => x.id === c.next.id);
    assert.equal(target.w(game()), 0);
    let s = G.choose({ ...game(), event: { id: e.id, post: 'economy' } }, i), hit = null;
    for (let m = 0; m < c.next.in; m++) { if (s.event) s = { ...s, event: null }; s = { ...s, over: null }; s = G.nextMonth(s); hit = s.event?.id; }
    assert.equal(hit, target.id, e.id);
  }
});

test('two chained events due together both arrive, one per month', () => {
  const s = calm(game());
  const [a, b] = EVENTS.filter(e => e.chained && e.id !== 'confidence');
  s.later = [a, b].map(e => ({ month: 1, fx: {}, post: 'economy', event: e.id }));
  const one = G.nextMonth(s), two = G.nextMonth({ ...one, event: null });
  assert.deepEqual([one.event.id, two.event.id], [a.id, b.id]);
});

test('content: at least 30 events, unique ids, no repeat within a year', () => {
  assert.ok(EVENTS.length >= 30);
  assert.equal(new Set(EVENTS.map(e => e.id)).size, EVENTS.length);
  for (let seed = 1; seed < 15; seed++) {
    let s = game({ seed }); const last = {};
    while (s.month < 48 && !s.over) {
      if (s.event) {
        assert.ok(last[s.event.id] === undefined || s.event.id === 'confidence' || s.month - last[s.event.id] >= 12, s.event.id);
        last[s.event.id] = s.month; s = G.choose(s, 0);
        if (s.over) break;
      }
      s = G.nextMonth(s);
    }
  }
});

test('a real save from version 1 is upgraded and keeps its history', () => {
  const old = JSON.parse(readFileSync(new URL('./save-v1.json', import.meta.url)));
  const s = G.loadSave(old);
  assert.ok(s && G.isValidSave(s));
  assert.equal(s.month, old.month);
  assert.equal(s.ministers.economy.name, old.ministers.economy.name);
  assert.deepEqual(Object.keys(s.budget).sort(), Object.keys(POSTS).sort());
  assert.ok(run(s, 6).month > old.month);
  for (const bad of [null, {}, { v: 1 }, { v: 99 }]) assert.equal(G.loadSave(bad), null);
});
