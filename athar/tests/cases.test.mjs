import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const C = require(path.join(root, 'public/core.js'));

const IDS = (await readdir(path.join(root, 'public/cases')))
  .filter((f) => /^case-\d+\.js$/.test(f))
  .map((f) => f.replace(/\.js$/, ''))
  .sort();

/* ما يتطلبه كل مستوى: [أدنى، أعلى] */
const SPEC = {
  easy: { suspects: [3, 3], witnesses: [2, 2], options: [4, 4], files: [4, 5], rows: 4, questions: [5, 6] },
  medium: { suspects: [4, 5], witnesses: [3, 3], options: [5, 5], files: [6, 7], rows: 5, questions: [6, 7] },
  hard: { suspects: [5, 5], witnesses: [3, 3], options: [5, 5], files: [7, 7], rows: 5, questions: [7, 7] }
};
const within = (n, [a, b]) => n >= a && n <= b;
const sandbox = { window: {} };
for (const id of IDS) {
  for (const f of [`public/cases/${id}.js`, `public/cases/${id}.sealed.js`]) {
    vm.runInNewContext(await readFile(path.join(root, f), 'utf8'), sandbox);
  }
}
const win = sandbox.window;

const unique = (list) => new Set(list).size === list.length;
const clockFrom = (start, m) => {
  const [h, mm] = start.split(':').map(Number);
  const t = h * 60 + mm + m;
  return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};
const minutes = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

function allFactsOf(cs) {
  const out = [];
  cs.evidence.forEach((e) => out.push(...e.facts));
  out.push(...cs.archive.facts);
  cs.scene.notes.forEach((n) => out.push(...n.facts));
  cs.people.forEach((p) => {
    p.questions.forEach((q) => out.push(...q.facts));
    (p.bank || []).concat(p.calls || []).forEach((r) => r.fact && out.push(r.fact));
  });
  return out;
}

test('every case is loaded once, with its sealed solution', () => {
  assert.deepEqual(Array.from(win.ATHAR_CASES, (c) => c.id), IDS);
  assert.ok(unique(win.ATHAR_CASES.map((c) => c.storageKey)));
  assert.ok(unique(win.ATHAR_CASES.map((c) => c.no)));
  for (const id of IDS) assert.ok(win.ATHAR_SEALED[id], id);
});

