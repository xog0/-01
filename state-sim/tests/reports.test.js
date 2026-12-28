import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../engine.js';
import * as S from '../staff.js';
import { ALERTS, stepReports } from '../reports.js';
import { DOMAINS, MISSIONS } from '../data.js';

const game = () => ({ ...G.newGame({ mode: 'open', seed: 7 }), event: null, influence: 10 });
const hired = (office, loyal = 90) => { const s = S.hire(S.search(game(), office), 0); Object.assign(s.staff[0], { loyal, skill: 80 }); return s; };
const step = s => { const n = structuredClone(s); stepReports(n, G.reportFacts(n)); return n; };
const chiefs = s => s.reports.find(r => r.who === `staff:${s.staff[0].id}`);
const from = (s, who) => s.reports.filter(r => r.who === who);

test('alerts are well formed and cover every field', () => {
  assert.equal(new Set(ALERTS.map(a => a.id)).size, ALERTS.length);
  for (const a of ALERTS) {
    assert.ok(a.domain in DOMAINS, a.id);
    if (a.do.mission) assert.ok(MISSIONS.some(m => m.id === a.do.mission), a.id);
    if (a.do.act) assert.ok(a.do.act in G.ACTIONS, a.id);
  }
  for (const d of Object.keys(DOMAINS)) assert.ok(ALERTS.some(a => a.domain === d), d);
});

test('the chief of staff warns when the border heats up, in reports and in the chat', () => {
  const s = hired('chief'); s.metrics.threat = 75; const n = step(s), who = `staff:${s.staff[0].id}`;
  assert.equal(from(n, who).length, 1);
  assert.match(from(n, who)[0].text, /حدود/);
  assert.equal(n.chats[who].at(-1).text, from(n, who)[0].text);
});

test('the same warning is not repeated for months, and at most two arrive at once', () => {
  const s = hired('chief'); Object.assign(s.metrics, { threat: 90, security: 10, corruption: 90, trust: 5, health: 5, education: 5, inflation: 20, unemployment: 40 });
  const n = step(s); assert.equal(n.reports.length, 2);
  const again = step({ ...n, month: 1 }); const ids = again.reports.map(r => r.alert); assert.equal(new Set(ids).size, ids.length);
});

test('a disloyal official stays silent; a minister covers their own field', () => {
  const quiet = hired('chief', 10); quiet.metrics.threat = 75;
  assert.equal(from(step(quiet), `staff:${quiet.staff[0].id}`).length, 0);
  const s = game(); s.metrics.health = 15; s.ministers.health.loyal = 80;
  assert.ok(step(s).reports.some(r => r.who === 'health' && r.alert === 'wards'));
  s.plot = { leader: 'health', progress: 20, known: false, called: false };
  assert.ok(!step(s).reports.some(r => r.who === 'health'));
});

test('following the advice acts and closes the report', () => {
  const s = hired('chief'); s.metrics.threat = 75; const n = step(s), r = chiefs(n), done = G.follow(n, r.id);
  assert.equal(done.reports.find(x => x.id === r.id).status, 'approved');
  assert.ok(done.tasks.length === 1 || done.treasury < n.treasury);
  assert.throws(() => G.follow(done, r.id));
  assert.equal(G.ignore(n, r.id).reports.find(x => x.id === r.id).status, 'rejected');
});

test('advice that cannot be carried out explains why', () => {
  const s = hired('chief'); s.metrics.threat = 75; const n = { ...step(s), treasury: 0 };
  assert.ok(G.cannotFollow(n, chiefs(n).id)); assert.throws(() => G.follow(n, chiefs(n).id));
});

test('no plot is revealed by name in a warning', () => {
  const s = hired('advisor'); s.plot = { leader: 'economy', progress: 60, known: false, called: false };
  const n = step(s), r = n.reports.find(x => x.alert === 'whispers');
  assert.ok(r && !r.text.includes(s.ministers.economy.name));
});

test('dismissing someone removes their open reports', () => {
  const s = hired('chief'); s.metrics.threat = 75; const n = step(s);
  assert.ok(chiefs(n)); assert.equal(from(S.dismissStaff(n, n.staff[0].id), `staff:${n.staff[0].id}`).length, 0);
});

test('reports keep coming over a long rule, and saves from version 10 are upgraded', () => {
  let s = hired('chief'), seen = 0;
  for (let i = 0; i < 30; i++) { s = { ...G.nextMonth({ ...s, event: null }), over: null }; seen += s.reports.filter(r => r.month === s.month).length; }
  assert.ok(seen >= 5 && seen <= 60, String(seen));
  const u = G.loadSave(JSON.parse(readFileSync(new URL('./save-v10.json', import.meta.url))));
  assert.ok(u && u.staff.length === 1);
  assert.equal(G.loadSave({ ...u, reports: [{ text: 5 }] }), null);
});
