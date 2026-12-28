import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../engine.js';
import { BLOCS, LAWS } from '../data.js';

const game = (o = {}) => ({ ...G.newGame({ mode: 'open', seed: 7, ...o }), event: null, influence: 10 });
const month = s => G.nextMonth({ ...s, event: null });
const withBlocs = (s, v) => ({ ...s, blocs: Object.fromEntries(Object.keys(BLOCS).map(k => [k, v])) });
const plotted = (s, extra = {}) => ({ ...s, plot: { leader: 'economy', progress: 50, known: true, called: false, ...extra } });

test('parliament has 100 seats and every minister belongs to a bloc', () => {
  const s = game();
  assert.equal(Object.values(s.seats).reduce((a, b) => a + b), 100);
  for (const m of [...Object.values(s.ministers), ...Object.values(s.pool).flat()]) assert.ok(m.bloc in BLOCS);
});

test('votes follow bloc support and the stance on the law', () => {
  for (const l of LAWS) {
    const hi = G.votes(withBlocs(game(), 95), l.id).total, lo = G.votes(withBlocs(game(), 5), l.id).total;
    assert.ok(hi > lo && hi <= 100 && lo >= 0, l.id);
  }
});

test('a supported law passes and changes the country; an unsupported one fails', () => {
  const l = LAWS.find(x => x.id === 'agency');
  const yes = G.act(withBlocs(game(), 95), 'propose', l.id);
  assert.ok(yes.laws.includes(l.id));
  const after = s => { for (let i = 0; i < 12; i++) s = { ...month(s), over: null }; return s.metrics.corruption; };
  assert.ok(after(yes) < after({ ...yes, laws: [] }));
  const no = G.act(withBlocs(game(), 5), 'propose', l.id);
  assert.equal(no.laws.length, 0);
  assert.ok(G.cannot(no, 'propose', l.id), 'must wait before the next vote');
});

test('contradicting laws replace each other', () => {
  let s = G.act(withBlocs(game(), 100), 'propose', 'press_law');
  s = G.act({ ...withBlocs(s, 100), lawAt: -9, influence: 10 }, 'propose', 'emergency');
  assert.deepEqual(s.laws, ['emergency']);
});

test('a promise lifts support, and its result depends on keeping it', () => {
  const s = game(), bloc = 'reform';
  const p = G.act(s, 'promise', bloc);
  assert.ok(p.blocs[bloc] > s.blocs[bloc]);
  assert.ok(G.cannot(p, 'promise', bloc));
  const late = { ...p, month: p.promises[0].due - 1 };
  const broken = month(late);
  assert.equal(broken.promises.length, 0);
  assert.ok(broken.blocs[bloc] < p.blocs[bloc] - 15);
});

test('a promised ministry always has a candidate from that bloc, and appointing keeps the promise', () => {
  for (let seed = 1; seed < 30; seed++) for (const bloc of Object.keys(BLOCS)) {
    const p = G.act(game({ seed }), 'promise', bloc), d = p.promises[0];
    if (d.kind !== 'post') continue;
    const i = p.pool[d.what].findIndex(m => m.bloc === bloc);
    assert.ok(i >= 0);
    const done = G.act(p, 'appoint', `${d.what}:${i}`);
    assert.equal(done.promises.length, 0);
    assert.ok(done.blocs[bloc] >= p.blocs[bloc]);
  }
});

test('an ambitious disloyal minister eventually starts a plot', () => {
  let s = game();
  for (let i = 0; i < 25 && !s.plot; i++) {
    s.ministers.economy = { ...s.ministers.economy, loyal: 30, ambition: 90 };
    s = { ...month(s), over: null };
  }
  assert.equal(s.plot.leader, 'economy');
  assert.equal(s.plot.known, false);
});

test('intelligence reveals a plot; exposing or buying off ends it', () => {
  const s = plotted(game(), { known: false });
  assert.ok(G.cannot(s, 'expose') && G.cannot(s, 'buyoff'));
  const k = G.act(s, 'spy');
  assert.equal(k.plot.known, true);
  const e = G.act(k, 'expose');
  assert.equal(e.plot, null);
  assert.notEqual(e.ministers.economy.name, s.ministers.economy.name);
  const b = G.act(k, 'buyoff');
  assert.equal(b.plot, null);
  assert.ok(b.ministers.economy.loyal > k.ministers.economy.loyal);
});

test('replacing the leader ends the plot', () => {
  assert.equal(G.act(plotted(game()), 'appoint', 'economy:0').plot, null);
});

test('a finished plot forces a confidence vote decided by parliament', () => {
  const s = plotted(game(), { progress: 99 });
  s.ministers.economy = { ...s.ministers.economy, loyal: 30 };
  const v = month(s);
  assert.equal(v.event.id, 'confidence');
  assert.equal(G.choose(withBlocs(v, 5), 0).over.type, 'ousted');
  const won = G.choose(withBlocs(v, 90), 0);
  assert.equal(won.over, null); assert.equal(won.plot, null);
  for (const i of [1, 2]) { const n = G.choose(v, i); assert.equal(n.over, null); assert.equal(n.plot, null); }
});

test('taking a side ends a feud and costs the other minister\'s loyalty', () => {
  const s = { ...game(), feud: ['economy', 'media'] }, n = G.act(s, 'side', 'media');
  assert.equal(n.feud, null);
  assert.ok(n.ministers.media.loyal > s.ministers.media.loyal && n.ministers.economy.loyal < s.ministers.economy.loyal);
  assert.ok(G.cannot(s, 'side', 'health'));
});

test('giving a bloc more ministries raises its support', () => {
  const s = game(), fill = b => { const x = structuredClone(s); for (const m of Object.values(x.ministers)) m.bloc = b; return month(x).blocs[b]; };
  assert.ok(fill('guard') > month(s).blocs.guard);
});

test('real saves from versions 1 and 2 are upgraded', () => {
  for (const v of [1, 2]) {
    const old = JSON.parse(readFileSync(new URL(`./save-v${v}.json`, import.meta.url)));
    const s = G.loadSave(old);
    assert.ok(s, `v${v}`);
    assert.equal(s.month, old.month);
    assert.equal(s.ministers.education.name, old.ministers.education.name);
    assert.ok(G.loadSave(JSON.parse(JSON.stringify(s))));
  }
  const s = game();
  for (const bad of [{ blocs: {} }, { laws: ['x'] }, { plot: { leader: 'x' } }, { promises: [{ bloc: 'x' }] }]) assert.equal(G.loadSave({ ...s, ...bad }), null);
});

test('confidence votes happen under neglect but do not dominate', () => {
  let ousted = 0;
  for (let seed = 1; seed <= 60; seed++) {
    let s = G.newGame({ mode: 'open', seed });
    while (s.month < 60 && !s.over) { if (s.event) s = G.choose(s, 0); if (!s.over) s = G.nextMonth(s); }
    ousted += s.over?.type === 'ousted';
  }
  if (process.env.SHOW) console.log('ousted', ousted);
  assert.ok(ousted >= 3 && ousted <= 45, String(ousted));
});