for (const cs of win.ATHAR_CASES) {
  const sealed = win.ATHAR_SEALED[cs.id];
  const suspects = cs.people.filter((p) => p.kind === 'suspect');
  const witnesses = cs.people.filter((p) => p.kind === 'witness');
  const allFacts = allFactsOf(cs);
  const label = (s) => `${cs.id}: ${s}`;

  test(label('ids are unique'), () => {
    assert.ok(unique(cs.evidence.map((e) => e.id).concat(cs.archive.id)));
    assert.ok(unique(cs.evidence.map((e) => e.code).concat(cs.archive.code)));
    assert.ok(unique(cs.people.map((p) => p.id)));
    assert.ok(unique(cs.people.flatMap((p) => p.questions.map((q) => q.id))));
    assert.ok(unique(allFacts.map((f) => f.id)));
    assert.ok(unique(cs.verdict.motives.map((m) => m.id)));
    assert.ok(unique(cs.verdict.evidence.map((m) => m.id)));
  });

  test(label('level is known and the case is built to its size'), () => {
    const spec = SPEC[cs.level];
    assert.ok(spec, `unknown level ${cs.level}`);
    assert.ok(C.LEVELS.some((l) => l.id === cs.level));
    assert.ok(within(suspects.length, spec.suspects), `suspects ${suspects.length}`);
    assert.ok(within(witnesses.length, spec.witnesses), `witnesses ${witnesses.length}`);
    assert.ok(within(cs.verdict.motives.length, spec.options), 'motives');
    assert.ok(within(cs.verdict.evidence.length, spec.options), 'evidence options');
    assert.ok(within(cs.evidence.length, spec.files), `evidence files ${cs.evidence.length}`);
    for (const p of suspects) assert.ok(within(p.questions.length, spec.questions), `${p.id} questions`);
    if (cs.dayStart !== undefined) assert.ok(Number.isInteger(cs.dayStart) && cs.dayStart >= 0 && cs.dayStart <= 23);
    if (cs.level !== 'easy') assert.ok(cs.chart, 'medium and hard cases read a chart');
  });

  test(label('cast matches the brief'), () => {
    const brief = Object.fromEntries(cs.facts);
    assert.equal(brief['المشتبه بهم'], String(suspects.length));
    assert.equal(brief['الشهود'], String(witnesses.length));
    assert.ok(brief['الوقت المتوقع']);
  });

  test(label('every suspect has records and one confrontation tied to real evidence'), () => {
    const evIds = new Set(cs.evidence.map((e) => e.id));
    for (const p of suspects) {
      assert.ok(p.bank.length >= SPEC[cs.level].rows && p.calls.length >= SPEC[cs.level].rows, p.id);
      const conf = p.questions.filter((q) => q.unlock);
      assert.equal(conf.length, 1, p.id);
      assert.ok(evIds.has(conf[0].unlock), `${p.id} → ${conf[0].unlock}`);
    }
    for (const p of witnesses) assert.ok(p.questions.every((q) => !q.unlock));
    assert.equal(new Set(suspects.map((p) => p.questions.find((q) => q.unlock).unlock)).size, suspects.length);
  });

  test(label('fact times are valid clock times'), () => {
    for (const f of allFacts) assert.match(f.t, /^([01]\d|2[0-3]):[0-5]\d$/, f.id);
    assert.equal(C.countAllFacts(cs), allFacts.length);
  });

  test(label('the site plan is complete on both layouts'), () => {
    const pl = cs.scene.plan;
    const areas = new Set(pl.cells.map((c) => c.area));
    assert.equal(areas.size, pl.cells.length);
    for (const rows of [pl.rows, pl.phoneRows]) {
      const used = new Set(rows.flatMap((r) => r.split(/\s+/)));
      assert.deepEqual([...used].sort(), [...areas].sort());
      assert.equal(new Set(rows.map((r) => r.split(/\s+/).length)).size, 1, 'rows have equal width');
    }
    const noteIds = new Set(cs.scene.notes.map((n) => n.id));
    for (const c of pl.cells) if (c.note) assert.ok(noteIds.has(c.note), c.note);
  });

  test(label('the chart belongs to an evidence file and is ordered'), { skip: !cs.chart }, () => {
    const ch = cs.chart;
    assert.ok(cs.evidence.some((e) => e.id === ch.ev));
    const s = ch.series;
    for (let i = 1; i < s.length; i++) assert.ok(s[i][0] > s[i - 1][0], `x order at ${i}`);
    for (const [, y] of s) assert.ok(y >= ch.yMin && y <= ch.yMax);
    for (const mk of ch.markers) assert.ok(s.some((p) => p[0] === mk.at), `marker ${mk.at}`);
  });

  test(label('archive code is reachable from the board'), () => {
    const pz = cs.scene.puzzle;
    assert.ok(/^\d{4}$/.test(pz.answer));
    assert.ok(cs.scene.board.rows.some(([k]) => k.replace(/\D/g, '').startsWith(pz.answer)));
    assert.equal(pz.hints.length, 2);
    assert.ok(cs.archive.code.includes(pz.answer.slice(-3)), 'archive code echoes the answer');
  });

  test(label('the lock carries no clue note (owner rule)'), () => {
    const pz = cs.scene.puzzle;
    assert.ok(!('note' in pz), 'no note on the lock');
    assert.ok(!/الرمز\s*:/.test(pz.body), 'the body does not spell out a clue');
    assert.ok(!/[:：]\s*$/.test(pz.body.trim()), 'the body does not lead into a note');
  });

  test(label('exactly one answer opens the sealed debrief'), async () => {
    let hits = 0;
    let found = null;
    for (const s of suspects) {
      for (const m of cs.verdict.motives) {
        for (const e of cs.verdict.evidence) {
          const pick = { suspect: s.id, motive: m.id, evidence: e.id };
          const r = await C.checkVerdict(sealed, pick);
          if (r.suspect && r.motive && r.evidence) { hits++; found = { pick, r }; }
        }
      }
    }
    assert.equal(hits, 1);
    const d = found.r.debrief;
    assert.ok(Array.isArray(d.summary) && d.summary.length >= 3);
    assert.equal(d.exclusions.length, suspects.length - 1);
    assert.ok(typeof d.notOthers === 'string' && d.notOthers.length > 0);
    const culpritName = suspects.find((p) => p.id === found.pick.suspect).name;
    assert.equal(d.culprit, culpritName);
    for (const [t] of d.timeline) assert.match(t, /^([01]\d|2[0-3]):[0-5]\d$/);
  });
}

