import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../engine.js';
import * as J from '../agenda.js';
import * as S from '../staff.js';
import * as O from '../opposition.js';
import { POSTS, ORDERS } from '../data.js';

const P = Object.keys(POSTS);
const game = (o = {}) => ({ ...G.newGame({ mode: 'open', seed: 7, ...o }), event: null, influence: 10 });
const month = s => ({ ...G.nextMonth({ ...s, event: null, crisis: null, war: null }), event: null, over: null });
const run = (s, n) => { for (let i = 0; i < n; i++) s = month(s); return s; };
const save = s => G.loadSave(JSON.parse(JSON.stringify(s)));

test('every minister picks a programme alone, works on it for months, and starts another', () => {
  const a = month(game()); for (const p of P) { const j = a.agenda.jobs[p]; assert.ok(j && ORDERS[p].some(o => o.id === j.id), p); assert.ok(j.end - j.start >= 2 && j.end - j.start <= 6); }
  const b = run(a, 12); for (const p of P) { const k = b.agenda.book[p]; assert.ok(k.done + k.failed >= 2, p); assert.ok(b.agenda.jobs[p]); } assert.ok(save(b)); assert.ok(b.agenda.log.length > 0);
});

test('a minister does not repeat the programme just finished', () => {
  let s = month(game()); const seen = {}; for (let i = 0; i < 20; i++) { s = month(s); for (const p of P) { const j = s.agenda.jobs[p]; if (!j) continue; const last = seen[p]; if (last && last.start !== j.start) assert.notEqual(last.id, j.id, p); seen[p] = j; } }
});

test('capable, honest and funded ministers succeed more; a ministry with no budget does nothing', () => {
  const rate = (skill, honest) => { let d = 0, f = 0; for (let seed = 1; seed <= 4; seed++) { let s = game({ seed }); for (let i = 0; i < 14; i++) { for (const p of P) Object.assign(s.ministers[p], { skill, honest, loyal: 60 }); s = month(s); } for (const p of P) { d += s.agenda.book[p].done; f += s.agenda.book[p].failed; } } return d / (d + f); };
  assert.ok(rate(95, 90) > rate(15, 30) + 0.25); let z = game(); for (const p of P) z = G.setBudget(z, p, 0); assert.equal(Object.keys(month(z).agenda.jobs).length, 0);
});

test('they choose what the country needs, and follow the national priority', () => {
  const sick = game(); sick.metrics.health = 5; sick.groups.retirees = 80; assert.ok(ORDERS.health.find(o => o.id === J.choose(sick, 'health')).fx.health >= 5);
  const pick = focus => { const s = J.setFocus(game(), focus); return P.map(p => ORDERS[p].find(o => o.id === J.choose(s, p)).fx); }, total = (list, keys) => list.reduce((a, fx) => a + keys.reduce((b, k) => b + Math.abs(fx[k] ?? 0), 0), 0);
  assert.ok(total(pick('people'), ['youth', 'workers', 'retirees']) > total(pick('order'), ['youth', 'workers', 'retirees'])); assert.ok(total(pick('order'), ['security', 'corruption', 'army']) > total(pick('people'), ['security', 'corruption', 'army'])); assert.throws(() => J.setFocus(game(), 'x'));
});

test('the player can hand a minister a programme, stop it, or switch the whole thing off', () => {
  const s = J.give(month(game()), 'health', 'beds'); assert.equal(s.agenda.jobs.health.id, 'beds'); assert.equal(s.agenda.jobs.health.by, 'you'); assert.throws(() => J.give(s, 'health', 'patrol')); assert.throws(() => J.give(s, 'x', 'beds'));
  assert.equal(J.stop(s, 'health').agenda.jobs.health, undefined); const off = month(J.setAuto(s, false)); assert.ok(off.agenda.jobs.health, 'what you asked for goes on'); assert.equal(Object.values(run(off, 7).agenda.jobs).length, 0, 'nothing new starts');
});

test('a minister away on a mission pauses, and a new minister starts afresh', () => {
  let s = month(game()); const end = s.agenda.jobs.health.end; s = S.assign(s, 'health', 'clinicsrun'); s = month(s); assert.ok(s.agenda.jobs.health.end > end); const n = G.act(month(game()), 'appoint', 'health:0'); assert.equal(n.agenda.jobs.health, undefined);
});

test('programmes help, but do not rule the country by themselves', () => {
  let on = 0, off = 0; for (let seed = 1; seed <= 12; seed++) { on += G.approval(run(game({ seed }), 18)) / 12; off += G.approval(run(J.setAuto(game({ seed }), false), 18)) / 12; } if (process.env.SHOW) console.log('programmes', on.toFixed(1), off.toFixed(1)); assert.ok(on > off + 0.5 && on < off + 9, `${on} ${off}`);
  assert.deepEqual(O.shadowMonth(O.newShadow({ seed: 3 })).agenda.jobs, {}, 'not while leading the opposition');
});
