import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const C = require(path.join(root, 'public/core.js'));

async function loadWindow(...files) {
  const sandbox = { window: {} };
  for (const f of files) vm.runInNewContext(await readFile(path.join(root, f), 'utf8'), sandbox);
  return sandbox.window;
}

const win = await loadWindow('public/cases/case-01.js', 'public/cases/case-01.sealed.js');
const cs = win.ATHAR_CASES[0];
const sealed = win.ATHAR_SEALED['case-01'];
const suspects = cs.people.filter((p) => p.kind === 'suspect');
const allFacts = [];
cs.evidence.forEach((e) => allFacts.push(...e.facts));
allFacts.push(...cs.archive.facts);
cs.scene.notes.forEach((n) => allFacts.push(...n.facts));
cs.people.forEach((p) => {
  p.questions.forEach((q) => allFacts.push(...q.facts));
  (p.bank || []).concat(p.calls || []).forEach((r) => r.fact && allFacts.push(r.fact));
});

const unique = (list) => new Set(list).size === list.length;

test('ids are unique', () => {
  assert.ok(unique(cs.evidence.map((e) => e.id).concat(cs.archive.id)));
  assert.ok(unique(cs.evidence.map((e) => e.code).concat(cs.archive.code)));
  assert.ok(unique(cs.people.map((p) => p.id)));
  assert.ok(unique(cs.people.flatMap((p) => p.questions.map((q) => q.id))));
  assert.ok(unique(allFacts.map((f) => f.id)));
  assert.ok(unique(cs.verdict.motives.map((m) => m.id)));
  assert.ok(unique(cs.verdict.evidence.map((m) => m.id)));
});

test('cast matches the brief', () => {
  assert.equal(suspects.length, 5);
  assert.equal(cs.people.filter((p) => p.kind === 'witness').length, 3);
  const brief = Object.fromEntries(cs.facts);
  assert.equal(brief['المشتبه بهم'], String(suspects.length));
  assert.equal(brief['الشهود'], '3');
});

test('every suspect has records and one confrontation tied to real evidence', () => {
  const evIds = new Set(cs.evidence.map((e) => e.id));
  for (const p of suspects) {
    assert.ok(p.bank.length >= 5 && p.calls.length >= 5, p.id);
    const conf = p.questions.filter((q) => q.unlock);
    assert.equal(conf.length, 1, p.id);
    assert.ok(evIds.has(conf[0].unlock), `${p.id} → ${conf[0].unlock}`);
  }
  for (const p of cs.people.filter((x) => x.kind === 'witness')) assert.ok(p.questions.every((q) => !q.unlock));
  assert.equal(new Set(suspects.map((p) => p.questions.find((q) => q.unlock).unlock)).size, suspects.length);
});

test('fact times are valid clock times', () => {
  for (const f of allFacts) assert.match(f.t, /^([01]\d|2[0-3]):[0-5]\d$/, f.id);
  assert.equal(C.countAllFacts(cs), allFacts.length);
});

test('temperature log agrees with the evidence text', () => {
  const s = cs.temp.series;
  for (let i = 1; i < s.length; i++) assert.ok(s[i][0] > s[i - 1][0], `x order at ${i}`);
  const at = (m) => s.find((p) => p[0] === m);
  assert.ok(at(cs.temp.off) && at(cs.temp.on));
  const peak = s.reduce((a, b) => (b[1] > a[1] ? b : a));
  assert.equal(peak[0], cs.temp.on);
  assert.equal(peak[1], 14.3);
  const firstAlarm = s.find((p) => p[1] >= cs.temp.threshold);
  const clock = (m) => { const t = 20 * 60 + m; return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
  const alarmFact = cs.evidence.find((e) => e.id === 'cl07').facts.find((f) => f.id === 'f-cl-alarm');
  assert.equal(clock(firstAlarm[0]), alarmFact.t);
  assert.equal(clock(cs.temp.off), '21:51');
  assert.equal(clock(cs.temp.on), '01:56');
  assert.ok(Math.abs(at(390)[1] - 7) < 0.01, 'the 02:30 round reads about 7°');
});

test('collectFacts grows with what the player has seen, in time order', () => {
  const st = C.defaultState();
  assert.equal(C.collectFacts(cs, st).length, 0);
  st.seen['ev:sw12'] = true;
  st.seen.scene = true;
  st.asked.ras2 = true;
  st.seen['rec:reem'] = true;
  const got = C.collectFacts(cs, st);
  assert.ok(got.length >= 8);
  const keys = got.map((f) => C.timeKey(f.t));
  assert.deepEqual(keys, [...keys].sort((a, b) => a - b));
  st.codeOpen = true;
  assert.ok(C.collectFacts(cs, st).some((f) => f.id === 'f-arc-bandar'));
});

test('archive code is reachable from the plaque', () => {
  const pz = cs.scene.puzzle;
  assert.ok(cs.scene.plaque.some(([year, text]) => year.startsWith(pz.answer) && text.includes('حارس')));
});

test('exactly one answer opens the sealed debrief', async () => {
  let hits = 0;
  let found = null;
  for (const s of suspects) {
    for (const m of cs.verdict.motives) {
      for (const e of cs.verdict.evidence) {
        const pick = { suspect: s.id, motive: m.id, evidence: e.id };
        const r = await C.checkVerdict({ ...sealed, iterations: sealed.iterations }, pick);
        if (r.suspect && r.motive && r.evidence) { hits++; found = { pick, r }; }
      }
    }
  }
  assert.equal(hits, 1);
  assert.ok(Array.isArray(found.r.debrief.summary));
  assert.ok(found.r.debrief.exclusions.length === suspects.length - 1);
});

test('public files never carry the plaintext solution', async () => {
  const dir = path.join(root, 'public');
  const files = [];
  const walk = async (d) => {
    for (const ent of await readdir(d, { withFileTypes: true })) {
      const p = path.join(d, ent.name);
      if (ent.isDirectory()) await walk(p); else files.push(p);
    }
  };
  await walk(dir);
  let secret = null;
  try {
    await access(path.join(root, 'authoring/case-01.secret.json'));
    secret = JSON.parse(await readFile(path.join(root, 'authoring/case-01.secret.json'), 'utf8'));
  } catch { /* الملف السري غير موجود في هذه النسخة */ }
  for (const f of files) {
    const txt = await readFile(f, 'utf8');
    assert.ok(!/"solution"\s*:/.test(txt), f);
    if (secret) {
      assert.ok(!txt.includes(secret.debrief.headline), f);
      for (const line of secret.debrief.summary) assert.ok(!txt.includes(line.slice(0, 40)), f);
    }
  }
});
