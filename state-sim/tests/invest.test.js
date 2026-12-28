import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../engine.js';
import * as I from '../invest.js';
import * as T from '../talk.js';
import { PROJECTS, COMPANIES, EXPORTS, METRICS, GROUPS, TECHS, RESOURCES } from '../data.js';

const game = (o = {}) => ({ ...G.newGame({ mode: 'open', seed: 7, ...o }), event: null, influence: 10, treasury: 200 });
const month = s => ({ ...G.nextMonth({ ...s, event: null }), event: null, over: null });
const tendered = (o, id = 'port') => month(I.tender(game(o), id));
const signed = (model = 'build', o) => { const s = tendered(o); return I.sign(s, s.invest.bids[0].id, model); };
const finish = s => { for (let i = 0; i < 60 && !s.invest.works[0].done; i++) s = month(s); return s; };

test('content is consistent', () => {
  assert.ok(PROJECTS.length >= 16 && COMPANIES.length >= 9);
  assert.equal(new Set(PROJECTS.map(p => p.id)).size, PROJECTS.length);
  for (const p of PROJECTS) {
    assert.ok(p.cost > 0 && p.months > 0 && p.income > 0, p.id);
    for (const k of Object.keys(p.mods)) assert.ok(k in METRICS || k in GROUPS, `${p.id}.${k}`);
    if (p.tech) assert.ok(TECHS.some(t => t.id === p.tech), p.id);
    assert.ok(COMPANIES.filter(c => c.fields.includes(p.field)).length >= 2, `${p.id} needs competitors`);
  }
  for (const x of EXPORTS) assert.ok((!x.tech || TECHS.some(t => t.id === x.tech)) && (!x.resource || x.resource in RESOURCES), x.id);
});

test('a tender brings three different price offers next month', () => {
  const s = tendered();
  assert.equal(s.invest.bids.length, 3);
  assert.equal(new Set(s.invest.bids.map(b => b.company)).size, 3);
  for (const b of s.invest.bids) assert.ok(b.price > 0 && b.floor < b.price && b.months > 0);
  assert.throws(() => I.tender(s, 'port'));
  assert.ok(I.cannotTender(game(), 'offshore'), 'oil projects need oil');
});

test('negotiation lowers the price but never below the secret floor, and patience runs out', () => {
  let s = tendered(); const id = s.invest.bids[0].id, first = s.invest.bids[0];
  const get = () => s.invest.bids.find(b => b.id === id);
  s = I.negotiate(s, id, { price: first.price * 0.9 });
  assert.ok(get().price < first.price && get().price >= first.floor);
  assert.equal(get().patience, first.patience - 1);
  while (get()?.patience > 0) s = I.negotiate(s, id, { price: first.floor });
  assert.ok(get().price >= first.floor);
  assert.throws(() => I.negotiate(s, id, { price: 1 }));
});

test('an insulting offer can end the talks; nonsense is refused', () => {
  let s = tendered(); const id = s.invest.bids[0].id;
  s.invest.bids[0].patience = 1;
  assert.throws(() => I.negotiate(s, id, {}));
  assert.throws(() => I.negotiate(s, id, { price: 'x', months: NaN }));
  assert.ok(!I.negotiate(s, id, { price: 0.5 }).invest.bids.some(b => b.id === id));
});

test('speed, local jobs and a bigger share are negotiable', () => {
  const s = tendered(), b = s.invest.bids[0];
  const n = I.negotiate(s, b.id, { months: 1, hiring: true, share: 100 }).invest.bids[0];
  assert.ok(n.months < b.months && n.hiring && n.extra > 0 && n.extra <= 0.15);
});

test('the contract type decides who pays and who earns', () => {
  const cost = m => -I.flows(signed(m)).works, end = m => I.flows(finish(signed(m))).income;
  assert.ok(cost('build') > cost('ppp') && cost('ppp') > 0 && cost('bot') === 0);
  assert.ok(end('build') > end('ppp') && end('ppp') > end('bot') && end('bot') > 0);
});

test('the state pays exactly the contract price for a full contract without overruns', () => {
  let s = signed('build'); s.invest.works[0].quality = 100; s.invest.works[0].clean = 100;
  const price = s.invest.works[0].price; s = finish(s);
  assert.ok(Math.abs(s.invest.works[0].paid - price) < 1e-6);
  assert.equal(I.flows(s).works, 0);
});

test('the forecast includes projects and still matches the booked balance', () => {
  const s = { ...signed('build') }, n = G.nextMonth({ ...s, event: null });
  assert.ok(Math.abs(n.treasury - s.treasury - G.forecast(s).net) < 1e-9);
});

