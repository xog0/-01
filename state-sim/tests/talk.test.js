import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../engine.js';
import * as T from '../talk.js';
import { ORDERS, POSTS, TECHS, CITIZENS, GROUPS, METRICS, CONCERNS } from '../data.js';

const game = (o = {}) => ({ ...G.newGame({ mode: 'open', seed: 7, ...o }), event: null, influence: 10, treasury: 100 });
const month = s => ({ ...G.nextMonth({ ...s, event: null }), event: null, over: null });

test('oil and energy countries go bankrupt at one trillion, others at 200', () => {
  const oil = game({ resource: 'oil' }), farm = game();
  assert.equal(G.debtLimit(oil), 1000);
  assert.equal(G.debtLimit(farm), 200);
  assert.equal(G.debtLimit({ ...farm, techs: ['nuclear'] }), 1000);
  assert.notEqual(G.nextMonth({ ...oil, debt: 900 }).over?.type, 'bankrupt');
  assert.equal(G.nextMonth({ ...oil, debt: 1001 }).over.type, 'bankrupt');
});

test('large loans exist and respect the credit line', () => {
  const s = game({ resource: 'oil' }), n = G.act(s, 'borrow', '100');
  assert.equal(n.treasury, s.treasury + 100);
  assert.ok(G.cannot({ ...s, debt: 750 }, 'borrow', '100'));
  assert.ok(G.cannot(s, 'borrow', '-50') && G.cannot(s, 'borrow', 'x'));
  assert.ok(G.cannot({ ...s, treasury: 20, debt: 80 }, 'repay', '50'));
});

test('at least 24 technologies, valid prerequisites, and funding speeds research', () => {
  assert.ok(TECHS.length >= 24);
  assert.equal(new Set(TECHS.map(t => t.id)).size, TECHS.length);
  for (const t of TECHS) {
    if (t.needs) assert.ok(TECHS.some(x => x.id === t.needs), t.id);
    for (const k of Object.keys(t.mods)) assert.ok(k in METRICS || k in GROUPS, `${t.id}.${k}`);
  }
  const s = game();
  assert.ok(G.cannot(s, 'fund'));
  const r = G.research(s, 'grid');
  const f = G.research({ ...s, techs: ['grid', 'solar', 'hydrogen'] }, 'nuclear');
  assert.ok(G.progressOf(G.act(r, 'fund'), 'grid') > 0);
  assert.ok(G.cannot(G.act(G.act(G.act(f, 'fund'), 'fund'), 'fund'), 'fund'));
});

test('an order takes effect at once, stays in force, and can be revoked', () => {
  const s = game(), n = G.issue(s, 'health', { title: 'مستشفيات ميدانية', fx: { health: 6 }, cost: 5 });
  assert.ok(n.metrics.health > s.metrics.health);
  assert.ok(n.treasury < s.treasury);
  assert.equal(n.decrees[0].title, 'مستشفيات ميدانية');
  const run = x => { for (let i = 0; i < 8; i++) x = month(x); return x.metrics.health; };
  assert.ok(run(n) > run({ ...n, decrees: [] }) + 0.5);
  assert.equal(G.revoke(n, n.decrees[0].id).decrees.length, 0);
});

test('orders are bounded: no free gifts, unknown keys or giant numbers', () => {
  const s = game();
  const n = G.normalizeOrder(s, 'economy', { title: 'x'.repeat(500), fx: { economy: 9999, treasury: 500, influence: 9, __proto__: 5, constructor: 3, youth: 'abc', workers: NaN, health: 50, trust: 50, army: 50, services: 50, education: 50 }, cost: -9999 });
  assert.ok(n.title.length <= 80);
  assert.ok(Object.keys(n.fx).length <= 5);
  assert.ok(Object.entries(n.fx).every(([k, v]) => (k in METRICS || k in GROUPS) && Math.abs(v) <= 8));
  assert.ok(n.cost >= 15, String(n.cost));
  assert.ok(G.normalizeOrder(s, 'economy', { title: 'a', fx: {}, cost: -50 }).cost >= 0);
  assert.throws(() => G.issue(s, 'nope', { title: 'a', fx: {} }));
  for (const bad of [null, {}, { title: 5 }, { title: 'a', fx: 'x' }]) assert.equal(G.normalizeOrder(s, 'economy', bad), null);
});

test('one order per ministry each month, two in force per ministry', () => {
  let s = G.issue(game(), 'media', { title: 'أ', fx: { trust: 3 } });
  assert.ok(G.cannotOrder(s, 'media'));
  assert.equal(G.cannotOrder(s, 'health'), null);
  for (const t of ['ب', 'ج']) s = G.issue({ ...month(s), treasury: 100 }, 'media', { title: t, fx: { trust: 3 } });
  assert.deepEqual(s.decrees.map(d => d.title).sort(), ['ب', 'ج'].sort());
});

test('an order is executed even with an empty treasury: the state borrows', () => {
  const s = { ...game(), treasury: 0 }, n = month(G.issue(s, 'health', { title: 'أ', fx: { health: 8 }, cost: 40 }));
  assert.ok(n.debt > s.debt + 20 && n.treasury >= 0);
});

