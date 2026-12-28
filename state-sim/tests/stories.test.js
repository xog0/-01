import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../engine.js';
import { CITIZENS } from '../data.js';

const targets = n => [n.to, n.yes, n.no, n.silent, ...(n.choices ?? []).map(c => c.to)].filter(Boolean);
const by = id => CITIZENS.find(c => c.id === id);
const start = seed => G.newGame({ mode: 'open', seed });
/** Plays without letting the presidency end, answering letters with `answer`. */
function live(s, n, answer) {
  for (let i = 0; i < n; i++) {
    s = { ...s, event: null, over: null };
    for (const id of G.waiting(s)) { const k = answer?.(id, s); if (k >= 0 && !G.cannotReply(s, id, k)) s = G.reply(s, id, k); }
    s = G.nextMonth(s);
  }
  return s;
}

test('28 citizens; every chapter is reachable, has text and leads somewhere', () => {
  assert.equal(CITIZENS.length, 28);
  assert.equal(new Set(CITIZENS.map(c => c.id)).size, 28);
  for (const c of CITIZENS) {
    const seen = new Set(), walk = (id, path) => {
      const n = c.story[id];
      assert.ok(n, `${c.id}.${id} missing`);
      assert.ok(!path.includes(id), `${c.id}.${id} loops`);
      seen.add(id);
      assert.ok(n.if ? n.yes && n.no : n.text, `${c.id}.${id} has no content`);
      assert.equal(targets(n).length === 0, !!n.end, `${c.id}.${id} must continue or end`);
      if (n.choices) assert.ok(n.silent, `${c.id}.${id} needs a silent path`);
      targets(n).forEach(t => walk(t, [...path, id]));
    };
    walk(c.first, []);
    assert.deepEqual([...seen].sort(), Object.keys(c.story).sort(), c.id);
    assert.ok(c.resume in c.story);
    const ends = new Set(Object.values(c.story).map(n => n.end).filter(Boolean));
    assert.ok(ends.has('good') && ends.has('bad'), `${c.id} needs both fates`);
  }
});

test('every story finishes within 30 months, answered or not', () => {
  for (let seed = 1; seed <= 12; seed++) for (const a of [undefined, () => 0, () => 1]) {
    const s = live(start(seed), 30, a);
    for (const c of CITIZENS) assert.ok(s.lives[c.id].end, `${c.id} seed ${seed}: ${s.lives[c.id].node}`);
  }
});

test('a letter waits for an answer, and silence takes its own path', () => {
  let s = start(3);
  while (!G.waiting(s).length) s = live(s, 1);
  const id = G.waiting(s)[0], node = by(id).story[s.lives[id].node];
  const later = live(s, G.REPLY_MONTHS);
  assert.ok(!G.waiting(later).includes(id));
  assert.equal(later.lives[id].log.at(-1).silent, true);
  const r = G.reply({ ...s, treasury: 50, influence: 9 }, id, 0);
  assert.equal(r.lives[id].node, node.choices[0].to);
  assert.equal(r.lives[id].log.at(-1).you, node.choices[0].label);
  assert.throws(() => G.reply(r, id, 0));
});

test('a reply that costs more than you have is refused', () => {
  let s = start(3);
  for (let i = 0; i < 24; i++) {
    s = live(s, 1);
    for (const id of G.waiting(s)) by(id).story[s.lives[id].node].choices.forEach((c, k) => {
      const poor = { ...s, treasury: 0, influence: 0 };
      assert.equal(!!G.cannotReply(poor, id, k), (c.fx.treasury ?? 0) < 0 || (c.fx.influence ?? 0) < 0);
    });
  }
});

test('answers change fates', () => {
  let differ = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const a = live(start(seed), 30, () => 0), b = live(start(seed), 30);
    differ += CITIZENS.filter(c => a.lives[c.id].node !== b.lives[c.id].node).length;
    assert.ok(G.fates(a).good >= G.fates(b).good);
  }
  assert.ok(differ > 40, String(differ));
});

test('finished citizens stop writing everyday letters', () => {
  const s = live(start(5), 40), month = s.month;
  assert.ok(live(s, 6).mail.every(m => m.month <= month));
});

test('a version 3 save keeps playing: old friends resume, new ones arrive', () => {
  const old = JSON.parse(readFileSync(new URL('./save-v3.json', import.meta.url)));
  const s = G.loadSave(old);
  assert.ok(s);
  assert.equal(s.month, old.month);
  assert.equal(s.lives.salma.node, by('salma').resume);
  assert.ok(s.lives.maha.due > s.month);
  assert.ok(CITIZENS.every(c => live(s, 30, () => 0).lives[c.id].end));
  assert.equal(G.loadSave({ ...s, lives: { ...s.lives, salma: { node: 'x', due: 1, log: [] } } }), null);
});
