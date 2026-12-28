import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../engine.js';
import * as F from '../forum.js';
import * as N from '../paper.js';
import * as L from '../life.js';
import { CITIZENS } from '../data.js';

const game = (o = {}) => ({ ...G.newGame({ mode: 'open', seed: 7, ...o }), event: null, influence: 10, treasury: 500 });
const month = s => ({ ...G.nextMonth({ ...s, event: null }), event: null, over: null });
const meeting = () => { const s = game(), t = F.TOPICS[0].title; return F.openCouncil(s, t, F.offlineDebate(s, t)); };

test('six ministers argue, disagree, and leave three priced options', () => {
  for (const t of F.TOPICS) { const d = F.offlineDebate(game(), t.title); assert.equal(d.lines.length, 6, t.id); assert.equal(d.options.length, 3); assert.ok(new Set(d.lines.map(l => l.stance)).size > 1, t.id); }
  assert.ok(F.offlineDebate(game(), 'موضوع غريب تمامًا').options.length >= 2);
});

test('deciding acts on the country, costs money, pleases some and angers others, once a month', () => {
  const s = meeting(), o = s.council.options[0], n = F.decide(s, 0);
  assert.equal(n.treasury, s.treasury - o.cost); assert.ok(n.ministers[o.yes[0]].loyal > s.ministers[o.yes[0]].loyal && n.ministers[o.no[0]].loyal < s.ministers[o.no[0]].loyal);
  assert.ok(F.cannotMeet(n)); assert.throws(() => F.decide(n, 1)); assert.equal(F.cannotMeet(month(F.closeCouncil(n))), null);
  assert.ok(n.chronicle.length === 1 && G.isValidSave(JSON.parse(JSON.stringify(n))));
});

test('a debate from Claude is checked and its gifts are priced', () => {
  for (const bad of [null, {}, { lines: [] }, { lines: [{ post: 'x', say: 'a' }], options: [] }]) assert.equal(F.readDebate(bad), null);
  const d = F.readDebate({ lines: [{ post: 'economy', stance: 'zzz', say: 'رأي' }], options: [{ label: 'أ', post: 'nope', fx: { youth: 900, evil: 3 }, yes: ['x', 'media'] }, { label: 'ب', fx: { trust: 4 } }] });
  assert.equal(d.lines[0].stance, 'mixed'); assert.equal(d.options[0].fx.youth, 8); assert.ok(!('evil' in d.options[0].fx) && d.options[0].cost > 0); assert.deepEqual(d.options[0].yes, ['media']);
  const s = F.speakCouncil(meeting(), 'وما رأي الصحة؟', F.readDebate({ lines: [{ post: 'health', say: 'أعترض' }], options: [] }, false)); assert.equal(s.council.lines.at(-1).post, 'health'); assert.equal(s.council.options.length, 3);
});

test('a named minister answers back without repeating, even without Claude', () => {
  const s = meeting(), before = s.council.lines.find(l => l.post === 'health').text, a = F.offlineAnswer(s, 'يا وزارة الصحة ما رأيكم؟');
  assert.equal(a.lines[0].post, 'health'); assert.notEqual(a.lines[0].text, before); assert.ok(F.offlineAnswer(s, 'ما رأيكم؟').lines.length === 1);
});

test('a summit: warm words open doors, insults close them, the game decides the deal', () => {
  const at = r => { const s = game(); s.nations.valmar.relation = r; return F.openSummit(s, 'valmar'); }, ask = (s, t) => F.talkSummit(s, t, F.offlineSummit(s, t));
  assert.equal(ask(at(95), 'أقترح اتفاقًا تجاريًا بين شعبينا').nations.valmar.pact, true);
  assert.equal(ask(at(5), 'أقترح اتفاقًا تجاريًا').nations.valmar.pact, false);
  const rude = ask(at(50), 'أنت جبان وكاذب'), kind = ask(at(50), 'أقدر احترامك لشعبي'); assert.ok(rude.summit.mood < 0 && kind.summit.mood > 0 && rude.summit.patience < kind.summit.patience);
  assert.ok(F.closeSummit(rude).nations.valmar.relation < F.closeSummit(kind).nations.valmar.relation);
  assert.ok(F.cannotSummit(F.closeSummit(kind), 'valmar')); assert.equal(F.cannotSummit(F.closeSummit(kind), 'castor'), null);
  assert.equal(F.readSummit({ reply: 4 }), null); assert.equal(F.readSummit({ reply: 'أ', mood: 99, offer: 'gold' }).mood, 8); assert.equal(F.readSummit({ reply: 'أ', offer: 'gold' }).offer, null);
});

test('a summit can end a war', () => {
  let won = 0; for (let seed = 1; seed < 30; seed++) { let s = game({ seed }); s.war = { nation: 'castor', front: 70, plan: 'hold', since: 0, armed: false }; s = F.openSummit(s, 'castor'); s = F.talkSummit(s, 'لننهِ الحرب ونوقع السلام', { reply: 'حسنًا', mood: 5, offer: 'peace' }); won += !s.war; } assert.ok(won > 15);
});

test('the paper changes its voice with press freedom and prints every month', () => {
  const s = game(), free = { ...s, laws: ['press_law'] }, shut = { ...s, laws: ['emergency'] };
  assert.equal(N.issue(free).tone, 'sharp'); assert.equal(N.issue(shut).tone, 'tame'); assert.notEqual(N.issue(free).headline, N.issue(shut).headline);
  let n = s; for (let i = 0; i < 15; i++) n = month(n); assert.equal(n.papers.length, 12); assert.equal(n.papers[0].month, n.month); assert.ok(n.papers[0].headline && n.papers[0].voice.text);
  const war = { ...free, war: { nation: 'castor', front: -30, plan: 'hold', since: 0 } }; assert.equal(N.issue(war).art, 'tank');
});

test('the closing story tells what happened: people, secret, home, decisions', () => {
  let s = L.chooseSecret(game(), 'friend'); s = { ...s, event: { id: 'match', post: 'media' } }; s = G.choose(s, 0);
  s.lives.salma = { ...s.lives.salma, end: 'good', log: [{ month: 3, text: 'نص سلمى' }] }; s.lives.fahd = { ...s.lives.fahd, end: 'bad', log: [{ month: 3, text: 'نص فهد' }] }; s.life.spouse = 90; s.over = { type: 'retired', win: true }; s.month = 26;
  const all = JSON.stringify(N.epilogue(s)); for (const t of ['سلمى: نص سلمى', 'أبو فهد: نص فهد', 'شهادة ضد صديق', 'سنتين وشهرين', 'المنتخب', 'العشاء']) assert.ok(all.includes(t), t);
  for (const type of ['bankrupt', 'revolution', 'coup', 'ousted', 'invaded', 'lost', 'timeout', 'vision', 'elected', 'retired', 'died']) assert.ok(N.epilogue({ ...s, over: { type } })[0].lines[1].length > 10);
  assert.ok(N.epiloguePrompt(s, 'حقائق').includes('نص سلمى')); assert.ok(CITIZENS.length);
});
