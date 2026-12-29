import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../engine.js';
import * as S from '../staff.js';
import { OFFICES } from '../data.js';

const game = (o = {}) => ({ ...G.newGame({ mode: 'open', seed: 7, ...o }), event: null, influence: 10 });
const month = s => ({ ...G.nextMonth({ ...s, event: null, crisis: null }), event: null, over: null });
const save = s => G.loadSave(JSON.parse(JSON.stringify(s)));
const withBoss = (o, skill = 80) => { const s = S.appointBest(game(o), 'recruiter'); Object.assign(S.recruiterOf(s), { skill, loyal: 90, ambition: 10 }); return s; };
const mean = (s, k) => s.staff.reduce((a, p) => a + p[k], 0) / s.staff.length;

test('the head of appointments is hired in one step, and is needed for the rest', () => {
  assert.ok(S.recruiterOf(withBoss())); assert.equal(S.recruiterOf(game()), null);
  for (const f of [s => S.fillAll(s), s => S.reviewTeam(s), s => S.appointBest(s, 'envoy')]) assert.throws(() => f(game()), /ديوان/);
});

test('one press fills every vacant post, each with a single person', () => {
  const s = S.fillAll(withBoss()), held = s.staff.map(p => p.office); assert.equal(new Set(held).size, held.length); assert.deepEqual([...held].sort(), OFFICES.filter(o => !o.vote).map(o => o.id).sort()); assert.equal(S.vacancies(s).length, 0);
  assert.throws(() => S.fillAll(s)); assert.ok(save(s)); assert.equal(new Set(s.staff.map(p => p.name)).size, s.staff.length); assert.ok(G.chiefOf(s), 'the research chief too');
});

test('the people chosen are better than taking the first candidate, and a better head finds better people', () => {
  let auto = 0, hand = 0, weak = 0; for (let seed = 1; seed <= 12; seed++) {
    auto += mean(S.fillAll(S.setHiring(withBoss({ seed }), { by: 'skill' })), 'skill'); weak += mean(S.fillAll(S.setHiring(withBoss({ seed }, 5), { by: 'skill' })), 'skill');
    let s = game({ seed }); for (const o of OFFICES.filter(o => o.id !== 'recruiter' && !o.vote)) s = S.hire(S.search(s, o.id), 0); hand += mean(s, 'skill'); }
  assert.ok(auto / 12 > hand / 12 + 12, `${auto / 12} ${hand / 12}`); assert.ok(auto > weak + 12 * 2);
});

test('the player decides what best means', () => {
  const by = k => { let skill = 0, loyal = 0; for (let seed = 1; seed <= 10; seed++) { const s = S.fillAll(S.setHiring(withBoss({ seed }), { by: k })); skill += mean(s, 'skill'); loyal += mean(s, 'loyal'); } return { skill, loyal }; };
  const a = by('skill'), b = by('loyal'); assert.ok(a.skill > b.skill + 50 && b.loyal > a.loyal + 50); assert.throws(() => S.setHiring(withBoss(), { by: 'x' }));
});

test('a review replaces only the clearly weaker, once a month, and leaves people on missions alone', () => {
  let s = S.fillAll(withBoss()); const weak = s.staff.find(p => p.office === 'envoy'), busy = s.staff.find(p => p.office === 'auditor'), star = s.staff.find(p => p.office === 'surgeon'); Object.assign(weak, { skill: 10, loyal: 30 }); Object.assign(busy, { skill: 10, loyal: 60 }); Object.assign(star, { skill: 100, loyal: 100, ambition: 0 }); s = S.assign(s, `staff:${busy.id}`, 'inspect');
  const n = S.reviewTeam(s); assert.equal(n.staff.length, s.staff.length); assert.ok(n.staff.find(p => p.office === 'envoy').skill > 10); assert.equal(n.staff.find(p => p.office === 'auditor').name, busy.name); assert.equal(n.staff.find(p => p.office === 'surgeon').name, star.name); assert.equal(S.recruiterOf(n).name, S.recruiterOf(s).name);
  assert.ok(S.cannotReview(n)); assert.equal(S.cannotReview(month(n)), null); assert.ok(save(n));
});

test('left on automatic, empty posts are filled every month, invented ones included', () => {
  let s = S.setHiring(withBoss(), { auto: true }); s = month(s); assert.equal(S.vacancies(s).length, 0);
  s = S.hire(S.search(s, { title: 'مستشار الصحراء', domain: 'people' }), 0); const p = s.staff.at(-1); p.loyal = 2; p.ambition = 99; s = month(s); const again = s.staff.filter(x => x.title === 'مستشار الصحراء'); assert.equal(again.length, 1); assert.notEqual(again[0].name, p.name);
  const off = month(withBoss()); assert.equal(off.staff.length, 1, 'nothing happens unless asked'); const gone = S.dismissStaff(s, S.recruiterOf(s).id); const v = S.dismissStaff(gone, gone.staff[0].id); assert.equal(month(v).staff.length, v.staff.length, 'nobody fills posts without the head');
});

test('with a head of appointments the candidates shown are sorted, best first', () => {
  const s = S.setHiring(withBoss(), { by: 'skill' }), q = S.search(s, 'envoy').search.list; assert.equal(q.length, 3); assert.equal(S.bestOf(s, q), 0);
});

test('a version 18 save is upgraded; impossible settings are refused', () => {
  const old = JSON.parse(readFileSync(new URL('./save-v18.json', import.meta.url))), s = G.loadSave(old); assert.ok(s); assert.equal(s.staff.length, 2); assert.equal(s.hiring.auto, false); assert.deepEqual(s.revenue, old.revenue);
  for (const bad of [{}, { ...s.hiring, by: 'x' }, { ...s.hiring, auto: 1 }]) assert.equal(G.loadSave({ ...s, hiring: bad }), null);
});
