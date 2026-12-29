import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../engine.js';
import * as S from '../staff.js';
import * as T from '../talk.js';
import { OFFICES, MISSIONS, DOMAINS, METRICS, GROUPS, BLOCS, POSTS } from '../data.js';

const game = (o = {}) => ({ ...G.newGame({ mode: 'open', seed: 7, ...o }), event: null, influence: 10 });
const month = s => ({ ...G.nextMonth({ ...s, event: null }), event: null, over: null });
const hired = (office = 'envoy', o) => S.hire(S.search(game(o), office), 0);
const until = s => { for (let i = 0; i < 12 && s.tasks.length; i++) s = month(s); return s; };
const sure = (s, who, skill) => { const n = structuredClone(s), p = S.personOf(n, who); Object.assign(p, { skill, loyal: 90, honest: 95 }); return n; };

test('a new rule opens with 1000 billion, and the harder start keeps the country\'s own purse', () => {
  assert.equal(G.newGame({ seed: 1 }).treasury, 1000);
  assert.equal(G.newGame({ seed: 1, preset: 'riwa' }).treasury, 1000);
  assert.equal(G.newGame({ seed: 1, preset: 'riwa', purse: 'own' }).treasury, 30);
});

test('content is consistent', () => {
  assert.ok(OFFICES.length >= 8 && MISSIONS.length >= 14);
  const ok = k => k in METRICS || k in GROUPS || (k.startsWith('bloc:') && k.slice(5) in BLOCS);
  for (const o of OFFICES) { assert.ok(o.domain in DOMAINS); assert.ok(Object.keys(o.mods).every(k => k in METRICS || k in GROUPS), o.id); }
  for (const m of MISSIONS) assert.ok(m.domain in DOMAINS && m.months > 0 && Object.keys(m.fx).every(ok), m.id);
  for (const d of Object.keys(DOMAINS)) assert.ok(MISSIONS.some(m => m.domain === d), d);
});

test('searching offers three different candidates and hiring fills the post', () => {
  const s = S.search(game(), 'envoy');
  assert.equal(new Set(s.search.list.map(p => p.name)).size, 3);
  const n = S.hire(s, 1);
  assert.equal(n.staff[0].name, s.search.list[1].name);
  assert.equal(n.search, null);
  assert.ok(G.forecast(n).net < G.forecast(s).net, 'salaries are paid');
  assert.throws(() => S.search(n, 'envoy'));
  assert.throws(() => S.hire(n, 0));
});

test('the player can invent a post; its title is bounded and its domain checked', () => {
  const s = S.hire(S.search(game(), { title: '  مستشار شؤون الصحراء ' + 'س'.repeat(90), domain: 'people' }), 0);
  assert.ok(s.staff[0].title.startsWith('مستشار') && s.staff[0].title.length <= 40);
  assert.throws(() => S.search(game(), { title: '  ', domain: 'people' }));
  assert.throws(() => S.search(game(), { title: 'x', domain: 'magic' }));
});

test('posts are limited, names never clash, dismissal frees the post and its mission', () => {
  let s = game();
  for (const o of OFFICES.filter(o => o.id !== 'research' && !o.vote)) s = S.hire(S.search(s, o.id), 0);
  while (s.staff.length < S.MAX_STAFF) s = S.hire(S.search(s, { title: `مستشار ${s.staff.length}`, domain: 'media' }), 0);
  assert.throws(() => S.search(s, { title: 'منصب', domain: 'media' }));
  assert.equal(S.hire(S.search(s, 'research'), 0).staff.length, S.MAX_STAFF + 1, 'the research chief always has a seat');
  const names = [...Object.values(s.ministers), ...Object.values(s.pool).flat(), ...s.staff].map(p => p.name);
  assert.ok(names.every(Boolean)); assert.equal(new Set(names).size, names.length);
  const who = `staff:${s.staff[0].id}`; s = S.assign(s, who, MISSIONS[0].id);
  const n = S.dismissStaff(s, s.staff[0].id);
  assert.equal(n.staff.length, S.MAX_STAFF - 1); assert.equal(n.tasks.length, 0);
});

test('officials and ministers both carry out missions, one at a time', () => {
  let s = hired(); const who = `staff:${s.staff[0].id}`;
  s = S.assign(s, who, 'peace'); s = S.assign(s, 'health', 'clinicsrun');
  assert.equal(s.tasks.length, 2);
  assert.throws(() => S.assign(s, who, 'jobsdrive'));
  assert.throws(() => S.assign(s, 'nobody', 'peace')); assert.throws(() => S.assign(s, 'media', 'zzz'));
  assert.ok(G.power(s, 'health') < G.power({ ...s, tasks: [] }, 'health'), 'a minister away on a mission is distracted');
  const n = until(s);
  assert.equal(n.tasks.length, 0); assert.equal(n.results.length, 2);
});

