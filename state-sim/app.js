import * as G from './engine.js';
import { POSTS, METRICS, GROUPS, GOVS, RESOURCES, PRESETS, VISIONS, MODES, TECHS, BLOCS, LAWS, CITIZENS, PROJECTS, FIELDS, MODELS, LEVIES, FIRMS, POLICIES, PLANS, OFFICES, MISSIONS, DOMAINS, SECTORS } from './data.js';
import { scene } from './scene.js';
import * as T from './talk.js';
import * as I from './invest.js';
import * as R from './revenue.js';
import * as S from './staff.js';
import * as W from './world.js';
import * as D from './drama.js';
import * as P from './reports.js';
import * as L from './life.js';
import * as F from './forum.js';
import * as N from './paper.js';
import { CARE, SECRETS } from './lifedata.js';
import * as M from './modes.js';
import * as O from './opposition.js';
import * as B from './board.js';
import * as A from './arsenal.js';
import * as Y from './intel.js';
import * as K from './forge.js';
import * as V from './government.js';
import * as J from './agenda.js';
import * as Rg from './regions.js';
import * as X from './mega.js';
import * as Q from './brief.js';
import * as Z from './slots.js';
import { LEVELS, NATIONS, PLANS_OF_WAR, FACE, BADGES } from './trials.js';

/** Browser storage, or a stand-in when the page may not use it. */
const store = (() => { try { localStorage.getItem('x'); return localStorage; } catch { return { getItem: () => null, setItem() {}, removeItem() {} }; } })();
const COLORS = [['#0f766e', 'أخضر مزرق'], ['#b4234a', 'قرمزي'], ['#6d3fc0', 'بنفسجي'], ['#1d5fa8', 'أزرق'], ['#c2620c', 'برتقالي']];
const TABS = { office: 'المكتب', court: 'القصر', ministries: 'الوزارات', staff: 'الفريق والمهام', reports: 'التقارير', talk: 'المراسلات', invest: 'الدخل والاستثمار', politics: 'السياسة', regions: 'الأقاليم', people: 'الشعب', army: 'الجيش والعالم', research: 'الأبحاث' };
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const ENDINGS = {
  dissolved: ['تفككت البلاد', 'ثلاثة أقاليم رفعت أعلامًا أخرى. بقي لك القصر، والشارع الذي أمامه.'],
  mission: ['المهمة أُنجزت', 'فعلت ما قال الجميع إنه لا يُفعل، وفي الوقت المحدد.'], missed: ['انتهى الوقت', 'لم يتحقق الهدف. لكنك الآن تعرف أين أخطأت.'], weekly: ['انتهى تحدي الأسبوع', 'أكملت الأشهر الأربعة والعشرين. الآن قارن نفسك بالآخرين.'],
  crowned: ['الكرسي لك', 'دخلت القصر من الباب الأمامي، والحشود خلفك.'], beaten: ['لم تصل', 'فاز الحاكم مرة أخرى. اتصل بك ليهنئك على «حملة محترمة»، وكان هذا أقسى ما في الليلة.'], passed: ['سقط الحاكم، وجلس غيرك', 'انهارت الحكومة قبل أن تكون مستعدًا. رأيت الفرصة تمر من أمامك.'], exiled: ['المنفى', 'بعد الاعتقال الثالث خيّروك بين زنزانة وطائرة. الطائرة كانت بلا نافذة.'],
  died: ['رحيل على رأس العمل', 'توقف قلبك قبل أن تنهي آخر ملف. كان الطبيب قد حذرك.'],
  bankrupt: ['أفلست الدولة', 'تجاوز الدين الحد الذي يقبله أي مقرض، وتولى الدائنون إدارة الخزينة.'],
  revolution: ['ثورة في الشوارع', 'ثلاثة أشهر من الغضب الشديد انتهت بدخول الناس إلى القصر.'],
  coup: ['انقلاب عسكري', 'دبابات أمام القصر عند الفجر. والبيان الأول يُقرأ على التلفاز.'],
  ousted: ['حُجبت الثقة عنك', 'رفع النواب أيديهم واحدًا بعد آخر، وخرجت من القاعة مواطنًا عاديًا.'],
  invaded: ['سقطت العاصمة', 'دخلت دبابات العدو الساحة الكبرى. انتهى حكمك تحت القصف.'],
  lost: ['خسرت الانتخابات', 'صوّت الناس لغيرك، وسلّمت المنصب بهدوء.'],
  timeout: ['انتهى زمن الرؤية', 'مرت خمس سنوات ولم يتحقق الهدف الذي وعدت به.'],
  vision: ['تحققت الرؤية', 'ما كان شعارًا صار واقعًا يعيشه الناس.'],
  elected: ['ولاية ثانية وانتصار كامل', 'فزت بثقة الناس مرتين. دخلت كتب التاريخ.'],
  retired: ['تقاعد مشرف', 'غادرت القصر باختيارك، وبقي ما بنيته.'],
};
// [clothes, skin, look, hair colour]
const FACES = {
  salma: ['#7b3f98', '#e0ac86', 'veil'], fahd: ['#d9d2c5', '#b67c57', 'short'], noura: ['#1f5b66', '#d29a73', 'veil'], saleh: ['#8a5a3c', '#c98f6b', 'short', '#fff'],
  huda: ['#3f8f86', '#d9a27c', 'veil'], yousef: ['#a86a1f', '#a9714d', 'short', '#6b6258'], layan: ['#4a63b8', '#e6b894', 'long', '#2b211d'], nasser: ['#2f6f8f', '#8d5a3c', 'short'],
  amal: ['#8a4a5e', '#c98f6b', 'veil'], tariq: ['#3c4048', '#d9a27c', 'curly', '#3a241a'], hamad: ['#e8e2d4', '#a9714d', 'short', '#f4f1ec'], reem: ['#c93a21', '#c98f6b', 'long', '#1d1613'],
  marwan: ['#f0eadf', '#dcaa86', 'short', '#4a2a1c'], dalia: ['#23262e', '#e3b28d', 'long', '#6a3b1f'], sultan: ['#1c2c4a', '#d29a73', 'short'], khadija: ['#5c4a7d', '#c08560', 'veil'],
  ziad: ['#d88a1d', '#b9805a', 'curly'], waleed: ['#5b6242', '#c98f6b', 'beret'], hessa: ['#7a2f56', '#dcaa86', 'veil'], ibrahim: ['#c2620c', '#b67c57', 'short', '#3a3a3a'],
  nour: ['#6f9fc4', '#e6b894', 'veil'], faris: ['#3a4a6b', '#c08560', 'short'], samira: ['#5a7d5a', '#8d5a3c', 'veil'], jaber: ['#26476b', '#b67c57', 'short', '#fff'],
  maha: ['#2f7f8f', '#d9a27c', 'veil'], saif: ['#5b6242', '#b9805a', 'beret'], joud: ['#c93a21', '#e3b28d', 'long', '#4a2a1c'], bilal: ['#2d5f9a', '#8d5a3c', 'curly'],
};

const TOOLS = { health: ['campaign', 'حملة صحية'], justice: ['audit', 'حملة نزاهة'], media: ['press', 'مؤتمر صحفي'], finance: ['collect', 'تحصيل المتأخرات'], interior: ['sweep', 'حملة أمنية'], foreign: ['tour', 'جولة دبلوماسية'], social: ['aid', 'مساعدات عاجلة'], housing: ['fix', 'صيانة عاجلة'], state: ['align', 'جلسة تنسيق'], security: ['drill', 'مناورات'], energy: ['grid', 'محطات احتياطية'], industry: ['lines', 'خط إنتاج إضافي'], agriculture: ['harvest', 'دعم الحصاد'], tourism: ['season', 'موسم سياحي'], planning: ['review', 'مراجعة المتعثر'], transport: ['roads', 'فتح الطرق'], telecom: ['wifi', 'إنترنت للمدارس'], environment: ['clean', 'حملة نظافة'], labour: ['fair', 'معرض توظيف'], culture: ['festival', 'مهرجان وطني'], sports: ['cup', 'بطولة وطنية'], awqaf: ['charity', 'يوم التكافل'] };

const app = document.getElementById('app'), say = document.getElementById('say');
let s = null, tab = 'office', timer = 0;
let slot = Z.activeSlot(store), shelf = null, dropping = 0; // the slot in play, the saved games read for the start page, the slot about to be deleted
let region = 'capital', opened = ''; // the region shown, the great project whose details are open
// Conversations: who is open, unsent text per contact, who is being waited for, last failure.
let contact = 'economy', boxes = {}, waitingFor = null, fault = '', era = 0;
let house = 'gov'; // which part of the politics tab is open
let desk = 'revenue'; // which part of the investment tab is open
let dossier = { id: null, filter: 'open', box: '', edit: null, author: 'economy' }; // the open report, list filter, unsent message, text being edited
let board = { state: 'idle', link: null, rows: [], sent: '' }; // the shared weekly board
let room = 'life', topic = '', words = '', reel = null, story = null, issueNo = 0; // the palace: open room, drafts, epilogue slide, narrated ending, paper shown
let nuke = { make: 1, send: 1, at: '', sure: false }, spyAt = 'castor'; // the arsenal's counters and target, the country the agency works in
let sector = 'state', post = 'finance', front = 'army', gun = { type: 'armour', make: 1, use: 1 }; // open ministry, open part of the army tab, weapon chosen in the factory
let menu = null; // the choice list that is open
let agent = 'economy'; // who the next mission is for
let claude = null, simple = false; // `simple`: ready-made answers, used where Claude cannot be asked
let draft = { preset: 'custom', name: '', leader: '', gov: 'republic', resource: 'oil', color: COLORS[0][0], mode: 'election', vision: 'jobs', purse: 'vast', level: 'hard', look: 'man', secret: 'degree', scenario: 'broke', post: '', domain: 'diplomacy' };

const esc = x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const each = (o, f) => Object.entries(o).map(([k, v]) => f(k, v)).join('');
/** Thousands separators, for numbers of any size. */
const grouped = text => { const [whole, rest] = text.split('.'); return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (rest ? `.${rest}` : ''); };
const num = (v, d = 0, unit = '') => `<bdi dir="ltr">${grouped(v.toFixed(d).replace(/^-(0(\.0+)?)$/, '$1').replace('-', '−'))}${unit}</bdi>`;
/** Pay and other small sums, given in billions, shown in millions. */
const millions = (v, d = 1) => `${num(v * 1000, d)} مليون`;
const signed = (v, d = 0) => {
  const text = Math.abs(v).toFixed(d);
  return `<bdi dir="ltr">${+text === 0 ? '' : v > 0 ? '+' : '−'}${grouped(text)}</bdi>`;
};
const date = m => `${MONTHS[m % 12]}، السنة ${Math.floor(m / 12) + 1}`;
// An unavailable button stays tappable and says why, instead of ignoring the tap.
const btn = (a, v, label, o = {}) => `<button type="button" data-a="${a}" data-v="${esc(v ?? '')}" class="${o.cls ?? ''}" ${o.off ? `aria-disabled="true" data-why="${esc(o.why ?? '')}"` : ''} ${o.attr ?? ''}>${label}</button>`;

/**
 * A choice list drawn by the page. Native <select> menus can freeze the frame the game runs in on some phones,
 * so none are used. `options` is a list of [value, name, note].
 */
function picker(id, label, value, options) {
  const open = menu === id, now = options.find(o => o[0] === value) ?? options[0];
  const line = o => `<span>${o[1]}</span>${o[2] ? `<span class="soft">${o[2]}</span>` : ''}`;
  return `<div class="picker"><span class="lab" id="lab-${id}">${label}</span>${btn('menu', id, `${line(now)}<svg viewBox="0 0 12 8" aria-hidden="true"><path d="${open ? 'M1 7l5-5 5 5' : 'M1 1l5 5 5-5'}" fill="none" stroke="currentColor" stroke-width="2"/></svg>`, { cls: 'current', attr: `aria-haspopup="listbox" aria-expanded="${open}" aria-labelledby="lab-${id}" data-f="menu-${id}"` })}
${open ? `<div class="menu" role="listbox" aria-labelledby="lab-${id}">${options.map(o => btn('option', `${id}|${o[0]}`, line(o), { attr: `role="option" aria-selected="${o === now}"` })).join('')}</div>` : ''}</div>`;
}

/** Game action button; shows its price, or the reason it is unavailable. */
function action(id, label, arg) {
  const why = G.cannot(s, id, arg), a = G.ACTIONS[id];
  const price = a.influence ? ` · ${a.influence} نفوذ` : a.treasury ? ` · ${a.treasury} مليار` : '';
  return btn('act', arg ? `${id}|${arg}` : id, `${label}<span class="soft">${why && !why.startsWith('يحتاج') ? ` · ${why}` : price}</span>`, { off: !!why, why });
}

function bar(name, v, { good = 1, prev, unit = '' } = {}) {
  const d = prev === undefined ? 0 : v - prev, bad = good > 0 ? v < 35 : v > (unit ? 14 : 50);
  const move = Math.abs(d) < 0.05 ? '' : ` <small class="${d * good > 0 ? 'up' : 'down'}">${signed(d, 1)}</small>`;
  return `<div class="bar ${bad ? 'bad' : ''}"><span>${name}</span><span>${num(v, unit ? 1 : 0, unit)}${move}</span><i style="--w:${Math.min(100, v * (unit ? 3 : 1)).toFixed(1)}%"></i></div>`;
}

function fxLabel(k) {
  if (k === 'treasury') return ['الخزينة', 1];
  if (k === 'debt') return ['الدين', -1];
  if (k === 'influence') return ['النفوذ', 1];
  if (k === 'loyal:@') return ['ولاء الوزير', 1];
  if (k.startsWith('l:')) return { health: ['صحتك', 1], stress: ['إرهاقك', -1], spouse: [L.spouseName(s), 1], kids: ['أولادك', 1], risk: ['خطر السر', -1], rival: ['المعارضة', -1] }[k.slice(2)];
  if (k.startsWith('bloc:')) return [`دعم ${BLOCS[k.slice(5)].of}`, 1];
  if (k.startsWith('loyal:')) return [`ولاء وزير ${POSTS[k.slice(6)].short}`, 1];
  return k in METRICS ? [METRICS[k].name, METRICS[k].good] : [`رضا ${GROUPS[k].of}`, 1];
}
const effects = c => each(c.fx, (k, d) => {
  const [n, good] = fxLabel(k), exact = k === 'treasury' || k === 'influence';
  return `<span class="${d * good > 0 ? 'up' : 'down'}">${n} ${exact ? signed(d) : (d > 0 ? '▲' : '▼').repeat(Math.abs(d) >= 8 ? 2 : 1)}</span>`;
}) + (c.later || c.next ? '<span>وأثر يظهر لاحقًا</span>' : '');

function face(id) {
  const [cloth, skin, look, hair = '#2b211d'] = FACES[id];
  const back = { veil: `<path d="M13 46V25a16 17 0 0 1 32 0v21z" fill="${cloth}"/>`, long: `<path d="M15 44V24a14 15 0 0 1 28 0v20z" fill="${hair}"/>` }[look] ?? '';
  const front = {
    short: `<path d="M17 25q0-15 12-15t12 15q-5-7-12-7t-12 7z" fill="${hair}"/>`,
    long: `<path d="M18 25q1-13 11-13t11 13q-9-1-14-7-2 5-8 7z" fill="${hair}"/>`,
    curly: `<g fill="${hair}"><circle cx="20" cy="18" r="6"/><circle cx="27" cy="13" r="6"/><circle cx="35" cy="14" r="6"/><circle cx="39" cy="20" r="5"/></g>`,
    beret: '<path d="M15 21q2-12 16-11t13 10q-8-3-14-2t-15 3z" fill="#7a2230"/>',
  }[look] ?? '';
  const extra = {
    fahd: '<path d="M19 30q10 6 20 0-1 12-10 12t-10-12z" fill="#2b211d"/>',
    saleh: '<path d="M19 31q10 5 20 0-1 14-10 14t-10-14z" fill="#f4f1ec"/>',
    saif: '<path d="M24 33q5-3 10 0" stroke="#2b211d" stroke-width="2.5" fill="none"/><path d="M12 47h8M38 47h8" stroke="#e7c65a" stroke-width="3"/>',
    maha: '<path d="M7 58q2-19 15-18l7 18zM51 58q-2-19-15-18l-7 18z" fill="#fff"/>',
    joud: '<g fill="none" stroke="#2b211d" stroke-width="1.5"><circle cx="25" cy="26" r="4"/><circle cx="33" cy="26" r="4"/></g>',
  }[id] ?? '';
  return `<svg class="face" viewBox="0 0 58 58" aria-hidden="true">${back}<path d="M7 58q2-19 22-19t22 19z" fill="${cloth}"/><ellipse cx="29" cy="27" rx="10.5" ry="13" fill="${skin}"/>${front}${extra}<g fill="#2b211d"><circle cx="25" cy="26" r="1.5"/><circle cx="33" cy="26" r="1.5"/></g></svg>`;
}

function history() {
  const h = s.history.slice(-36), W = 600, H = 150;
  if (h.length < 2) return '<p class="soft">يظهر الخط بعد أول شهر.</p>';
  const x = i => 8 + (i * (W - 16)) / (h.length - 1), y = v => H - 10 - v * 1.3;
  return `<svg class="hist" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="تأييد الشعب من ${h[0].approval}% إلى ${h.at(-1).approval}%"><path d="M0 ${y(50)}H${W}" stroke="var(--soft)" stroke-dasharray="5 5" vector-effect="non-scaling-stroke"/><path d="M${h.map((p, i) => `${x(i).toFixed(1)} ${y(p.approval).toFixed(1)}`).join('L')}" fill="none" stroke="var(--hot)" stroke-width="3" vector-effect="non-scaling-stroke"/></svg><p class="soft">الخط المتقطع عند 50%.</p>`;
}

function goal() {
  if (s.mode === 'election') return `الانتخابات بعد ${G.TERM - ((s.month - s.since) % G.TERM)} شهرًا · تحتاج تأييد 50%`;
  if (s.mode === 'vision') { const v = VISIONS[s.vision]; return `${v.goal} · الآن ${num(s.metrics[v.metric], 1)} · بقي ${G.VISION_MONTHS - (s.month - s.since)} شهرًا`; }
  if (s.mode === 'scenario') { const x = M.scenarioOf(s.scenario), f = { net: G.forecast(s).net, backing: G.backing(s).total }; return `${x.goal} · الآن ${num(x.now(s, f), Math.abs(x.target) < 20 && x.target !== 1 ? 1 : 0)} · بقي ${I.span(x.months - s.month)}`; }
  if (s.mode === 'weekly') return `تحدي الأسبوع · تقييمك ${G.score(s)} من 100 · بقي ${I.span(M.CHALLENGE_MONTHS - s.month)}`;
  return `${s.dynasty.length ? `العهد رقم ${s.dynasty.length + 1}` : 'حكم مفتوح'} · إرثك الآن ${G.score(s)} من 100`;
}

const blocTag = b => `<span class="dot" style="--c:${BLOCS[b].color}"></span> ${BLOCS[b].name}`;
const promiseText = p => (p.kind === 'post' ? `وزارة ${POSTS[p.what].name} لوزير من ${BLOCS[p.bloc].of}` : `إقرار ${LAWS.find(l => l.id === p.what).name}`);

const PREFS = 'state-sim-prefs';
const prefs = () => { try { return JSON.parse(store.getItem(PREFS)) ?? {}; } catch { return {}; } };
const setPref = (k, v) => { try { store.setItem(PREFS, JSON.stringify({ ...prefs(), [k]: v })); } catch { /* storage blocked */ } };

/** Opens the month: what needs the ruler, what is getting dangerous, what got done. */
function briefCard() {
  const b = Q.briefing(s), each3 = b.urgent.map((x, i) => btn('jump', x.to, `<b class="nth">${i + 1}</b><span><b>${esc(x.title)}</b><span class="soft">${esc(x.text)}</span></span>`, { cls: 'matter' })).join('');
  const watch = b.watch.map(x => btn('jump', x.to, `<span class="row sp"><b>${esc(x.title)}</b><b>${num(x.value, 0, '%')}</b></span><i class="rail"><i style="width:${x.value.toFixed(0)}%"></i></i><span class="soft">${esc(x.text)}</span>`, { cls: 'watch' })).join('');
  const auto = prefs().brief !== false;
  return `<section class="brief"><div class="row sp"><h2>موجز الصباح</h2><span class="soft">${date(s.month)}</span></div>
<div class="briefing"><div class="stackd"><h3>يحتاج قرارك</h3>${each3 || '<p>لا شيء عاجل. هذا شهر للبناء، لا للإطفاء.</p>'}${b.more ? `<p class="soft">وأمور أخرى أقل إلحاحًا: ${b.more}.</p>` : ''}</div>
<div class="stackd">${watch ? `<h3>يقترب من الخطر</h3>${watch}` : ''}<h3>أنجزته حكومتك</h3>${b.done.length ? `<ul>${b.done.slice(0, 4).map(x => `<li>${esc(x)}</li>`).join('')}</ul>${b.done.length > 4 ? `<p class="soft">وبرامج أخرى: ${b.done.length - 4}.</p>` : ''}` : '<p class="soft">لم يكتمل برنامج هذا الشهر.</p>'}</div></div>
<div>${btn('briefauto', auto ? 0 : 1, auto ? 'يُفتح في بداية كل شهر: نعم' : 'يُفتح في بداية كل شهر: لا', { cls: 'seg', attr: `aria-pressed="${auto}"` })}</div></section>`;
}

/** A short list for a first rule; it ticks itself and goes away when finished or dismissed. */
function guideCard() {
  if (s.month - s.since > 3 || s.dynasty.length || s.scenario || prefs().guided) return '';
  const g = Q.guide(s), left = g.filter(x => !x.done);
  if (!left.length) return '';
  return `<section class="card"><div class="row sp"><h2>خطواتك الأولى</h2><span class="soft">${g.length - left.length} من ${g.length}</span></div><div class="steps">${g.map(x => (x.done ? `<p class="step1 ok"><b>✓</b><span>${x.title}</span></p>` : btn('jump', x.to, `<b>○</b><span><b>${x.title}</b><span class="soft">${x.text}</span></span>`, { cls: 'step1' }))).join('')}</div><div>${btn('guided', '', 'أعرف اللعبة، أخفِ الخطوات')}</div></section>`;
}