test('every ready-made order is valid and recognised from its own title', () => {
  for (const post of Object.keys(POSTS)) {
    assert.ok(ORDERS[post].length >= 4);
    for (const o of ORDERS[post]) {
      assert.ok(G.normalizeOrder(game(), post, o), o.title);
      assert.equal(T.offlineMinister(game({ resource: 'oil' }), post, o.title).order?.title, o.title);
    }
  }
});

test('offline minister: budget and tax by number, unknown text gives suggestions and no order', () => {
  const s = game();
  let r = T.applyMinister(s, 'health', T.offlineMinister(s, 'health', 'ارفع ميزانية الوزارة إلى ٨'));
  assert.equal(r.state.budget.health, 8);
  r = T.applyMinister(s, 'economy', T.offlineMinister(s, 'economy', 'خفض الضريبة إلى 15%'));
  assert.equal(r.state.tax, 15);
  const o = T.offlineMinister(s, 'media', 'كيف حالك اليوم؟');
  assert.ok(o.reply && !o.order);
});

test('AI answers are validated before they touch the game', () => {
  const s = game();
  for (const bad of [null, 'x', {}, { reply: 7 }]) assert.equal(T.readMinister(bad), null);
  const out = T.readMinister({ reply: 'أمرك نافذ', order: { title: 'توسعة', fx: { services: 5 }, cost: 4 },
    controls: [{ do: 'budget', post: 'economy', level: 7 }, { do: 'budget', post: 'zzz', level: 7 }, { do: 'act', id: 'retire' }, { do: 'tax', rate: 'NaN' }, { do: 'research', id: 'grid' }] });
  const r = T.applyMinister(s, 'economy', out);
  assert.equal(r.state.budget.economy, 7);
  assert.equal(r.state.over, null);
  assert.equal(r.state.tax, s.tax);
  assert.equal(r.state.research, 'grid');
  assert.equal(r.state.decrees.length, 1);
  assert.ok(G.isValidSave(JSON.parse(JSON.stringify(r.state))));
});

test('people answer with a complaint that matches the state of the country', () => {
  const s = game(); s.metrics.unemployment = 30;
  assert.match(T.offlinePerson(s, 'youth').demand.title, /وظ|عمل/);
  for (const id of [...Object.keys(GROUPS), ...CITIZENS.map(c => c.id)]) {
    const r = T.offlinePerson(game(), id);
    assert.ok(r.reply && r.demand.title && r.demand.post in POSTS, id);
  }
  for (const c of CONCERNS) assert.equal(T.offlineMinister(game(), c.post, `نفّذ هذا المطلب: ${c.title}`).order?.id, c.order, c.title);
});

test('a demand turned into an order pleases its group; an ignored one hurts', () => {
  const s = T.applyPerson(game(), 'fahd', T.readPerson({ reply: 'الأسعار نار', mood: 9, demand: { title: 'خفض الأسعار', post: 'economy' } }));
  assert.equal(s.demands.length, 1);
  assert.ok(s.groups.workers - game().groups.workers <= 2);
  const d = s.demands[0], n = G.issue(s, 'economy', { title: 'دعم السلع', fx: { inflation: -2 }, demand: d.id });
  assert.equal(n.demands.length, 0);
  assert.ok(n.groups.workers >= s.groups.workers + 4);
  const late = G.nextMonth({ ...s, month: d.due - 1 });
  assert.equal(late.demands.length, 0);
});

test('chatting cannot farm support: mood counts once a month per person', () => {
  const out = T.readPerson({ reply: 'شكرًا', mood: 2 });
  const a = T.applyPerson(game(), 'youth', out), b = T.applyPerson(a, 'youth', out);
  assert.equal(b.groups.youth, a.groups.youth);
});

test('threads are capped, belong to the person, and reset with a new minister', () => {
  let s = game();
  for (let i = 0; i < 60; i++) s = G.say(s, 'economy', i % 2 === 0, 'رسالة ' + i);
  assert.ok(s.chats.economy.length <= 24);
  assert.equal(G.act(s, 'appoint', 'economy:0').chats.economy, undefined);
});

test('people who can no longer speak cannot be reached', () => {
  const s = game(); s.lives.saif = { ...s.lives.saif, node: 'exposed', end: 'bad' };
  assert.ok(G.cannotTalk(s, 'saif'));
  assert.equal(G.cannotTalk(s, 'salma'), null);
  assert.ok(G.cannotTalk(s, 'nobody'));
});

test('prompts carry the facts but not hidden honesty or secret plots', () => {
  const s = game(); s.plot = { leader: 'economy', progress: 40, known: false, called: false };
  const p = T.ministerPrompt(s, 'economy', 'ما الأخبار؟');
  assert.ok(p.at(-1).role === 'user' && p[0].role === 'user');
  assert.ok(!JSON.stringify(p).includes('مؤامرة'));
  assert.ok(JSON.stringify(T.personPrompt(s, 'salma', 'كيفك')).includes('سلمى'));
});

test('a version 4 save keeps its stories', () => {
  const old = JSON.parse(readFileSync(new URL('./save-v4.json', import.meta.url)));
  const s = G.loadSave(old);
  assert.ok(s);
  for (const id of Object.keys(old.lives)) assert.deepEqual(s.lives[id], old.lives[id]);
  assert.equal(G.debtLimit(s), 1000);
  assert.equal(G.loadSave({ ...s, chats: { economy: [{ text: 5 }] } }), null);
  assert.equal(G.loadSave({ ...s, decrees: [{ post: 'x' }] }), null);
});