test('skill and the right field raise the odds', () => {
  const s = hired(), who = `staff:${s.staff[0].id}`;
  assert.ok(S.odds(sure(s, who, 95), who, 'peace') > S.odds(sure(s, who, 20), who, 'peace') + 0.2);
  assert.ok(S.odds(s, who, 'peace') > S.odds(s, who, 'clinicsrun') - 0.1);
  for (const m of MISSIONS) for (const w of [who, ...Object.keys(POSTS)]) { const o = S.odds(s, w, m.id); assert.ok(o >= 0.1 && o <= 0.95); }
});

test('good officials succeed far more often than weak ones', () => {
  const wins = skill => { let n = 0; for (let seed = 1; seed <= 150; seed++) { const s = hired('envoy', { seed }), who = `staff:${s.staff[0].id}`; n += until(S.assign(sure(s, who, skill), who, 'peace')).results[0].grade === 'win'; } return n; };
  assert.ok(wins(95) > wins(10) + 37);
});

test('special missions do what they promise', () => {
  const go = (id, prep = x => x) => { for (let seed = 1; seed < 60; seed++) { let s = prep(hired('envoy', { seed })); const who = `staff:${s.staff[0].id}`; s = S.assign(sure(s, who, 100), who, id); const before = s, n = until(s); if (n.results[0].grade === 'win') return [before, n]; } throw new Error(id); };
  const [, r] = go('reconcile', s => ({ ...s, feud: ['economy', 'media'] })); assert.equal(r.feud, null);
  const [a, b] = go('debts', s => ({ ...s, debt: 200 })); assert.ok(b.debt < a.debt - 5);
});

test('a mission in the player\'s own words is bounded and priced', () => {
  const s = hired(), who = `staff:${s.staff[0].id}`;
  const m = S.normalizeMission(s, { title: 'م'.repeat(300), domain: 'nope', months: 999, fx: { health: 900, evil: 5, youth: 50 }, cost: -100 });
  assert.ok(m.title.length <= 80 && m.months <= 8 && m.domain in DOMAINS && m.cost > 0);
  assert.ok(Object.values(m.fx).every(v => Math.abs(v) <= 8) && !('evil' in m.fx));
  for (const bad of [null, {}, { title: 'x' }, { title: 'x', fx: {} }]) assert.equal(S.normalizeMission(s, bad), null);
  assert.equal(S.assign(s, who, { title: 'افتتاح ملاعب', months: 3, fx: { youth: 5 } }).tasks[0].title, 'افتتاح ملاعب');
});

test('typed missions work for officials and ministers, with and without Claude', () => {
  const s = hired(), who = `staff:${s.staff[0].id}`;
  assert.equal(G.cannotTalk(s, who), null);
  const n = T.applyStaff(s, who, T.offlineStaff(s, who, 'اذهب وفاوض الجيران على السلام'));
  assert.equal(n.tasks[0].mission, 'peace');
  assert.equal(T.offlineStaff(s, who, 'صباح الخير').mission, null);
  const ai = T.readMinister({ reply: 'حاضر', mission: { title: 'جولة في القرى', months: 2, fx: { health: 4 } } });
  assert.equal(T.applyMinister(s, 'health', ai).state.tasks[0].who, 'health');
  assert.equal(T.applyMinister(s, 'health', T.offlineMinister(s, 'health', 'أوكلك بمهمة: قوافل طبية')).state.tasks[0].mission, 'clinicsrun');
  assert.ok(JSON.stringify(T.staffPrompt(s, who, 'مرحبا')).includes(s.staff[0].title));
  assert.ok(G.isValidSave(JSON.parse(JSON.stringify(n))));
});

test('replacing a minister cancels their mission', () => {
  const s = S.assign(game(), 'economy', 'jobsdrive');
  assert.equal(G.act(s, 'appoint', 'economy:0').tasks.length, 0);
});

test('a version 7 save is upgraded, keeps everything and receives the opening grant once', () => {
  const old = JSON.parse(readFileSync(new URL('./save-v7.json', import.meta.url))), s = G.loadSave(old);
  assert.ok(s); assert.ok(Math.abs(s.treasury - old.treasury - 1000 - G.VAST) < 1e-6); assert.deepEqual(s.revenue, old.revenue);
  assert.equal(G.loadSave(JSON.parse(JSON.stringify(s))).treasury, s.treasury);
  for (const bad of [{ staff: [{ name: 5 }] }, { tasks: [{ who: 'x' }] }, { search: { list: 3 } }, { results: null }]) assert.equal(G.loadSave({ ...s, ...bad }), null);
});

test('hiring never depends on influence', () => {
  const s = { ...game(), influence: 0 };
  assert.equal(S.hire(S.search(s, 'research'), 0).staff.length, 1);
  assert.ok(S.MAX_STAFF >= 20);
});