test('case-01: temperature log agrees with the evidence text', () => {
  const cs = win.ATHAR_CASES.find((c) => c.id === 'case-01');
  const ch = cs.chart;
  const s = ch.series;
  const at = (m) => s.find((p) => p[0] === m);
  assert.ok(at(ch.band.from) && at(ch.band.to));
  const peak = s.reduce((a, b) => (b[1] > a[1] ? b : a));
  assert.equal(peak[0], ch.band.to);
  assert.equal(peak[1], 14.3);
  const firstAlarm = s.find((p) => p[1] >= ch.threshold.v);
  const alarmFact = cs.evidence.find((e) => e.id === 'cl07').facts.find((f) => f.id === 'f-cl-alarm');
  assert.equal(clockFrom(ch.start, firstAlarm[0]), alarmFact.t);
  assert.equal(clockFrom(ch.start, ch.band.from), '21:51');
  assert.equal(clockFrom(ch.start, ch.band.to), '01:56');
  assert.ok(Math.abs(at(390)[1] - 7) < 0.01, 'the 02:30 round reads about 7°');
});

test('case-02: the moon, the clocks and the photos tell one story', () => {
  const cs = win.ATHAR_CASES.find((c) => c.id === 'case-02');
  const ch = cs.chart;
  const rise = ch.markers[0].at;
  const fact = (id) => allFactsOf(cs).find((f) => f.id === id);
  // the chart's moonrise is the report's moonrise, and Nouf's notebook agrees
  assert.equal(clockFrom(ch.start, rise), fact('f-moonrise').t);
  assert.equal(fact('f-nouf-moon').t, fact('f-moonrise').t);
  assert.ok(ch.series.every(([x, y]) => (x < rise ? y < 0 : x > rise ? y > 0 : y === 0)));
  assert.ok(cs.scene.board.rows.some(([t]) => t === fact('f-moonrise').t));
  // the rock camera sees the moon only after it rises
  assert.ok(minutes(fact('f-tl-moon').t) > minutes(fact('f-moonrise').t));
  // the camera clock: dinner at 18:44 stamped 16:04 → 160 minutes slow
  const ex = cs.evidence.find((e) => e.id === 'ex09').points.map((p) => p.join(' ')).join(' ');
  assert.ok(ex.includes('16:04') && ex.includes('23:42'));
  const lag = minutes(fact('f-dinner-photo').t) - minutes('16:04');
  assert.equal(lag, 160);
  const real = minutes('23:42') + lag - 24 * 60;
  assert.ok(real >= minutes('02:16'), 'the moon is above Elephant Rock when the alibi photo is really taken');
  assert.ok(real < minutes(fact('f-post').t), 'and before it is posted');
  // the sunset precedes the lantern-lit dinner, but not the stamped time
  assert.ok(minutes('16:04') < minutes(fact('f-sunset').t) && minutes(fact('f-sunset').t) < minutes(fact('f-dinner-photo').t));
});

test('public files never carry a plaintext solution', async () => {
  const files = [];
  const walk = async (d) => {
    for (const ent of await readdir(d, { withFileTypes: true })) {
      const p = path.join(d, ent.name);
      if (ent.isDirectory()) await walk(p); else files.push(p);
    }
  };
  await walk(path.join(root, 'public'));
  const secrets = [];
  for (const id of IDS) {
    try {
      secrets.push(JSON.parse(await readFile(path.join(root, `authoring/${id}.secret.json`), 'utf8')));
    } catch { /* الملف السري غير موجود في هذه النسخة */ }
  }
  for (const f of files) {
    const txt = await readFile(f, 'utf8');
    assert.ok(!/"solution"\s*:/.test(txt), f);
    for (const secret of secrets) {
      assert.ok(!txt.includes(secret.debrief.headline), f);
      for (const line of secret.debrief.summary) assert.ok(!txt.includes(line.slice(0, 40)), f);
    }
  }
});

test('case-05: the fog hides the deck when the partner says he watched it', () => {
  const cs = win.ATHAR_CASES.find((c) => c.id === 'case-05');
  const ch = cs.chart;
  const fact = (id) => allFactsOf(cs).find((f) => f.id === id);
  const at = (t) => ch.series.find(([x]) => clockFrom(ch.start, x) === t);
  const firstBelow = ch.series.find(([, y]) => y < ch.threshold.v);
  assert.equal(clockFrom(ch.start, firstBelow[0]), fact('f-fog-in').t);
  const back = ch.series.find(([x, y]) => x > firstBelow[0] && y >= ch.threshold.v);
  assert.equal(clockFrom(ch.start, back[0]), fact('f-fog-out').t);
  assert.ok(at(fact('f-majid-saw').t)[1] <= 35, 'visibility at the claimed moment');
  for (const [x, y] of ch.series) if (x >= 140 && x <= 200) assert.ok(y <= 35, `${clockFrom(ch.start, x)} ≤ 35 m`);
  assert.equal(clockFrom(ch.start, ch.markers[0].at), fact('f-fall-alert').t);
  assert.equal(ch.threshold.v, 150);
  assert.ok(cs.scene.plan.cells.find((c) => c.area === 'path').sub.includes('150'));
});

