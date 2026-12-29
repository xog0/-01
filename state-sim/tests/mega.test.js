import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../engine.js';
import * as X from '../mega.js';
import * as P from '../paper.js';
import { scene } from '../scene.js';
import { METRICS, GROUPS } from '../data.js';

const IDS = Object.keys(X.PROJECTS);
const game = (o = {}) => ({ ...G.newGame({ mode: 'open', seed: 7, purse: 'vast', ...o }), event: null, influence: 10 });
const month = s => ({ ...G.nextMonth({ ...s, event: null, crisis: null, war: null }), over: null, event: null });
const save = s => G.loadSave(JSON.parse(JSON.stringify(s)));
/** Plays a project to its opening, always taking the first answer. */
const finish = (s, id, pick = 0) => { for (let i = 0; i < 90 && !s.mega.works[id].ready; i++) { if (s.mega.works[id].trouble) s = X.answer(s, id, pick); s = month(s); } return s; };

test('every great project has phases, a place on the map and lasting effects', () => {
  assert.ok(IDS.length >= 6); for (const id of IDS) { const p = X.PROJECTS[id]; assert.ok(p.phases.length >= 2 && p.cost >= 5000 && p.months >= 12 && p.region); assert.ok(Object.keys(p.mods).every(k => k in METRICS || k in GROUPS), id); }
  for (const t of X.TROUBLES) { assert.equal(t.choices.length, 3); for (const c of t.choices) assert.ok(Object.keys(c.fx ?? {}).every(k => k in METRICS || k in GROUPS), t.id); }
});

test('a project is paid month by month, passes its phases and waits for an opening', () => {
  let s = X.launch(game(), 'tower'); const before = s.treasury; s = month(s); assert.ok(s.treasury < before - 300); assert.ok(save(s)); s = finish(s, 'tower'); const w = s.mega.works.tower; assert.ok(w.ready && !w.opened); assert.ok(w.paid >= X.PROJECTS.tower.cost * 0.95); assert.equal(X.megaMod(s, 'business'), 0, 'nothing before the opening');
  const n = X.open(s, 'tower', 0); assert.ok(n.mega.works.tower.opened !== null); assert.ok(X.megaMod(n, 'business') > 0 && G.forecast(n).great > 0); assert.ok(save(n)); assert.throws(() => X.open(n, 'tower', 0)); assert.ok(JSON.stringify(P.epilogue({ ...n, over: { type: 'retired' } })).includes(X.PROJECTS.tower.name));
});

test('two at a time, and never without the money', () => {
  let s = X.launch(X.launch(game(), 'tower'), 'sun'); assert.ok(X.cannotLaunch(s, 'space')); assert.ok(X.cannotLaunch({ ...game(), treasury: 100 }, 'space')); s.treasury = 0; const n = month(s); assert.equal(n.mega.works.tower.done, s.mega.works.tower.done, 'work stops when the money does'); assert.throws(() => X.launch(game(), 'x'));
});

test('haste is faster, dearer and worse; care is the opposite', () => {
  const at = pace => { let t = 0, q = 0, paid = 0; for (let seed = 1; seed <= 5; seed++) { let s = X.setPace(X.launch(game({ seed }), 'sun'), 'sun', pace); s = finish(s, 'sun'); t += s.month; q += s.mega.works.sun.quality; paid += s.mega.works.sun.paid; } return { t, q, paid }; }; const a = at('careful'), b = at('rush'); assert.ok(b.t < a.t && b.q < a.q && b.paid > a.paid); assert.throws(() => X.setPace(X.launch(game(), 'sun'), 'sun', 'x'));
});

test('trouble stops the work until it is answered, and the answer matters', () => {
  let s = X.launch(game(), 'capital'), i = 0; while (!s.mega.works.capital.trouble && i++ < 60) s = month(s); const w = s.mega.works.capital; assert.ok(w.trouble); const later = month(s); assert.equal(later.mega.works.capital.done, w.done); const q = [0, 1, 2].map(k => X.answer(s, 'capital', k)); for (const n of q) { assert.equal(n.mega.works.capital.trouble, null); assert.ok(save(n)); } assert.throws(() => X.answer(q[0], 'capital', 0)); assert.ok(new Set(q.map(n => JSON.stringify([n.mega.works.capital.quality, n.groups, n.metrics, n.treasury]))).size === 3);
});

test('poor quality gives less, and shows on the skyline once open', () => {
  const at = q => { const s = X.launch(game(), 'river'); Object.assign(s.mega.works.river, { ready: true, quality: q }); return X.open(s, 'river', 2); }; assert.ok(X.megaIncome(at(90)) > X.megaIncome(at(35)));
  for (const id of IDS) assert.notEqual(scene({ mega: [id] }), scene({}), id); assert.notEqual(scene({ rising: ['tower'] }), scene({}));
});

test('a project can be paused and dropped', () => { let s = X.pause(X.launch(game(), 'tower'), 'tower'); const n = month(s); assert.equal(n.mega.works.tower.paid, s.mega.works.tower.paid); s = X.drop(s, 'tower'); assert.equal(s.mega.works.tower, undefined); assert.equal(X.cannotLaunch(s, 'tower'), null); });