/** Half-circle chamber: one dot per seat, filled when the seat backs the president. */
function chamber() {
  const seats = [], rows = [13, 16, 20, 24, 27];
  rows.forEach((n, r) => { for (let i = 0; i < n; i++) { const a = (Math.PI * i) / (n - 1), d = 100 + r * 32; seats.push([a, 250 + d * Math.cos(a), 244 - d * Math.sin(a)]); } });
  seats.sort((a, b) => a[0] - b[0]);
  const { by, total } = G.backing(s);
  let i = 0;
  const dots = ['reform', 'market', 'guard'].map(k => Array.from({ length: s.seats[k] }, (_, n) => {
    const [, x, y] = seats[i++], c = BLOCS[k].color;
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="10" fill="${n < by[k] ? c : 'none'}" stroke="${c}" stroke-width="3"/>`;
  }).join('')).join('');
  return `<svg class="chamber" viewBox="0 0 500 262" role="img" aria-label="${total} مقعدًا من 100 تؤيدك">${dots}<text x="250" y="216" text-anchor="middle" class="big">${total}</text><text x="250" y="246" text-anchor="middle">معك من 100 مقعد</text></svg>`;
}

const HOUSES = { gov: 'الحكومة والائتلاف', parl: 'البرلمان والزعماء', laws: 'القوانين', rival: 'المعارضة' };
function politics() {
  return `<div class="row">${each(HOUSES, (k, n) => btn('house', k, n, { cls: 'seg', attr: `aria-pressed="${house === k}"` }))}</div>${{ gov: governmentPage, parl: parliamentPage, laws: lawsPage, rival: rivalCard }[house]()}`;
}

/** The prime minister: the choice, the vote, and the person once in office. */
function premierCard() {
  const p = V.premierOf(s), g = s.gov, why = V.cannotConfirm(s);
  if (!p && !g.picks.length) return `<section class="file calm"><h2>لا رئيس وزراء الآن</h2><p>رئيس الوزراء يتابع الوزراء عنك: يزيد نجاح برامجهم، ويحفظ ولاءهم، وينهي خلافاتهم، ويحسم الملفات التي تحيلها إليه. لكن انتبه: من يدير كل شيء قد يريد كل شيء.</p><div>${btn('nominate', '', 'عرض المرشحين', { cls: 'go' })}</div></section>`;
  if (!p) return `<section class="stackd"><h2>من يرأس الحكومة؟</h2><p class="soft">يحتاج أكثر من 50 صوتًا في البرلمان، والنتيجة قد تختلف عن التوقع بـ4 أصوات.</p><div class="letters">${g.picks.map((x, i) => { const v = V.support(s, x); return `<section class="card"><div class="row">${mini(lookOf(x.name))}<div><h3>${esc(x.name)}</h3><p class="soft">${blocTag(x.bloc)} · ${trait(x)}${x.from ? ` · وزير ${POSTS[x.from].short} الآن` : ''}</p></div></div>${bar('الكفاءة', x.skill)}${bar('الولاء', x.loyal)}${bar('الأصوات المتوقعة', v)}<div>${btn('confirmpm', i, v > 54 ? 'عرضه على البرلمان' : 'عرضه رغم الخطر', { cls: v > 54 ? 'go' : '', off: !!why, why })}</div></section>`; }).join('')}</div></section>`;
  const mine = G.approval(s), hot = g.fame > mine + 4, no = V.cannotBlame(s), hon = V.cannotHonour(s);
  return `<section class="card"><div class="row">${mini(lookOf(p.name))}<div><h2>${esc(p.name)}</h2><p class="soft">رئيس الوزراء منذ ${date(p.since)} · ${blocTag(p.bloc)} · ${trait(p)}</p></div></div>
<div class="two"><div class="stackd">${bar('الكفاءة', p.skill)}${bar('الولاء لك', p.loyal)}${bar('شهرته بين الناس', g.fame, { good: -1 })}<p class="${hot ? 'down' : 'soft'}">${hot ? (p.loyal < 42 ? 'أشهر منك، ولا يحبك. قد يطلب كرسيك في أي شهر.' : 'الناس يذكرون اسمه قبل اسمك. أبقِ ولاءه عاليًا.') : `تأييدك أنت ${num(mine, 0, '%')}. ما دمت أشهر منه فأنت في أمان.`}</p></div>
<div class="stackd"><h3>صلاحياته</h3>${each(V.POWERS, (k, x) => btn('powers', k, `<b>${x.name}</b><span class="soft">${x.note}</span>`, { cls: 'act', attr: `aria-pressed="${g.powers === k}"` }))}</div></div>
<div class="row">${btn('contact', `staff:${p.id}`, 'مراسلة')}${btn('agent', `staff:${p.id}`, 'توكيل مهمة')}${btn('honour', '', 'تكريم · 1 نفوذ', { off: !!hon, why: hon })}${btn('blamepm', '', 'تحميله أخطاء الحكومة وإقالته', { off: !!no, why: no })}${btn('sackpm', '', 'إقالة هادئة')}</div></section>`;
}

/** What ministers are doing on their own, and the direction the ruler gives them. */
function agendaCard() {
  const a = s.agenda, busy = Object.keys(a.jobs).length;
  return `<section class="card"><div class="row sp"><h2>عمل الوزراء</h2>${btn('autowork', a.auto ? 0 : 1, a.auto ? 'يعملون وحدهم: نعم' : 'يعملون وحدهم: لا', { cls: 'seg', attr: `aria-pressed="${a.auto}"` })}</div><p>${busy ? `البرامج قيد التنفيذ الآن: <b>${busy}</b>` : a.auto ? 'يبدأ الوزراء برامجهم في الشهر القادم' : 'لا برامج الآن'}. الشهر الماضي: <b class="up">${a.month.done}</b> نجح، و<b class="${a.month.failed ? 'down' : ''}">${a.month.failed}</b> تعثر.</p>
<h3>الأولوية الوطنية</h3><div class="row">${each(J.FOCUS, (k, x) => btn('nation', k, `${x.name}<span class="soft"> · ${x.note}</span>`, { cls: 'seg', attr: `aria-pressed="${a.focus === k}"` }))}</div>
<h3>آخر البرامج</h3>${a.log.length ? `<ul>${a.log.slice(0, 7).map(l => `<li><b class="${l.won ? 'up' : 'down'}">${POSTS[l.post].short}</b> ${esc(l.text)}<span class="soft">${date(l.month)}</span></li>`).join('')}</ul>` : '<p class="soft">تظهر النتائج هنا بعد أول برنامج يكتمل.</p>'}</section>`;
}

function coalitionCard() {
  const total = G.backing(s).total;
  return `<section class="card"><h2>الائتلاف الحاكم</h2><p>${s.gov.coalition.length ? `شركاؤك: ${s.gov.coalition.map(b => BLOCS[b].name).join('، ')}. الشريك يصوّت معك أكثر، ويرحل إن شعر أنه زينة.` : 'تحكم بلا شركاء. الشريك يصوّت معك أكثر، لكنه يريد حصة من الوزارات.'} معك الآن ${total} مقعدًا.</p>
${each(BLOCS, (k, b) => { const on = V.inCoalition(s, k), why = V.cannotInvite(s, k); return `<div class="row sp seatline"><span>${blocTag(k)}<span class="soft"> · وزاراتهم الرئيسية: ${G.ministriesOf(s, k).length}${V.premierOf(s)?.bloc === k ? '، ومعهم رئاسة الوزراء' : ''}</span></span>${on ? btn('expel', k, 'إخراجهم من الائتلاف') : btn('invite', k, 'ضم إلى الائتلاف · 1 نفوذ', { off: !!why, why })}</div>${on ? (V.fairShare(s, k) ? '' : '<p class="down">حصتهم أقل مما وعدتهم. قد ينسحبون.</p>') : why ? `<p class="soft">${why}.</p>` : ''}`; })}</section>`;
}
const governmentPage = () => `${premierCard()}<div class="two">${agendaCard()}${coalitionCard()}</div>`;

/** A bloc, seen through the person who leads it. */
function leaderCard(k, b) {
  const l = V.leaderOf(s, k), d = G.demandOf(s, k);
  return `<section class="card"><div class="row">${mini(lookOf(l.name))}<div><h2>${l.name}</h2><p class="soft">${blocTag(k)} · ${s.seats[k]} مقعدًا</p></div></div><p>«${l.say}»</p><p class="soft">${V.TRAITS[l.trait]}. يريدون: ${b.wants}.</p>${bar('دعمهم لك', s.blocs[k], { prev: s.prev?.blocs?.[k] })}
<div class="stackd">${each(V.MEETINGS, (m, x) => { const why = V.cannotMeet(s, k, m), price = [x.treasury && `${x.treasury} مليار`, x.influence && `${x.influence} نفوذ`].filter(Boolean).join(' و'); return btn('meet', `${k}|${m}`, `<b>${x.name} · ${price}</b><span class="soft">${m === 'press' ? `${x.note} · نجاح ${V.pressOdds(s, k)}%` : x.note}</span>`, { cls: 'act', off: !!why, why }); })}</div>
${s.promises.some(x => x.bloc === k) || !d ? '' : `<p class="soft">مطلبهم: ${promiseText({ ...d, bloc: k })}</p>`}<div class="row">${action('woo', 'عشاء رئاسي', k)}${action('promise', 'وعد بالمطلب', k)}</div></section>`;
}

function parliamentPage() {
  const back = G.backing(s).total, p = s.plot?.known ? s.plot : null, next = V.seatsIf(s), no = V.cannotSnap(s);
  return `<div class="two"><section class="stackd"><h2>${back >= 60 ? 'أغلبية مريحة' : back >= 50 ? 'أغلبية هشة' : 'البرلمان ليس معك'}</h2>${chamber()}<p class="soft">الدائرة الممتلئة مقعد يؤيدك. أقل من 50 يعني سقوطك إن طُرح حجب الثقة.</p></section>
<section class="card"><h2>${p ? `مؤامرة يقودها ${esc(s.ministers[p.leader].name)}` : 'ولاء الحكومة'}</h2>${p
    ? `${bar('جمع الأصوات لحجب الثقة', p.progress, { good: -1 })}<p>عند 100 يُطرح حجب الثقة في البرلمان. تصرف قبلها أو اضمن 50 مقعدًا.</p><div class="row">${action('expose', 'كشف وإقالة')}${action('buyoff', 'شراء الولاء')}</div>`
    : `<p>الوزير الطموح قليل الولاء قد يجمع الأصوات ضدك سرًا. تقرير الاستخبارات يكشف ذلك.</p><div class="row">${action('spy', 'تقرير استخبارات')}</div>`}
<h3>وعودك</h3>${s.promises.length ? `<ul>${s.promises.map(x => `<li>${promiseText(x)}<span class="soft">الموعد: ${date(x.due)}</span></li>`).join('')}</ul>` : '<p class="soft">لا وعود قائمة. الوعد يرفع الدعم فورًا، وكسره يهدمه بعد 6 أشهر.</p>'}</section></div>
<div class="three">${each(BLOCS, leaderCard)}</div>
<section class="card"><h2>انتخابات برلمانية مبكرة</h2><p>لو صوّت الناس اليوم لتغيرت المقاعد هكذا:</p><div class="row">${each(BLOCS, (k, b) => `<span>${blocTag(k)} ${s.seats[k]} ← <b class="${next[k] > s.seats[k] ? 'up' : next[k] < s.seats[k] ? 'down' : ''}">${next[k]}</b></span>`)}</div><p class="soft">الشباب والثقة يرفعان الإصلاحيين، والأمن والعسكريون يرفعان المحافظين، والاقتصاد والتجار يرفعان حزب السوق.</p><div>${btn('snap', '', 'الدعوة إلى انتخابات · 2 نفوذ و20 مليار', { off: !!no, why: no })}</div></section>`;
}

function lawsPage() {
  const bill = s.lastBill;
  return `<section class="stackd"><h2>القوانين</h2><p class="soft">تصويت واحد كل شهرين، والنتيجة قد تختلف عن التوقع بـ5 أصوات. يمر القانون بأكثر من 50.</p>${bill ? `<p>آخر تصويت: <b class="${bill.pass ? 'up' : 'down'}">${LAWS.find(l => l.id === bill.id).name}، ${bill.got} صوتًا، ${bill.pass ? 'أُقر' : 'سقط'}</b></p>` : ''}
<div class="laws">${LAWS.map(l => { const on = s.laws.includes(l.id), v = G.votes(s, l.id), foe = l.ends && s.laws.includes(l.ends); return `<section class="card"><h3>${l.name}</h3><p class="soft">${l.note}${foe ? `. يلغي ${LAWS.find(x => x.id === l.ends).name}` : ''}</p>${on ? '<b class="up">قانون نافذ</b>' : `<div class="vote" role="img" aria-label="توقع ${v.total} صوتًا مؤيدًا">${each(v.by, (k, n) => `<i style="width:${n}%;background:${BLOCS[k].color}"></i>`)}</div><div class="row sp"><span>التوقع ${num(v.total)} صوتًا</span>${action('propose', 'طرح للتصويت', l.id)}</div>`}</section>`; }).join('')}</div></section>`;
}

const openReports = () => s.reports.filter(r => r.status === 'open' && s.month - r.month < 3);

/** What the team has written to the player, with a button that carries out each recommendation. */
function newReports() {
  const list = openReports().slice(0, 4);
  return list.length ? `<section class="stackd"><h2>تقارير فريقك</h2><div class="letters">${list.map(r => {
    const why = r.do && G.cannotFollow(s, r.id);
    return `<section class="card"><div class="row sp"><div><h3>${esc(r.subject)}</h3><p class="soft">${esc(r.name)}، ${esc(r.title)} · ${date(r.month)}</p></div>${r.urgent ? '<b class="down">عاجل</b>' : ''}</div><p>${esc(r.text)}</p><div class="row">${r.do ? btn('follow', r.id, P.doName(r.do), { off: !!why, why, cls: 'go' }) : ''}${btn('dossier', r.id, 'فتح ومناقشة')}${btn('ignore', r.id, r.do ? 'رفض' : 'اطلعت عليه')}</div>${why ? `<p class="soft">${why}.</p>` : ''}</section>`;
  }).join('')}</div></section>` : '';
}

// ---------- Crises, war, goals ----------

function crisisCard() {
  if (!s.crisis) return '';
  const c = D.crisisOf(s.crisis.id), v = Math.min(100, s.crisis.severity);
  return `<section class="alarm"><div class="row sp"><div><span class="tag">أزمة كبرى · الشهر ${s.month - s.crisis.since + 1}</span><h2>${c.name}</h2></div><b class="huge">${num(v, 0, '%')}</b></div><p>${c.text} إن وصلت الشدة إلى 100% وقعت الكارثة.</p>
<div class="meter" role="progressbar" aria-label="شدة الأزمة" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(v)}"><i style="width:${v.toFixed(0)}%"></i></div>
<div class="three">${c.answers.map((a, i) => { const why = D.cannotAnswer(s, i); return btn('crisis', i, `<b>${a.label}</b><span class="fx"><span class="up">الشدة −${num(D.cutOf(s, i))}</span>${a.cost ? `<span class="down">الخزينة −${a.cost}</span>` : ''}${a.influence ? `<span class="down">النفوذ −${a.influence}</span>` : ''}${effects({ fx: a.fx })}</span>`, { cls: 'choice', off: !!why, why }); }).join('')}</div>${s.crisis.answered ? '<p>اتخذت إجراء هذا الشهر. انتقل إلى الشهر التالي لترى الأثر.</p>' : ''}</section>`;
}

/** The front line: your colour advances from the right, theirs from the left. */
function warCard(brief) {
  const w = s.war;
  if (!w) return '';
  const n = W.nationOf(w.nation), { ours, theirs } = W.forces(s), at = (w.front + 100) / 2, no = W.cannotTruce(s), terms = W.truceTerms(s);
  return `<section class="alarm war"><div class="row sp"><div><span class="tag">حرب · الشهر ${s.month - w.since + 1}</span><h2>الحرب مع ${n.name}</h2></div><b class="huge">${signed(w.front)}</b></div>
<div class="front" role="img" aria-label="الجبهة عند ${Math.round(w.front)} من 100"><i style="width:${at.toFixed(1)}%;background:${s.country.color}"></i><i style="flex:1;background:${n.color}"></i></div><div class="row sp"><span>${esc(s.country.name)} · القوة ${num(ours)}</span><span>${n.name} · القوة ${num(theirs)}</span></div>
<p>${w.front > 40 ? 'النصر قريب. لا تتراجع الآن.' : w.front < -40 ? 'العدو يقترب من العاصمة. إن وصلت الجبهة إلى −100 سقط حكمك.' : ours > theirs ? 'قواتك أقوى. الوقت في صالحك.' : 'العدو أقوى. تحتاج سلاحًا أو حلفاء أو هدنة.'}</p>
<div class="three">${each(PLANS_OF_WAR, (k, p) => btn('warplan', k, `<b>${p.name}${w.plan === k ? ' (الخطة الحالية)' : ''}</b><span class="soft">${p.note} · ${p.cost} مليار شهريًا</span>`, { cls: 'choice', attr: `aria-pressed="${w.plan === k}"` }))}</div>
<div class="row">${btn('arm', '', 'جسر سلاح: جيش +6 · 35 مليار', { off: !!W.cannotArm(s), why: W.cannotArm(s) })}${btn('truce', '', `عرض هدنة · 2 نفوذ · ${terms >= 0 ? 'تكسب' : 'تدفع'} ${Math.abs(terms)}`, { off: !!no, why: no })}${brief ? btn('tab', 'army', 'فتح ملف الحرب') : ''}</div></section>`;
}

function goals() {
  const left = 12 - (s.month % 12), v = s.verdict;
  return `<section class="stackd"><div class="row sp"><h2>أهداف السنة ${Math.floor(s.month / 12) + 1}</h2><span class="soft">الحساب بعد ${I.span(left)} · كل هدف: 30 مليارًا و1 نفوذ</span></div><div class="three">${s.goals.map(g => { const p = D.goalProgress(s, g), ok = D.goalMet(s, g), d = D.goalOf(g.id); return `<div class="goal ${ok ? 'met' : ''}"><b>${d.name(g.target)}</b><span class="soft">الآن ${num(d.now(s), d.id === 'unemployment' ? 1 : 0)}${ok ? ' · متحقق' : ''}</span>${gauge('التقدم', p)}</div>`; }).join('')}</div>${v ? `<p class="soft">السنة ${v.year}: تحقق ${v.met} من 3، والتقدير ${{ A: 'ممتاز', B: 'جيد', C: 'ضعيف', D: 'مخيب' }[v.grade]}.</p>` : ''}</section>`;
}

const levelPicker = () => `<details><summary>مستوى الصعوبة: ${LEVELS[s.level].name}</summary><div class="stackd" style="margin-top:10px">${each(LEVELS, (k, l) => btn('level', k, `<b>${l.name}</b><span class="soft">${l.note}</span>`, { cls: 'pick', attr: `aria-pressed="${s.level === k}"` }))}</div></details>`;

const badges = () => `<section class="stackd"><h2>الأوسمة: ${s.badges.length} من ${BADGES.length}</h2><div class="badges">${BADGES.map(b => { const got = s.badges.includes(b.id); return `<div class="medal ${got ? 'got' : ''}"><svg viewBox="0 0 40 48" aria-hidden="true"><path d="M10 0h8l4 16h-8zM30 0h-8l-4 16h8z" fill="${got ? s.country.color : 'var(--line)'}"/><circle cx="20" cy="30" r="15" fill="${got ? '#e0a63a' : 'var(--line)'}"/><path d="M20 20l3 7h7l-5.500 4.5 2 7.500-6.500-4.500-6.500 4.500 2-7.500-5.500-4.500h7z" fill="${got ? '#fff' : 'var(--panel)'}"/></svg><div><b>${b.name}</b><span class="soft">${b.note}</span></div></div>`; }).join('')}</div></section>`;

/** What changed most this month. */
function digest() {
  if (!s.prev) return '';
  const all = [...Object.keys(METRICS).map(k => [METRICS[k].name, s.metrics[k] - s.prev.metrics[k], METRICS[k].good]), ...Object.keys(GROUPS).map(k => [`رضا ${GROUPS[k].of}`, s.groups[k] - s.prev.groups[k], 1])].filter(x => Number.isFinite(x[1]) && Math.abs(x[1]) >= 0.8);
  const top = all.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 5);
  return top.length ? `<section class="stackd"><h2>أبرز ما تغير هذا الشهر</h2><p class="fx big">${top.map(([n, d, g]) => `<span class="${d * g > 0 ? 'up' : 'down'}">${n} ${signed(d, 1)}</span>`).join('')}</p></section>` : '';
}

function rivalCard() {
  const v = D.rivalOf(s), away = s.rival.away > s.month;
  return `<section class="card"><div class="row sp"><div><h2>زعيم المعارضة: ${v.name}</h2><p class="soft">${v.style}${away ? ' · في السجن الآن' : ''}</p></div><b class="huge">${num(s.rival.support, 0, '%')}</b></div>${bar('تأييده في الشارع', s.rival.support, { good: -1 })}
<p>كل ما يزيد عن 30% يأخذ من أصواتك. لو كانت الانتخابات اليوم لحصلت على <b class="${D.voteFor(s) >= 50 ? 'up' : 'down'}">${num(D.voteFor(s), 0, '%')}</b>.</p><div class="lives">${each(FACE, (k, f) => { const why = D.cannotFace(s, k); return `<div class="stackd">${btn('face', k, `${f.name}<span class="soft"> · ${f.influence} نفوذ</span>`, { off: !!why, why })}<p class="soft">${f.note}</p></div>`; })}</div></section>`;
}

/** Tribute from a country you defeated: how much, and how close it is to refusing. */
function tributePanel(n, v) {
  const now = v.tribute ?? 0, why = W.cannotTribute(s, n.id);
  return `<div class="stackd"><h3>الجزية</h3><div class="row">${[0, 1, 2, 3].map(k => btn('tribute', `${n.id}|${k}`, k ? `${W.TRIBUTE[k]} · ${num(W.tributeOf(n.id, k, v.ruin), 1)}` : 'بلا جزية', { cls: 'seg', off: !!why, why, attr: `aria-pressed="${now === k}"` })).join('')}</div><p class="soft">${now && v.relation < 8 + now * 5 && v.power > s.metrics.army * 0.55 ? 'غضبها وصل إلى حد التمرد. خفف الجزية أو قوِّ جيشك.' : 'بالمليار شهريًا. كلما ثقلت، زاد الحقد وزاد تسلحها.'}</p></div>`;
}

function neighbours() {
  return `<section class="stackd"><h2>الدول المجاورة</h2><p class="soft">العلاقات تبرد وحدها مع الوقت. دولة معادية وقوية قد ترسل إنذارًا، ثم تأتي الحرب.</p><div class="letters">${NATIONS.map(n => { const v = s.nations[n.id], foe = s.war?.nation === n.id; return `<section class="card"><div class="row sp"><div><h3><span class="dot" style="--c:${n.color}"></span> ${n.name}</h3><p class="soft">${n.ruler} · ${n.note}</p></div>${foe ? '<b class="down">في حرب معك</b>' : v.tribute > 0 ? `<b class="up">تدفع الجزية: +${num(W.tributeOf(n.id, v.tribute, v.ruin), 1)} مليار</b>` : v.ally ? '<b class="up">حليف</b>' : v.pact ? '<b class="up">شريك تجاري</b>' : ''}</div>${bar('العلاقة', v.relation)}${bar('قوتها العسكرية', v.power, { good: -1 })}${foe ? '' : `<div class="row">${each(W.DEALS, (k, d) => { const why = W.cannotDeal(s, n.id, k); return v[k] ? '' : btn('deal', `${n.id}|${k}`, `${d.name}<span class="soft"> · ${d.treasury ? `${d.treasury} مليار` : `${d.influence} نفوذ`}</span>`, { off: !!why, why }); })}</div>${W.beaten(s, n.id) ? tributePanel(n, v) : ''}`}</section>`; }).join('')}</div></section>`;
}

// ---------- Reports ----------

const STATUS = { open: ['مفتوح', 'down'], approved: ['معتمد', 'up'], rejected: ['مرفوض', 'soft'] };
const FILTERS = { open: 'مفتوحة', urgent: 'عاجلة', approved: 'معتمدة', rejected: 'مرفوضة', all: 'الكل' };
const inFilter = (r, f) => f === 'all' || (f === 'urgent' ? r.urgent && r.status === 'open' : r.status === f);
const code = d => Object.entries(d)[0].join(':');

/** One report as a document: read, discuss with its author, edit, approve or reject. */
function dossierView(r) {
  const live = r.status === 'open' && !s.over, why = r.do && G.cannotFollow(s, r.id), here = !!S.personOf(s, r.who), busy = waitingFor === `report:${r.id}`, editing = live && dossier.edit !== null;
  const text = editing ? `<label for="docedit">نص التقرير<textarea id="docedit" rows="8" maxlength="${P.MAX_TEXT}">${esc(dossier.edit)}</textarea></label><div class="row">${btn('docsave', r.id, 'حفظ نسخة جديدة', { cls: 'go' })}${btn('doccancel', '', 'إلغاء التعديل')}</div>` : r.text.split('\n').filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('');
  const chips = ['أريد تفاصيل أكثر', 'اقترح خيارًا أرخص', 'أعطني خطة أقوى', 'حدّث الأرقام', 'اختصر التقرير'];
  return `<article class="doc" id="doc"><header><div class="row sp"><span class="soft">إلى: ${esc(s.country.leader)} · ${date(r.month)} · النسخة ${r.version}</span><b class="${STATUS[r.status][1]}">${STATUS[r.status][0]}${r.urgent && live ? ' · عاجل' : ''}</b></div><h2>${esc(r.subject)}</h2><p>كتبه: <b>${esc(r.name)}</b>، ${esc(r.title)}</p></header>
<dl class="figs">${r.figures.map(([n, v]) => `<div><dt>${esc(n)}</dt><dd>${num(v, 1)}</dd></div>`).join('')}</dl>
<div class="body">${text}</div>
${r.do ? `<section class="stackd"><h3>التوصية</h3><p><b>${P.doName(r.do)}</b>${P.costOf(r.do) ? ` · ${P.costOf(r.do)} مليار` : ''}</p>${live && !r.do.tab ? `${picker('docdo', 'تغيير التوصية', code(r.do), P.optionsFor(s, r).filter(d => !d.tab).map(d => [code(d), P.doName(d), P.costOf(d) ? `${P.costOf(d)} مليار` : '']))}` : ''}</section>` : ''}
<div class="row">${live ? `${r.do ? btn('follow', r.id, 'اعتماد وتنفيذ', { off: !!why, why, cls: 'go' }) : ''}${editing ? '' : btn('docedit', r.id, 'تعديل النص بنفسي')}${btn('ignore', r.id, r.do ? 'رفض التقرير' : 'اطلعت عليه')}` : s.over ? '' : btn('reopen', r.id, 'إعادة فتح التقرير')}${btn('copydoc', r.id, 'نسخ التقرير')}</div>${live && why ? `<p class="soft">لا يمكن التنفيذ الآن: ${why}.</p>` : ''}
<section class="stackd"><h3>مناقشة مع ${esc(r.name)}</h3>${r.talk.length || busy ? `<div class="thread" id="thread" tabindex="0" aria-label="مناقشة التقرير">${r.talk.map(m => `<div class="say ${m.me ? 'me' : ''}"><p>${esc(m.text)}</p></div>`).join('')}${busy ? '<div class="say"><p class="soft">يكتب الآن…</p></div>' : ''}</div>` : '<p class="soft">اسأل عن أي رقم، أو اطلب تعديلًا فيعيد الكاتب صياغة التقرير.</p>'}
${fault && !busy ? `<p class="down">${esc(fault)}</p>` : ''}${!here ? '<p class="soft">كاتب التقرير لم يعد في منصبه.</p>' : !live ? '<p class="soft">أعد فتح التقرير لمتابعة النقاش.</p>' : `<label for="docbox">رسالتك<textarea id="docbox" rows="2" maxlength="500" placeholder="مثال: لماذا هذه التوصية؟ وعدّل التقرير ليشمل الجبهة الشرقية">${esc(dossier.box)}</textarea></label><div class="row">${btn('docsend', r.id, busy ? 'بانتظار الرد' : 'إرسال', { cls: 'go', off: !!waitingFor, why: 'بانتظار رد سابق' })}${chips.map(q => btn('docask', q, q, { off: !!waitingFor, why: 'بانتظار رد سابق' })).join('')}</div>`}</section>
${r.log.length ? `<details><summary>النسخ السابقة (${r.log.length})</summary><ol>${r.log.map(v => `<li><b>النسخة ${v.version}</b> <span class="soft">${v.by === 'you' ? 'قبل تعديلك' : 'قبل تعديل الكاتب'} · ${date(v.month)}</span><p>${esc(v.text)}</p>${live ? `<span>${btn('restore', `${r.id}|${v.version}`, 'استعادة هذه النسخة')}</span>` : ''}</li>`).join('')}</ol></details>` : ''}</article>`;
}

function reportsPage() {
  const list = s.reports.filter(r => inFilter(r, dossier.filter)), open = P.reportOf(s, dossier.id) ?? list[0] ?? null;
  if (open && open.id !== dossier.id) dossier.id = open.id;
  const team = [...s.staff.map(p => `staff:${p.id}`), ...Object.keys(POSTS)]; if (!S.personOf(s, dossier.author)) dossier.author = 'economy';
  const why = G.cannotRequest(s, dossier.author);
  return `<section class="card"><h2>طلب تقرير جديد</h2>${picker('docauthor', 'من يكتبه؟', dossier.author, team.map(id => [id, esc(nameOf(id)), id in POSTS ? POSTS[id].name : esc(staffOf(id).title)]))}<div>${btn('request', '', 'اطلب التقرير', { cls: 'go', off: !!why, why })}</div>${why ? `<p class="soft">${why}.</p>` : ''}</section>
<div class="row">${each(FILTERS, (k, n) => btn('docfilter', k, `${n} (${s.reports.filter(r => inFilter(r, k)).length})`, { cls: 'seg', attr: `aria-pressed="${dossier.filter === k}"` }))}</div>
<div class="desk"><section class="stackd files">${list.length ? list.map(r => btn('dossier', r.id, `<b>${esc(r.subject)}</b><span class="soft">${esc(r.name)} · ${date(r.month)}</span><span class="${STATUS[r.status][1]}">${STATUS[r.status][0]}${r.urgent && r.status === 'open' ? ' · عاجل' : ''}${r.version > 1 ? ` · النسخة ${r.version}` : ''}</span>`, { cls: 'pick', attr: `aria-pressed="${r.id === dossier.id}"` })).join('') : '<p class="soft">لا تقارير هنا. اطلب تقريرًا من الأعلى، أو انتقل إلى الشهر التالي.</p>'}</section>${open ? dossierView(open) : ''}</div>`;
}

/** Sends a message about a report to its author; the answer may bring a new version. */
async function askAuthor(id, message) {
  const words = message.trim().slice(0, 500), r = P.reportOf(s, id);
  if (!words || waitingFor || !r || r.status !== 'open') return;
  const before = s, now = era, key = `report:${r.id}`;
  s = P.discuss(s, r.id, true, words); dossier.box = ''; waitingFor = key; fault = '';
  render(); save();
  let out = null, failed = '';
  try {
    if (simple || !claude) out = T.offlineAuthor(before, r.id, words);
    else { out = T.readAuthor(await claude.json(T.authorPrompt(before, r.id, words), { cache: false })); if (!out) failed = 'لم يصل الرد كاملًا. أعد الإرسال.'; }
  } catch (e) {
    if (OFF.includes(e?.code)) { simple = true; out = T.offlineAuthor(before, r.id, words); } else failed = FAULTS[e?.code] ?? 'تعذر وصول الرد. أعد الإرسال.';
  }
  if (now !== era) return;
  waitingFor = null;
  const cur = P.reportOf(s, r.id);
  if (out && cur) { const v = cur.version; s = T.applyAuthor(s, r.id, out); if (P.reportOf(s, r.id).version > v) toast(`وصلت النسخة ${P.reportOf(s, r.id).version} من التقرير`); }
  else if (failed && cur) { s = { ...s, reports: s.reports.map(x => (x.id === r.id ? { ...x, talk: x.talk.slice(0, -1) } : x)) }; dossier.box ||= words; fault = failed; }
  render(); save();
}

const plainReport = r => `${r.subject}\n${r.name}، ${r.title} · ${date(r.month)} · النسخة ${r.version}\n\n${r.text}\n\n${r.figures.map(([n, v]) => `${n}: ${v}`).join('\n')}${r.do ? `\n\nالتوصية: ${P.doName(r.do)}` : ''}`;

// ---------- The palace: private life, cabinet, summit, paper ----------

/** Asks Claude, or uses the ready voice. Resolves to the checked answer; throws a message for the player. */
async function consult(prompt, read, offline, asText = false) {
  if (simple || !claude) return offline();
  try {
    const raw = asText ? (await claude(prompt, { cache: false })).text : await claude.json(prompt, { cache: false }), out = read(raw);
    if (out) return out;
  } catch (e) {
    if (OFF.includes(e?.code)) { simple = true; return offline(); }
    throw new Error(FAULTS[e?.code] ?? 'تعذر وصول الرد. أعد المحاولة.');
  }
  throw new Error('لم يصل الرد كاملًا. أعد المحاولة.');
}
/** Runs one conversation step: shows waiting, applies the answer to the current game, reports failure. */
async function step(key, ask, apply, undo) {
  if (waitingFor) return;
  const now = era; waitingFor = key; fault = ''; render();
  let out = null, failed = '';
  try { out = await ask(); } catch (e) { failed = e.message; }
  if (now !== era) return;
  waitingFor = null;
  try { if (out) apply(out); } catch (e) { failed = e.message; }
  if (failed) { fault = failed; undo?.(); }
  render(); save();
}

const WOMEN = new Set('هالة ريم منى لمى نادية عبير سارة جميلة دلال رنا سوسن هند أمل غادة ليلى شيماء بسمة رغد نوف تهاني ميساء جواهر ندى لطيفة مريم شهد سمر أروى وفاء دانة'.split(' '));
const CLOTHS = ['#3a4a6b', '#7a2f56', '#26476b', '#5a7d5a', '#8a5a3c', '#4a3a6b', '#23262e'], SKINS = ['#e0ac86', '#c98f6b', '#b67c57', '#d9a27c', '#8d5a3c'];
const hash = x => [...String(x)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
const lookOf = name => { const h = hash(name), w = WOMEN.has(name.split(' ')[0]); return [CLOTHS[h % 7], SKINS[(h >>> 4) % 5], w ? (h % 3 ? 'veil' : 'long') : h % 4 ? 'short' : 'curly', '#2b211d']; };
const ROOMS = { life: 'حياتك', council: 'مجلس الوزراء', summit: 'القمة', paper: 'الجريدة' };
function sceneCard() {
  const x = L.sceneOf(s); if (!x) return '';
  return `<section class="scene"><span class="tag">${x.at ? 'الماضي' : 'خلف الأبواب'}</span><h2>${x.title}</h2><p class="says">${x.text}</p><div class="three">${x.choices.map((c, i) => { const why = L.cannotLive(s, i); return btn('live', i, `<b>${c.label}</b><span class="fx">${effects(c)}</span>`, { cls: 'choice', off: !!why, why }); }).join('')}</div></section>`;
}
const secretPicker = (now, a) => `<div class="lives">${each(SECRETS, (k, x) => btn(a, a === 'pick' ? `secret|${k}` : k, `<b>${x.name}</b><span class="soft">${x.truth}</span><span class="up">${x.giftNote}</span>`, { cls: 'pick', attr: `aria-pressed="${now === k}"` }))}</div>`;

function lifeRoom() {
  const v = s.life, x = v.secret;
  return `<div class="two"><section class="card"><h2>${esc(s.country.leader)}</h2>${bar('الصحة', v.health)}${bar('الإرهاق', v.stress, { good: -1 })}${v.alone ? '<p class="soft">تعيش وحدك الآن.</p>' : bar(`علاقتك مع ${L.spouseName(s)}`, v.spouse)}${bar('علاقتك مع كريم وجنى', v.kids)}<p class="soft">الإرهاق فوق 52 يأكل من صحتك كل شهر. وإن وصلت الصحة إلى الصفر انتهى كل شيء.</p><div class="row">${[['man', 'رجل'], ['woman', 'امرأة']].map(([k, n]) => btn('look', k, `المظهر: ${n}`, { cls: 'seg', attr: `aria-pressed="${v.look === k}"` })).join('')}</div></section>
<section class="card"><h2>${x ? SECRETS[x.id].name : 'اختر ماضيك'}</h2>${x ? `<p>${SECRETS[x.id].truth}</p>${x.state === 'hidden' ? `${bar('اقتراب الانكشاف', x.risk, { good: -1 })}<p class="soft">خصومك يبحثون. كبير الحرس يستطيع إبعاد الخطر، لا إنهاءه.</p>` : `<p><b class="${x.state === 'confessed' ? 'up' : 'down'}">${x.state === 'confessed' ? 'اعترفت به أمام الناس.' : 'انكشف على الصفحة الأولى.'}</b></p>`}` : `<p>لكل حاكم سر. ما تختاره يعطيك شيئًا الآن، ويطاردك لاحقًا.</p>${secretPicker(null, 'secret')}`}</section></div>
<section class="card"><div class="row sp"><h2>وقتك الخاص هذا الشهر</h2><b>بقي ${v.steps} من ${L.STEPS}</b></div><div class="lives">${CARE.map(a => { const why = L.cannotCare(s, a.id); return btn('care', a.id, `<b>${a.label}</b><span class="fx">${effects({ fx: a.fx })}</span>`, { cls: 'act', off: !!why, why }); }).join('')}</div></section>
<section class="stackd"><h2>دفتر أيامك</h2>${v.log.length ? `<ul>${v.log.slice(0, 8).map(l => `<li>${esc(l.text)}<span class="soft">${date(l.month)}</span></li>`).join('')}</ul>` : '<p class="soft">لم تكتب شيئًا بعد.</p>'}</section>`;
}

const STANCE = { for: ['مؤيد', 'up'], against: ['معترض', 'down'], mixed: ['متردد', 'soft'] };
const mini = look => `<svg class="face" viewBox="0 0 58 58" aria-hidden="true"><path d="M7 58q2-19 22-19t22 19z" fill="${look[0]}"/>${look[2] === 'veil' ? `<path d="M13 46V25a16 17 0 0 1 32 0v21z" fill="${look[0]}"/>` : look[2] === 'long' ? `<path d="M15 44V24a14 15 0 0 1 28 0v20z" fill="${look[3] ?? '#2b211d'}"/>` : ''}<ellipse cx="29" cy="27" rx="10.5" ry="13" fill="${look[1]}"/>${look[2] === 'veil' ? '' : `<path d="M17 25q0-15 12-15t12 15q-5-7-12-7t-12 7z" fill="${look[3] ?? '#2b211d'}"/>`}<g fill="#2b211d"><circle cx="25" cy="26" r="1.5"/><circle cx="33" cy="26" r="1.5"/></g></svg>`;

function councilRoom() {
  const m = s.council, busy = waitingFor === 'council', no = F.cannotMeet(s);
  if (!m) return `<section class="card"><h2>ما القضية المطروحة اليوم؟</h2><div class="row">${F.TOPICS.map(x => btn('topic', x.title, x.title, { off: !!no || !!waitingFor, why: no })).join('')}</div><label for="topic">أو اطرح قضيتك<textarea id="topic" rows="2" maxlength="160" placeholder="مثال: هل نبني عاصمة جديدة في الصحراء؟">${esc(topic)}</textarea></label><div>${btn('convene', '', busy ? 'الوزراء يدخلون القاعة…' : 'عقد الجلسة', { cls: 'go', off: !!no || !!waitingFor, why: no ?? 'بانتظار رد' })}</div>${no ? `<p class="soft">${no}.</p>` : ''}</section>`;
  return `<section class="stackd"><h2>${esc(m.topic)}</h2><div class="table">${m.lines.map(l => (l.post ? `<div class="msg">${mini(lookOf(s.ministers[l.post].name))}<div><b>${esc(s.ministers[l.post].name)}</b> <span class="soft">${POSTS[l.post].short}</span> <b class="${STANCE[l.stance][1]}">${STANCE[l.stance][0]}</b><blockquote>${esc(l.text)}</blockquote></div></div>` : `<div class="say me"><p>${esc(l.text)}</p></div>`)).join('')}${busy ? '<p class="soft">يتجادلون…</p>' : ''}</div></section>
${m.decided ? `<section class="card"><h2>القرار: ${esc(m.decided)}</h2><p>انتهت الجلسة. بعضهم خرج راضيًا، وبعضهم لم يصافح أحدًا.</p><div>${btn('endcouncil', '', 'مغادرة القاعة', { cls: 'go' })}</div></section>` : `<section class="card"><h2>القرار لك</h2><div class="three">${m.options.map((o, i) => { const why = F.cannotDecide(s, i); return btn('decide', i, `<b>${esc(o.label)}</b><span class="fx">${o.cost ? `<span class="down">الخزينة −${o.cost}</span>` : ''}${effects({ fx: o.fx })}</span><span class="soft">${o.yes.length ? `يرضي: ${o.yes.map(p => POSTS[p].short).join('، ')}` : ''}${o.no.length ? ` · يغضب: ${o.no.map(p => POSTS[p].short).join('، ')}` : ''}</span>`, { cls: 'pick', off: !!why, why }); }).join('')}</div>
<label for="words">تكلم في المجلس قبل أن تحسم<textarea id="words" rows="2" maxlength="400" placeholder="مثال: وزير الاقتصاد، من أين سنأتي بالمال؟">${esc(words)}</textarea></label><div class="row">${btn('speakup', '', busy ? 'بانتظار الردود' : 'قلها', { off: !!waitingFor, why: 'بانتظار الردود' })}${btn('endcouncil', '', 'رفع الجلسة بلا قرار')}</div></section>`}`;
}

function summitRoom() {
  const m = s.summit, busy = waitingFor === 'summit';
  if (!m) return `<section class="stackd"><h2>مع من تجتمع؟</h2><div class="four">${NATIONS.map(n => { const no = F.cannotSummit(s, n.id); return btn('summit', n.id, `<b><span class="dot" style="--c:${n.color}"></span> ${n.ruler}</b><span>${n.name}</span><span class="soft">العلاقة ${num(s.nations[n.id].relation)}${s.war?.nation === n.id ? ' · في حرب معك' : ''}</span><span class="soft">${no ?? '1 نفوذ'}</span>`, { cls: 'pick', off: !!no, why: no }); }).join('')}</div></section>`;
  const n = W.nationOf(m.nation), done = m.patience <= 0;
  return `<section class="card chat"><div class="row sp"><div class="row">${mini([n.color, '#d9a27c', n.id === 'valmar' ? 'long' : 'short', '#8a8178'])}<div><h2>${n.ruler}</h2><p class="soft">${n.name} · ${n.note}</p></div></div><b class="${done ? 'down' : 'soft'}">${done ? 'اللقاء انتهى فعليًا' : `الصبر المتبقي: ${m.patience}`}</b></div>${bar('أجواء اللقاء', Math.max(0, Math.min(100, F.goodwill(s))))}
<div class="thread" id="thread" tabindex="0" aria-label="حوار القمة">${m.lines.map(l => `<div class="say ${l.me ? 'me' : ''}"><p>${esc(l.text)}</p>${(l.notes ?? []).map(x => `<b class="note">${esc(x)}</b>`).join('')}</div>`).join('')}${busy ? '<div class="say"><p class="soft">يفكر…</p></div>' : ''}</div>
${done ? '' : `<label for="words">كلامك<textarea id="words" rows="2" maxlength="400" placeholder="مثال: شعبانا يشربان من النهر نفسه. لنوقع اتفاقًا يفيد الاثنين">${esc(words)}</textarea></label><div class="row">${btn('summitsay', '', busy ? 'بانتظار الرد' : 'قلها', { cls: 'go', off: !!waitingFor, why: 'بانتظار رده' })}${each(F.TERMS, (k, x) => (k === 'peace') === (s.war?.nation === m.nation) ? btn('offer', k, `اعرض: ${x.name}`, { off: !!waitingFor, why: 'بانتظار رده' }) : '')}</div>`}<div>${btn('endsummit', '', 'إنهاء القمة')}</div></section>`;
}

const ART = {
  tank: '<path d="M30 96h120l14 18H20z" fill="#4a5038"/><rect x="60" y="70" width="60" height="28" rx="6" fill="#5b6242"/><path d="M118 78h64v8h-64z" fill="#4a5038"/><path d="M182 82q14-14 26 0t26 0" stroke="#c93a21" stroke-width="5" fill="none"/>',
  storm: '<path d="M60 60a26 26 0 0 1 48-12 22 22 0 0 1 38 12 18 18 0 0 1 0 36H64a18 18 0 0 1-4-36z" fill="#39424a"/><path d="M104 92l-16 24h14l-10 22 28-32h-14l10-14z" fill="#e0a63a"/>',
  chairs: '<path d="M40 50h12v70H40zM40 86h40v10H40zM70 96h8v24h-8zM200 50h-12v70h12zM200 86h-40v10h40zM170 96h-8v24h8z" fill="#7a4a30"/><path d="M96 60l14 14-14 14M144 60l-14 14 14 14" stroke="#c93a21" stroke-width="7" fill="none"/>',
  boat: '<path d="M50 78h140l-26 34H80z" fill="#7a2230" transform="rotate(14 120 96)"/><path d="M124 30v52l40-8z" fill="#efeade"/><path d="M20 118q18-12 36 0t36 0 36 0 36 0 36 0 30 0v24H20z" fill="#3f8ba6"/>',
  cart: '<path d="M60 60h120l-14 46H78z" fill="none" stroke="#39424a" stroke-width="6"/><circle cx="90" cy="122" r="9" fill="#39424a"/><circle cx="154" cy="122" r="9" fill="#39424a"/><circle cx="120" cy="82" r="13" fill="#c93a21"/>',
  sack: '<path d="M96 50q-50 34-34 78h116q16-44-34-78z" fill="#a98a5e"/><path d="M96 50l-10-20h68l-10 20z" fill="#8a6242"/><circle cx="120" cy="92" r="19" fill="#e0a63a"/><path d="M112 92h16M120 84v16" stroke="#7a4a30" stroke-width="5"/>',
  sun: '<circle cx="120" cy="80" r="32" fill="#e0a63a"/><g stroke="#e0a63a" stroke-width="7"><path d="M120 28V14M120 132v14M68 80H54M172 80h14M84 44L74 34M156 44l10-10M84 116l-10 10M156 116l10 10"/></g>',
  cup: '<path d="M76 66h76v36a24 24 0 0 1-24 24h-28a24 24 0 0 1-24-24z" fill="#efeade" stroke="#39424a" stroke-width="4"/><path d="M152 74h12a13 13 0 0 1 0 28h-12" fill="none" stroke="#39424a" stroke-width="5"/><path d="M98 54q-8-12 0-22M120 54q-8-12 0-22" stroke="#8a8178" stroke-width="4" fill="none"/>',
  mask: '<path d="M60 44q60-22 120 0-4 70-60 92-56-22-60-92z" fill="#efeade" stroke="#39424a" stroke-width="4"/><path d="M82 72q14-12 26 0-12 10-26 0zM132 72q14-12 26 0-12 10-26 0z" fill="#22292f"/><path d="M96 106q24 14 48 0" stroke="#c93a21" stroke-width="5" fill="none"/><path d="M120 44v92" stroke="#c93a21" stroke-width="3" stroke-dasharray="7 5"/>',
};
const cartoon = id => `<svg viewBox="0 0 240 150" aria-hidden="true"><rect width="240" height="150" fill="#dcd6c6"/>${ART[id] ?? ART.cup}</svg>`;

function paperRoom() {
  if (!s.papers.length) return '<p class="card">يصدر العدد الأول مع الشهر القادم.</p>';
  const p = s.papers[Math.min(issueNo, s.papers.length - 1)], m = N.TONES[p.tone], busy = waitingFor === 'paper';
  return `<article class="paper"><header><span>${date(p.month)}</span><h2>${m.name}</h2><span>العدد ${p.no}</span></header><p class="motto">${m.motto} · ${m.note}</p><h3 class="headline">${esc(p.headline)}</h3><div class="sheet"><div>${cartoon(p.art)}<p>${esc(p.lead)}</p>${p.long ? p.long.split('\n').filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('') : ''}</div><div>${p.items.length ? `<h4>أخبار الشهر</h4>${p.items.map(x => `<p>${esc(x)}.</p>`).join('')}` : ''}${p.moves.length ? `<h4>بالأرقام</h4>${p.moves.map(x => `<p>${esc(x)}</p>`).join('')}` : ''}<h4>من الشارع</h4><p>«${esc(p.voice.text)}»<br>${esc(p.voice.name)}</p><p class="aside">${esc(p.aside)}</p></div></div></article>
<div class="row">${p.long || simple || !claude ? '' : btn('editorial', p.no, busy ? 'رئيسة التحرير تكتب…' : 'اقرأ الافتتاحية كاملة', { cls: 'go', off: !!waitingFor, why: 'بانتظار رد سابق' })}${s.papers.map((x, i) => btn('issue', i, `العدد ${x.no}`, { cls: 'seg', attr: `aria-pressed="${x === p}"` })).join('')}</div>`;
}

function courtPage() {
  const rooms = { life: lifeRoom, council: councilRoom, summit: summitRoom, paper: paperRoom };
  return `<div class="row">${each(ROOMS, (k, n) => btn('room', k, n, { cls: 'seg', attr: `aria-pressed="${room === k}"` }))}</div>
<div class="col" id="room">${fault ? `<p class="down">${esc(fault)}</p>` : ''}${rooms[room]()}</div>`;
}

// ---------- The epilogue ----------

const SCENERY = { palace: ['#12333e', 'sun'], desk: ['#2b2530', 'chairs'], war: ['#4a1620', 'tank'], storm: ['#22292f', 'storm'], sun: ['#7a5a1c', 'sun'], rain: ['#1f2f3f', 'boat'], home: ['#4a2e22', 'cup'], mask: ['#2a1f33', 'mask'], end: ['#0b1c22', 'sack'] };
function reelView() {
  const slides = N.epilogue(s), x = slides[reel], [bg, art] = SCENERY[x.art] ?? SCENERY.end;
  return `<section class="reel" style="background:${bg}" aria-live="polite"><div class="film">${x.art === 'palace' ? cityOf() : `<svg viewBox="0 0 240 150" aria-hidden="true">${ART[art]}</svg>`}</div><div class="caption"><h2>${esc(x.title)}</h2>${x.lines.map((l, i) => `<p style="animation-delay:${0.5 + i * 0.9}s">${esc(l)}</p>`).join('')}<div class="row">${reel > 0 ? btn('reel', reel - 1, 'السابق') : ''}${reel < slides.length - 1 ? btn('reel', reel + 1, 'التالي', { cls: 'go' }) : btn('reel', '', 'إنهاء', { cls: 'go' })}<span>${reel + 1} من ${slides.length}</span>${reel < slides.length - 1 ? btn('reel', '', 'تخطي') : ''}</div></div></section>`;
}

function office() {
  const e = G.eventOf(s), m = e && s.ministers[s.event.post];
  const fill = t => esc(t).replace('{جارة}', W.nationOf(s.event.nation)?.name ?? 'دولة مجاورة').replace('{وزير}', esc(m.name)).replace('{وزارة}', POSTS[s.event.post].name).replace('{كتلة}', BLOCS[s.event.bloc]?.name ?? 'الشركاء').replace('{إقليم}', Rg.regionOf(s.event.region)?.name ?? 'بعيد');
  const file = e
    ? `<section class="file" id="file"><span class="tag">ملف عاجل: ${e.cat}</span><h2>${fill(e.title)}</h2><p>${fill(e.text)}</p>${e.choices.map((c, i) => btn('choose', i, `<b>${c.label}</b><span class="fx">${effects(c)}</span>`, { cls: 'choice' })).join('')}${V.premierOf(s) ? btn('delegate', '', `<b>إحالة الملف إلى رئيس الوزراء</b><span class="soft">${G.cannotDelegate(s) ?? `${esc(V.premierOf(s).name)} يقرر عنك، وتزيد شهرته`}</span>`, { cls: 'choice', off: !!G.cannotDelegate(s), why: G.cannotDelegate(s) }) : ''}</section>`
    : `<section class="file calm" id="file"><h2>لا ملفات عاجلة على مكتبك</h2><p>راجع الميزانية والوزراء، ثم انتقل إلى الشهر التالي.</p></section>`;
  return `${briefCard()}${guideCard()}${sceneCard()}${crisisCard()}${warCard(true)}${s.life.secret ? '' : `<section class="card"><p><b>لكل حاكم سر.</b> لم تختر ماضيك بعد.</p><div>${btn('room', 'life', 'اختر ماضيك')}</div></section>`}${goals()}<div class="two"><div class="col">${file}${newReports()}
<div class="row">${action('speech', 'خطاب إلى الشعب')}${s.feud ? action('reconcile', 'مصالحة الوزيرين المتخاصمين') : ''}${s.mode === 'open' ? action('retire', 'التقاعد وتقييم الإرث') : ''}</div>
${digest()}<section class="stackd"><h2>تأييد الشعب</h2>${history()}</section>${levelPicker()}</div>
<div class="col"><section class="stackd"><h2>حال الدولة</h2>${each(METRICS, (k, d) => bar(d.name, s.metrics[k], { ...d, prev: s.prev?.metrics[k] }))}</section>
<section class="stackd"><h2>البحوث</h2>${s.research ? gauge(TECHS.find(t => t.id === s.research).name, G.progressOf(s, s.research), `المتبقي ${I.span(G.researchEta(s))}`) : '<p class="soft">لا بحث جارٍ الآن.</p>'}<div>${btn('tab', 'research', 'فتح الأبحاث')}</div></section>
<section class="stackd"><h2>الأخبار</h2><ul>${s.news.slice(0, 6).map(n => `<li>${esc(n.text)}<span class="soft">${date(n.month)}</span></li>`).join('')}</ul></section></div></div>`;
}

const inSector = k => Object.keys(POSTS).filter(p => POSTS[p].sector === k);

/** What this minister is working on, and the programmes the ruler may hand over instead. */
function programme(k) {
  const j = J.jobOf(s, k), b = s.agenda.book[k];
  return `<h3>برنامجه الآن</h3>${j ? `${gauge(j.title, ((s.month - j.start) / (j.end - j.start)) * 100, `${j.by === 'you' ? 'بتكليف منك' : 'اختاره بنفسه'} · ينتهي بعد ${I.span(Math.max(1, j.end - s.month))} · فرصة النجاح ${Math.round(J.chance(s, k, G.power(s, k), j.by) * 100)}%`)}<p class="fx">${effects({ fx: j.fx })}</p><div>${btn('stopjob', k, 'إيقاف البرنامج')}</div>` : `<p class="soft">${s.budget[k] ? 'يبدأ برنامجًا جديدًا في الشهر القادم.' : 'لا ميزانية، فلا عمل.'}</p>`}${b ? `<p class="soft">سجله: ${b.done} نجح، ${b.failed} تعثر.</p>` : ''}
<details><summary>كلّفه ببرنامج تختاره</summary><div class="stackd" style="margin-top:10px">${J.programmesOf(s, k).filter(o => o.id !== j?.id).map(o => btn('givejob', `${k}|${o.id}`, `<b>${o.title}</b><span class="fx">${effects({ fx: o.fx })}</span>`, { cls: 'act', off: !s.budget[k], why: 'لا ميزانية لهذه الوزارة' })).join('')}</div></details>`;
}

/** The open ministry: its minister, what can be asked of them, and who could replace them. */
function ministerFile(honesty) {
  const k = post, p = POSTS[k], m = s.ministers[k];
  return `<section class="card" id="minister"><h2>${p.name}</h2><p>${p.does}.</p><p class="soft">${p.line ? 'وزارة خدمية: وزيرها لا يدخل في المؤامرات ولا في حسابات البرلمان.' : 'وزارة رئيسية: وزيرها قد يتآمر أو يتحالف ضدك إن ضعف ولاؤه.'}</p><div class="row">${mini(lookOf(m.name))}<div><h3>${esc(m.name)}</h3><p class="soft">${blocTag(m.bloc)} · ${trait(m)} · ${honesty(m)}</p></div></div>${bar('الكفاءة', m.skill)}${bar('الولاء', m.loyal)}<p class="soft">راتبه ${millions(S.salaryOf(m))} في الشهر، وميزانية وزارته ${num(s.budget[k] * p.cost, 1)} مليار.</p>
<div class="row">${action('reward', 'تكريم', k)}${action('investigate', 'تحقيق', k)}${TOOLS[k] ? action(...TOOLS[k]) : ''}${btn('contact', k, 'مراسلة')}${btn('agent', k, S.taskOf(s, k) ? 'في مهمة' : 'توكيل مهمة')}</div>
${programme(k)}
<h3>مرشحون لمكانه</h3>${s.pool[k].map((c, i) => `<div class="stackd"><b>${esc(c.name)}</b><p class="soft">كفاءة ${c.skill} · ولاء ${c.loyal} · ${trait(c)} · ${blocTag(c.bloc)}</p><div>${action('appoint', 'تعيين', `${k}:${i}`)}</div></div>`).join('')}</section>`;
}

function ministries() {
  const vat = R.levyIncome(s, 'vat'), f = G.forecast(s), line = (n, v) => `<dt>${n}</dt><dd>${signed(v, 1)}</dd>`;
  const stepper = (a, k, v, unit, name, lo, hi) => `<div class="step">${btn(a, `${k}|${v - 1}`, '−', { off: v <= lo, attr: `aria-label="خفض ${name}" data-f="${a}${k}-"` })}<b>${num(v, 0, unit)}</b>${btn(a, `${k}|${v + 1}`, '+', { off: v >= hi, attr: `aria-label="رفع ${name}" data-f="${a}${k}+"` })}</div>`;
  const ally = G.alliance(s);
  const honesty = m => (m.known ? `النزاهة ${m.honest}` : 'النزاهة غير معروفة');
  return `${s.feud ? `<p class="card"><b class="down">خلاف سياسي:</b> ${esc(s.ministers[s.feud[0]].name)} و${esc(s.ministers[s.feud[1]].name)} يعطلان بعضهما، وعمل الوزارتين أضعف بالربع. <span class="row">${action('reconcile', 'مصالحة')}${s.feud.map(k => action('side', `الانحياز إلى ${esc(s.ministers[k].name)}`, k)).join('')}</span></p>` : ''}
${ally ? `<p class="card"><b class="down">تحالف ضدك:</b> ${ally.map(k => esc(s.ministers[k].name)).join(' و')} ولاؤهم منخفض، وهذا يرفع خطر الانقلاب.</p>` : ''}
${V.premierOf(s) ? `<p class="card"><b>رئيس الوزراء: ${esc(V.premierOf(s).name)}</b> يتابع الوزراء. ${btn('tab', 'politics', 'فتح ملفه')}</p>` : `<p class="card">منصب رئيس الوزراء شاغر. ${btn('tab', 'politics', 'اختيار رئيس للوزراء')}</p>`}<div class="two cabinet"><section class="card"><div class="row sp"><h2>مجلس الوزراء</h2><span class="soft">${Object.keys(POSTS).length} وزارة</span></div><div class="row">${each(SECTORS, (k, n) => { const low = inSector(k).filter(p => s.ministers[p].loyal < 35).length; return btn('sector', k, `${n}${low ? ` <span class="n" title="ولاء منخفض">${low}</span>` : ''}`, { cls: 'seg', attr: `aria-pressed="${sector === k}"` }); })}</div>
<div class="row sp"><span class="soft">اضغط اسم الوزارة لتفتح ملف وزيرها.</span><div class="row">${btn('allbudget', -1, 'خفض ميزانيات القطاع', { off: inSector(sector).every(k => s.budget[k] <= 0), why: 'كلها عند الصفر' })}${btn('allbudget', 1, 'رفع ميزانيات القطاع', { off: inSector(sector).every(k => s.budget[k] >= 10), why: 'كلها عند الحد الأعلى' })}</div></div>${inSector(sector).map(k => { const p = POSTS[k]; const m = s.ministers[k]; return `<div class="seat">${btn('post', k, `${mini(lookOf(m.name))}<span><b>${p.name}</b><span class="soft">${esc(m.name)} · الولاء <span class="${m.loyal < 35 ? 'down' : ''}">${num(m.loyal)}</span></span><span class="soft">${S.taskOf(s, k) ? 'في مهمة خاصة' : J.jobOf(s, k) ? `يعمل على: ${J.jobOf(s, k).title}` : 'بلا برنامج الآن'}${s.plot?.known && s.plot.leader === k ? ' · <span class="down">يتآمر عليك</span>' : ''}</span></span>`, { attr: `aria-pressed="${post === k}"` })}${stepper('budget', k, s.budget[k], '', `ميزانية ${p.short}`, 0, 10)}</div>`; }).join('')}</section>
${ministerFile(honesty)}</div>
<div class="two"><section class="card"><h2>الميزانية الشهرية بالمليار</h2><dl>${line('الضرائب', f.taxes)}${line(`دخل ${RESOURCES[s.country.resource].name}`, f.resource)}${line('السياحة والاتصالات والزراعة', f.output)}${vat ? line(`ضريبة القيمة المضافة (${R.vatRate(s)}%)`, vat) : ''}${f.levies - vat > 0 ? line('الرسوم والإيرادات الأخرى', f.levies - vat) : ''}${f.firms ? line('الشركات الوطنية', f.firms) : ''}${f.projects ? line('المشاريع والتصدير', f.projects) : ''}${Math.abs(f.research) > 0 ? line('الأبحاث والقوانين', f.research) : ''}${line('الوزارات', -f.ministries)}${f.works ? line('أقساط المشاريع', f.works) : ''}${line('فوائد الدين', -f.interest)}<dt>رواتب الوزراء والمسؤولين</dt><dd>${signed(-f.team * 1000)} مليون</dd>${f.lab ? line('تمويل البحوث', -f.lab) : ''}${f.great ? line('دخل مشاريع القرن', f.great) : ''}${f.local ? line('مخصصات الأقاليم', -f.local) : ''}${f.pacts ? line('الاتفاقات التجارية', f.pacts) : ''}${f.tribute ? line('الجزية من الدول المهزومة', f.tribute) : ''}${f.war ? line('كلفة الحرب', f.war) : ''}${f.arsenal ? line('صيانة الرؤوس النووية', -f.arsenal) : ''}${f.forge >= 0.05 ? line('صيانة السلاح', -f.forge) : ''}${line('مصاريف ثابتة', -f.fixed)}<dt class="total">الصافي</dt><dd class="total ${f.net <= -0.05 ? 'down' : 'up'}">${signed(f.net, 1)}</dd></dl></section>
<section class="card"><h2>الضرائب والدين</h2><div class="row sp"><span>نسبة الضريبة</span>${stepper('tax', 'tax', s.tax, '%', 'الضريبة', 5, 45)}</div><p class="soft">فوق 22% يغضب التجار والعمال ويتباطأ الاقتصاد.</p>
<h3>ضريبة القيمة المضافة</h3><div class="row">${R.VAT.map((rate, n) => btn('vat', n, rate ? `<b>${rate}%</b><span class="soft"> · ${signed(R.levyIncome(s, 'vat', n), 1)}</span>` : 'بلا ضريبة', { cls: 'seg', attr: `aria-pressed="${R.levelOf(s, 'vat') === n}"` })).join('')}</div><p class="soft">الدخل بالمليار شهريًا، ويبدأ فورًا. كلما ارتفعت النسبة زاد الغلاء وضيق العمال والمتقاعدين.</p>${bar(`الدين من حد الإفلاس (${G.debtLimit(s) === 1000 ? 'تريليون' : `${G.debtLimit(s)} مليار`})، %`, s.debt / G.debtLimit(s) * 100, { good: -1 })}<p>الدين الحالي ${num(s.debt)} مليار</p><div class="row">${(G.debtLimit(s) === 1000 ? [10, 50, 100] : [10, 50]).map(n => action('borrow', `اقتراض ${n}`, String(n))).join('')}</div><div class="row">${[10, 50].map(n => action('repay', `سداد ${n}`, String(n))).join('')}</div>${G.debtLimit(s) === 1000 ? '' : '<p class="soft">بحث كبير في الطاقة، مثل المصافي الحديثة، يرفع الحد إلى تريليون.</p>'}</section></div>`;
}

const FATE = { good: ['نهاية سعيدة', 'up'], mixed: ['نهاية هادئة', 'soft'], bad: ['نهاية حزينة', 'down'] };
const who = id => CITIZENS.find(c => c.id === id);

/** Shows replies in an order that differs from letter to letter, so the first one is not always the kindest. */
const mixed = (list, key) => { const n = [...key].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7); return list.map((x, i) => [x, i]).sort((a, b) => ((a[1] + n) % list.length) - ((b[1] + n) % list.length)); };

/** A letter that needs a reply. */
function letter(id) {
  const c = who(id), life = s.lives[id], left = G.REPLY_MONTHS - (s.month - life.asked);
  return `<section class="file"><div class="row">${face(id)}<div><h2>${c.name}</h2><p>${c.role}</p></div></div><p class="says">${esc(life.log.at(-1).text)}</p>${mixed(c.story[life.node].choices, c.id + life.node).map(([x, i]) => {
    const why = G.cannotReply(s, id, i);
    return btn('reply', `${id}|${i}`, `<b>${x.label}</b><span class="fx">${why ? `<span>${why}</span>` : effects(x) || '<span>بلا تكلفة</span>'}</span>`, { cls: 'choice', off: !!why });
  }).join('')}<p>${left <= 1 ? 'آخر شهر للرد. الصمت جواب أيضًا.' : `تنتظر الرد ${left === 2 ? 'شهرين' : '3 أشهر'}.`}</p></section>`;
}

function lifeCard(c) {
  const life = s.lives[c.id], mail = s.mail.find(m => m.who === c.id), told = life.log.filter(x => x.text);
  const last = told.at(-1), latest = mail && !life.end && (!last || mail.month > last.month) ? mail : last;
  const f = FATE[life.end];
  return `<section class="card life"><div class="row">${face(c.id)}<div><h3>${c.name}</h3><p class="soft">${c.role}</p></div></div>
<p>${life.asked !== null && !s.over ? 'رسالة مفتوحة تنتظر ردك في الأعلى.' : latest ? esc(latest.text) : 'لم تصلك رسالة بعد.'}</p><p class="soft">${latest ? date(latest.month) : ''}${f ? ` · <b class="${f[1]}">${f[0]}</b>` : ''}</p>
${told.length > 1 || life.log.some(x => x.you) ? `<details><summary>القصة كاملة</summary><ol>${life.log.map(x => `<li class="${x.text ? '' : 'you'}">${x.text ? esc(x.text) : x.you ? `ردّك: ${esc(x.you)}` : 'لم ترد على الرسالة.'}<span class="soft">${date(x.month)}</span></li>`).join('')}</ol></details>` : ''}${s.over || G.cannotTalk(s, c.id) ? '' : `<div>${btn('contact', c.id, c.f ? 'تحدث معها' : 'تحدث معه')}</div>`}</section>`;
}
/** People who have written come first, the latest at the top; the rest wait in a closed list. */
function lives() {
  const last = c => s.lives[c.id].log.at(-1)?.month ?? -1, met = CITIZENS.filter(c => last(c) >= 0).sort((a, b) => last(b) - last(a)), rest = CITIZENS.filter(c => last(c) < 0);
  return `${met.length ? `<div class="lives">${met.map(lifeCard).join('')}</div>` : ''}${rest.length ? `<details ${met.length ? '' : 'open'}><summary>لم يكتبوا لك بعد (${rest.length})</summary><div class="lives" style="margin-top:12px">${rest.map(lifeCard).join('')}</div></details>` : ''}`;
}

function people() {
  const open = G.waiting(s);
  return `${open.length ? `<section class="stackd"><h2>رسائل تنتظر ردك</h2><div class="letters">${open.map(letter).join('')}</div></section>` : ''}
<section class="stackd"><h2>حياتهم في عهدك</h2><p class="soft">${CITIZENS.length} مواطنًا تتغير حياتهم بسياساتك وبردودك عليهم. نهايات سعيدة: ${G.fates(s).good}، وحزينة: ${G.fates(s).bad}.</p>${lives()}</section>
<section class="card"><h2>رضا الفئات</h2><div class="groups">${each(GROUPS, (k, g) => `<div>${bar(g.name, s.groups[k], { prev: s.prev?.groups[k] })}<p class="soft">يريدون: ${g.wants}</p></div>`)}</div><div>${action('speech', 'خطاب إلى الشعب')}</div></section>`;
}

// ---------- Conversations ----------

const staffOf = id => (String(id).startsWith('staff:') ? S.personOf(s, id) : null);
const nameOf = id => (staffOf(id) ? staffOf(id).name : T.bidFor(s, id) ? I.companyOf(T.bidFor(s, id).company).boss : id in POSTS ? s.ministers[id].name : id in GROUPS ? `مجلس ${GROUPS[id].of}` : who(id).name);
const roleOf = id => (staffOf(id) ? esc(staffOf(id).title) : T.bidFor(s, id) ? `${I.companyOf(T.bidFor(s, id).company).name} · ${I.projectOf(T.bidFor(s, id).project).name}` : id in POSTS ? `وزارة ${POSTS[id].name}` : id in GROUPS ? 'مجلس مفتوح مع من يمثلهم' : who(id).role);

function thread() {
  const id = contact, list = s.chats[id] ?? [], gone = G.cannotTalk(s, id), busy = waitingFor === id;
  const bid = T.bidFor(s, id), minister = id in POSTS, official = staffOf(id), held = minister && G.cannotOrder(s, id);
  const quick = official ? MISSIONS.filter(m => m.domain === official.domain).map(m => m.title) : bid ? ['خفضوا السعر 10%', 'سلّموا المشروع أسرع', 'وظفوا أبناء البلد', 'نريد حصة أكبر من الأرباح'] : minister ? T.ordersOf(s, id).map(o => o.title) : ['ما الذي يضايقك هذه الأيام؟', 'ماذا تطلبون مني؟', 'كيف أثرت قراراتي عليكم؟'];
  return `<section class="card chat"><div class="row">${FACES[id] ? face(id) : ''}<div><h2>${esc(nameOf(id))}</h2><p class="soft">${roleOf(id)}</p></div></div>
<div class="thread" id="thread" tabindex="0" aria-label="المحادثة">${list.length ? list.map(m => `<div class="say ${m.me ? 'me' : ''}"><p>${esc(m.text)}</p>${(m.notes ?? []).map(n => `<b class="note">${esc(n)}</b>`).join('')}</div>`).join('') : `<p class="soft">${minister ? 'اكتب أمرك بكلماتك. كل أمر نافذ، وتكلفته تُخصم من الخزينة.' : official ? 'أوكل مهمة بكلماتك، أو اطلب رأيًا.' : bid ? 'فاوض بكلماتك على السعر أو المدة أو الحصة. كل جولة تستهلك من صبرهم.' : 'اسأل واسمع. ما تسمعه من مطالب يُحفظ أسفل الصفحة.'}</p>`}${busy ? '<div class="say"><p class="soft">يكتب الآن…</p></div>' : ''}</div>
${bid ? `<div class="row sp"><span>العرض: <b>${num(bid.price, 1)} مليار</b> خلال ${I.span(bid.months)} · ${patience(bid)}</span>${btn('desk', 'projects', 'العودة إلى العروض')}</div>` : ''}${fault ? `<p class="down">${esc(fault)}</p>` : ''}
${gone ? `<p class="soft">${gone}.</p>` : `<label for="box">${minister || official ? 'أمرك أو سؤالك' : 'رسالتك'}<textarea id="box" rows="2" maxlength="500" placeholder="${minister ? 'مثال: ارفع ميزانية وزارتك إلى 8، وابنِ مستشفى في كل مدينة' : official ? 'مثال: سافر إلى دول الجوار واتفق معهم على سوق مشتركة' : bid ? 'مثال: نريد خصم 15%، وتوظيف أبناء البلد' : 'مثال: كيف حال أسرتك؟ وما الذي ينقصكم؟'}">${esc(boxes[id] ?? '')}</textarea></label>
<div class="row">${btn('send', '', busy ? 'بانتظار الرد' : 'إرسال', { cls: 'go', off: !!waitingFor })}${quick.map(q => btn('quick', q, q, { off: !!waitingFor })).join('')}</div>`}
${held ? `<p class="soft">${held}. ما زال بإمكانك السؤال وتغيير الميزانية.</p>` : ''}
<p class="soft">${simple || !claude ? 'الوضع المبسط: ردود جاهزة تفهم الكلمات الرئيسية.' : 'يكتب Claude الردود، وتُحسب من حصة حسابك.'}</p></section>`;
}

function talk() {
  const people = (title, ids) => `<h3>${title}</h3><div class="chips">${ids.map(id => btn('contact', id, `${esc(nameOf(id))}<span class="soft">${id in POSTS ? POSTS[id].short : id in GROUPS ? num(s.groups[id], 0, '%') : ''}</span>`, { attr: `aria-pressed="${id === contact}"` })).join('')}</div>`;
  return `<div class="talk"><section class="stackd contacts">${each(SECTORS, (k, n) => people(`وزراء القطاع: ${n}`, inSector(k)))}${s.staff.length ? people('الفريق', s.staff.map(p => `staff:${p.id}`)) : ''}${people('المواطنون', CITIZENS.map(c => c.id))}${people('المجالس المفتوحة', Object.keys(GROUPS))}${s.invest.bids.length ? people('المفاوضون', s.invest.bids.map(b => `bid:${b.id}`)) : ''}</section><div class="col">${thread()}
<section class="card"><h2>مطالب الناس</h2>${s.demands.length ? `<ul>${s.demands.map(d => { const why = G.cannotOrder(s, d.post); return `<li><b>${esc(d.title)}</b><span class="soft">${esc(nameOf(d.who))} · الموعد ${date(d.due)}</span><span>${btn('demand', d.id, `إصدار أمر إلى وزارة ${POSTS[d.post].short}`, { off: !!why || !!waitingFor })}</span>${why ? `<span class="soft">${why}</span>` : ''}</li>`; }).join('')}</ul>` : '<p class="soft">لا مطالب مفتوحة. تحدث مع الناس لتسمع منهم.</p>'}</section>
<section class="card"><h2>أوامر نافذة</h2><p class="soft">يستمر أثر الأمر سنة، ولكل وزارة أمران على الأكثر.</p>${s.decrees.length ? `<ul>${s.decrees.map(d => `<li><b>${esc(d.title)}</b><span class="soft">وزارة ${POSTS[d.post].short} · ${date(d.month)} · ${d.cost >= 0 ? 'التكلفة' : 'العائد'} ${num(Math.abs(d.cost))} مليار</span><span class="fx">${effects({ fx: d.fx })}</span><span>${btn('revoke', d.id, 'إلغاء الأمر')}</span></li>`).join('')}</ul>` : '<p class="soft">لم تصدر أوامر بعد.</p>'}</section></div></div>`;
}

const OFF = ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'];
const FAULTS = { rate_limited: 'وصلت إلى حد الاستخدام الآن. انتظر قليلًا ثم أعد الإرسال.', session_expired: 'انتهت جلستك. سجّل الدخول من جديد ثم أعد الإرسال.', refused: 'لم يُقبل نص هذه الرسالة. غيّر صياغتها.' };

/** Asks Claude, or the ready-made voice where Claude is not available. Throws a message for the player. */
async function answer(state, id, message) {
  const minister = id in POSTS, bid = T.bidFor(state, id), official = String(id).startsWith('staff:');
  const offline = () => (official ? T.offlineStaff(state, id, message) : bid ? T.offlineDealer(state, id, message) : minister ? T.offlineMinister(state, id, message) : T.offlinePerson(state, id));
  if (simple || !claude) return offline();
  try {
    const raw = await claude.json(official ? T.staffPrompt(state, id, message) : bid ? T.dealerPrompt(state, id, message) : minister ? T.ministerPrompt(state, id, message) : T.personPrompt(state, id, message), { cache: false });
    const out = bid ? T.readDealer(raw) : minister || official ? T.readMinister(raw) : T.readPerson(raw);
    if (out) return out;
  } catch (e) {
    if (OFF.includes(e?.code)) { simple = true; return offline(); }
    throw new Error(FAULTS[e?.code] ?? 'تعذر وصول الرد. أعد الإرسال.');
  }
  throw new Error('لم يصل الرد كاملًا. أعد الإرسال.');
}

async function send(id, message, demand) {
  const words = message.trim().slice(0, 500);
  if (!words || waitingFor || G.cannotTalk(s, id)) return;
  const before = s, now = era;
  s = G.say(s, id, true, words); boxes[id] = ''; waitingFor = id; fault = '';
  render(); save();
  let out = null, failed = '';
  try { out = await answer(before, id, words); } catch (e) { failed = e.message; }
  if (now !== era) return; // another game was started meanwhile
  waitingFor = null;
  if (out && !s.over && !G.cannotTalk(s, id)) {
    if (staffOf(id)) s = T.applyStaff(s, id, out);
    else if (T.bidFor(s, id)) s = T.applyDealer(s, id, out);
    else if (id in POSTS) s = T.applyMinister(s, id, out, demand).state; else s = T.applyPerson(s, id, out);
  } else if (failed && s.chats[id]?.at(-1)?.me) { // take the message back so it can be sent again
    s = { ...s, chats: { ...s.chats, [id]: s.chats[id].slice(0, -1) } };
    boxes[id] ||= words; fault = failed;
  }
  render(); save();
}

// ---------- Officials and missions ----------

const trait = m => (m.ambition > 70 ? 'طموح عالٍ' : m.ambition > 45 ? 'طموح متوسط' : 'طموح منخفض');
const GRADE = { win: ['نجاح', 'up'], part: ['نجاح جزئي', 'soft'], fail: ['فشل', 'down'] };

function missions() {
  const team = [...Object.keys(POSTS), ...s.staff.map(p => `staff:${p.id}`)], busy = S.taskOf(s, agent), field = S.fieldOf(s, agent);
  const list = MISSIONS.slice().sort((a, b) => (b.domain === field) - (a.domain === field) || S.odds(s, agent, b.id) - S.odds(s, agent, a.id));
  const card = m => {
    const why = S.cannotAssign(s, agent, m.id);
    return `<section class="card"><div><h3>${m.title}</h3><p class="soft">${DOMAINS[m.domain].name}${m.domain === field ? ' · من اختصاصه' : ''} · ${I.span(m.months)} · ${m.cost} مليار</p></div><p class="fx">${effects({ fx: m.fx })}${m.special ? `<span>${SPECIALS[m.special]}</span>` : ''}</p>${bar('فرصة النجاح', S.odds(s, agent, m.id) * 100)}<div>${btn('assign', m.id, why ?? 'توكيل', { off: !!why })}</div></section>`;
  };
  return `<section class="stackd"><h2>توكيل مهمة</h2><p class="soft">اختر من ينفذها، ثم المهمة. الوزير الذي يخرج في مهمة يقل عمل وزارته قليلًا حتى يعود.</p>
<div class="own">${picker('agent', 'من ينفذها؟', agent, team.map(id => [id, esc(nameOf(id)), `${id in POSTS ? POSTS[id].short : esc(staffOf(id).title)}${S.taskOf(s, id) ? ' · في مهمة' : ''}`]))}</div>
${busy ? `<p class="card">${esc(nameOf(agent))} في مهمة الآن: ${esc(busy.title)}.</p>` : `<div>${btn('contact', agent, 'مهمة بكلماتك: اكتبها في رسالة')}</div><div class="laws">${list.slice(0, 6).map(card).join('')}</div><details><summary>كل المهام الأخرى (${list.length - 6})</summary><div class="laws" style="margin-top:12px">${list.slice(6).map(card).join('')}</div></details>`}</section>`;
}
const SPECIALS = { hunt: 'يكشف المؤامرات أو نزاهة الوزراء', debts: 'يشطب جزءًا من الدين', funds: 'يجلب أموالًا للخزينة', recover: 'يعيد أموالًا للخزينة', rush: 'يقرّب افتتاح المشاريع', reconcile: 'ينهي خلاف الوزراء' };

/** The head of appointments: hired in one tap, then fills and reviews the team by the player's rule. */
function hiringDesk() {
  const p = S.recruiterOf(s), h = s.hiring;
  if (!p) { const why = S.cannotSearch(s, 'recruiter'); return `<section class="file calm"><h2>من يختار فريقك؟</h2><p>عيّن رئيسًا لديوان التعيينات. يفرز المرشحين لكل منصب ويعيّن الأفضل نيابة عنك، بضغطة واحدة أو تلقائيًا كل شهر.</p><div>${btn('hirebest', 'recruiter', 'تعيين رئيس الديوان', { cls: 'go', off: !!why, why })}</div></section>`; }
  const free = S.vacancies(s), no = S.cannotFill(s), late = S.cannotReview(s);
  return `<section class="card"><div class="row sp"><div class="row">${mini(lookOf(p.name))}<div><h2>ديوان التعيينات</h2><p class="soft">الرئيس: ${esc(p.name)} · كفاءة ${p.skill} · ولاء ${num(p.loyal)}. كلما زادت كفاءته، فرز مرشحين أكثر.</p></div></div></div>
<div class="two"><div class="stackd"><h3>ما معنى «الأفضل» عندك؟</h3><div class="row">${each(S.RULES, (k, r) => btn('hireby', k, `${r.name}<span class="soft"> · ${r.note}</span>`, { cls: 'seg', attr: `aria-pressed="${h.by === k}"` }))}</div>
<h3>المناصب الشاغرة: ${free.length}</h3><div class="row">${btn('fillall', '', free.length ? `عيّن الأفضل فيها كلها · رواتبهم نحو ${num(free.length)} مليون شهريًا` : 'كل المناصب مشغولة', { cls: free.length ? 'go' : '', off: !!no, why: no })}${btn('reviewteam', '', 'راجع الفريق واستبدل الأضعف', { off: !!late, why: late })}</div>
<div class="row">${btn('hireauto', h.auto ? 0 : 1, h.auto ? 'التعيين التلقائي: يعمل' : 'التعيين التلقائي: متوقف', { cls: 'seg', attr: `aria-pressed="${h.auto}"` })}<span class="soft">${h.auto ? 'يملأ كل منصب يشغر في بداية كل شهر.' : 'شغّله ليملأ كل منصب شاغر كل شهر.'}</span></div></div>
<div class="stackd"><h3>آخر التعيينات</h3>${h.log.length ? `<ul>${h.log.slice(0, 5).map(l => `<li>${esc(l.text)}<span class="soft">${date(l.month)}</span></li>`).join('')}</ul>` : '<p class="soft">لم يعيّن أحدًا بعد.</p>'}</div></div></section>`;
}

function staff() {
  if (!S.personOf(s, agent)) agent = 'economy';
  const q = s.search, full = S.cannotSearch(s);
  return `${q ? `<section class="stackd"><div class="row sp"><h2>مرشحون لمنصب: ${esc(q.title)}</h2>${btn('endsearch', '', 'إلغاء الترشيح')}</div><div class="three">${q.list.map((p, i) => `<section class="card"><h3>${esc(p.name)}</h3><p class="soft">${blocTag(p.bloc)} · ${trait(p)}</p>${i === S.bestOf(s, q.list) ? '<p><b class="up">الأفضل بينهم</b></p>' : ''}${bar('الكفاءة', p.skill)}${bar('الولاء', p.loyal)}<p class="soft">الراتب ${millions(S.salaryOf(p))} شهريًا</p><div>${btn('hire', i, 'تعيين', { cls: 'go' })}</div></section>`).join('')}</div></section>` : ''}
${hiringDesk()}
<div class="two"><section class="card"><h2>المهام الجارية</h2>${s.tasks.length ? `<ul>${s.tasks.map(t => `<li><b>${esc(t.title)}</b><span class="soft">${esc(nameOf(t.who))} · تنتهي في ${date(t.end)}</span>${bar('التقدم', ((s.month - t.start) / (t.end - t.start)) * 100, { good: 1 }).replace('bar bad', 'bar')}<span>${btn('recall', t.who, 'استدعاء')}</span></li>`).join('')}</ul>` : '<p class="soft">لا أحد في مهمة الآن.</p>'}</section>
<section class="card"><h2>نتائج المهام</h2>${s.results.length ? `<ul>${s.results.slice(0, 5).map(r => `<li><b>${esc(r.title)}</b><span><b class="${GRADE[r.grade][1]}">${GRADE[r.grade][0]}</b>${r.note ? ` · ${esc(r.note)}` : ''}</span><span class="soft">${esc(r.name)} · ${date(r.month)}</span></li>`).join('')}</ul>` : '<p class="soft">تظهر النتائج هنا بعد عودة أول مبعوث.</p>'}</section></div>
${missions()}
${s.staff.length ? `<section class="stackd"><h2>فريقك</h2><div class="laws">${s.staff.map(p => `<section class="card"><div><h3>${esc(p.name)}</h3><p>${esc(p.title)}</p><p class="soft">${blocTag(p.bloc)} · ${trait(p)}</p></div>${bar('الكفاءة', p.skill)}${bar('الولاء', p.loyal)}<div class="row">${btn('contact', `staff:${p.id}`, 'مراسلة')}${btn('agent', `staff:${p.id}`, 'توكيل مهمة')}${p.office === 'premier' ? btn('tab', 'politics', 'ملفه السياسي') : btn('dismissstaff', p.id, 'إعفاء')}</div></section>`).join('')}</div></section>` : ''}
<section class="stackd"><h2>مناصب جديدة</h2><p class="soft">${full ?? `عيّنت ${s.staff.length} من ${S.MAX_STAFF}. التعيين بلا نفوذ، ولكل منصب أثر دائم وراتب شهري.`}</p>
<section class="card"><h3>منصب من اختراعك</h3><div class="own"><label>اسم المنصب<input id="post" maxlength="40" placeholder="مثال: مستشار شؤون الصحراء" value="${esc(draft.post)}"></label>${picker('domain', 'المجال', draft.domain, Object.entries(DOMAINS).map(([k, d]) => [k, d.name]))}${btn('invent', '', 'عرض المرشحين', { off: !!full, why: full })}</div></section>
<div class="laws">${OFFICES.filter(o => o.id !== 'recruiter' && !o.vote && !s.staff.some(p => p.office === o.id)).map(o => `<section class="card"><div><h3>${o.name}</h3><p class="soft">${DOMAINS[o.domain].name} · ${o.note}</p></div><p class="fx">${effects({ fx: o.mods })}</p><div class="row">${S.recruiterOf(s) ? btn('hirebest', o.id, 'تعيين الأفضل', { off: !!S.cannotSearch(s, o.id), why: S.cannotSearch(s, o.id) }) : ''}${btn('search', o.id, 'عرض المرشحين', { off: !!S.cannotSearch(s, o.id), why: S.cannotSearch(s, o.id) })}</div></section>`).join('')}</div></section>`;
}

// ---------- Investment ----------

const patience = b => (b.patience > 1 ? (b.patience === 2 ? 'بقيت جولتا تفاوض' : `بقيت ${b.patience} جولات تفاوض`) : b.patience === 1 ? 'بقيت جولة واحدة' : 'هذا آخر عرض');

function offerCard(b) {
  const c = I.companyOf(b.company), p = I.projectOf(b.project), seen = s.invest.vetted[c.id], stop = I.cannotSign(s, b.id), last = b.patience <= 0;
  const ask = (kind, label) => btn('ask', `${b.id}|${kind}`, label, { off: last });
  return `<section class="card offer"><div><h3>${c.name}</h3><p class="soft">${c.home}</p></div>
<p class="price"><b>${num(b.price, 1)}</b> مليار${b.price < b.first ? ` <s class="soft">${num(b.first, 1)}</s>` : ''}</p>
<p>${I.span(b.months)}${b.hiring ? ' · توظيف محلي' : ''}${b.extra ? ` · حصة +${num(b.extra * 100, 0, '%')}` : ''}</p>
${seen ? `${bar('الجودة', c.quality)}${bar('النزاهة', c.clean)}` : `<div>${btn('vet', c.id, 'فحص سجل الشركة<span class="soft"> · 1 نفوذ</span>', { off: s.influence < 1 })}</div>`}
${b.answer ? `<p class="up">${b.answer}</p>` : ''}<p class="soft">${patience(b)}</p>
<div class="row">${ask('price', 'خفض السعر')}${ask('months', 'تسليم أسرع')}${b.hiring ? '' : ask('hiring', 'توظيف محلي')}${ask('share', 'حصة أكبر')}${btn('contact', `bid:${b.id}`, 'تفاوض بالكتابة')}</div>
<div class="stackd models">${each(MODELS, (k, m) => btn('sign', `${b.id}|${k}`, `<b>توقيع: ${m.name}</b><span class="soft">تدفع ${num(b.price * m.pay, 1)}، ودخلك نحو ${num(I.workIncome(s, { project: p.id, share: I.shareOf(k, b.extra), quality: seen ? c.quality : 70 }), 1)} شهريًا</span>`, { off: !!stop, cls: 'choice2' }))}</div>${stop ? `<p class="soft">${stop}.</p>` : ''}</section>`;
}

function works() {
  const { works, deals, offers } = s.invest, open = works.filter(w => !w.done), done = works.filter(w => w.done);
  const row = (w, body) => `<li><b>${I.projectOf(w.project).name}</b><span class="soft">${I.companyOf(w.company).name} · ${MODELS[w.model].name}</span>${body}</li>`;
  return `<div class="two"><section class="card"><h2>مشاريع الدولة</h2>${works.length ? '' : '<p class="soft">لا مشاريع بعد. اطرح أول مناقصة من القائمة أسفل الصفحة.</p>'}
${open.length ? `<ul>${open.map(w => row(w, `${bar('الإنجاز', (w.progress / w.months) * 100)}<span class="soft">دُفع ${num(w.paid, 1)} من ${num(w.due, 1)} مليار</span><span>${btn('cancelwork', w.id, `إلغاء العقد · تعويض ${num(I.cancelCost(w), 1)}`)}</span>`)).join('')}</ul>` : ''}
${done.length ? `<h3>تعمل الآن</h3><ul>${done.map(w => row(w, `<span class="up">دخل ${signed(I.workIncome(s, w), 1)} مليار شهريًا</span>${w.sold ? '<span class="soft">بيعت 49% منها في البورصة</span>' : `<span>${btn('float', w.id, `بيع 49% في البورصة · ${num(I.floatValue(s, w), 1)} مليار`)}</span>`}`)).join('')}</ul>` : ''}</section>
<section class="card"><h2>عقود التصدير</h2>${offers.map(o => { const stop = I.cannotAccept(s, o.id); return `<div class="stackd"><h3>${I.exportOf(o.item).name}</h3><p>${o.buyer}: <b>${num(o.monthly, 1)} مليار</b> شهريًا لمدة ${I.span(o.months)}</p><div class="row">${btn('accept', o.id, 'توقيع العقد', { off: !!stop, cls: 'go' })}${o.haggled ? '<span class="soft">سعر نهائي</span>' : btn('haggle', o.id, 'طلب سعر أعلى')}</div>${o.haggled ? '' : '<p class="soft">طلب سعر أعلى قد يدفع المشتري إلى الانسحاب.</p>'}</div>`; }).join('')}
${deals.length ? `<h3>عقود سارية</h3><ul>${deals.map(d => `<li><b>${I.exportOf(d.item).name}</b><span class="soft">${d.buyer} · حتى ${date(d.until)}</span><span class="up">${signed(d.monthly, 1)} مليار شهريًا</span></li>`).join('')}</ul>` : ''}${offers.length || deals.length ? '' : '<p class="soft">لا عروض الآن. تصل العروض من الخارج مع الوقت، والأبحاث تفتح سلعًا جديدة.</p>'}</section></div>`;
}

/** A national company: how it is doing, and at least one way to found or grow it whatever the treasury holds. */
function firmCard(x) {
  const own = s.revenue.firms[x.id], cost = own ? R.expandCost(s, x.id) : x.cost, gap = R.missing(s, cost), no = own ? R.cannotExpand(s, x.id) : R.cannotFound(s, x.id), pal = R.cannotPartner(s, x.id), full = own?.level >= R.FIRM_LEVEL, share = R.stateShare(s, x.id);
  const name = own ? 'توسعة' : 'تأسيس', price = gap ? (gap < cost ? `${num(cost, 1)} مليار، منها ${num(gap, 1)} قرض` : `${num(cost, 1)} مليار بقرض`) : `${num(cost, 1)} مليار`;
  const back = own && share < 1 && R.cannotBuyBack(s, x.id);
  return `<section class="card"><div><h3>${x.name}</h3><p class="soft">${x.note}</p></div>${own
    ? `<p><b class="up">${signed(R.firmIncome(s, x.id), 1)}</b> مليار شهريًا · الحجم <b>${own.level}</b> من ${R.FIRM_LEVEL}${share < 1 ? ` · حصة الدولة <b>${num(share * 100, 0, '%')}</b>` : ''}</p><div class="row">${each(POLICIES, (k, p) => btn('policy', `${x.id}|${k}`, p.name, { cls: 'seg', attr: `aria-pressed="${own.policy === k}"` }))}</div>`
    : `<p>ربحها نحو ${num(x.income, 1)} مليار شهريًا، ويزيد مع كل توسعة</p>`}
${full ? '<p class="up">وصلت إلى أكبر حجم.</p>' : `<div class="stackd">${btn(own ? 'expand' : 'found', x.id, `<b>${name}</b><span class="soft">${no ?? price}</span>`, { cls: 'act', off: !!no, why: no })}${btn(own ? 'expandwith' : 'foundwith', x.id, `<b>${name} مع شريك خاص</b><span class="soft">${pal ?? (own ? 'يدفع الكلفة كلها، وله معظم ربح التوسعة · الفساد +0.8' : 'يدفع الكلفة كلها، وله نصف الربح · الفساد +0.8')}</span>`, { cls: 'act', off: !!pal, why: pal })}</div>`}
${own ? `<div class="row">${share < 1 ? btn('buyback', x.id, `شراء حصة الشريك · ${num(R.buyBackCost(s, x.id), 1)}`, { off: !!back, why: back }) : ''}${btn('sellfirm', x.id, `خصخصة · ${num(R.firmValue(s, x.id), 1)}`)}</div>` : ''}</section>`;
}

/** Sums offered for the fund: the small ones always, the large ones once there is that much. */
const amounts = have => [10, 100, 500, 1000, 10000, 50000].filter(n => n <= 500 || n <= have);

function revenuePage() {
  const { levies, firms } = R.revenues(s), fund = s.revenue.fund, mark = (k, d) => effects({ fx: Object.fromEntries(Object.entries(k).map(([x, v]) => [x, v * d])) });
  return `<div class="ledger"><p><b class="up">${signed(levies, 1)}</b>من الرسوم شهريًا</p><p><b class="up">${signed(firms, 1)}</b>من الشركات الوطنية شهريًا</p><p><b>${num(fund.balance, 1)}</b>مليار في الصندوق السيادي</p></div>
<section class="stackd"><h2>الرسوم والإيرادات</h2><p class="soft">لكل مصدر ثلاثة مستويات. الدخل يبدأ فورًا، والأثر على الناس يظهر خلال أشهر.</p><div class="laws">${LEVIES.filter(l => !R.cannotLevy(s, l.id)).map(l => { const n = R.levelOf(s, l.id); return `<section class="card"><div><h3>${l.name}</h3><p class="soft">${l.note}</p></div><div class="row sp"><span>${n ? `<b class="up">${signed(R.levyIncome(s, l.id), 1)}</b> شهريًا` : `كل مستوى نحو ${num(R.levyIncome(s, l.id, 1), 1)} شهريًا`}</span><div class="step">${btn('levy', `${l.id}|${n - 1}`, '−', { off: n <= 0, attr: `aria-label="خفض ${l.name}" data-f="levy${l.id}-"` })}<b>${l.id === 'vat' ? `${R.VAT[n]}%` : n}</b>${btn('levy', `${l.id}|${n + 1}`, '+', { off: n >= R.MAX_LEVEL, attr: `aria-label="رفع ${l.name}" data-f="levy${l.id}+"` })}</div></div><p class="fx">${mark(l.mods, Math.max(1, n))}</p></section>`; }).join('')}</div></section>
<section class="stackd"><h2>الشركات الوطنية</h2><p class="soft">إن لم يكفِ مال الخزينة يُكمَل بقرض، أو يدفع شريك خاص الكلفة مقابل حصة من الربح. اختر لكل شركة بين الربح وخدمة الناس.</p><div class="laws">${FIRMS.map(firmCard).join('')}</div></section>
<section class="card"><h2>الصندوق السيادي</h2><p>يستثمر فائض الدولة ويكبر مع الوقت. إن فرغت الخزينة يغطي العجز قبل الاقتراض.</p>${fund.balance ? `<p>نتيجة الشهر الماضي <b class="${fund.last < 0 ? 'down' : 'up'}">${signed(fund.last, 1)} مليار</b></p>` : ''}
<div class="row">${amounts(s.treasury).map(n => btn('deposit', n, `إيداع ${num(n)}`, { off: s.treasury < n })).join('')}</div><div class="row">${amounts(fund.balance).map(n => btn('withdraw', n, `سحب ${num(n)}`, { off: fund.balance < n })).join('')}</div>
<h3>خطة الاستثمار</h3><div class="three">${each(PLANS, (k, p) => btn('plan', k, `<b>${p.name}</b><span class="soft">${p.note}</span>`, { cls: 'pick', attr: `aria-pressed="${fund.plan === k}"` }))}</div></section>`;
}

function invest() {
  const half = (k, n) => btn('desk', k, n, { cls: 'seg', attr: `aria-pressed="${desk === k}"` });
  return `<div class="row">${half('revenue', 'إيرادات الدولة')}${half('projects', `المشاريع والعقود${badge('invest') - greatBadge() ? ` <span class="badge">${badge('invest') - greatBadge()}</span>` : ''}`)}${half('great', `مشاريع القرن${greatBadge() ? ` <span class="badge">${greatBadge()}</span>` : ''}`)}</div>${{ revenue: revenuePage, projects: projectsPage, great: greatPage }[desk]()}`;
}

const greatBadge = () => Object.values(s.mega.works).filter(w => w.trouble || (w.ready && w.opened === null)).length;

/** Projects of the century: under way first, then the standing ones, then those only imagined. */
function greatPage() {
  const all = Object.entries(s.mega.works), live = all.filter(([, w]) => w.opened === null), up = all.filter(([, w]) => w.opened !== null), spend = X.megaSpend(s);
  const what = p => effects({ fx: p.mods });
  const site = ([id, w]) => {
    const p = X.PROJECTS[id], at = X.phaseOf(id, w), t = X.troubleOf(w);
    const state = w.ready ? '' : t ? `<div class="stackd site"><span class="tag">العمل متوقف</span><h3>${t.title}</h3><p class="says">${t.text}</p>${t.choices.map((c, i) => { const why = X.cannotAnswer(s, id, i), cost = Math.round((c.cost ?? 0) * p.cost); return btn('siteanswer', `${id}|${i}`, `<b>${c.label}</b><span class="fx">${cost ? `<span class="${cost > 0 ? 'down' : 'up'}">${cost > 0 ? `${num(cost)} مليار` : `توفير ${num(-cost)} مليار`}</span>` : ''}${c.delay ? `<span class="down">التأخير: ${I.span(c.delay)}</span>` : ''}${c.q ? `<span class="${c.q > 0 ? 'up' : 'down'}">الجودة ${signed(c.q)}</span>` : ''}${effects({ fx: c.fx ?? {} })}</span>`, { cls: 'choice', off: !!why, why }); }).join('')}</div>` : w.broke ? '<p class="down">لا مال في الخزينة، فتوقف العمل.</p>' : w.paused ? '<p class="soft">متوقف بأمرك.</p>' : w.delay ? `<p class="soft">تأخير متبقٍ: ${I.span(w.delay)}.</p>` : `<p class="soft">يكلف الآن ${num(X.monthly(id, w))} مليار في الشهر.</p>`;
    const cut = w.ready ? `<div class="stackd site"><h3>اكتمل. باسم من تفتتحه؟</h3><div class="three">${X.NAMES.map((x, i) => btn('ribbon', `${id}|${i}`, `<b>${x.label}</b><span class="fx">${effects({ fx: x.fx })}</span>`, { cls: 'choice' })).join('')}</div></div>` : '';
    return `<section class="file great"><div class="row sp"><div><span class="tag">إقليم ${Rg.regionOf(p.region).name}</span><h2>${p.name}</h2></div><b class="huge">${num(X.progress(id, w), 0, '%')}</b></div><div class="phases">${p.phases.map((n, i) => `<span class="${w.ready || i < at ? 'past' : i === at ? 'now' : ''}">${n}</span>`).join('')}</div>${bar('جودة البناء', w.quality)}<p class="soft">أُنفق حتى الآن ${num(w.paid)} مليار.</p>${state}${cut}
${w.ready || t ? '' : `<div class="row">${each(X.PACES, (k, x) => btn('pace', `${id}|${k}`, `${x.name}<span class="soft"> · ${x.note}</span>`, { cls: 'seg', attr: `aria-pressed="${w.pace === k}"` }))}</div><div class="row">${btn('sitepause', id, w.paused ? 'استئناف العمل' : 'إيقاف مؤقت')}${btn('sitedrop', id, opened === id ? 'تأكيد: إلغاء المشروع وخسارة ما أُنفق' : 'إلغاء المشروع')}</div>`}</section>`;
  };
  return `<section class="stackd"><h2>مشاريع القرن</h2><p class="soft">سنوات من العمل، ومشكلات في الطريق، ثم أثر يبقى في أفق العاصمة وفي خاتمة حكمك. مشروعان في وقت واحد كحد أقصى.${spend ? ` تنفق عليها الآن ${num(spend)} مليار في الشهر.` : ''}</p></section>
${live.map(site).join('')}
${up.length ? `<section class="stackd"><h2>قائمة وتعمل</h2><div class="laws">${up.map(([id, w]) => { const p = X.PROJECTS[id]; return `<section class="card"><h3>${p.name}</h3><p>${X.NAMES[w.dedicated].label} · ${date(w.opened)}</p><p><b class="up">${signed(p.income * Math.min(1.35, Math.max(0.4, w.quality / 70)), 1)}</b> مليار شهريًا</p><p class="fx">${what(p)}</p><p class="${w.quality < 40 ? 'down' : 'soft'}">الجودة ${num(w.quality)}${w.quality < 40 ? '. قد تظهر شقوق.' : ''}</p></section>`; }).join('')}</div></section>` : ''}
<section class="stackd"><h2>ما لم يُبنَ بعد</h2><div class="letters">${Object.entries(X.PROJECTS).filter(([id]) => !s.mega.works[id]).map(([id, p]) => { const why = X.cannotLaunch(s, id); return `<section class="card"><h3>${p.name}</h3><p>${p.note}.</p><p class="soft">${num(p.cost)} مليار على ${I.span(p.months)} · إقليم ${Rg.regionOf(p.region).name} · دخل نحو ${num(p.income)} شهريًا</p><p class="fx">${what(p)}</p><div>${btn('groundbreak', id, 'وضع حجر الأساس', { cls: why ? '' : 'go', off: !!why, why })}</div>${why ? `<p class="soft">${why}.</p>` : ''}</section>`; }).join('')}</div></section>`;
}

// ---------- Regions ----------

const moodColor = x => (x.lost ? '#7d858a' : x.unrest >= 50 ? '#9c2436' : x.mood < 32 ? '#c4553a' : x.mood < 46 ? '#d9983f' : x.mood < 62 ? '#5f9e94' : '#0f766e');
const moodWord = x => (x.lost ? 'منفصل' : x.unrest >= 50 ? 'احتجاجات' : x.mood < 32 ? 'غاضب' : x.mood < 46 ? 'متذمر' : x.mood < 62 ? 'هادئ' : 'راضٍ');
function regionMap() {
  return `<svg class="map" viewBox="20 12 560 372" role="group" aria-label="خريطة الأقاليم">${Rg.REGIONS.map(x => { const y = s.regions[x.id], on = x.id === region; return `<g data-a="region" data-v="${x.id}" role="button" tabindex="0" aria-label="إقليم ${x.name}: ${moodWord(y)}، الرضا ${Math.round(y.mood)}" aria-pressed="${on}"><path d="${x.path}" fill="${moodColor(y)}"/><text x="${x.at[0]}" y="${x.at[1]}">${x.name}</text><text class="v" x="${x.at[0]}" y="${x.at[1] + 24}">${y.lost ? '—' : Math.round(y.mood)}</text>${y.demand && !y.lost ? `<circle cx="${x.at[0] + 44}" cy="${x.at[1] - 24}" r="9"/>` : ''}</g>`; }).join('')}<path class="ring" d="${Rg.regionOf(region).path}"/></svg>`;
}
function regionsPage() {
  const r = Rg.regionOf(region), x = s.regions[region], heading = Rg.aim(s, region), d = x.demand && Rg.demandText(x.demand), gov = Rg.cannotGovern(s, region), back = Rg.cannotReunite(s, region), host = Object.entries(s.mega.works).filter(([, w]) => w.region === region).map(([id]) => X.PROJECTS[id].name);
  const body = x.lost ? `<p>انفصل هذا الإقليم. لا يدفع ضرائب ولا ينتظر منك شيئًا.</p><div>${btn('reunite', region, 'التفاوض على العودة · 60 مليار و2 نفوذ', { off: !!back, why: back })}</div>${back ? `<p class="soft">${back}.</p>` : ''}` : `
${bar('رضا الناس', x.mood)}${x.unrest > 0 ? bar('الاضطراب', x.unrest, { good: -1 }) : ''}<p class="soft">${heading > x.mood + 3 ? 'الرضا في صعود' : heading < x.mood - 3 ? 'الرضا في هبوط' : 'الرضا مستقر'}. أكثر ما يهمهم: ${r.cares.map(k => METRICS[k].name).join(' و')}. ينافسهم إقليم ${Rg.regionOf(r.rival).name}.${host.length ? ` عندهم: ${host.join('، ')}.` : ''}</p>
${d ? `<div class="stackd ask"><h3>يطلبون: ${d.title}</h3><p class="soft">المهلة: ${date(x.demand.due)}</p><div class="row">${btn('demandyes', region, `الموافقة · ${d.cost} مليار`, { cls: 'go', off: s.treasury < d.cost, why: `يحتاج ${d.cost} مليار` })}${btn('demandno', region, 'الرفض')}</div></div>` : ''}
<h3>نصيبهم من المال</h3><div class="row">${Rg.FUNDS.map((f, i) => btn('fundregion', `${region}|${i}`, `${f.name}<span class="soft"> · ${f.cost ? `${signed(-f.cost)} مليار` : 'بلا زيادة'}</span>`, { cls: 'seg', attr: `aria-pressed="${x.fund === i}"` })).join('')}</div>
<h3>خطوة هذا الشهر</h3><div class="stackd">${each(Rg.STEPS, (k, t) => { const why = Rg.cannotAct(s, region, k); return btn('regionstep', `${region}|${k}`, `<b>${t.name} · ${t.treasury ? `${t.treasury} مليار` : `${t.influence} نفوذ`}</b><span class="soft">${why ?? t.note}</span>`, { cls: 'act', off: !!why, why }); })}</div>
<h3>المحافظ</h3><div class="row">${mini(lookOf(x.governor.name))}<div><b>${esc(x.governor.name)}</b><p class="soft">كفاءة ${num(x.governor.skill)} · ${blocTag(x.governor.bloc)}</p></div></div><div class="row">${btn('newgovernor', region, 'تعيين محافظ أفضل · 1 نفوذ', { off: !!gov, why: gov })}${btn('autonomy', region, x.autonomy ? 'إلغاء الحكم الذاتي' : 'منح حكم ذاتي · يدفعون 80% من الضرائب')}</div>`;
  return `<section class="stackd"><h2>${Rg.lostCount(s) ? `البلاد بعد انفصال ${Rg.lostCount(s) === 1 ? 'إقليم' : 'إقليمين'}` : 'بلد واحد، وستة أمزجة'}</h2><p class="soft">اضغط إقليمًا لتفتح ملفه. الرقم هو رضا أهله. ما تنفقه على إقليم يراه منافسه. انفصال ثلاثة أقاليم ينهي حكمك.</p></section>
<div class="two mapped"><section class="stackd">${regionMap()}<p class="soft">الأقاليم تدفع الآن ${num(Rg.taxFactor(s) * 100, 0, '%')} من ضرائبها المعتادة.</p></section><section class="card" id="region"><div class="row sp"><h2>إقليم ${r.name}</h2><b class="${x.lost || x.mood < 46 ? 'down' : 'up'}">${moodWord(x)}</b></div><p>${r.note}.</p>${body}</section></div>`;
}

function projectsPage() {
  const f = I.flows(s), open = [...new Set(s.invest.bids.map(b => b.project))];
  return `<div class="ledger"><p><b class="up">${signed(f.income, 1)}</b>دخل الاستثمار شهريًا</p><p><b class="${f.works ? 'down' : ''}">${signed(f.works, 1)}</b>أقساط الإنشاء شهريًا</p><p><b>${s.invest.works.filter(w => !w.done).length} من ${I.MAX_WORKS}</b>مشاريع قيد الإنشاء</p></div>
${open.map(id => `<section class="stackd"><div class="row sp"><h2>عروض الأسعار: ${I.projectOf(id).name}</h2>${btn('dismiss', id, 'رفض كل العروض')}</div><div class="three">${s.invest.bids.filter(b => b.project === id).map(offerCard).join('')}</div></section>`).join('')}
${s.invest.tenders.length ? `<p class="card">بانتظار عروض الشركات الشهر القادم: ${s.invest.tenders.map(t => I.projectOf(t.project).name).join('، ')}</p>` : ''}
${works()}
<section class="stackd"><h2>مشاريع يمكن طرحها</h2><p class="soft">الطرح يكلف 1 نفوذ، وتصل ثلاثة عروض أسعار في الشهر التالي. الدخل المكتوب للمشروع كاملًا قبل تقسيم الحصص.</p><div class="laws">${PROJECTS.filter(p => !s.invest.works.some(w => w.project === p.id)).map(p => {
    const why = I.cannotTender(s, p.id);
    return `<section class="card"><div><h3>${p.name}</h3><p class="soft">${FIELDS[p.field]} · ${p.note}</p></div><p>نحو ${num(p.cost)} مليار · ${I.span(p.months)} · دخل ${num(p.income, 1)}</p><div>${btn('tender', p.id, why ?? 'طرح مناقصة', { off: !!why })}</div></section>`;
  }).join('')}</div></section>`;
}

/** A number with − and + buttons, for touch screens. */
const counter = (id, n, max, label, none) => `<div class="stackd"><span class="soft">${label}</span><div class="row count">${[...(max >= 100 ? [-100] : []), -10, -1].map(d => btn('count', `${id}|${d}`, `−${-d}`, { cls: 'seg', off: n <= 1, why: 'أقل كمية: 1', attr: `aria-label="إنقاص ${-d}"` })).join('')}<b class="huge" aria-live="polite">${num(n)}</b>${[1, 10, ...(max >= 100 ? [100] : [])].map(d => btn('count', `${id}|${d}`, `+${d}`, { cls: 'seg', off: n >= max, why: max ? `الحد الآن: ${max}` : none, attr: `aria-label="زيادة ${d}"` })).join('')}${btn('count', `${id}|max`, 'الكل', { cls: 'seg', off: n >= max, why: max ? 'هذا أقصى ما لديك الآن' : none })}</div></div>`;
/** What each counter changes and the most it may reach now. */
const COUNTS = { make: [() => nuke, 'make', () => A.maxBuild(s)], send: [() => nuke, 'send', () => s.arms.stock], gunmake: [() => gun, 'make', () => Math.floor(s.treasury / K.TYPES[gun.type].cost)], gunuse: [() => gun, 'use', () => s.forge.stock[gun.type]] };

function forgePanel() {
  const x = s.forge, k = gun.type, g = K.TYPES[k], no = K.cannotMake(s, k, gun.make), big = K.cannotExpand(s), dev = K.cannotDevelop(s, k), use = K.cannotDeploy(s, k, gun.use);
  const deal = o => `<b>${K.TYPES[o.type].name}: ${o.n}</b> إلى ${W.nationOf(o.nation).name} مقابل ${o.price} مليار`;
  return `<div class="two"><section class="card"><div class="row sp"><h2>المصانع</h2><b>المستوى ${x.level} من ${K.MAX_LEVEL}</b></div><p class="soft">تنتج سلاحًا بقيمة ${num(K.capacity(s), 0)} مليار في الشهر. وزير الدفاع الأكفأ يسرّعها.</p><div>${btn('enlarge', '', x.level >= K.MAX_LEVEL ? 'المصانع في أقصى حجم' : `توسعة المصانع · ${K.expandCost(s)} مليار`, { off: !!big, why: big })}</div>
<h3>اختر السلاح</h3><div class="stackd">${each(K.TYPES, (id, w) => btn('gun', id, `<span class="row sp"><b>${w.name}</b><b>${x.stock[id]}</b></span><span class="soft">الجيل ${x.gen[id]} · ${w.cost} مليار لكل ${w.unit} · ${w.note}</span>`, { cls: 'act', attr: `aria-pressed="${k === id}"` }))}</div></section>
<div class="col"><section class="card" id="gun"><div class="row sp"><h2>${g.name}</h2><b class="huge">${x.stock[k]}</b></div>
${counter('gunmake', gun.make, COUNTS.gunmake[2](), 'الكمية التي تصنعها أو تبيعها', `الوحدة تكلف ${g.cost} مليار`)}<div class="row">${btn('forge', '', `صنّع ${num(gun.make)} · ${num(gun.make * g.cost)} مليار`, { cls: 'go', off: !!no, why: no })}${btn('develop', '', x.gen[k] >= K.MAX_GEN ? 'أحدث جيل' : `تطوير الجيل ${x.gen[k] + 1} · ${K.designCost(s, k)} مليار`, { off: !!dev, why: dev })}</div>
${s.war ? `<h3>إلى الجبهة</h3>${counter('gunuse', gun.use, x.stock[k], 'الكمية التي ترسلها الآن', 'لا مخزون')}<div>${btn('deploy', '', `أرسل ${gun.use} إلى الجبهة`, { cls: 'go', off: !!use, why: use })}</div>` : ''}
<h3>بيع ${gun.make} إلى</h3><div class="row">${NATIONS.map(n => { const why = K.cannotSell(s, k, gun.make, n.id); return btn('sell', n.id, `${n.name}<span class="soft"> · ${num(gun.make * K.unitPrice(s, k))} مليار</span>`, { off: !!why, why }); }).join('')}</div><p class="soft">البيع يحسّن العلاقة ويربح، لكنه يقوي جيش المشتري أيضًا.</p></section>
<section class="card"><h2>خط الإنتاج</h2>${x.queue.length ? `<ul>${x.queue.map((o, i) => `<li><div class="row sp"><b>${K.TYPES[o.type].name}: ${o.n}</b>${btn('unmake', i, 'إلغاء، ويعود 70% من الباقي')}</div>${gauge('التقدم', o.done / (o.n * K.TYPES[o.type].cost) * 100, `ينتهي بعد ${I.span(Math.max(1, K.eta(s, i)))}`)}</li>`).join('')}</ul>` : '<p class="soft">المصانع تنتظر أمرك.</p>'}${x.design ? `<p><b>قيد التطوير:</b> ${K.TYPES[x.design.type].name}، الجيل ${x.gen[x.design.type] + 1}، بعد ${I.span(Math.max(1, x.design.due - s.month))}.</p>` : ''}
<p class="soft">المخزون يرفع قوة الجيش ${num(K.armyBonus(s), 1)}، والدفاع الجوي يصد ${num(K.shielded(s) * 100, 0, '%')} من قوة العدو.</p></section></div></div>
${x.offers.length || x.contracts.length ? `<section class="stackd"><h2>طلبيات من الخارج</h2><div class="letters">${x.offers.map(o => `<section class="card"><p>${deal(o)}. التسليم خلال 6 أشهر من التوقيع.</p><div class="row">${btn('dealyes', o.id, 'توقيع العقد', { cls: 'go' })}${btn('dealno', o.id, 'رفض')}</div></section>`).join('')}${x.contracts.map(c => { const why = K.cannotDeliver(s, c.id); return `<section class="card"><p>${deal(c)}</p><p class="soft">${why ?? 'الكمية جاهزة'} · بقي ${I.span(Math.max(1, c.due - s.month))}</p><div>${btn('handover', c.id, 'تسليم وقبض الثمن', { cls: 'go', off: !!why, why })}</div></section>`; }).join('')}</div></section>` : ''}`;
}

function arsenalPanel() {
  const a = s.arms, soon = A.building(s), no = A.cannotBuild(s, nuke.make), target = NATIONS.find(n => n.id === nuke.at), bad = A.cannotStrike(s, nuke.at, nuke.send);
  return `<section class="card"><div class="row sp"><h2>السلاح النووي</h2><b class="huge">${a.stock}</b></div><p class="soft">أنت وحدك تملكه في المنطقة. ${a.stock ? 'وجوده يردع الإنذارات والتمرد. ' : ''}${soon ? `<b>قيد التصنيع: ${soon}، وتصل الشهر القادم.</b>` : ''}</p>
${counter('make', nuke.make, A.maxBuild(s), `كم رأسًا تريد أن تصنع؟ الواحد بـ${A.PRICE} مليار`, `الرأس الواحد يكلف ${A.PRICE} مليار`)}<div>${btn('build', '', `صنّع ${num(nuke.make)} · ${num(nuke.make * A.PRICE)} مليار`, { cls: 'go', off: !!no, why: no })}</div>
${a.sanctions ? `<p class="down">عقوبات دولية تخنق الاقتصاد، بقي ${I.span(a.sanctions)}.</p>` : ''}
${a.stock ? `<h3>الإطلاق</h3><p class="soft">في أي وقت وعلى أي دولة، حتى في السلم. الثمن: عقوبات، وعداء الجيران، وغضب في الداخل.</p><div class="row">${NATIONS.map(n => btn('aim', n.id, n.name, { cls: 'seg', attr: `aria-pressed="${nuke.at === n.id}"` })).join('')}</div>${counter('send', nuke.send, a.stock, 'عدد الرؤوس في الضربة', 'لا رؤوس جاهزة')}<div class="row">${btn('strike', '', nuke.sure && target ? `تأكيد نهائي: اضرب ${target.name}` : 'إطلاق', { cls: 'go', off: !!bad, why: bad })}${nuke.sure ? btn('aim', '', 'تراجع') : ''}</div><h3>التهديد بلا إطلاق</h3><p class="soft">في السلم تطلب الجزية، وفي الحرب تطلب وقف القتال و60 مليارًا. الرفض يحرجك ويزيد العداء.</p><div>${btn('threaten', '', target ? `تهديد ${target.name} · نجاح ${A.threatOdds(s, nuke.at)}%` : 'اختر الهدف من الأعلى', { off: !!A.cannotThreaten(s, nuke.at), why: A.cannotThreaten(s, nuke.at) })}</div>` : ''}</section>`;
}

function intelPanel() {
  const x = s.intel, no = Y.cannotTrain(s), at = NATIONS.find(n => n.id === spyAt), dig = Y.cannotPlant(s, spyAt), wall = Y.cannotGuard(s), told = Y.brief(s, spyAt), boss = s.staff.find(p => p.office === 'spymaster');
  return `${x.spies.length ? `<section class="alarm"><h2>جواسيس في قبضتك</h2>${x.spies.map(p => `<p>قُبض عليه وهو يعمل لصالح <b>${W.nationOf(p.nation).name}</b>، ${date(p.month)}.</p><div class="three">${each(Y.FATES, (k, f) => btn('spyfate', `${p.id}|${k}`, `<b>${f.name}</b><span class="soft">${f.note}</span>`, { cls: 'choice' }))}</div>`).join('')}</section>` : ''}
<div class="two"><section class="card"><h2>عملية في الخارج</h2><div class="row">${NATIONS.map(n => btn('spyat', n.id, n.name, { cls: 'seg', attr: `aria-pressed="${spyAt === n.id}"` })).join('')}</div>
<div class="row sp"><b>شبكتك في ${at.name}: ${x.net[spyAt]} من ${Y.MAX_NET}</b>${btn('plant', '', x.net[spyAt] >= Y.MAX_NET ? 'الشبكة مكتملة' : `زرع عملاء · ${Y.plantCost(s, spyAt)} مليار`, { off: !!dig, why: dig })}</div>
${told.length ? `<ul>${told.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : '<p class="soft">لا عيون لك هناك. الشبكة تكشف نواياهم، وترفع نجاح العمليات، وتفتح عمليات أكبر.</p>'}
<div class="stackd">${each(Y.OPS, (k, o) => { const why = Y.cannotLaunch(s, spyAt, k), p = Y.odds(s, spyAt, k); return btn('launch', `${spyAt}|${k}`, `<b>${o.name} · ${o.cost} مليار</b><span class="soft">${o.note}${why && (o.net || o.war) ? ` · ${why}` : ''}</span><span><span class="up">نجاح ${p.success}%</span> · <span class="down">انكشاف ${p.exposed}%</span></span>`, { cls: 'act', off: !!why, why }); })}</div><p class="soft">إن انكشفت العملية خسرت جزءًا من شبكتك هناك، ووقعت فضيحة، وقد تصير حربًا إن كانت العلاقة سيئة.</p></section>
<div class="col"><section class="card"><h2>الجهاز</h2>${bar('كفاءة الجهاز', Y.skillOf(s))}<p class="soft">${boss ? `المدير: ${esc(boss.name)}، كفاءة ${boss.skill}.` : 'بلا مدير. عيّن «مدير المخابرات» من صفحة الفريق والمهام.'}</p><div class="row">${btn('train', '', `تدريب وتجهيز: +${Y.TRAINING.skill} · ${Y.TRAINING.cost} مليار`, { off: !!no, why: no })}${boss ? '' : btn('tab', 'staff', 'تعيين مدير')}</div>
<h3>مكافحة التجسس: ${x.guard} من ${Y.MAX_GUARD}</h3><p class="soft">جيرانك يرسلون رجالهم أيضًا. كل مستوى، مع وزارة داخلية قوية، يزيد فرصة القبض عليهم.${x.hits ? ` أصابتك ${x.hits} من عملياتهم حتى الآن.` : ''}</p><div>${btn('guard', '', x.guard >= Y.MAX_GUARD ? 'أعلى مستوى' : `تقوية الحماية · ${Y.guardCost(s)} مليار`, { off: !!wall, why: wall })}</div></section>
<section class="card"><h2>ملفات</h2>${x.ops.map(o => `<p><b>عملية جارية:</b> ${Y.OPS[o.op].name} في ${W.nationOf(o.nation).name} · النتيجة بعد ${I.span(Math.max(1, o.due - s.month))}</p>`).join('')}${x.log.length ? `<ul>${x.log.slice(0, 6).map(l => `<li><b class="${l.won ? 'up' : 'down'}">${Y.OPS[l.op].name}، ${W.nationOf(l.nation).name}</b> ${esc(l.text)}<span class="soft">${date(l.month)}</span></li>`).join('')}</ul>` : x.ops.length ? '' : '<p class="soft">لا عمليات بعد.</p>'}</section></div></div>`;
}

const FRONTS = { army: 'الجيش', forge: 'مصانع السلاح', nuke: 'السلاح النووي', intel: 'المخابرات', world: 'الدول المجاورة' };
function army() {
  const r = G.coupRisk(s), d = s.ministers.security;
  const open = { army: () => barracks(r, d), forge: forgePanel, nuke: arsenalPanel, intel: intelPanel, world: neighbours }[front];
  return `<div class="row">${each(FRONTS, (k, n) => btn('front', k, `${n}${k === 'intel' && s.intel.spies.length ? ` <span class="n">${s.intel.spies.length}</span>` : k === 'forge' && s.forge.offers.length ? ` <span class="n">${s.forge.offers.length}</span>` : ''}`, { cls: 'seg', attr: `aria-pressed="${front === k}"` }))}</div>${warCard()}${open()}`;
}

function barracks(r, d) {
  return `<div class="two"><section class="file"><h2>${r > 55 ? 'خطر الانقلاب حقيقي هذا الشهر' : r > 30 ? 'همسات قلق داخل الثكنات' : 'الجيش يقف خلفك'}</h2><p>${r > 55 ? 'قد يتحرك الضباط في أي شهر. ارفع المعنويات أو غيّر القيادة الآن.' : r > 30 ? 'راقب معنويات العسكريين وولاء وزير الدفاع.' : 'المعنويات جيدة، ووزارة الدفاع لا تشكل خطرًا.'}</p>
<div class="choice" style="border-radius:8px">${bar('خطر الانقلاب', r, { good: -1, unit: '' })}${bar('معنويات العسكريين', s.groups.military, { prev: s.prev?.groups.military })}${bar(`ولاء ${esc(d.name)}، وزارة الدفاع`, d.loyal)}</div></section>
<section class="card"><h2>الجاهزية</h2>${['army', 'threat', 'security'].map(k => bar(METRICS[k].name, s.metrics[k], { ...METRICS[k], prev: s.prev?.metrics[k] })).join('')}<p class="soft">جيش أضعف من 25 مع تهديد فوق 72 قد يعني سقوط الحدود.</p></section></div>
<div class="three"><section class="card"><h3>مناورات عسكرية</h3><p class="soft">تقوي الجيش وتردع الجيران.</p>${action('drill', 'تنفيذ')}</section><section class="card"><h3>زيادة الرواتب</h3><p class="soft">ترفع معنويات العسكريين سريعًا.</p>${action('raise', 'صرف')}</section><section class="card"><h3>تغيير القيادات</h3><p class="soft">يرفع ولاء وزير الدفاع ويضايق الضباط.</p>${action('shuffle', 'توقيع')}</section></div>`;
}

/** A progress bar with its real percentage. */
const gauge = (name, v, note = '') => `<div class="bar" role="progressbar" aria-label="${name}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(v)}"><span>${name}</span><b>${num(v, v > 0 && v < 100 ? 1 : 0, '%')}</b><i style="--w:${v.toFixed(1)}%"></i>${note ? `<span class="soft">${note}</span>` : ''}</div>`;

function currentResearch() {
  const t = TECHS.find(x => x.id === s.research), rate = G.researchPace(s);
  if (!t) return `<section class="file calm"><h2>لا بحث جارٍ الآن</h2><p>اختر بحثًا من القائمة. سرعة علمائك ${num(rate, 1)} نقطة في الشهر.</p></section>`;
  const v = G.progressOf(s, t.id);
  return `<section class="file"><span class="tag">${t.branch}</span><div class="row sp"><h2>${t.name}</h2><b class="huge">${num(v, 1, '%')}</b></div>
<div class="meter" role="progressbar" aria-label="تقدم ${t.name}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(v)}"><i style="width:${v.toFixed(1)}%"></i></div>
<p>${num(s.progress[t.id] ?? 0, 1)} من ${t.cost} نقطة · +${num((rate / t.cost) * 100, 1, '%')} كل شهر · المتبقي ${I.span(G.researchEta(s))}</p><div class="row fund">${action('fund', `تمويل إضافي: +${num(Math.min(100 - v, 1000 / t.cost), 0, '%')}`)}</div></section>`;
}

/** The research chief: who it is, and how they run the lab. */
function chief() {
  const p = G.chiefOf(s), next = G.nextTech(s);
  if (!p) return `<section class="card"><h2>مسؤول إنجاز البحوث</h2><p>عيّن مسؤولًا يسرّع العلماء حتى 75%، ويختار البحث التالي تلقائيًا، ويصرف التمويل كل شهر.</p><div>${btn('chief', '', S.cannotSearch(s, 'research') ?? 'عرض المرشحين', { cls: 'go', off: !!S.cannotSearch(s, 'research') })}</div></section>`;
  const { auto, focus, fund } = s.lab, seg = (v, n, on) => btn('lab', v, n, { cls: 'seg', attr: `aria-pressed="${on}"` });
  return `<section class="card"><div class="row sp"><div><h2>${esc(p.name)}</h2><p class="soft">مسؤول إنجاز البحوث · يزيد السرعة ${num(p.skill / 1.3, 0, '%')} · الولاء ${num(p.loyal)}</p></div><div class="row">${btn('contact', `staff:${p.id}`, 'مراسلة')}${btn('dismissstaff', p.id, 'إعفاء')}</div></div>
<div class="two"><div class="stackd"><h3>اختيار البحث التالي</h3><div class="row">${seg('auto|1', 'تلقائي', auto)}${seg('auto|0', 'أختار بنفسي', !auto)}</div>${picker('focus', 'المجال المفضل', focus, [['all', 'كل المجالات، الأسرع أولًا'], ...[...new Set(TECHS.map(t => t.branch))].map(b => [b, b])])}${next && auto && !s.research ? `<p class="soft">الشهر القادم: ${next.name}</p>` : ''}</div>
<div class="stackd"><h3>التمويل الشهري</h3><div class="row">${[0, 1, 2, 3].map(n => seg(`fund|${n}`, n ? `${n * 8} مليار` : 'بلا تمويل', fund === n)).join('')}</div><p class="soft">كل 8 مليارات تضيف 10 نقاط. يتوقف الصرف إن لم تكفِ الخزينة.</p></div></div></section>`;
}

function researchPage() {
  const branches = [...new Set(TECHS.map(t => t.branch))];
  return `${currentResearch()}
${chief()}
<section class="stackd">${gauge('تقدم البحوث كلها', G.overallProgress(s), `اكتمل ${s.techs.length} من ${TECHS.length} بحثًا`)}<p class="soft">السرعة ${num(G.researchPace(s), 1)} نقطة شهريًا مع التمويل، وترتفع بميزانية وزارة التعليم وكفاءة وزيرها ومستوى التعليم. الانتقال إلى بحث آخر يحفظ ما أُنجز.</p></section>
<div class="two" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))">${branches.map(b => `<section class="card"><h2>${b}</h2>${gauge('تقدم المجال', G.overallProgress(s, b))}${TECHS.filter(t => t.branch === b).map(t => {
    const done = s.techs.includes(t.id), on = s.research === t.id, locked = t.needs && !s.techs.includes(t.needs), v = G.progressOf(s, t.id);
    return `<div class="stackd"><div class="row sp"><div><h3>${t.name}</h3><p class="soft">${t.note} · ${t.cost} نقطة${done || locked ? '' : ` · ${I.span(G.researchEta(s, t.id))}`}</p></div>${done ? '<b class="up">مكتمل 100%</b>' : btn('research', t.id, on ? 'قيد البحث' : locked ? 'يحتاج البحث السابق' : v ? 'متابعة البحث' : 'بدء البحث', { off: on || locked })}</div>${!done && (on || v) ? gauge(on ? 'التقدم' : 'متوقف عند', v) : ''}</div>`;
  }).join('')}</section>`).join('')}</div>`;
}

// ---------- Scenarios, weekly board, successors ----------

const STARS = 'state-sim-stars';
const starBook = () => { try { return JSON.parse(localStorage.getItem(STARS)) ?? {}; } catch { return {}; } };
function keepStars() { const b = starBook(); if (s.stars > (b[s.scenario] ?? 0)) { b[s.scenario] = s.stars; try { localStorage.setItem(STARS, JSON.stringify(b)); } catch { /* storage blocked */ } } }
const stars = n => `<svg class="stars" viewBox="0 0 78 24" role="img" aria-label="${n} من 3 نجوم">${[0, 1, 2].map(i => `<path transform="translate(${i * 26} 0)" d="M12 1l3.2 7.2 7.8.7-5.9 5.2 1.8 7.7-6.9-4.1-6.9 4.1 1.8-7.7L1 8.9l7.800-.7z" fill="${i < n ? '#e0a63a' : 'var(--line)'}"/>`).join('')}</svg>`;
const thisWeek = () => M.weekOf(Date.now());
const day = ms => new Intl.DateTimeFormat('ar', { day: 'numeric', month: 'long', timeZone: 'UTC', numberingSystem: 'latn' }).format(ms);

async function openBoard(force) {
  if (board.state === 'loading' || (board.state !== 'idle' && !force)) return;
  board = { ...board, state: 'loading' }; render();
  const link = board.link ?? await B.openBoard();
  try { board = link ? { ...board, link, state: 'ready', rows: await B.loadRows(link, s?.week ?? thisWeek()) } : { ...board, state: 'off' }; } catch { board = { ...board, link, state: 'error' }; }
  render();
}
async function sendScore() {
  const result = { score: G.score(s), months: s.month }, week = s.week;
  board = { ...board, sent: 'wait' }; render();
  try { const link = board.link ?? await B.openBoard(); if (!link?.id) throw new Error('off'); const better = await B.publish(link, week, result); board = { ...board, link, sent: better ? 'done' : 'lower', state: 'idle' }; } catch { board = { ...board, sent: 'fail' }; }
  render(); if (board.sent !== 'fail') openBoard(true);
}
function boardView(week) {
  const rows = board.rows, body = { idle: '<p class="soft">…</p>', loading: '<p class="soft">تُحمّل النتائج…</p>', off: '<p class="soft">اللوحة المشتركة غير متاحة هنا. ما زال بإمكانك لعب التحدي وتحسين نتيجتك.</p>', error: `<p class="soft">تعذر تحميل النتائج.</p><div>${btn('board', '', 'إعادة المحاولة')}</div>` }[board.state]
    ?? (rows.length ? `<ol class="board">${rows.map((x, i) => `<li class="${x.me ? 'mine' : ''}"><b>${i + 1}</b><span>${esc(x.name)}${x.me ? ' (أنت)' : ''}</span><b>${x.score}</b></li>`).join('')}</ol>` : '<p>لا نتائج بعد هذا الأسبوع. كن أول من يسجل.</p>');
  return `<section class="card"><div class="row sp"><h2>متصدرو الأسبوع</h2><span class="soft">من ${day(M.weekStart(week))} إلى ${day(M.weekStart(week + 1) - 1)}</span></div>${body}</section>`;
}
function sendCard() {
  const m = { wait: 'تُرسل نتيجتك…', done: 'سُجلت نتيجتك في اللوحة.', lower: 'لديك نتيجة أفضل مسجلة هذا الأسبوع، فبقيت كما هي.', fail: 'تعذر تسجيل النتيجة. قد لا تملك صلاحية المشاركة في هذه الصفحة.' }[board.sent];
  return `<section class="card"><h2>نتيجتك: ${G.score(s)} من 100</h2>${m ? `<p>${m}</p>` : '<p class="soft">التسجيل يُظهر اسمك ونتيجتك لكل من يفتح اللعبة.</p>'}${['done', 'lower', 'wait'].includes(board.sent) ? '' : `<div>${btn('sendscore', '', board.sent === 'fail' ? 'إعادة المحاولة' : 'سجّل نتيجتي في اللوحة', { cls: 'go' })}</div>`}</section>${boardView(s.week)}`;
}
function heirView() {
  return `<section class="stackd"><h2>من يجلس على الكرسي بعدك؟</h2><p class="soft">الدولة تبقى كما تركتها: المال والديون والقوانين والمشاريع والحروب، وكل من عاش فيها.</p><div class="three">${M.heirs(s).map(h => btn('succeed', h.id, `<b>${esc(h.name)}</b><span>${esc(h.title)}</span><span class="soft">${esc(h.note)}</span>`, { cls: 'pick' })).join('')}</div></section>
${s.dynasty.length ? `<section class="stackd"><h2>من حكموا قبلك</h2><ul>${s.dynasty.map(d => `<li><b>${esc(d.leader)}</b><span class="soft">${I.span(Math.max(1, d.to - d.from))} · ${ENDINGS[d.end]?.[0] ?? ''} · الإرث ${d.score} من 100</span></li>`).join('')}</ul></section>` : ''}`;
}

// ---------- Playing the opposition ----------

function shadowView() {
  const o = s.shadow, v = O.share(s), d = o.decision, act = (a, val, label, key, money, extra = '') => { const why = O.cannotAct(s, key, money); return btn(a, val, `<b>${label}</b><span class="soft">${money > 0 ? `${money} مليون` : money < 0 ? `+${-money} مليون` : 'بلا مال'}${extra}</span>`, { cls: 'act', off: !!why, why }); };
  const kpi = (n, x, warn) => `<div class="${warn ? 'warn' : ''}"><b>${x}</b><span>${n}</span></div>`;
  return `<header class="view">${cityOf()}<div class="title wrap"><div><h1>${esc(o.name)}</h1><p>زعيم المعارضة في ${esc(s.country.name)} · ${date(s.month)}</p></div>${btn('restart', '', 'الألعاب المحفوظة', { attr: 'style="color:#fff;border-color:#ffffff55"' })}</div>
<div class="wrap kpis">${kpi('تأييدك في الشارع', num(s.rival.support, 0, '%'))}${kpi('تأييد الحاكم', num(G.approval(s), 0, '%'))}${kpi('مصداقيتك', num(o.credit), o.credit < 35)}${kpi('مال الحملة، مليون', num(o.money), o.money < 6)}${kpi('خطر الاعتقال', num(o.heat, 0, '%'), o.heat > 60)}</div></header>
<div class="wrap page"><section class="file"><span class="tag">الانتخابات بعد ${I.span(O.monthsLeft(s))}</span><div class="row sp"><h2>لو صوّت الناس اليوم</h2><b class="huge">${num(v, 0, '%')}</b></div><div class="meter"><i style="width:${v.toFixed(0)}%"></i></div><p>${o.jail ? 'أنت في زنزانة. الشارع يهتف باسمك، ولا تملك إلا الانتظار.' : v >= 50 ? 'أنت في المقدمة. حافظ على مصداقيتك ولا تعطهم سببًا.' : 'تحتاج أكثر من 50%. ابحث عما يؤلم الناس، وتكلم عنه.'}</p></section>
${d ? `<section class="alarm"><span class="tag">قرار الحكومة هذا الشهر</span><h2>${esc(d.title)}</h2><p>اختار الحاكم: <b>${esc(d.label)}</b>. ما موقفك؟ مهاجمة قرار جيد تكلفك مصداقيتك.</p><div class="three">${each(O.REPLIES, (k, n) => { const why = O.cannotAct(s, 'respond', k === 'offer' ? 4 : 0); return btn('respond', k, `<b>${n}</b><span class="soft">${k === 'offer' ? '4 مليون' : 'بلا مال'}</span>`, { cls: 'choice', off: !!why, why }); })}</div></section>` : ''}
<div class="row sp"><h2>تحركاتك</h2><b>بقي ${o.acts} من ${O.ACTS} هذا الشهر</b></div>
<div class="two"><div class="col"><section class="card"><h3>خطاب للناس</h3><p class="soft">اختر ما تتكلم عنه. كلما أصبت ما يؤلمهم فعلًا، زاد أثره.</p><div class="row">${O.topics(s).map(t => { const why = O.cannotAct(s, 'speech', 2); return btn('speech', t.title, t.title, { off: !!why, why }); }).join('')}</div></section>
<section class="card"><h3>على الأرض</h3><div class="lives">${each(O.MOVES_OUT, (k, m) => act('campaign', k, m.name, k, Math.max(0, m.money) || m.money, ` · ${m.note}`))}</div></section></div>
<div class="col"><section class="card"><h3>زيارة فئة</h3>${each(GROUPS, (k, g) => `<div class="stackd">${bar(`رضا ${g.of} عن الحاكم`, s.groups[k])}<div>${act('visitgroup', k, `زيارة ${g.of}`, 'visit', 3)}</div></div>`)}</section></div></div>
<div class="two"><section class="card"><h3>استمالة النواب</h3><p class="soft">مقاعد أقل للحاكم تعني حكومة أضعف.</p>${each(BLOCS, (k, b) => `<div class="stackd">${bar(`دعم ${b.of} للحاكم`, s.blocs[k])}<div>${act('courtbloc', k, `لقاء ${b.of}`, 'bloc', 7)}</div></div>`)}</section>
<section class="card"><h3>حال البلاد</h3>${['economy', 'unemployment', 'inflation', 'health', 'education', 'corruption', 'trust'].map(k => bar(METRICS[k].name, s.metrics[k], { ...METRICS[k], prev: s.prev?.metrics[k] })).join('')}</section></div>
<div class="two"><section class="stackd"><h2>سجل حملتك</h2>${o.log.length ? `<ul>${o.log.slice(0, 8).map(l => `<li>${esc(l.text)} ${l.d ? `<b class="${l.d > 0 ? 'up' : 'down'}">${signed(l.d, 1)}</b>` : ''}<span class="soft">${date(l.month)}</span></li>`).join('')}</ul>` : '<p class="soft">لم تبدأ بعد.</p>'}</section><section class="stackd"><h2>أخبار البلاد</h2><ul>${s.news.slice(0, 6).map(n => `<li>${esc(n.text)}<span class="soft">${date(n.month)}</span></li>`).join('')}</ul></section></div></div>
<div class="foot"><div class="wrap"><p class="soft">المستوى: ${LEVELS[o.level].name}<br>${o.jailed ? `اعتُقلت ${o.jailed === 1 ? 'مرة' : 'مرتين'}. الثالثة تعني المنفى.` : 'كل مهرجان يلفت نظر الأمن.'}</p>${btn('shadownext', '', 'الشهر التالي', { cls: 'go' })}</div></div>`;
}

function ending() {
  const [t, text] = ENDINGS[s.over.type];
  return `<section class="file"><span class="tag">${s.over.win ? 'انتصار' : 'نهاية الحكم'}</span><h2>${t}</h2><p>${text}</p>${s.stars ? stars(s.stars) : ''}<p>${s.shadow ? `قدت المعارضة مدة ${s.month} شهرًا.${s.lastVote ? ` حصلت على ${s.lastVote}% من الأصوات.` : ''}` : `حكمت ${esc(s.country.name)} مدة ${s.month - s.since} شهرًا.`} ${s.shadow ? '' : `تقييم إرثك ${G.score(s)} من 100 على مستوى «${LEVELS[s.level].name}»${s.lastVote ? `، وآخر نتيجة انتخابات ${s.lastVote}%` : ''}.`}</p>${story ? `<div class="story">${story.split('\\n').filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('')}</div>` : ''}<div class="row">${s.shadow ? (s.over.win ? btn('succeed', 'rival', 'استلم الكرسي وابدأ الحكم', { cls: 'go' }) : '') : btn('reel', 0, 'مشاهدة خاتمة عهدك', { cls: 'go' })}${s.mode === 'scenario' ? btn('again', '', 'إعادة السيناريو') : ''}${s.shadow || story || simple || !claude ? '' : btn('narrate', '', waitingFor === 'story' ? 'الراوي يكتب…' : 'خاتمة بقلم راوٍ', { off: !!waitingFor, why: 'الراوي يكتب' })}${btn('fresh', '', 'بدء عهد جديد')}</div></section>
${s.mode === 'weekly' ? sendCard() : ''}${s.shadow ? '' : heirView()}<div class="two"><section class="stackd"><h2>${s.shadow ? 'تأييد الحاكم خلال حملتك' : 'تأييد الشعب خلال حكمك'}</h2>${history()}</section><section class="stackd"><h2>ماذا بقي بعدك</h2>${each(METRICS, (k, d) => bar(d.name, s.metrics[k], d))}</section></div>${s.shadow ? '' : `${badges()}<section class="stackd"><h2>من عاشوا في عهدك</h2>${lives()}</section>`}`;
}

const cityOf = () => scene({ mood: G.approval(s), ...s.metrics, war: !!s.war, crisis: !!s.crisis, building: s.invest.works.some(w => !w.done), port: s.invest.works.some(w => w.done && w.project === 'port'), color: s.country.color, techs: s.techs, mega: Object.entries(s.mega.works).filter(([, w]) => w.opened !== null).map(([k]) => k), rising: Object.entries(s.mega.works).filter(([, w]) => w.opened === null).map(([k]) => k) });

const badge = k => (k === 'office' ? +!!s.crisis + !!s.event + !!s.life.scene : k === 'reports' ? openReports().length : k === 'army' ? +!!s.war + s.intel.spies.length + s.forge.offers.length : k === 'regions' ? Rg.REGIONS.filter(x => !s.regions[x.id].lost && (s.regions[x.id].demand || s.regions[x.id].unrest >= 50)).length : k === 'people' ? G.waiting(s).length : k === 'talk' ? s.demands.length : k === 'staff' ? s.results.filter(r => r.month === s.month).length : k === 'invest' ? greatBadge() + new Set(s.invest.bids.map(b => b.project)).size + s.invest.offers.length : 0);

function gameView() {
  if (s.shadow && !s.over) return shadowView();
  if (s.over && reel !== null) return reelView();
  if (G.cannotTalk(s, contact) === 'جهة غير معروفة') contact = 'economy'; // the offer they spoke for is gone
  const f = G.forecast(s), a = G.approval(s), r = G.coupRisk(s);
  const kpi = (n, v, warn) => `<div class="${warn ? 'warn' : ''}"><b>${v}</b><span>${n}</span></div>`;
  return `<header class="view">${cityOf()}<div class="title wrap"><div><h1>${esc(s.country.name)}</h1><p>${esc(s.country.leader)} · ${date(s.month)}</p></div>${btn('restart', '', 'الألعاب المحفوظة', { attr: 'style="color:#fff;border-color:#ffffff55"' })}</div>
<div class="wrap kpis">${kpi('تأييد الشعب', num(a, 0, '%'), a < 40)}${kpi('الخزينة، مليار', num(s.treasury), s.treasury < 10)}${kpi('الدين، مليار', num(s.debt), s.debt > G.debtLimit(s) * 0.65)}${kpi('النفوذ من 10', num(s.influence, 1), s.influence < 2)}${kpi('خطر الانقلاب', num(r), r > 55)}</div></header>
${s.over ? '' : `<nav><div class="wrap" role="tablist">${each(TABS, (k, n) => btn('tab', k, badge(k) ? `${n} <span class="badge">${badge(k)}</span>` : n, { attr: `role="tab" aria-selected="${k === tab}"` }))}</div></nav>`}
<div class="wrap page">${s.over ? ending() : { office, court: courtPage, ministries, staff, reports: reportsPage, talk, invest, politics, regions: regionsPage, people, army, research: researchPage }[tab]()}</div>
${s.over ? '' : `<div class="foot"><div class="wrap"><p class="soft">${goal()}<br>صافي هذا الشهر <span class="${f.net <= -0.05 ? 'down' : 'up'}">${signed(f.net, 1)} مليار</span></p>${btn('next', '', s.event ? 'احسم الملف أولًا' : 'الشهر التالي', { cls: 'go' })}</div></div>`}`;
}

const whoFields = pick => `<fieldset><legend>من أنت؟</legend><div class="two" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))"><label>اسمك ولقبك<input id="leader" maxlength="30" placeholder="الرئيس" value="${esc(draft.leader)}"></label><div class="row">${pick('look', 'man', '<b>رجل</b>')}${pick('look', 'woman', '<b>امرأة</b>')}</div></div></fieldset>`;
function scenarioSetup(pick) {
  const book = starBook();
  return `<fieldset><legend>اختر السيناريو</legend><div class="letters">${M.SCENARIOS.map(x => pick('scenario', x.id, `<span class="row sp"><b>${x.name}</b>${stars(book[x.id] ?? 0)}</span><span>${x.text}</span><span class="up">الهدف: ${x.goal}</span><span class="soft">${I.span(x.months)} · ${x.hard}${x.atEnd ? ' · يُحسب في آخر يوم' : ''}</span>`)).join('')}</div></fieldset>${whoFields(pick)}`;
}
function weeklySetup(pick) {
  const w = thisWeek(), c = M.challenge(w), p = PRESETS.find(x => x.id === c.preset);
  return `<div class="two"><section class="card"><h2>${p.name}</h2><p>${p.note}</p><p><b>السر:</b> ${SECRETS[c.secret].truth}</p><p class="soft">المستوى صعب، والخزينة كما هي. الأحداث والأزمات نفسها لكل اللاعبين، وتتغير كل اثنين. العب كما تشاء من المرات، وتُحسب أفضل نتيجة.</p></section>${boardView(w)}</div>${whoFields(pick)}`;
}
const shadowSetup = pick => `<fieldset><legend>في أي دولة تعارض؟</legend><div class="three">${PRESETS.map(x => pick('preset', x.id, `<b><span class="dot" style="--c:${x.color}"></span> ${x.name}</b><span class="soft">${x.note}</span>`)).join('')}</div></fieldset><fieldset><legend>مستوى الصعوبة</legend><div class="four">${each(LEVELS, (k, l) => pick('level', k, `<b>${l.name}</b>`))}</div></fieldset>${whoFields(pick)}`;

/** Saved games on the start page. */
function shelfCard() {
  const games = shelfOf(); if (!games.some(Boolean)) return '';
  return `<section class="stackd"><h2>ألعابك المحفوظة</h2><div class="three">${games.map((g, i) => { const n = i + 1; if (!g) return `<section class="card empty"><h3>خانة ${n}</h3><p class="soft">فارغة. اللعبة القادمة تُحفظ في أول خانة فارغة.</p></section>`; return `<section class="card"><div><h3><span class="dot" style="--c:${g.country.color}"></span> ${esc(g.shadow ? g.shadow.name : g.country.leader)}</h3><p class="soft">${esc(g.country.name)} · ${MODES[g.mode].name}</p></div><p>${g.over ? `<b>${g.over.win ? 'انتهت بانتصار' : 'انتهت'}</b>` : `${date(g.month)} · التأييد ${num(G.approval(g), 0, '%')}`}</p><div class="row">${btn('open', n, g.over ? 'فتح الخاتمة' : 'متابعة', { cls: 'go' })}${btn('dropslot', n, dropping === n ? 'تأكيد الحذف نهائيًا' : 'حذف')}</div></section>`; }).join('')}</div></section>`;
}

function setupView() {
  const pick = (f, k, body) => btn('pick', `${f}|${k}`, body, { cls: 'pick', attr: `aria-pressed="${draft[f] === k}"` });
  const p = PRESETS.find(x => x.id === draft.preset);
  return `<header class="poster">${scene({ mood: 75, economy: 70, services: 70, color: p?.color ?? draft.color })}</header>
<div class="wrap setup"><div><h1>كرسي الحكم</h1><p>قُد دولة خيالية شهرًا بعد شهر: وزراء يتصارعون، وجيش يراقبك، وناس ينتظرون قراراتك.</p></div>
${shelfCard()}
<fieldset><legend>كيف تريد أن تلعب؟</legend><div class="three">${each(MODES, (k, g) => pick('mode', k, `<b>${g.name}</b><span class="soft">${g.note}</span>`))}</div>${draft.mode === 'vision' ? `<div class="three">${each(VISIONS, (k, g) => pick('vision', k, `<b>${g.name}</b><span class="soft">${g.goal}</span>`))}</div>` : ''}</fieldset>
${draft.mode === 'scenario' ? scenarioSetup(pick) : draft.mode === 'weekly' ? weeklySetup(pick) : draft.mode === 'shadow' ? shadowSetup(pick) : `<fieldset><legend>اختر دولتك</legend><div class="four">${pick('preset', 'custom', '<b>دولة من تصميمك</b><span class="soft">أنت تحدد الاسم والعلم ونظام الحكم والمورد.</span>')}${PRESETS.map(x => pick('preset', x.id, `<b><span class="dot" style="--c:${x.color}"></span> ${x.name}</b><span>صعوبة ${x.level}</span><span class="soft">${x.note}</span>`)).join('')}</div></fieldset>
${p ? '' : `<fieldset><legend>صمم الدولة</legend><div class="two" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))"><label>اسم الدولة<input id="name" maxlength="30" placeholder="دولتي" value="${esc(draft.name)}"></label><label>اسم الحاكم ولقبه<input id="leader" maxlength="30" placeholder="الرئيس" value="${esc(draft.leader)}"></label></div>
<p>لون العلم</p><div class="row">${COLORS.map(([c, n]) => btn('pick', `color|${c}`, '', { cls: 'sw', attr: `style="--c:${c}" aria-label="${n}" aria-pressed="${draft.color === c}"` })).join('')}</div>
<p>نظام الحكم</p><div class="three">${each(GOVS, (k, g) => pick('gov', k, `<b>${g.name}</b><span class="soft">${g.note}</span>`))}</div>
<p>المورد الرئيسي</p><div class="three">${each(RESOURCES, (k, g) => pick('resource', k, `<b>${g.name}</b><span class="soft">${g.note}</span>`))}</div></fieldset>`}

<fieldset><legend>من أنت؟</legend><div class="three">${pick('look', 'man', '<b>رجل</b><span class="soft">زوجتك ليلى، وولداك كريم وجنى.</span>')}${pick('look', 'woman', '<b>امرأة</b><span class="soft">زوجك آدم، وولداك كريم وجنى.</span>')}</div></fieldset>
<fieldset><legend>ما السر الذي تخفيه؟</legend>${secretPicker(draft.secret, 'pick')}</fieldset>
<fieldset><legend>مستوى الصعوبة</legend><div class="four">${each(LEVELS, (k, l) => pick('level', k, `<b>${l.name}</b><span class="soft">${l.note}</span>`))}</div></fieldset>
<fieldset><legend>خزينة البداية</legend><div class="three">${pick('purse', 'vast', '<b>خزينة هائلة</b><span class="soft">100,000 مليار. افعل ما تشاء.</span>')}${pick('purse', 'grant', '<b>رصد افتتاحي</b><span class="soft">1000 مليار لأي دولة تختارها.</span>')}${pick('purse', 'own', `<b>خزينة الدولة كما هي</b><span class="soft">${p ? p.start.treasury : 50} مليار. تحدٍّ أصعب.</span>`)}</div></fieldset>
`}
<div>${Z.freeSlot(shelfOf()) ? '' : '<p class="down">الخانات الثلاث فيها ألعاب جارية. احذف واحدة من أعلى الصفحة لتبدأ لعبة جديدة.</p>'}${btn('start', '', draft.mode === 'shadow' ? 'ابدأ الحملة' : draft.mode === 'weekly' ? 'ابدأ التحدي' : 'تولي الحكم', { cls: 'go', off: !Z.freeSlot(shelfOf()), why: 'احذف لعبة محفوظة أولًا', attr: 'style="font-size:20px;padding:12px 40px"' })}</div></div>`;
}

function render() {
  const f = document.activeElement?.closest?.('[data-a]');
  const sel = f && (f.dataset.f ? `[data-f="${f.dataset.f}"]` : `[data-a="${f.dataset.a}"][data-v="${CSS.escape(f.dataset.v)}"]`);
  const el = document.activeElement, box = el?.tagName === 'TEXTAREA' && [el.id, el.selectionStart, el.selectionEnd];
  const strips = () => [...app.querySelectorAll('nav .wrap, .chips')], at = strips().map(x => x.scrollLeft);
  app.innerHTML = s ? gameView() : setupView();
  if (sel) app.querySelector(sel)?.focus({ preventScroll: true });
  const field = box && document.getElementById(box[0]);
  if (field) { field.focus({ preventScroll: true }); field.setSelectionRange(box[1], box[2]); }
  strips().forEach((x, i) => { x.scrollLeft = at[i] ?? 0; });
  const log = document.getElementById('thread'); if (log) log.scrollTop = log.scrollHeight;
}

function save() { if (s) Z.saveSlot(store, slot, s); }
/** The three saved games, read once each time the start page opens. */
const shelfOf = () => (shelf ??= Z.SLOTS.map(n => G.loadSave(Z.loadSlot(store, n))));
function toast(t) { say.textContent = t; clearTimeout(timer); timer = setTimeout(() => { say.textContent = ''; }, 2600); }

function reset() { shelf = null; dropping = 0; region = 'capital'; opened = ''; house = 'gov'; nuke = { make: 1, send: 1, at: '', sure: false }; spyAt = 'castor'; sector = 'state'; post = 'finance'; front = 'army'; gun = { type: 'armour', make: 1, use: 1 }; tab = 'office'; contact = 'economy'; agent = 'economy'; room = 'life'; topic = ''; words = ''; reel = null; story = null; issueNo = 0; menu = null; dossier = { id: null, filter: 'open', box: '', edit: null, author: 'economy' }; boxes = {}; waitingFor = null; fault = ''; era += 1; }

// What each choice list changes.
const PICKED = {
  docauthor: v => { dossier.author = v; },
  docdo: v => { const [kind, x] = v.split(':'); s = P.revise(s, dossier.id, { do: { [kind]: x }, by: 'you' }); toast('تغيرت التوصية'); },
  agent: v => { agent = v; },
  focus: v => { s = G.setLab(s, { focus: v }); },
  domain: v => { draft.domain = v; },
};

const go = {
  menu: v => { menu = menu === v ? null : v; return 'menu'; },
  option: v => { const at = v.indexOf('|'); PICKED[v.slice(0, at)](v.slice(at + 1)); },
  tab: v => { tab = v; },
  contact: v => { contact = v; fault = ''; const from = tab; tab = 'talk'; if (from !== 'talk') return 'chat'; },
  send: () => { send(contact, boxes[contact] ?? ''); },
  quick: v => { send(contact, v); },
  demand: v => { const d = s.demands.find(x => x.id === +v); if (!d) return; contact = d.post; send(d.post, `نفّذ هذا المطلب: ${d.title}`, d.id); return 'chat'; },
  agent: v => { agent = v; const from = tab; tab = 'staff'; if (from !== 'staff') return 'agent'; },
  search: v => { s = S.search(s, v); return 'top'; },
  invent: () => { s = S.search(s, { title: draft.post, domain: draft.domain }); draft.post = ''; return 'top'; },
  crisis: v => { s = D.answerCrisis(s, +v); toast(s.crisis ? 'نُفذ الإجراء' : s.news[0].text); },
  warplan: v => { s = W.setPlan(s, v); },
  arm: () => { s = W.arm(s); toast(s.news[0].text); },
  truce: () => { s = W.truce(s); toast(s.news[0].text); },
  count: v => { const [k, d] = v.split('|'), [box, key, most] = COUNTS[k], max = Math.max(1, most()), o = box(); o[key] = d === 'max' ? max : Math.min(max, Math.max(1, o[key] + +d)); nuke.sure = false; },
  house: v => { house = v; },
  nominate: () => { s = V.nominate(s); },
  confirmpm: v => { s = V.confirm(s, +v); toast(s.news[0].text); },
  powers: v => { s = V.setPowers(s, v); toast(`صلاحيات رئيس الوزراء: ${V.POWERS[v].name}`); },
  honour: () => { s = V.honour(s); toast(s.news[0].text); },
  blamepm: () => { s = V.blame(s); toast(s.news[0].text); },
  sackpm: () => { s = V.dismiss(s); toast(s.news[0].text); },
  invite: v => { s = V.invite(s, v); toast(s.news[0].text); },
  expel: v => { s = V.expel(s, v); toast(s.news[0].text); },
  meet: v => { const [b, k] = v.split('|'); s = V.meet(s, b, k); toast(s.news[0].text); },
  snap: () => { s = V.snap(s); toast(s.news[0].text); },
  delegate: () => { s = G.delegate(s); toast(s.news[0].text); return s.over ? 'file' : undefined; },
  nation: v => { s = J.setFocus(s, v); toast(`الأولوية الوطنية: ${J.FOCUS[v].name}`); },
  autowork: v => { s = J.setAuto(s, v === '1'); toast(s.agenda.auto ? 'يختار الوزراء برامجهم وينفذونها' : 'لن يبدأ الوزراء شيئًا إلا بتكليفك'); },
  givejob: v => { const [p, id] = v.split('|'); s = J.give(s, p, id); toast(`كُلّف ${s.ministers[p].name}: ${J.jobOf(s, p).title}`); },
  stopjob: v => { s = J.stop(s, v); toast('توقف البرنامج'); },
  post: v => { post = v; return 'post'; },
  sector: v => { sector = v; post = inSector(v)[0]; },
  allbudget: v => { for (const k of inSector(sector)) s = G.setBudget(s, k, Math.min(10, Math.max(0, s.budget[k] + +v))); toast(`ميزانيات القطاع: ${SECTORS[sector]}`); },
  front: v => { front = v; },
  gun: v => { gun = { type: v, make: 1, use: 1 }; return 'gun'; },
  forge: () => { const { type, make } = gun; s = K.make(s, type, make); gun.make = 1; toast(`${K.TYPES[type].name}: ${make} على خط الإنتاج`); },
  unmake: v => { s = K.cancel(s, +v); toast('أُلغي الطلب'); },
  enlarge: () => { s = K.expand(s); toast(s.news[0].text); },
  develop: () => { s = K.develop(s, gun.type); toast('بدأ المهندسون التصميم الجديد'); },
  deploy: () => { s = K.deploy(s, gun.type, gun.use); gun.use = 1; toast(`${s.news[0].text}. الجبهة الآن ${signed(s.war.front)}`); },
  sell: v => { s = K.sell(s, gun.type, gun.make, v); toast(s.news[0].text); },
  dealyes: v => { s = K.accept(s, +v); toast(s.news[0].text); },
  dealno: v => { s = K.refuse(s, +v); toast('رُفض العرض'); },
  handover: v => { s = K.deliver(s, +v); toast(s.news[0].text); },
  threaten: () => { s = A.threaten(s, nuke.at); nuke.sure = false; toast(s.news.find(n => n.text.includes(W.nationOf(nuke.at).name)).text); },
  plant: () => { s = Y.plant(s, spyAt); toast(`شبكتك هناك الآن ${s.intel.net[spyAt]} من ${Y.MAX_NET}`); },
  guard: () => { s = Y.guardUp(s); toast(`مكافحة التجسس الآن ${s.intel.guard} من ${Y.MAX_GUARD}`); },
  spyfate: v => { const [id, how] = v.split('|'); s = Y.settle(s, +id, how); toast(s.news[0].text); },
  build: () => { s = A.build(s, nuke.make); nuke.make = 1; toast(s.news[0].text); },
  aim: v => { nuke.at = v; nuke.sure = false; },
  strike: () => { if (!nuke.sure) { nuke.sure = true; return; } s = A.strike(s, nuke.at, nuke.send); nuke = { make: 1, send: 1, at: '', sure: false }; toast(s.news[0].text); return 'top'; },
  spyat: v => { spyAt = v; },
  launch: v => { const [id, k] = v.split('|'); s = Y.launch(s, id, k); toast('انطلق رجالك. النتيجة بعد شهرين'); },
  train: () => { s = Y.train(s); toast(`كفاءة الجهاز الآن ${Math.round(s.intel.skill)}`); },
  tribute: v => { const [id, k] = v.split('|'); s = W.setTribute(s, id, +k); toast(s.news[0].text); },
  deal: v => { const [id, k] = v.split('|'); s = W.deal(s, id, k); toast(s.news[0].text); if (k === 'declare') return 'top'; },
  face: v => { s = D.faceRival(s, v); toast(s.news[0].text); },
  level: v => { s = G.setLevel(s, v); toast(`المستوى الآن: ${LEVELS[v].name}`); },
  dossier: v => { dossier.id = +v; dossier.edit = null; dossier.box = ''; fault = ''; const from = tab; tab = 'reports'; if (from !== 'reports') dossier.filter = P.reportOf(s, v)?.status ?? 'all'; return 'doc'; },
  docfilter: v => { dossier.filter = v; dossier.id = null; dossier.edit = null; },
  request: () => { s = G.requestReport(s, dossier.author); dossier.id = s.reports[0].id; dossier.filter = 'open'; dossier.edit = null; toast('وصل التقرير'); return 'doc'; },
  docedit: v => { dossier.edit = P.reportOf(s, v).text; },
  doccancel: () => { dossier.edit = null; },
  docsave: v => { s = P.revise(s, v, { text: dossier.edit, by: 'you' }); dossier.edit = null; toast('حُفظت النسخة الجديدة'); },
  restore: v => { const [id, n] = v.split('|'); s = P.restore(s, id, n); toast('استُعيدت النسخة'); },
  reopen: v => { s = G.reopen(s, v); dossier.filter = 'open'; },
  docsend: v => { askAuthor(v, dossier.box); },
  docask: v => { askAuthor(dossier.id, v); },
  copydoc: v => { navigator.clipboard.writeText(plainReport(P.reportOf(s, v))).then(() => toast('نُسخ التقرير'), () => toast('تعذر النسخ من هذا المتصفح')); },
  room: v => { const from = tab; room = v; fault = ''; tab = 'court'; if (from !== 'court') return 'top'; },
  care: v => { s = L.care(s, v); toast(s.life.log[0].text); },
  live: v => { s = L.live(s, +v); toast('مضت اللحظة، وبقي أثرها'); },
  secret: v => { s = L.chooseSecret(s, v); toast('صار الماضي جزءًا من اللعبة'); },
  look: v => { s = { ...s, life: { ...s.life, look: v } }; },
  topic: v => { go.convene(v); },
  convene: v => { const q = (v || topic).trim(); if (!q) { toast('اكتب القضية أولًا'); return; } const why = F.cannotMeet(s); if (why) { toast(why); return; } step('council', () => consult(F.councilPrompt(s, T.facts(s), T.STYLE, q), F.readDebate, () => F.offlineDebate(s, q)), d => { s = F.openCouncil(s, q, d); topic = ''; }); },
  speakup: () => { const q = words.trim(); if (!q || !s.council) return; words = ''; step('council', () => consult(F.councilPrompt(s, T.facts(s), T.STYLE, s.council.topic, q), x => F.readDebate(x, false), () => F.offlineAnswer(s, q)), d => { s = F.speakCouncil(s, q, d); }, () => { words ||= q; }); },
  decide: v => { s = F.decide(s, +v); toast(s.news[0].text); },
  endcouncil: () => { s = F.closeCouncil(s); },
  summit: v => { s = F.openSummit(s, v); words = ''; },
  summitsay: () => { const q = words.trim(); if (!q || !s.summit) return; words = ''; step('summit', () => consult(F.summitPrompt(s, T.facts(s), T.STYLE, q), F.readSummit, () => F.offlineSummit(s, q)), o => { s = F.talkSummit(s, q, o); }, () => { words ||= q; }); },
  offer: v => { const q = `أقترح عليك: ${F.TERMS[v].name}.`; step('summit', () => consult(F.summitPrompt(s, T.facts(s), T.STYLE, q), F.readSummit, () => F.offlineSummit(s, q)), o => { s = F.talkSummit(s, q, { ...o, offer: v }); }); },
  endsummit: () => { s = F.closeSummit(s); toast('انتهت القمة'); },
  issue: v => { issueNo = +v; },
  editorial: v => { const p = s.papers.find(x => x.no === +v); step('paper', () => consult(N.longPrompt(s, p, T.facts(s)), x => String(x).trim().slice(0, 1800) || null, () => null, true), long => { s = { ...s, papers: s.papers.map(x => (x.no === p.no ? { ...x, long } : x)) }; }); },
  reel: v => { reel = v === '' ? null : +v; scrollTo(0, 0); },
  narrate: () => { step('story', () => consult(N.epiloguePrompt(s, T.facts(s)), x => String(x).trim().slice(0, 3000) || null, () => null, true), x => { story = x; }); },
  board: () => { openBoard(true); },
  sendscore: () => { sendScore(); },
  again: () => { s = G.newScenario(s.scenario, { seed: crypto.getRandomValues(new Int32Array(1))[0], leader: s.country.leader, look: s.life.look }); reset(); scrollTo(0, 0); },
  succeed: v => { s = M.succeed(s, v, G.score(s)); reset(); toast(`عهد جديد: ${s.country.leader}`); scrollTo(0, 0); },
  campaign: v => { s = O.move(s, v); toast(s.shadow.log[0].text); },
  speech: v => { s = O.speech(s, v); toast(s.shadow.log[0].text); },
  visitgroup: v => { s = O.visitGroup(s, v); toast(s.shadow.log[0].text); },
  courtbloc: v => { s = O.courtBloc(s, v); toast(s.shadow.log[0].text); },
  respond: v => { s = O.respond(s, v); toast(s.shadow.log[0].text); },
  shadownext: () => { s = O.shadowMonth(s); if (s.over) scrollTo(0, 0); else toast(date(s.month)); return s.over ? undefined : 'up'; },
  follow: v => {
    const d = s.reports.find(x => x.id === +v)?.do;
    s = G.follow(s, v);
    if (d.tab) { tab = d.tab; if (d.tab === 'invest') desk = 'revenue'; return 'top'; }
    toast(`نُفّذت التوصية: ${P.doName(d)}`);
  },
  ignore: v => { s = G.ignore(s, v); },
  chief: () => { s = S.search(s, 'research'); tab = 'staff'; return 'top'; },
  lab: v => { const [k, x] = v.split('|'); s = G.setLab(s, k === 'auto' ? { auto: x === '1' } : { fund: +x }); },
  hirebest: v => { s = S.appointBest(s, v); const p = s.staff.at(-1); toast(`${p.title}: ${p.name}، كفاءة ${p.skill}`); },
  fillall: () => { s = S.fillAll(s); toast(s.news[0].text); },
  reviewteam: () => { s = S.reviewTeam(s); toast(s.news[0].text); },
  hireby: v => { s = S.setHiring(s, { by: v }); },
  hireauto: v => { s = S.setHiring(s, { auto: v === '1' }); toast(s.hiring.auto ? 'سيملأ الديوان المناصب الشاغرة كل شهر' : 'توقف التعيين التلقائي'); },
  endsearch: () => { s = S.endSearch(s); },
  hire: v => { s = S.hire(s, +v); agent = `staff:${s.staff.at(-1).id}`; toast(s.news[0].text); },
  dismissstaff: v => { s = S.dismissStaff(s, v); toast(s.news[0].text); },
  assign: v => { s = S.assign(s, agent, v); toast(s.news[0].text); return 'top'; },
  recall: v => { s = S.recall(s, v); toast(s.news[0].text); },
  desk: v => { desk = v; tab = 'invest'; },
  vat: v => { s = R.setLevy(s, 'vat', +v); toast(+v ? `ضريبة القيمة المضافة الآن ${R.vatRate(s)}%` : 'أُلغيت ضريبة القيمة المضافة'); },
  levy: v => { const [id, n] = v.split('|'); s = R.setLevy(s, id, +n); },
  found: v => { s = R.found(s, v); toast(s.news[0].text); },
  expand: v => { s = R.expand(s, v); toast(s.news[0].text); },
  foundwith: v => { s = R.found(s, v, 'partner'); toast(s.news[0].text); },
  expandwith: v => { s = R.expand(s, v, 'partner'); toast(s.news[0].text); },
  buyback: v => { s = R.buyBack(s, v); toast(s.news[0].text); },
  policy: v => { s = R.setPolicy(s, ...v.split('|')); },
  sellfirm: v => { s = R.sellFirm(s, v); toast(s.news[0].text); },
  deposit: v => { s = R.deposit(s, +v); toast(`أُودع ${v} مليار في الصندوق`); },
  withdraw: v => { s = R.withdraw(s, +v); toast(`عاد ${v} مليار إلى الخزينة`); },
  plan: v => { s = R.setPlan(s, v); },
  tender: v => { s = I.tender(s, v); toast('طُرحت المناقصة'); },
  vet: v => { s = I.vet(s, v); },
  ask: v => {
    const [id, kind] = v.split('|'), b = s.invest.bids.find(x => x.id === +id);
    s = I.negotiate(s, id, { price: { price: b.price * 0.88 }, months: { months: b.months - 2 }, hiring: { hiring: true }, share: { share: 10 } }[kind]);
    toast(s.invest.bids.find(x => x.id === +id)?.answer ?? s.news[0].text);
  },
  sign: v => { const [id, model] = v.split('|'); s = I.sign(s, id, model); toast(s.news[0].text); },
  dismiss: v => { s = I.dismiss(s, v); },
  cancelwork: v => { s = I.cancel(s, v); toast(s.news[0].text); },
  float: v => { s = I.float(s, v); toast(s.news[0].text); },
  accept: v => { s = I.accept(s, v); toast(s.news[0].text); },
  haggle: v => { const n = s.invest.offers.length, was = s.invest.offers.find(o => o.id === +v)?.monthly; s = I.haggle(s, v); toast(s.invest.offers.length < n ? s.news[0].text : s.invest.offers.find(o => o.id === +v).monthly > was ? 'وافق المشتري على سعر أعلى' : 'رفض المشتري رفع السعر، والعرض قائم'); },
  revoke: v => { s = G.revoke(s, +v); toast('أُلغي الأمر'); },
  pick: v => { const [k, x] = v.split('|'); draft[k] = x; if (k === 'mode' && x === 'shadow' && draft.preset === 'custom') draft.preset = 'riwa'; if (k === 'mode' && x === 'weekly') openBoard(); },
  start: () => { const free = Z.freeSlot(shelfOf()); if (!free) return; slot = free; Z.setActive(store, slot); const seed = crypto.getRandomValues(new Int32Array(1))[0], { leader, look, mode } = draft; s = mode === 'scenario' ? G.newScenario(draft.scenario, { seed, leader, look }) : mode === 'weekly' ? G.newWeekly(thisWeek(), { leader, look }) : mode === 'shadow' ? O.newShadow({ name: leader, level: draft.level, preset: draft.preset === 'custom' ? 'riwa' : draft.preset, seed }) : G.newGame({ ...draft, seed }); reset(); scrollTo(0, 0); },
  restart: () => { s = null; reset(); scrollTo(0, 0); },
  open: v => { const g = shelfOf()[+v - 1]; if (!g) return; slot = +v; Z.setActive(store, slot); reset(); s = g; scrollTo(0, 0); },
  dropslot: v => { if (dropping !== +v) { dropping = +v; return 'keep'; } Z.clearSlot(store, +v); shelf = null; dropping = 0; toast('حُذفت اللعبة'); },
  jump: v => {
    const [page, part] = v.split(':'), into = { politics: x => { house = x; }, army: x => { front = x; }, invest: x => { desk = x; }, court: x => { room = x; }, regions: x => { region = x; } }[page];
    tab = page; if (part) into?.(part); return page === 'office' && part ? `spot-${part}` : 'top';
  },
  briefauto: v => { setPref('brief', v === '1'); toast(v === '1' ? 'يُفتح الموجز في بداية كل شهر' : 'تبقى في صفحتك عند بداية الشهر'); },
  guided: () => { setPref('guided', true); },
  region: v => { region = v; return 'region'; },
  fundregion: v => { const [id, n] = v.split('|'); s = Rg.setFund(s, id, +n); },
  regionstep: v => { const [id, k] = v.split('|'); s = Rg.act(s, id, k); toast(s.news[0].text); },
  demandyes: v => { s = Rg.answer(s, v, true); toast(s.news[0].text); },
  demandno: v => { s = Rg.answer(s, v, false); toast(s.news[0].text); },
  newgovernor: v => { s = Rg.newGovernor(s, v); toast(s.news[0].text); },
  autonomy: v => { s = Rg.setAutonomy(s, v, !s.regions[v].autonomy); toast(s.news[0].text); },
  reunite: v => { s = Rg.reunite(s, v); toast(s.news[0].text); },
  groundbreak: v => { s = X.launch(s, v); toast(s.news[0].text); return 'top'; },
  pace: v => { const [id, k] = v.split('|'); s = X.setPace(s, id, k); },
  sitepause: v => { s = X.pause(s, v); },
  sitedrop: v => { if (opened !== v) { opened = v; return; } s = X.drop(s, v); opened = ''; toast(s.news[0].text); },
  siteanswer: v => { const [id, i] = v.split('|'); s = X.answer(s, id, +i); toast(s.news[0].text); },
  ribbon: v => { const [id, i] = v.split('|'); s = X.open(s, id, +i); toast(s.news[0].text); return 'top'; },
  fresh: () => { s = null; reset(); scrollTo(0, 0); },
  choose: v => { s = G.choose(s, +v); if (s.over) return 'file'; toast('نُفّذ قرارك'); },
  reply: v => { const [id, i] = v.split('|'); s = G.reply(s, id, +i); toast(`وصل ردك إلى ${who(id).name}`); },
  budget: v => { const [k, n] = v.split('|'); s = G.setBudget(s, k, +n); },
  tax: v => { s = G.setTax(s, +v.split('|')[1]); },
  research: v => { s = G.research(s, v); },
  act: v => { const [id, arg] = v.split('|'); s = G.act(s, id, arg); if (!s.over) toast(id === 'propose' || id === 'spy' ? s.news[0].text : 'تم'); },
  next: () => {
    if (s.event) { tab = 'office'; return 'file'; }
    s = G.nextMonth(s);
    if (s.crisis?.since === s.month || (s.war && s.war.since === s.month)) { tab = 'office'; toast(s.news[0].text); return 'top'; }
    if (s.over) { if (s.stars) keepStars(); board = { ...board, sent: '', state: 'idle' }; if (s.mode === 'weekly') openBoard(true); reel = 0; tab = 'office'; scrollTo(0, 0); return; }
    if (s.life.scene?.month === s.month && !s.event) { tab = 'office'; return 'top'; }
    if (prefs().brief !== false) { tab = 'office'; toast(date(s.month)); return 'top'; }
    if (s.event) { tab = 'office'; return 'file'; }
    toast(date(s.month));
  },
};

app.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  if (b.ariaDisabled === 'true' || b.getAttribute('aria-disabled') === 'true') {
    const label = b.innerText.trim().replace(/\s+/g, ' ');
    toast(b.dataset.why || (label.length > 3 ? `غير متاح الآن: ${label}` : 'وصلت إلى الحد'));
    return;
  }
  let r;
  try { r = go[b.dataset.a](b.dataset.v); } catch (err) { toast(err.message); }
  if (r !== 'keep') dropping = 0;
  if (r !== 'menu') menu = null;
  render(); save();
  if (r === 'file') (document.getElementById('file') ?? app.querySelector('.file'))?.scrollIntoView({ block: 'center' });
  if (b.dataset.a === 'option') app.querySelector(`[data-f="menu-${b.dataset.v.split('|')[0]}"]`)?.focus({ preventScroll: true });
  if (r === 'up') app.querySelector('.kpis')?.scrollIntoView({ block: 'start' });
  if (r === 'doc') document.getElementById('doc')?.scrollIntoView({ block: 'start' });
  if (r === 'top') app.querySelector('nav')?.scrollIntoView({ block: 'start' });
  if (r === 'post' && innerWidth < 861) document.getElementById('minister')?.scrollIntoView({ block: 'start' });
  if (r === 'gun' && innerWidth < 861) document.getElementById('gun')?.scrollIntoView({ block: 'start' });
  if (r === 'region' && innerWidth < 861) document.getElementById('region')?.scrollIntoView({ block: 'start' });
  if (r?.startsWith?.('spot-')) app.querySelector({ 'spot-file': '#file', 'spot-crisis': '.alarm', 'spot-home': '.scene' }[r])?.scrollIntoView({ block: 'center' });
  if (r === 'agent') app.querySelector('[data-f=menu-agent]')?.scrollIntoView({ block: 'center' });
  if (r === 'chat') app.querySelector('.chat')?.scrollIntoView({ block: 'start' });
});
app.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('g[data-a]')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); return; }
  if (e.key === 'Escape' && menu) { const id = menu; menu = null; render(); app.querySelector(`[data-f="menu-${id}"]`)?.focus(); return; }
  if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
  if (e.target.id === 'box') { e.preventDefault(); send(contact, e.target.value); }
  if (e.target.id === 'topic') { e.preventDefault(); go.convene(''); }
  if (e.target.id === 'words') { e.preventDefault(); if (s.summit && room === 'summit') go.summitsay(); else go.speakup(); }
  if (e.target.id === 'docbox') { e.preventDefault(); askAuthor(dossier.id, e.target.value); }
});
app.addEventListener('input', e => { if (e.target.id === 'box') boxes[contact] = e.target.value; if (e.target.id === 'topic') topic = e.target.value; if (e.target.id === 'words') words = e.target.value; if (e.target.id === 'docbox') dossier.box = e.target.value; if (e.target.id === 'docedit') dossier.edit = e.target.value; if (e.target.id in draft) draft[e.target.id] = e.target.value; });

function boot(d) {
  slot = d?.slot ?? slot; s = G.loadSave(d?.s ?? Z.loadSlot(store, slot));
  if (d?.draft) draft = { ...draft, ...d.draft };
  if (d?.tab in TABS) tab = d.tab;
  if (s && d?.contact && !G.cannotTalk(s, d.contact)) contact = d.contact;
  if (d?.boxes) boxes = { ...d.boxes };
  if (d?.dossier) dossier = { ...dossier, ...d.dossier };
  render();
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ s, slot, tab, draft, contact, boxes, dossier }));
if (hot?.ready) hot.ready(boot); else boot(hot?.data ?? {});
window.claude?.use?.('sample').then(ask => { claude = ask; if (s && tab === 'talk') render(); }).catch(() => { /* stays in the simple mode */ });
