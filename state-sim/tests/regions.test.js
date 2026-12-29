import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../engine.js';
import * as N from '../regions.js';
import { EVENTS } from '../data.js';

const IDS = N.REGIONS.map(r => r.id);
const game = (o = {}) => ({ ...G.newGame({ mode: 'open', seed: 7, ...o }), event: null, influence: 10 });
const month = s => ({ ...G.nextMonth({ ...s, event: null, crisis: null, war: null }), over: null, event: null });
const run = (s, n) => { for (let i = 0; i < n; i++) s = month(s); return s; };
const save = s => G.loadSave(JSON.parse(JSON.stringify(s)));

test('six regions, each with a governor, a character and a rival; shares add up', () => {
  const s = game(); assert.equal(IDS.length, 6); assert.ok(Math.abs(N.REGIONS.reduce((a, r) => a + r.share, 0) - 1) < 1e-9);
  for (const r of N.REGIONS) { assert.ok(IDS.includes(r.rival) && r.rival !== r.id); assert.ok(s.regions[r.id].governor.name && r.note && r.path); } const names = [...IDS.map(i => s.regions[i].governor.name), ...Object.values(s.ministers).map(m => m.name)]; assert.equal(new Set(names).size, names.length); assert.ok(save(s)); assert.equal(N.taxFactor(s), 1, 'an ordinary country is not changed by its map');
});

test('spending on a region wins it and annoys its rival', () => {
  const s = game(), n = N.act(s, 'south', 'build'), r = N.regionOf('south').rival; assert.ok(n.regions.south.mood > s.regions.south.mood + 6); assert.ok(n.regions[r].mood < s.regions[r].mood); assert.ok(n.treasury < s.treasury); assert.ok(N.cannotAct(n, 'south', 'visit'), 'one step a month'); assert.throws(() => N.act(s, 'x', 'build')); assert.throws(() => N.act(s, 'south', 'x'));
  const v = N.act(s, 'east', 'visit'); assert.ok(v.regions.east.mood > s.regions.east.mood && v.influence < s.influence);
});

test('a steady allocation shapes the mood and costs money every month', () => {
  const at = level => { let s = game(); for (const id of IDS) s = N.setFund(s, id, level); const c = N.regionCost(s); s = run(s, 12); return [IDS.reduce((a, i) => a + s.regions[i].mood, 0) / 6, c]; }; const lo = at(0), hi = at(3); assert.ok(hi[0] > lo[0] + 12); assert.ok(hi[1] > lo[1]); assert.equal(N.regionCost(game()), 0); assert.throws(() => N.setFund(game(), 'south', 9));
});

test('an unhappy region pays less, a neglected one rises and asks to leave', () => {
  const s = game(); s.regions.coast.mood = 10; s.regions.coast.unrest = 70; assert.ok(N.taxFactor(s) < 0.97); assert.ok(G.forecast(s).taxes < G.forecast(game()).taxes);
  let t = game(), hit = null; for (let i = 0; i < 14 && !hit; i++) { t.regions.coast.mood = 5; t = { ...G.nextMonth({ ...t, event: null, crisis: null, war: null }), over: null }; if (t.event?.id === 'secede') hit = t; else t.event = null; } assert.ok(hit); assert.equal(hit.event.region, 'coast');
  const free = G.choose(hit, 0), force = G.choose(hit, 1); assert.ok(free.regions.coast.autonomy && free.regions.coast.mood > hit.regions.coast.mood + 15); assert.ok(force.regions.coast.unrest < 40 && force.regions.coast.mood <= hit.regions.coast.mood);
  const votes = Array.from({ length: 24 }, (_, i) => G.choose({ ...hit, seed: i * 7919 + 1, regions: { ...hit.regions, coast: { ...hit.regions.coast, mood: 35 } } }, 2).regions.coast.lost); assert.ok(votes.includes(true) && votes.includes(false));
});

test('a lost region pays nothing and can be won back; losing half the country ends the rule', () => {
  const s = game(); s.regions.south.lost = true; assert.ok(N.taxFactor(s) < 0.85); assert.ok(N.cannotAct(s, 'south', 'build')); for (const g in s.groups) s.groups[g] = 40; assert.ok(N.cannotReunite(s, 'south')); for (const g in s.groups) s.groups[g] = 80; const n = N.reunite(s, 'south'); assert.equal(n.regions.south.lost, false); assert.ok(n.regions.south.autonomy); assert.ok(save(s));
  const end = game(); for (const id of ['south', 'coast', 'east']) end.regions[id].lost = true; assert.equal(G.nextMonth(end).over?.type, 'dissolved');
});

test('regions ask for things; answering pleases, ignoring hurts', () => {
  let s = game(), d = null; for (let i = 0; i < 40 && !d; i++) { s = month(s); d = IDS.find(id => s.regions[id].demand); } assert.ok(d); s.treasury = 900; const m = s.regions[d].mood, yes = N.answer(s, d, true), no = N.answer(s, d, false); assert.ok(yes.regions[d].mood > m + 8 && yes.treasury < s.treasury); assert.ok(no.regions[d].mood < m); assert.equal(yes.regions[d].demand, null); assert.throws(() => N.answer(yes, d, true)); assert.ok(save(s));
});

test('a better governor lifts the region; autonomy is loved but costs taxes', () => {
  const s = game(); s.regions.plains.governor.skill = 5; const n = N.newGovernor(s, 'plains'); assert.ok(n.regions.plains.governor.skill > 5); assert.notEqual(n.regions.plains.governor.name, s.regions.plains.governor.name);
  const a = N.setAutonomy(s, 'coast', true); assert.ok(a.regions.coast.mood > s.regions.coast.mood && N.taxFactor(a) < 1); const back = N.setAutonomy(a, 'coast', false); assert.ok(back.regions.coast.mood < a.regions.coast.mood - 10);
});

test('the map does not decide ordinary rules by itself', () => {
  let lost = 0; for (let seed = 1; seed <= 12; seed++) { let s = game({ seed }); for (let i = 0; i < 24; i++) { s = { ...G.nextMonth({ ...s, crisis: null, war: null }), over: null }; if (s.event) s = { ...G.choose(s, 0), over: null }; } lost += IDS.filter(i => s.regions[i].lost).length; } assert.ok(lost <= 2, String(lost)); assert.ok(EVENTS.find(e => e.id === 'secede').chained);
});

test('a version 21 save gains its map; a broken map is refused', () => {
  const old = JSON.parse(readFileSync(new URL('./save-v21.json', import.meta.url))), s = G.loadSave(old); assert.ok(s); assert.equal(s.treasury, old.treasury); assert.deepEqual(s.gov, old.gov); assert.ok(s.regions.south.governor.name); assert.deepEqual(s.mega.works, {}); assert.ok(month(s).month === s.month + 1);
  for (const bad of [{ regions: {} }, { regions: { ...s.regions, south: { ...s.regions.south, mood: 'x' } } }, { regions: { ...s.regions, south: { ...s.regions.south, fund: 9 } } }, { mega: {} }, { mega: { works: { zzz: {} } } }]) assert.equal(G.loadSave({ ...s, ...bad }), null, JSON.stringify(bad).slice(0, 70));
});
