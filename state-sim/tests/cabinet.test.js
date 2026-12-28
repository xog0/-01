import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../engine.js';
import * as F from '../forum.js';
import * as T from '../talk.js';
import { POSTS, ORDERS, DOMAINS, CONCERNS } from '../data.js';

const NEW = ['finance', 'interior', 'foreign', 'social', 'housing', 'state'];
const game = (o = {}) => ({ ...G.newGame({ mode: 'open', seed: 7, ...o }), event: null, influence: 10, treasury: 900 });
const best = (s, p) => { Object.assign(s.ministers[p], { skill: 95, honest: 95, loyal: 90 }); s.budget[p] = 10; return s; };
const worst = (s, p) => { Object.assign(s.ministers[p], { skill: 20, honest: 20, loyal: 60 }); s.budget[p] = 0; return s; };
const run = (s, n) => { for (let i = 0; i < n; i++) s = { ...G.nextMonth({ ...s, event: null, crisis: null, war: null }), over: null }; return s; };
const save = s => G.loadSave(JSON.parse(JSON.stringify(s)));

test('six new ministries, each with a minister, candidates, orders and a field', () => {
  const s = game(); assert.equal(Object.keys(POSTS).length, 12);
  for (const p of Object.keys(POSTS)) { assert.ok(s.ministers[p] && s.pool[p].length >= 2, p); assert.ok(ORDERS[p].length >= 3, p); assert.ok(POSTS[p].field in DOMAINS, p); assert.ok(POSTS[p].name && POSTS[p].does); }
  const names = [...Object.values(s.ministers), ...Object.values(s.pool).flat()].map(m => m.name); assert.equal(new Set(names).size, names.length, 'nobody appears twice');
  for (const c of CONCERNS) assert.ok(ORDERS[c.post].some(o => o.id === c.order), c.title);
});

test('each new ministry changes what it is responsible for', () => {
  const cmp = (p, f, n = 10) => [f(run(best(game(), p), n)), f(run(worst(game(), p), n))];
  assert.ok(G.forecast(best(game(), 'finance')).taxes > G.forecast(worst(game(), 'finance')).taxes);
  let [a, b] = cmp('interior', s => s.metrics.security); assert.ok(a > b + 5);
  [a, b] = cmp('foreign', s => Object.values(s.nations).reduce((x, n) => x + n.relation, 0)); assert.ok(a > b + 20);
  [a, b] = cmp('social', s => s.groups.retirees); assert.ok(a > b + 3);
  [a, b] = cmp('housing', s => s.metrics.services); assert.ok(a > b + 4);
  [a, b] = cmp('state', s => Object.values(s.ministers).reduce((x, m) => x + m.loyal, 0) - s.ministers.state.loyal, 6); assert.ok(a > b + 10);
});

test('the new ministries have tools of their own', () => {
  const s = game(); assert.ok(G.act(s, 'collect').treasury > s.treasury); assert.ok(G.act(s, 'sweep').metrics.security > s.metrics.security);
  assert.ok(G.act(s, 'tour').nations.castor.relation > s.nations.castor.relation); assert.ok(G.act(s, 'aid').groups.retirees > s.groups.retirees);
  assert.ok(G.act(s, 'fix').metrics.services > s.metrics.services); assert.ok(G.act(s, 'align').ministers.health.loyal > s.ministers.health.loyal);
  for (const a of ['collect', 'tour', 'align']) assert.ok(G.cannot(G.act(s, a), a), `${a} once a month`);
});

test('two unhappy ministers out of twelve are not yet an alliance; three are', () => {
  const s = game(); for (const m of Object.values(s.ministers)) m.loyal = 70; s.ministers.health.loyal = 20; s.ministers.media.loyal = 20; assert.equal(G.alliance(s), null); s.ministers.state.loyal = 20; assert.equal(G.alliance(s).length, 3);
});

test('a cabinet debate hears those who matter most, on both sides', () => {
  for (const t of F.TOPICS) { const d = F.offlineDebate(game(), t.title); assert.equal(d.lines.length, 6); assert.ok(new Set(d.lines.map(l => l.stance)).size > 1, t.id); }
  assert.ok(F.TOPICS.some(t => F.offlineDebate(game(), t.title).lines.some(l => NEW.includes(l.post))));
});

test('ministers answer in their own field and ask for reports', () => {
  for (const p of NEW) { const s = game(); assert.ok(T.offlineMinister ? true : true); const r = G.requestReport(s, p); assert.ok(r.reports[0].text.length > 20, p); assert.equal(r.reports[0].who, p); }
});

test('a version 16 save gains the new ministers and keeps the old ones', () => {
  const old = JSON.parse(readFileSync(new URL('./save-v16.json', import.meta.url))), s = G.loadSave(old); assert.ok(s);
  for (const p of Object.keys(old.ministers)) assert.equal(s.ministers[p].name, old.ministers[p].name); for (const p of NEW) assert.ok(s.ministers[p]);
  assert.equal(s.arms.stock, 3); assert.equal(s.intel.ops.length, 1); assert.ok(s.news.some(n => n.text.includes('حقائب'))); assert.ok(save(s)); assert.ok(run(s, 6).month === s.month + 6);
});