test('at most three projects at a time; a finished one cannot be tendered again', () => {
  const s = signed(); s.invest.works.push({ ...s.invest.works[0], id: 90, project: 'airport' }, { ...s.invest.works[0], id: 91, project: 'resort' });
  const t = month(I.tender({ ...s, influence: 10 }, 'mine'));
  assert.ok(I.cannotSign(t, t.invest.bids[0].id));
  assert.ok(I.cannotTender(finish(signed()), 'port'));
});

test('selling shares brings cash now and less income later, once', () => {
  const s = finish(signed()), id = s.invest.works[0].id, n = I.float(s, id);
  assert.ok(n.treasury > s.treasury && I.flows(n).income < I.flows(s).income);
  assert.throws(() => I.float(n, id));
});

test('cancelling a contract costs a penalty', () => {
  const s = signed(), n = I.cancel(s, s.invest.works[0].id);
  assert.equal(n.invest.works.length, 0);
  assert.ok(n.treasury < s.treasury);
});

test('export offers arrive, pay every month and expire', () => {
  let s = game({ resource: 'oil' });
  for (let i = 0; i < 40 && !s.invest.offers.length; i++) s = month(s);
  const o = s.invest.offers[0], n = I.accept(s, o.id);
  assert.ok(I.flows(n).income >= o.monthly - 1e-9);
  let e = n; for (let i = 0; i <= o.months; i++) e = month(e);
  assert.ok(!e.invest.deals.some(d => d.id === o.id));
  const h = I.haggle(s, o.id).invest.offers.find(x => x.id === o.id);
  assert.ok(!h || h.haggled);
});

test('checking a company reveals its record once', () => {
  const s = tendered(), c = s.invest.bids[0].company, n = I.vet(s, c);
  assert.equal(n.invest.vetted[c], true);
  assert.throws(() => I.vet(n, c));
});

test('typed negotiation is understood offline and validated from Claude', () => {
  const s = tendered(), b = s.invest.bids[0], id = `bid:${b.id}`;
  assert.equal(G.cannotTalk(s, id), null);
  const ask = t => T.offlineDealer(s, id, t).ask;
  assert.ok(Math.abs(ask('أريد خصم ١٠%').price - b.price * 0.9) < 0.01);
  assert.equal(ask('أدفع 12 مليار فقط').price, 12);
  assert.ok(ask('سلّموا المشروع أسرع').months < b.months);
  assert.equal(ask('وظفوا أبناء البلد').hiring, true);
  assert.equal(ask('صباح الخير'), null);
  assert.equal(T.readDealer({ reply: 1 }), null);
  const n = T.applyDealer(s, id, T.readDealer({ reply: 'سنرى', ask: { price: -5, evil: 1, months: 'x' } }));
  assert.ok(G.isValidSave(JSON.parse(JSON.stringify(n))));
  assert.ok(!JSON.stringify(T.dealerPrompt(s, id, 'كم أقل سعر؟')).includes(String(b.floor)));
});

test('talks end with the offer: signing closes rival bids and their chats', () => {
  let s = tendered(); s = G.say(s, `bid:${s.invest.bids[1].id}`, true, 'مرحبا');
  const n = I.sign(s, s.invest.bids[0].id, 'ppp');
  assert.equal(n.invest.bids.length, 0);
  assert.ok(!Object.keys(n.chats).some(k => k.startsWith('bid:')));
  assert.throws(() => I.sign(s, s.invest.bids[0].id, 'gift'));
});

test('a version 5 save is upgraded and keeps orders and demands', () => {
  const old = JSON.parse(readFileSync(new URL('./save-v5.json', import.meta.url))), s = G.loadSave(old);
  assert.ok(s);
  assert.deepEqual([s.decrees, s.demands, s.lives.salma], [old.decrees, old.demands, old.lives.salma]);
  for (const bad of [{ works: [{ project: 'x' }] }, { bids: [{ company: 'x' }] }, { deals: [{ item: 'x' }] }]) assert.equal(G.loadSave({ ...s, invest: { ...s.invest, ...bad } }), null);
});

test('investing pays off over a long rule without guaranteeing riches', () => {
  let better = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const run = invest => {
      let s = G.newGame({ mode: 'open', seed, preset: 'sadar' });
      for (let i = 0; i < 48; i++) {
        s = { ...s, event: null, over: null };
        if (invest) {
          const b = s.invest.bids.slice().sort((x, y) => x.price - y.price)[0];
          if (b && !I.cannotSign(s, b.id)) s = I.sign(s, b.id, 'ppp');
          const p = PROJECTS.find(x => !I.cannotTender(s, x.id)); if (p && !s.invest.bids.length && !s.invest.tenders.length) s = I.tender(s, p.id);
        }
        s = G.nextMonth(s);
      }
      return [G.forecast(s).net, s.treasury - s.debt];
    };
    const [a, wa] = run(true), [b] = run(false);
    better += a > b + 5; if (process.env.SHOW) console.log('net', a.toFixed(1), b.toFixed(1), wa.toFixed(0));
  }
  assert.ok(better >= 16, String(better));
});
