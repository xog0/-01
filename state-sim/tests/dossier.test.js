import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../engine.js';
import * as S from '../staff.js';
import * as R from '../reports.js';
import * as T from '../talk.js';
import { DOMAINS } from '../data.js';

const game = () => { const s = S.hire(S.search({ ...G.newGame({ mode: 'open', seed: 7 }), event: null, influence: 10 }, 'chief'), 0); s.staff[0].loyal = 85; return s; };
const chief = s => `staff:${s.staff[0].id}`;
const asked = () => { const s = game(); return G.requestReport(s, chief(s)); };
const top = s => s.reports[0];

test('a requested report has a title, figures, a reading of them and a recommendation', () => {
  const s = asked(), r = top(s);
  assert.equal(r.who, chief(s)); assert.ok(r.title && r.text.length > 40); assert.equal(r.version, 1);
  assert.ok(r.figures.length >= 3 && r.figures.every(([n, v]) => typeof n === 'string' && Number.isFinite(v)));
  assert.ok(r.do); assert.ok(G.cannotRequest(s, chief(s)), 'one request a month per person'); assert.throws(() => G.requestReport(s, 'nobody'));
});

test('every person and field can write a report', () => {
  for (const p of ['economy', 'security', 'education', 'health', 'justice', 'media']) assert.ok(top(G.requestReport(game(), p)).do, p);
  for (const d of Object.keys(DOMAINS)) assert.ok(R.optionsFor(game(), { domain: d, do: null }).length >= 2, d);
});

test('a revision keeps the old text in the log and raises the version', () => {
  const s = asked(), r = top(s), n = R.revise(s, r.id, { text: 'نص جديد تمامًا', by: 'you' });
  assert.equal(top(n).text, 'نص جديد تمامًا'); assert.equal(top(n).version, 2);
  assert.equal(top(n).log[0].text, r.text); assert.equal(top(n).log[0].version, 1);
  const back = R.restore(n, r.id, 1); assert.equal(top(back).text, r.text); assert.equal(top(back).version, 3);
  assert.throws(() => R.revise(s, r.id, { text: '   ' })); assert.throws(() => R.revise(s, 9999, { text: 'x' }));
  assert.ok(top(R.revise(s, r.id, { text: 'ط'.repeat(5000) })).text.length <= R.MAX_TEXT);
});

test('the log of versions is capped', () => {
  let s = asked(); for (let i = 0; i < 30; i++) s = R.revise(s, top(s).id, { text: 'نسخة ' + i });
  assert.ok(top(s).log.length <= 10); assert.equal(top(s).version, 31);
});

test('the recommendation can be changed, only to a real option, and is what gets carried out', () => {
  const s = asked(), r = top(s), other = R.optionsFor(s, r).find(o => o.mission && o.mission !== r.do.mission), n = R.revise(s, r.id, { do: other });
  assert.deepEqual(top(n).do, other);
  assert.equal(G.follow({ ...n, treasury: 900 }, r.id).tasks[0].mission, other.mission);
  assert.throws(() => R.revise(s, r.id, { do: { act: 'retire' } })); assert.throws(() => R.revise(s, r.id, { do: { mission: 'x' } }));
});

test('approving pleases the author, rejecting does not; both close the report', () => {
  const s = asked(), r = top(s), loyal = x => S.personOf(x, r.who).loyal;
  const yes = G.follow({ ...s, treasury: 900 }, r.id), no = G.ignore(s, r.id);
  assert.ok(loyal(yes) > loyal(s) && loyal(no) < loyal(s));
  assert.equal(top(yes).status, 'approved'); assert.equal(top(no).status, 'rejected');
  assert.throws(() => R.revise(no, r.id, { text: 'x' }), 'closed reports are read only'); assert.equal(top(G.reopen(no, r.id)).status, 'open');
});

test('offline authors understand requests to edit', () => {
  const s = { ...asked(), treasury: 900 }, r = top(s), say = t => T.offlineAuthor(s, r.id, t), cost = d => R.costOf(d);
  assert.ok(cost(say('أريد خيارًا أرخص').revise.do) <= cost(r.do));
  assert.ok(cost(say('أعطني خطة أقوى وأسرع').revise.do) >= cost(r.do));
  assert.ok(say('أريد تفاصيل أكثر').revise.text.length > r.text.length);
  assert.ok(say('حدّث الأرقام').revise);
  assert.deepEqual(say('غيّر التوصية إلى تطهير الأحياء من العصابات').revise.do, { mission: 'cleanup' });
  assert.equal(say('شكرًا لك').revise, null);
});

test('discussion is kept with the report and an answer can revise it', () => {
  const s = asked(), r = top(s);
  let n = R.discuss(s, r.id, true, 'فصّل أكثر'); n = T.applyAuthor(n, r.id, T.offlineAuthor(s, r.id, 'أريد تفاصيل أكثر'));
  assert.equal(top(n).talk.length, 2); assert.equal(top(n).talk[0].me, true); assert.equal(top(n).version, 2);
  for (let i = 0; i < 50; i++) n = R.discuss(n, r.id, true, 'x'); assert.ok(top(n).talk.length <= 20);
});

test('answers from Claude are checked before they change a report', () => {
  const s = asked(), r = top(s);
  assert.equal(T.readAuthor({ reply: 3 }), null);
  const n = T.applyAuthor(s, r.id, T.readAuthor({ reply: 'عدلته', revise: { text: 'نص معدل', do: 'act:retire' } }));
  assert.equal(top(n).text, 'نص معدل'); assert.deepEqual(top(n).do, r.do);
  const m = T.applyAuthor(s, r.id, T.readAuthor({ reply: 'تم', revise: { do: 'mission:cleanup' } })); assert.deepEqual(top(m).do, { mission: 'cleanup' });
  assert.ok(JSON.stringify(T.authorPrompt(s, r.id, 'لماذا؟')).includes(r.title));
  assert.ok(G.isValidSave(JSON.parse(JSON.stringify(m))));
});

test('version 12 saves keep their reports', () => {
  const old = JSON.parse(readFileSync(new URL('./save-v12.json', import.meta.url))), s = G.loadSave(old);
  assert.ok(s); assert.equal(s.reports.length, old.reports.length); assert.equal(s.level, old.level); assert.deepEqual(s.nations, old.nations);
  for (const r of s.reports) assert.ok(r.title && r.version === 1 && Array.isArray(r.figures) && r.domain in DOMAINS);
  for (const bad of [{ version: 'x' }, { figures: 3 }, { do: { act: 'zzz' } }, { talk: [{ text: 1 }] }]) assert.equal(G.loadSave({ ...s, reports: [{ ...asked().reports[0], ...bad }] }), null, JSON.stringify(bad));
});
