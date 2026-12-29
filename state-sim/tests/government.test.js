import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../engine.js';
import * as V from '../government.js';
import * as S from '../staff.js';
import * as M from '../modes.js';
import { BLOCS, EVENTS } from '../data.js';

const B = Object.keys(BLOCS);
const game = (o = {}) => ({ ...G.newGame({ mode: 'open', seed: 7, purse: 'grant', ...o }), event: null, influence: 10 });
const month = s => ({ ...G.nextMonth({ ...s, event: null, crisis: null, war: null }), over: null });
const calm = s => ({ ...month(s), event: null });
const save = s => G.loadSave(JSON.parse(JSON.stringify(s)));
const withPM = (o, p = {}) => { let s = game(o); for (const b of B) s.blocs[b] = 80; s = V.nominate(s); s = V.confirm(s, 0); Object.assign(V.premierOf(s), { skill: 70, loyal: 70, ambition: 40, honest: 70, ...p }); return s; };

test('candidates come from the cabinet and every bloc, each with the votes they can expect', () => {
  const s = V.nominate(game()); assert.equal(s.gov.picks.length, 4); assert.ok(s.gov.picks[0].from in s.ministers); assert.deepEqual(new Set(s.gov.picks.slice(1).map(p => p.bloc)), new Set(B)); for (const p of s.gov.picks) { const v = V.support(s, p); assert.ok(v >= 0 && v <= 100); } assert.ok(save(s));
});

test('parliament decides: friendly houses confirm, hostile ones refuse', () => {
  const s = withPM(); assert.ok(V.premierOf(s)); assert.equal(s.gov.picks.length, 0); assert.ok(save(s)); assert.throws(() => V.nominate(s));
  let n = game(); for (const b of B) n.blocs[b] = 5; n = V.nominate(n); const r = V.confirm(n, 1); assert.equal(V.premierOf(r), null); assert.equal(r.gov.picks.length, 3); assert.ok(r.influence < n.influence);
});

test('a minister who becomes prime minister leaves the ministry to someone else', () => {
  let s = game(); for (const b of B) s.blocs[b] = 90; s = V.nominate(s); const { from, name } = s.gov.picks[0], n = V.confirm(s, 0); assert.equal(V.premierOf(n).name, name); assert.notEqual(n.ministers[from].name, name); assert.ok(n.pool[from].length >= 2);
});

test('a good prime minister keeps ministers loyal, ends feuds and speeds up their programmes', () => {
  const loyal = s => Object.values(s.ministers).reduce((a, m) => a + m.loyal, 0), run = s => { for (let i = 0; i < 8; i++) s = calm(s); return s; }; let good = 0, none = 0, feuds = 0, done = [0, 0];
  for (let seed = 1; seed <= 10; seed++) { const a = withPM({ seed }, { skill: 95, ambition: 5 }), b = structuredClone(a); b.staff = b.staff.filter(p => p.office !== 'premier'); a.feud = ['economy', 'media']; const x = run(a), y = run(b); good += loyal(x); none += loyal(y); feuds += !x.feud; for (const p in x.agenda.book) { done[0] += x.agenda.book[p].done; done[1] += y.agenda.book[p].done; } }
  assert.ok(good > none + 100); assert.ok(feuds >= 7); assert.ok(done[0] > done[1] * 1.08, done.join());
});

test('wider powers help the work and feed the ambition', () => {
  const at = k => { let s = V.setPowers(withPM(), k); const c = V.workBonus(s); for (let i = 0; i < 6; i++) s = calm(s); return { c, a: V.premierOf(s)?.ambition ?? 0, f: s.gov.fame }; }; const lo = at('light'), hi = at('full'); assert.ok(hi.c > lo.c && hi.a > lo.a && hi.f > lo.f); assert.throws(() => V.setPowers(withPM(), 'x')); assert.throws(() => V.setPowers(game(), 'full'));
});

test('a file can be passed to the prime minister, who decides and gains fame', () => {
  const s = { ...withPM({}, { skill: 100 }), event: { id: 'budgetwar', post: 'education' } }, n = G.delegate(s); assert.equal(n.event, null); assert.ok(n.gov.fame > s.gov.fame); assert.throws(() => G.delegate({ ...game(), event: s.event })); assert.throws(() => G.delegate({ ...s, event: { id: 'pmrebel', post: 'state' } }), /بنفسك/);
});

test('an ambitious, famous and disloyal prime minister turns on the ruler, once in a while', () => {
  let hits = 0; for (let seed = 1; seed <= 20; seed++) { let s = withPM({ seed }, { loyal: 25, ambition: 95 }); s.gov.fame = 90; for (let i = 0; i < 8; i++) { s = { ...month(s), crisis: null }; if (s.event?.id === 'pmrebel') { hits++; break; } s.event = null; const p = V.premierOf(s); if (!p) break; p.loyal = 25; s.gov.fame = 90; } } assert.ok(hits >= 14, String(hits));
  let quiet = withPM({}, { loyal: 90, ambition: 20 }); for (let i = 0; i < 12; i++) { quiet = month(quiet); assert.notEqual(quiet.event?.id, 'pmrebel'); quiet.event = null; }
});