test('case-06: the meter says the flat was empty while the restorer says he was home', () => {
  const cs = win.ATHAR_CASES.find((c) => c.id === 'case-06');
  const ch = cs.chart;
  const fact = (id) => allFactsOf(cs).find((f) => f.id === id);
  const firstLow = ch.series.find(([, y]) => y < ch.threshold.v);
  assert.equal(clockFrom(ch.start, firstLow[0]), fact('f-power-off').t);
  const back = ch.series.find(([x, y]) => x > firstLow[0] && y >= ch.threshold.v);
  assert.equal(clockFrom(ch.start, back[0]), fact('f-power-on').t);
  assert.deepEqual(Array.from(ch.markers, (m) => clockFrom(ch.start, m.at)), [fact('f-power-off').t, fact('f-power-on').t]);
  for (const [x, y] of ch.series) {
    const low = x >= firstLow[0] && x < back[0];
    assert.ok(low ? y <= 0.35 : y >= 2.5, `${clockFrom(ch.start, x)} → ${y}`);
  }
  // the man with the key came and went inside the empty window and the death window
  const inside = (t) => minutes(t) > minutes(fact('f-power-off').t) || minutes(t) < minutes(fact('f-power-on').t);
  for (const id of ['f-cap-in', 'f-cap-out', 'f-md-window']) assert.ok(inside(fact(id).t), id);
  assert.ok(minutes(fact('f-cap-in').t) >= minutes(fact('f-md-window').t));
  assert.ok(minutes(fact('f-cap-out').t) <= minutes('23:30'));
  // the Dubai call follows the power coming back
  assert.ok(minutes(fact('f-yusuf-dubai').t) > minutes(fact('f-power-on').t));
  assert.ok(cs.scene.board.rows.some(([k]) => k.startsWith(cs.scene.puzzle.answer)));
});

test('case-07: the tide decides when the prints on the flat could be made', () => {
  const cs = win.ATHAR_CASES.find((c) => c.id === 'case-07');
  const ch = cs.chart;
  const fact = (id) => allFactsOf(cs).find((f) => f.id === id);
  const level = (t) => ch.series.find(([x]) => clockFrom(ch.start, x) === t)[1];
  const firstLow = ch.series.find(([, y]) => y < ch.threshold.v);
  assert.equal(clockFrom(ch.start, firstLow[0]), fact('f-flat-open').t);
  const back = ch.series.find(([x, y]) => x > firstLow[0] && y >= ch.threshold.v);
  assert.equal(clockFrom(ch.start, back[0]), fact('f-flat-closed').t);
  assert.deepEqual(Array.from(ch.markers, (m) => clockFrom(ch.start, m.at)), [fact('f-flat-open').t, fact('f-flat-closed').t]);
  // at the kayak trip the flat was under about a metre of water
  for (const t of [fact('f-kayak-out').t, fact('f-kayak-photo').t, fact('f-kayak-back').t].filter((t) => t >= ch.start)) {
    assert.ok(level(t) - ch.threshold.v >= 0.6, `${t}: ${level(t)} m`);
  }
  assert.ok(level('21:00') - ch.threshold.v >= 1, 'a metre over the flat at 21:00');
  // the evening tide covered the flat before the kayak went out, so evening prints could not survive
  assert.ok(minutes(fact('f-flat-covered').t) < minutes(fact('f-kayak-out').t));
  // everything on the flat that night sits inside the window when it was dry
  const inWindow = (t) => { const m = minutes(t) < 12 * 60 ? minutes(t) + 1440 : minutes(t); return m >= 1440 + minutes('01:30') && m < 1440 + minutes('07:00'); };
  for (const id of ['f-hesham-voice', 'f-md-window', 'f-lamp', 'f-dawn-photo', 'f-found', 'f-photos']) assert.ok(inWindow(fact(id).t), id);
  // the peak and the low the report quotes are the chart's own
  const ys = ch.series.map(([, y]) => y);
  assert.equal(Math.max(...ys), 2.12);
  assert.equal(Math.min(...ys), 0.22);
  assert.ok(cs.scene.notes.find((n) => n.id === 'n-flat').body.includes(`${ch.threshold.v.toFixed(1)} م`));
  // the boot with the cut heel: same size as the diver, so the size alone does not decide it
  const fp = cs.evidence.find((e) => e.id === 'fp03');
  assert.ok(fp.points.some(([, v]) => v.includes('زياد 44') && v.includes('سلطان 44')));
});
