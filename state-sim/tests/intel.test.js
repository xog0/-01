import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../engine.js';
import * as I from '../intel.js';
import * as S from '../staff.js';

const game = (o = {}) => ({ ...G.newGame({ mode: 'open', seed: 7, ...o }), event: null, influence: 10, treasury: 900 });
const month = s => ({ ...G.nextMonth({ ...s, event: null }), crisis: null, over: null });
const save = s => G.loadSave(JSON.parse(JSON.stringify(s)));
const won = (op, prep) => { const out = []; for (let seed = 1; seed <= 30; seed++) { const s = game({ seed }); s.intel.skill = 95; s.intel.net.castor = 3; prep?.(s); const t = month(month(I.launch(s, 'castor', op))); if (t.intel.log.some(l => l.op === op && l.won)) out.push([s, t]); } assert.ok(out.length > 12, op); return out; };

test('a network abroad raises the odds, hides the agents and tells you more', () => {
  const s = game(), n = I.plant(s, 'castor'); assert.equal(n.intel.net.castor, 1); assert.ok(n.treasury < s.treasury);
  const a = I.odds(s, 'castor', 'steal'), b = I.odds(n, 'castor', 'steal'); assert.ok(b.success > a.success && b.exposed <= a.exposed);
  const said = [0, 1, 2, 3].map(k => { const x = game(); x.intel.net.castor = k; return I.brief(x, 'castor').length; }); assert.ok(said[0] < said[1] && said[1] < said[2] && said[2] < said[3]);
  let m = s; for (let i = 0; i < 3; i++) m = I.plant({ ...m, treasury: 900, month: m.month + 1 }, 'castor'); assert.ok(I.cannotPlant({ ...m, month: 9, treasury: 900 }, 'castor')); assert.ok(save(m));
});

test('an intelligence director helps every operation', () => {
  let s = game(); const was = I.odds(s, 'castor', 'steal').success; s = S.hire(S.search(s, 'spymaster'), 0); assert.ok(I.odds(s, 'castor', 'steal').success > was);
});

test('the new operations do what they say', () => {
  for (const [a, b] of won('heist')) assert.ok(b.treasury > a.treasury - 40 + 20);
  for (const [, b] of won('regime')) assert.ok(b.nations.castor.relation > 60);
  for (const [a, b] of won('design')) assert.ok(Object.values(b.forge.gen).reduce((x, y) => x + y) > Object.values(a.forge.gen).reduce((x, y) => x + y));
  const war = s => { s.war = { nation: 'castor', front: 0, plan: 'hold', since: 0, armed: false }; }; for (const [a, b] of won('supply', war)) assert.ok(!b.war || b.nations.castor.power < a.nations.castor.power - 5);
  assert.ok(I.cannotLaunch(game(), 'castor', 'regime'), 'needs a network'); assert.ok(I.cannotLaunch(game(), 'castor', 'supply'), 'only in war');
});

test('hostile countries spy on you; counter-intelligence catches them', () => {
  const count = guard => { let caught = 0, hurt = 0; for (let seed = 1; seed <= 25; seed++) { let s = game({ seed, level: 'hard' }); s.intel.guard = guard; for (let i = 0; i < 12; i++) { for (const n of Object.values(s.nations)) n.relation = 15; s = month({ ...s, war: null }); } caught += s.intel.spies.length; hurt += s.intel.hits; } return { caught, hurt }; };
  const weak = count(0), strong = count(I.MAX_GUARD); assert.ok(weak.hurt > 5); assert.ok(strong.caught > weak.caught * 1.5 && strong.hurt < weak.hurt);
});

test('a captured spy can be swapped, tried or turned', () => {
  const at = (how, seed = 1) => { const s = game({ seed }); s.intel.spies = [{ id: 4, nation: 'castor', month: 0 }]; return I.settle(s, 4, how); }, was = game().nations.castor.relation;
  assert.ok(at('swap').nations.castor.relation > was); assert.ok(at('trial').nations.castor.relation < was && at('trial').metrics.trust > game().metrics.trust); const t = Array.from({ length: 20 }, (_, i) => at('turn', i + 1).intel.net.castor); assert.ok(t.includes(1) && t.includes(0));
  for (const h of Object.keys(I.FATES)) assert.equal(at(h).intel.spies.length, 0); assert.throws(() => at('x')); assert.throws(() => I.settle(game(), 4, 'swap'));
});

test('an agency with impossible values is refused', () => { const s = game(); for (const bad of [{ guard: 9 }, { net: { castor: 7 } }, { spies: [{ id: 1, nation: 'x', month: 0 }] }]) assert.equal(G.loadSave({ ...s, intel: { ...s.intel, ...bad } }), null); });