test('blaming the prime minister calms the street when it is angry, angers his bloc, and cannot be repeated soon', () => {
  const s = withPM(); for (const g in s.groups) s.groups[g] = 30; const b = V.premierOf(s).bloc, n = V.blame(s); assert.equal(V.premierOf(n), null); assert.ok(G.approval(n) > G.approval(s) + 3); assert.ok(n.blocs[b] < s.blocs[b] - 8); let again = V.nominate(n); for (const k of B) again.blocs[k] = 90; again = V.confirm(again, 0); assert.ok(V.cannotBlame(again)); assert.throws(() => S.dismissStaff(s, V.premierOf(s).id)); assert.equal(V.premierOf(V.dismiss(s)), null);
});

test('a bloc joins the coalition for a share of power, votes with it, and leaves when cheated', () => {
  const s = game(); for (const m of Object.values(s.ministers)) m.bloc = 'market'; s.blocs.reform = 60; assert.match(V.cannotInvite(s, 'reform'), /وزارات/); for (const p of ['health', 'justice', 'media']) s.ministers[p].bloc = 'reform'; const n = V.invite(s, 'reform'); assert.deepEqual(n.gov.coalition, ['reform']);
  assert.ok(G.backing(n).total > G.backing(s).total); assert.ok(G.votes(n, 'corporate').by.reform > G.votes(s, 'corporate').by.reform); assert.ok(save(n)); assert.ok(V.cannotInvite({ ...s, blocs: { ...s.blocs, reform: 20 } }, 'reform'));
  let c = structuredClone(n); for (const p of ['health', 'justice', 'media']) c.ministers[p].bloc = 'guard'; let hit = null; for (let i = 0; i < 6 && !hit; i++) { c = { ...month(c), crisis: null }; if (c.event?.id === 'partners') hit = c; else c.event = null; } assert.ok(hit); assert.equal(hit.event.bloc, 'reform');
  assert.ok(G.choose(hit, 0).gov.coalition.includes('reform')); assert.ok(!G.choose(hit, 1).gov.coalition.includes('reform'));
});

test('bloc leaders react by character', () => {
  const at = (trait, kind, seed = 1) => { const s = game({ seed }); s.gov.leaders.reform = V.LEADERS.reform.findIndex(l => l.trait === trait); return V.meet(s, 'reform', kind); }, was = game().blocs.reform; for (const b of B) assert.equal(new Set(V.LEADERS[b].map(l => l.trait)).size, 3, b);
  assert.ok(at('dealer', 'deal').blocs.reform > was + 8); assert.ok(at('idealist', 'deal').blocs.reform < was); const p = at('hawk', 'poach'); assert.ok(p.seats.reform < 38); assert.equal(Object.values(p.seats).reduce((a, b) => a + b), 100); assert.ok(V.cannotMeet(p, 'reform', 'deal'), 'one meeting a month');
  const press = Array.from({ length: 20 }, (_, i) => at('dealer', 'press', i + 1).blocs.reform - was); assert.ok(press.some(x => x > 0) && press.some(x => x < 0)); assert.throws(() => V.meet(game(), 'reform', 'x'));
});

test('early elections redraw parliament by what people feel, and not too often', () => {
  const s = game(); s.groups.business = 95; s.metrics.economy = 90; s.groups.youth = 15; s.metrics.trust = 15; const n = V.snap(s); assert.equal(Object.values(n.seats).reduce((a, b) => a + b), 100); assert.ok(n.seats.market > s.seats.market && n.seats.reform < s.seats.reform); assert.ok(B.every(b => n.seats[b] >= 10)); assert.ok(V.cannotSnap(n)); assert.ok(save(n));
});

test('honouring the prime minister keeps him loyal, once a month', () => {
  const s = withPM({}, { loyal: 40 }), n = V.honour(s); assert.equal(V.premierOf(n).loyal, 52); assert.ok(V.cannotHonour(n)); assert.throws(() => V.honour(game()));
});

test('political events exist, and none of them breaks without a prime minister', () => {
  for (const id of ['pmstar', 'pmclash', 'pmrebel', 'partners', 'ghost', 'minutes', 'caucus']) { const e = EVENTS.find(x => x.id === id); assert.ok(e, id); for (let i = 0; i < e.choices.length; i++) for (const s of [game(), withPM()]) assert.ok(save(G.choose({ ...s, event: { id, post: 'health', bloc: 'reform' } }, i)), id); }
  assert.ok(!Object.values(Array.from({ length: 60 }, (_, w) => M.challenge(2900 + w).script.events)).flat().some(id => ['pmstar', 'pmclash'].includes(id)));
});

test('a version 20 save gains the new politics; broken ones are refused', () => {
  const old = JSON.parse(readFileSync(new URL('./save-v20.json', import.meta.url))), s = G.loadSave(old); assert.ok(s); assert.equal(s.treasury, old.treasury); assert.equal(s.staff.length, old.staff.length); assert.equal(V.premierOf(s), null); assert.ok(month(s).month === s.month + 1);
  for (const bad of [{ gov: {} }, { gov: { ...s.gov, powers: 'x' } }, { gov: { ...s.gov, coalition: ['x'] } }, { agenda: {} }, { agenda: { ...s.agenda, jobs: { health: { id: 'x', start: 0, end: 2, by: 'self' } } } }]) assert.equal(G.loadSave({ ...s, ...bad }), null, JSON.stringify(bad).slice(0, 60));
});
