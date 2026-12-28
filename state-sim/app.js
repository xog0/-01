import * as G from './engine.js';
import { POSTS, METRICS, GROUPS, GOVS, RESOURCES, PRESETS, VISIONS, MODES, TECHS, BLOCS, LAWS, CITIZENS } from './data.js';
import { scene } from './scene.js';

const KEY = 'state-sim-save';
const COLORS = [['#0f766e', 'أخضر مزرق'], ['#b4234a', 'قرمزي'], ['#6d3fc0', 'بنفسجي'], ['#1d5fa8', 'أزرق'], ['#c2620c', 'برتقالي']];
const TABS = { office: 'المكتب', ministries: 'الوزارات', politics: 'البرلمان', people: 'الشعب', army: 'الجيش', research: 'الأبحاث' };
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const ENDINGS = {
  bankrupt: ['أفلست الدولة', 'تجاوز الدين الحد الذي يقبله أي مقرض، وتولى الدائنون إدارة الخزينة.'],
  revolution: ['ثورة في الشوارع', 'ثلاثة أشهر من الغضب الشديد انتهت بدخول الناس إلى القصر.'],
  coup: ['انقلاب عسكري', 'دبابات أمام القصر عند الفجر. والبيان الأول يُقرأ على التلفاز.'],
  ousted: ['حُجبت الثقة عنك', 'رفع النواب أيديهم واحدًا بعد آخر، وخرجت من القاعة مواطنًا عاديًا.'],
  invaded: ['سقطت الحدود', 'جيش ضعيف وجارة طامعة. انتهى حكمك تحت القصف.'],
  lost: ['خسرت الانتخابات', 'صوّت الناس لغيرك، وسلّمت المنصب بهدوء.'],
  timeout: ['انتهى زمن الرؤية', 'مرت خمس سنوات ولم يتحقق الهدف الذي وعدت به.'],
  vision: ['تحققت الرؤية', 'ما كان شعارًا صار واقعًا يعيشه الناس.'],
  elected: ['ولاية ثانية وانتصار كامل', 'فزت بثقة الناس مرتين. دخلت كتب التاريخ.'],
  retired: ['تقاعد مشرف', 'غادرت القصر باختيارك، وبقي ما بنيته.'],
};
// [clothes, skin, look, hair colour]
const FACES = {
  salma: ['#7b3f98', '#e0ac86', 'veil'], fahd: ['#d9d2c5', '#b67c57', 'short'], noura: ['#1f5b66', '#d29a73', 'veil'], saleh: ['#8a5a3c', '#c98f6b', 'short', '#fff'],
  maha: ['#2f7f8f', '#d9a27c', 'veil'], saif: ['#5b6242', '#b9805a', 'beret'], joud: ['#c93a21', '#e3b28d', 'long', '#4a2a1c'], bilal: ['#2d5f9a', '#8d5a3c', 'curly'],
};

const TOOLS = { health: ['campaign', 'حملة صحية'], justice: ['audit', 'حملة نزاهة'], media: ['press', 'مؤتمر صحفي'] };

const app = document.getElementById('app'), say = document.getElementById('say');
let s = null, tab = 'office', sure = false, timer = 0;
let draft = { preset: 'custom', name: '', leader: '', gov: 'republic', resource: 'oil', color: COLORS[0][0], mode: 'election', vision: 'jobs' };

const esc = x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const each = (o, f) => Object.entries(o).map(([k, v]) => f(k, v)).join('');
const num = (v, d = 0, unit = '') => `<bdi dir="ltr">${v.toFixed(d).replace(/^-(0(\.0+)?)$/, '$1').replace('-', '−')}${unit}</bdi>`;
const signed = (v, d = 0) => {
  const text = Math.abs(v).toFixed(d);
  return `<bdi dir="ltr">${+text === 0 ? '' : v > 0 ? '+' : '−'}${text}</bdi>`;
};
const date = m => `${MONTHS[m % 12]}، السنة ${Math.floor(m / 12) + 1}`;
const btn = (a, v, label, o = {}) => `<button type="button" data-a="${a}" data-v="${esc(v ?? '')}" class="${o.cls ?? ''}" ${o.off ? 'disabled' : ''} ${o.attr ?? ''}>${label}</button>`;

/** Game action button; shows its price, or the reason it is unavailable. */
function action(id, label, arg) {
  const why = G.cannot(s, id, arg), a = G.ACTIONS[id];
  const price = a.influence ? ` · ${a.influence} نفوذ` : a.treasury ? ` · ${a.treasury} مليار` : '';
  return btn('act', arg ? `${id}|${arg}` : id, `${label}<span class="soft">${why && !why.startsWith('يحتاج') ? ` · ${why}` : price}</span>`, { off: !!why });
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
  if (k.startsWith('bloc:')) return [`دعم ${BLOCS[k.slice(5)].name}`, 1];
  if (k.startsWith('loyal:')) return [`ولاء وزير ${POSTS[k.slice(6)].short}`, 1];
  return k in METRICS ? [METRICS[k].name, METRICS[k].good] : [`رضا ${GROUPS[k].name}`, 1];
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
  if (s.mode === 'election') return `الانتخابات بعد ${G.TERM - (s.month % G.TERM)} شهرًا · تحتاج تأييد 50%`;
  if (s.mode === 'vision') { const v = VISIONS[s.vision]; return `${v.goal} · الآن ${num(s.metrics[v.metric], 1)} · بقي ${G.VISION_MONTHS - s.month} شهرًا`; }
  return `حكم مفتوح · إرثك الآن ${G.score(s)} من 100`;
}

const blocTag = b => `<span class="dot" style="--c:${BLOCS[b].color}"></span> ${BLOCS[b].name}`;
const promiseText = p => (p.kind === 'post' ? `وزارة ${POSTS[p.what].name} لوزير من ${BLOCS[p.bloc].name}` : `إقرار ${LAWS.find(l => l.id === p.what).name}`);

/** Political matters that need attention, shown above the desk. */
function notices() {
  const out = [];
  if (s.plot?.known) out.push(`مؤامرة مكشوفة يقودها ${esc(s.ministers[s.plot.leader].name)}: جمع الأصوات بلغ ${num(s.plot.progress, 0, '%')}`);
  for (const p of s.promises) if (p.due - s.month <= 2) out.push(`وعدك ينتهي ${p.due - s.month <= 1 ? 'هذا الشهر' : 'بعد شهرين'}: ${promiseText(p)}`);
  const mail = G.waiting(s).map(id => who(id).name);
  if (!out.length && !mail.length) return '';
  return `<section class="card">${out.map(t => `<p><b class="down">انتبه:</b> ${t}</p>`).join('')}${mail.length ? `<p><b>بريدك:</b> رسائل تنتظر ردك من ${mail.join('، ')}</p>` : ''}<div class="row">${out.length ? btn('tab', 'politics', 'فتح ملف البرلمان') : ''}${mail.length ? btn('tab', 'people', 'قراءة الرسائل') : ''}</div></section>`;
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

function politics() {
  const back = G.backing(s).total, p = s.plot?.known ? s.plot : null, bill = s.lastBill;
  const ask = k => { const d = G.demandOf(s, k); return d ? `<p class="soft">مطلبهم: ${promiseText({ ...d, bloc: k })}</p>` : ''; };
  return `<div class="two"><section class="stackd"><h2>${back >= 60 ? 'أغلبية مريحة' : back >= 50 ? 'أغلبية هشة' : 'البرلمان ليس معك'}</h2>${chamber()}<p class="soft">الدائرة الممتلئة مقعد يؤيدك. أقل من 50 يعني سقوطك إن طُرح حجب الثقة.</p></section>
<section class="card"><h2>${p ? `مؤامرة يقودها ${esc(s.ministers[p.leader].name)}` : 'ولاء الحكومة'}</h2>${p
    ? `${bar('جمع الأصوات لحجب الثقة', p.progress, { good: -1 })}<p>عند 100 يُطرح حجب الثقة في البرلمان. تصرف قبلها أو اضمن 50 مقعدًا.</p><div class="row">${action('expose', 'كشف وإقالة')}${action('buyoff', 'شراء الولاء')}</div>`
    : `<p>الوزير الطموح قليل الولاء قد يجمع الأصوات ضدك سرًا. تقرير الاستخبارات يكشف ذلك.</p><div class="row">${action('spy', 'تقرير استخبارات')}</div>`}
<h3>وعودك</h3>${s.promises.length ? `<ul>${s.promises.map(x => `<li>${promiseText(x)}<span class="soft">الموعد: ${date(x.due)}</span></li>`).join('')}</ul>` : '<p class="soft">لا وعود قائمة. الوعد يرفع الدعم فورًا، وكسره يهدمه بعد 6 أشهر.</p>'}</section></div>
<div class="three">${each(BLOCS, (k, b) => `<section class="card"><h2>${blocTag(k)}</h2><p class="soft">${s.seats[k]} مقعدًا · يريدون: ${b.wants}</p>${bar('دعمهم لك', s.blocs[k], { prev: s.prev?.blocs?.[k] })}<p>وزاراتهم: ${G.ministriesOf(s, k).map(x => POSTS[x].short).join('، ') || 'لا شيء'}</p>${s.promises.some(x => x.bloc === k) ? '' : ask(k)}<div class="row">${action('woo', 'عشاء رئاسي', k)}${action('promise', 'وعد بالمطلب', k)}</div></section>`)}</div>
<section class="stackd"><h2>القوانين</h2><p class="soft">تصويت واحد كل شهرين، والنتيجة قد تختلف عن التوقع بـ5 أصوات. يمر القانون بأكثر من 50.</p>${bill ? `<p>آخر تصويت: <b class="${bill.pass ? 'up' : 'down'}">${LAWS.find(l => l.id === bill.id).name}، ${bill.got} صوتًا، ${bill.pass ? 'أُقر' : 'سقط'}</b></p>` : ''}
<div class="laws">${LAWS.map(l => { const on = s.laws.includes(l.id), v = G.votes(s, l.id), foe = l.ends && s.laws.includes(l.ends); return `<section class="card"><h3>${l.name}</h3><p class="soft">${l.note}${foe ? `. يلغي ${LAWS.find(x => x.id === l.ends).name}` : ''}</p>${on ? '<b class="up">قانون نافذ</b>' : `<div class="vote" role="img" aria-label="توقع ${v.total} صوتًا مؤيدًا">${each(v.by, (k, n) => `<i style="width:${n}%;background:${BLOCS[k].color}"></i>`)}</div><div class="row sp"><span>التوقع ${num(v.total)} صوتًا</span>${action('propose', 'طرح للتصويت', l.id)}</div>`}</section>`; }).join('')}</div></section>`;
}

function office() {
  const e = G.eventOf(s), m = e && s.ministers[s.event.post];
  const fill = t => esc(t).replace('{وزير}', esc(m.name)).replace('{وزارة}', POSTS[s.event.post].name);
  const file = e
    ? `<section class="file" id="file"><span class="tag">ملف عاجل: ${e.cat}</span><h2>${fill(e.title)}</h2><p>${fill(e.text)}</p>${e.choices.map((c, i) => btn('choose', i, `<b>${c.label}</b><span class="fx">${effects(c)}</span>`, { cls: 'choice' })).join('')}</section>`
    : `<section class="file calm" id="file"><h2>لا ملفات عاجلة على مكتبك</h2><p>راجع الميزانية والوزراء، ثم انتقل إلى الشهر التالي.</p></section>`;
  return `${notices()}<div class="two"><div class="col">${file}
<div class="row">${action('speech', 'خطاب إلى الشعب')}${s.feud ? action('reconcile', 'مصالحة الوزيرين المتخاصمين') : ''}${s.mode === 'open' ? action('retire', 'التقاعد وتقييم الإرث') : ''}</div>
<section class="stackd"><h2>تأييد الشعب</h2>${history()}</section></div>
<div class="col"><section class="stackd"><h2>حال الدولة</h2>${each(METRICS, (k, d) => bar(d.name, s.metrics[k], { ...d, prev: s.prev?.metrics[k] }))}</section>
<section class="stackd"><h2>الأخبار</h2><ul>${s.news.slice(0, 6).map(n => `<li>${esc(n.text)}<span class="soft">${date(n.month)}</span></li>`).join('')}</ul></section></div></div>`;
}

function ministries() {
  const f = G.forecast(s), line = (n, v) => `<dt>${n}</dt><dd>${signed(v, 1)}</dd>`;
  const stepper = (a, k, v, unit, name, lo, hi) => `<div class="step">${btn(a, `${k}|${v - 1}`, '−', { off: v <= lo, attr: `aria-label="خفض ${name}" data-f="${a}${k}-"` })}<b>${num(v, 0, unit)}</b>${btn(a, `${k}|${v + 1}`, '+', { off: v >= hi, attr: `aria-label="رفع ${name}" data-f="${a}${k}+"` })}</div>`;
  const ally = G.alliance(s);
  const trait = m => (m.ambition > 70 ? 'طموح عالٍ' : m.ambition > 45 ? 'طموح متوسط' : 'طموح منخفض');
  const honesty = m => (m.known ? `النزاهة ${m.honest}` : 'النزاهة غير معروفة');
  return `${s.feud ? `<p class="card"><b class="down">خلاف سياسي:</b> ${esc(s.ministers[s.feud[0]].name)} و${esc(s.ministers[s.feud[1]].name)} يعطلان بعضهما، وعمل الوزارتين أضعف بالربع. <span class="row">${action('reconcile', 'مصالحة')}${s.feud.map(k => action('side', `الانحياز إلى ${esc(s.ministers[k].name)}`, k)).join('')}</span></p>` : ''}
${ally ? `<p class="card"><b class="down">تحالف ضدك:</b> ${ally.map(k => esc(s.ministers[k].name)).join(' و')} ولاؤهم منخفض، وهذا يرفع خطر الانقلاب.</p>` : ''}
<div class="three">${each(POSTS, (k, p) => { const m = s.ministers[k]; return `<section class="card"><h2>${p.name}</h2><p class="soft">${p.does}</p>
<div class="row sp"><span>الميزانية <span class="soft">${num(s.budget[k] * p.cost, 1)} مليار</span></span>${stepper('budget', k, s.budget[k], '', `ميزانية ${p.short}`, 0, 10)}</div>
<h3>${esc(m.name)}</h3><p class="soft">${blocTag(m.bloc)} · ${trait(m)} · ${honesty(m)}</p>${bar('الكفاءة', m.skill)}${bar('الولاء', m.loyal)}
<div class="row">${action('reward', 'تكريم', k)}${action('investigate', 'تحقيق', k)}${TOOLS[k] ? action(...TOOLS[k]) : ''}</div>
<details><summary>استبدال الوزير</summary><div class="stackd" style="margin-top:10px">${s.pool[k].map((c, i) => `<div><b>${esc(c.name)}</b><p class="soft">كفاءة ${c.skill} · ولاء ${c.loyal} · ${trait(c)} · ${blocTag(c.bloc)}</p>${action('appoint', 'تعيين', `${k}:${i}`)}</div>`).join('')}</div></details></section>`; })}</div>
<div class="two"><section class="card"><h2>الميزانية الشهرية بالمليار</h2><dl>${line('الضرائب', f.taxes)}${line(`دخل ${RESOURCES[s.country.resource].name}`, f.resource)}${Math.abs(f.research) > 0 ? line('الأبحاث والقوانين', f.research) : ''}${line('الوزارات', -f.ministries)}${line('فوائد الدين', -f.interest)}${line('مصاريف ثابتة', -f.fixed)}<dt class="total">الصافي</dt><dd class="total ${f.net <= -0.05 ? 'down' : 'up'}">${signed(f.net, 1)}</dd></dl></section>
<section class="card"><h2>الضرائب والدين</h2><div class="row sp"><span>نسبة الضريبة</span>${stepper('tax', 'tax', s.tax, '%', 'الضريبة', 5, 45)}</div><p class="soft">فوق 22% يغضب التجار والعمال ويتباطأ الاقتصاد.</p>${bar(`الدين من حد الإفلاس (${G.DEBT_LIMIT} مليار)، %`, s.debt / 2, { good: -1 })}<p>الدين الحالي ${num(s.debt)} مليار</p><div class="row">${action('borrow', 'اقتراض 10')}${action('repay', 'سداد')}</div></section></div>`;
}

const FATE = { good: ['نهاية سعيدة', 'up'], mixed: ['نهاية هادئة', 'soft'], bad: ['نهاية حزينة', 'down'] };
const who = id => CITIZENS.find(c => c.id === id);

/** A letter that needs a reply. */
function letter(id) {
  const c = who(id), life = s.lives[id], left = G.REPLY_MONTHS - (s.month - life.asked);
  return `<section class="file"><div class="row">${face(id)}<div><h2>${c.name}</h2><p>${c.role}</p></div></div><p class="says">${esc(life.log.at(-1).text)}</p>${c.story[life.node].choices.map((x, i) => {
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
${told.length > 1 || life.log.some(x => x.you) ? `<details><summary>القصة كاملة</summary><ol>${life.log.map(x => `<li class="${x.text ? '' : 'you'}">${x.text ? esc(x.text) : x.you ? `ردّك: ${esc(x.you)}` : 'لم ترد على الرسالة.'}<span class="soft">${date(x.month)}</span></li>`).join('')}</ol></details>` : ''}</section>`;
}
const lives = () => `<div class="lives">${CITIZENS.map(lifeCard).join('')}</div>`;

function people() {
  const open = G.waiting(s);
  return `${open.length ? `<section class="stackd"><h2>رسائل تنتظر ردك</h2><div class="letters">${open.map(letter).join('')}</div></section>` : ''}
<section class="stackd"><h2>حياتهم في عهدك</h2><p class="soft">ثمانية مواطنين تتغير حياتهم بسياساتك وبردودك عليهم.</p>${lives()}</section>
<section class="card"><h2>رضا الفئات</h2><div class="groups">${each(GROUPS, (k, g) => `<div>${bar(g.name, s.groups[k], { prev: s.prev?.groups[k] })}<p class="soft">يريدون: ${g.wants}</p></div>`)}</div><div>${action('speech', 'خطاب إلى الشعب')}</div></section>`;
}

function army() {
  const r = G.coupRisk(s), d = s.ministers.security;
  return `<div class="two"><section class="file"><h2>${r > 55 ? 'خطر الانقلاب حقيقي هذا الشهر' : r > 30 ? 'همسات قلق داخل الثكنات' : 'الجيش يقف خلفك'}</h2><p>${r > 55 ? 'قد يتحرك الضباط في أي شهر. ارفع المعنويات أو غيّر القيادة الآن.' : r > 30 ? 'راقب معنويات العسكريين وولاء وزير الدفاع.' : 'المعنويات جيدة، ووزارة الدفاع لا تشكل خطرًا.'}</p>
<div class="choice" style="border-radius:8px">${bar('خطر الانقلاب', r, { good: -1, unit: '' })}${bar('معنويات العسكريين', s.groups.military, { prev: s.prev?.groups.military })}${bar(`ولاء ${esc(d.name)}، وزارة الدفاع`, d.loyal)}</div></section>
<section class="card"><h2>الجاهزية</h2>${['army', 'threat', 'security'].map(k => bar(METRICS[k].name, s.metrics[k], { ...METRICS[k], prev: s.prev?.metrics[k] })).join('')}<p class="soft">جيش أضعف من 25 مع تهديد فوق 72 قد يعني سقوط الحدود.</p></section></div>
<div class="three"><section class="card"><h3>مناورات عسكرية</h3><p class="soft">تقوي الجيش وتردع الجيران.</p>${action('drill', 'تنفيذ')}</section><section class="card"><h3>زيادة الرواتب</h3><p class="soft">ترفع معنويات العسكريين سريعًا.</p>${action('raise', 'صرف')}</section><section class="card"><h3>تغيير القيادات</h3><p class="soft">يرفع ولاء وزير الدفاع ويضايق الضباط.</p>${action('shuffle', 'توقيع')}</section></div>`;
}

function researchPage() {
  const branches = [...new Set(TECHS.map(t => t.branch))];
  return `<p class="soft">النقاط تأتي من وزارة التعليم: ميزانية أكبر ومستوى تعليم أعلى يعنيان بحثًا أسرع. رصيدك ${num(s.points)} نقطة.</p><div class="two" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))">${branches.map(b => `<section class="card"><h2>${b}</h2>${TECHS.filter(t => t.branch === b).map(t => {
    const done = s.techs.includes(t.id), on = s.research === t.id, locked = t.needs && !s.techs.includes(t.needs);
    return `<div class="stackd"><div class="row sp"><div><h3>${t.name}</h3><p class="soft">${t.note} · ${t.cost} نقطة</p></div>${done ? '<b class="up">مكتمل</b>' : btn('research', t.id, on ? 'قيد البحث' : locked ? 'يحتاج البحث السابق' : 'بدء البحث', { off: on || locked })}</div>${on ? bar('التقدم', Math.min(100, (s.points / t.cost) * 100)) : ''}</div>`;
  }).join('')}</section>`).join('')}</div>`;
}

function ending() {
  const [t, text] = ENDINGS[s.over.type];
  return `<section class="file"><span class="tag">${s.over.win ? 'انتصار' : 'نهاية الحكم'}</span><h2>${t}</h2><p>${text}</p><p>حكمت ${esc(s.country.name)} مدة ${s.month} شهرًا. تقييم إرثك ${G.score(s)} من 100${s.lastVote ? `، وآخر نتيجة انتخابات ${s.lastVote}%` : ''}.</p><div class="row">${btn('fresh', '', 'بدء عهد جديد', { cls: 'go' })}</div></section>
<div class="two"><section class="stackd"><h2>تأييد الشعب خلال حكمك</h2>${history()}</section><section class="stackd"><h2>ماذا بقي بعدك</h2>${each(METRICS, (k, d) => bar(d.name, s.metrics[k], d))}</section></div><section class="stackd"><h2>من عاشوا في عهدك</h2>${lives()}</section>`;
}

const cityOf = () => scene({ mood: G.approval(s), ...s.metrics, color: s.country.color, techs: s.techs });

function gameView() {
  const f = G.forecast(s), a = G.approval(s), r = G.coupRisk(s);
  const kpi = (n, v, warn) => `<div class="${warn ? 'warn' : ''}"><b>${v}</b><span>${n}</span></div>`;
  return `<header class="view">${cityOf()}<div class="title wrap"><div><h1>${esc(s.country.name)}</h1><p>${esc(s.country.leader)} · ${date(s.month)}</p></div>${btn('restart', '', sure ? 'تأكيد: حذف هذا الحكم' : 'لعبة جديدة', { attr: 'style="color:#fff;border-color:#ffffff55"' })}</div>
<div class="wrap kpis">${kpi('تأييد الشعب', num(a, 0, '%'), a < 40)}${kpi('الخزينة، مليار', num(s.treasury), s.treasury < 10)}${kpi('الدين، مليار', num(s.debt), s.debt > 130)}${kpi('النفوذ من 10', num(s.influence, 1), s.influence < 2)}${kpi('خطر الانقلاب', num(r), r > 55)}</div></header>
${s.over ? '' : `<nav><div class="wrap" role="tablist">${each(TABS, (k, n) => btn('tab', k, k === 'people' && G.waiting(s).length ? `${n} <span class="badge">${G.waiting(s).length}</span>` : n, { attr: `role="tab" aria-selected="${k === tab}"` }))}</div></nav>`}
<div class="wrap page">${s.over ? ending() : { office, ministries, politics, people, army, research: researchPage }[tab]()}</div>
${s.over ? '' : `<div class="foot"><div class="wrap"><p class="soft">${goal()}<br>صافي هذا الشهر <span class="${f.net <= -0.05 ? 'down' : 'up'}">${signed(f.net, 1)} مليار</span></p>${btn('next', '', s.event ? 'احسم الملف أولًا' : 'الشهر التالي', { cls: 'go' })}</div></div>`}`;
}

function setupView() {
  const pick = (f, k, body) => btn('pick', `${f}|${k}`, body, { cls: 'pick', attr: `aria-pressed="${draft[f] === k}"` });
  const p = PRESETS.find(x => x.id === draft.preset);
  return `<header class="poster">${scene({ mood: 75, economy: 70, services: 70, color: p?.color ?? draft.color })}</header>
<div class="wrap setup"><div><h1>كرسي الحكم</h1><p>قُد دولة خيالية شهرًا بعد شهر: وزراء يتصارعون، وجيش يراقبك، وناس ينتظرون قراراتك.</p></div>
<fieldset><legend>اختر دولتك</legend><div class="four">${pick('preset', 'custom', '<b>دولة من تصميمك</b><span class="soft">أنت تحدد الاسم والعلم ونظام الحكم والمورد.</span>')}${PRESETS.map(x => pick('preset', x.id, `<b><span class="dot" style="--c:${x.color}"></span> ${x.name}</b><span>صعوبة ${x.level}</span><span class="soft">${x.note}</span>`)).join('')}</div></fieldset>
${p ? '' : `<fieldset><legend>صمم الدولة</legend><div class="two" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))"><label>اسم الدولة<input id="name" maxlength="30" placeholder="دولتي" value="${esc(draft.name)}"></label><label>اسم الحاكم ولقبه<input id="leader" maxlength="30" placeholder="الرئيس" value="${esc(draft.leader)}"></label></div>
<p>لون العلم</p><div class="row">${COLORS.map(([c, n]) => btn('pick', `color|${c}`, '', { cls: 'sw', attr: `style="--c:${c}" aria-label="${n}" aria-pressed="${draft.color === c}"` })).join('')}</div>
<p>نظام الحكم</p><div class="three">${each(GOVS, (k, g) => pick('gov', k, `<b>${g.name}</b><span class="soft">${g.note}</span>`))}</div>
<p>المورد الرئيسي</p><div class="three">${each(RESOURCES, (k, g) => pick('resource', k, `<b>${g.name}</b><span class="soft">${g.note}</span>`))}</div></fieldset>`}
<fieldset><legend>كيف تفوز؟</legend><div class="three">${each(MODES, (k, g) => pick('mode', k, `<b>${g.name}</b><span class="soft">${g.note}</span>`))}</div>${draft.mode === 'vision' ? `<div class="three">${each(VISIONS, (k, g) => pick('vision', k, `<b>${g.name}</b><span class="soft">${g.goal}</span>`))}</div>` : ''}</fieldset>
<div>${btn('start', '', 'تولي الحكم', { cls: 'go', attr: 'style="font-size:20px;padding:12px 40px"' })}</div></div>`;
}

function render() {
  const f = document.activeElement?.closest?.('[data-a]');
  const sel = f && (f.dataset.f ? `[data-f="${f.dataset.f}"]` : `[data-a="${f.dataset.a}"][data-v="${CSS.escape(f.dataset.v)}"]`);
  app.innerHTML = s ? gameView() : setupView();
  if (sel) app.querySelector(sel)?.focus({ preventScroll: true });
}

function save() { try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY); } catch { /* storage blocked: play on without saving */ } }
function load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }
function toast(t) { say.textContent = t; clearTimeout(timer); timer = setTimeout(() => { say.textContent = ''; }, 2600); }

const go = {
  tab: v => { tab = v; },
  pick: v => { const [k, x] = v.split('|'); draft[k] = x; },
  start: () => { s = G.newGame({ ...draft, seed: crypto.getRandomValues(new Int32Array(1))[0] }); tab = 'office'; scrollTo(0, 0); },
  restart: () => { if (!sure) { sure = true; return 'keep'; } s = null; scrollTo(0, 0); },
  fresh: () => { s = null; scrollTo(0, 0); },
  choose: v => { s = G.choose(s, +v); if (s.over) return 'file'; toast('نُفّذ قرارك'); },
  reply: v => { const [id, i] = v.split('|'); s = G.reply(s, id, +i); toast(`وصل ردك إلى ${who(id).name}`); },
  budget: v => { const [k, n] = v.split('|'); s = G.setBudget(s, k, +n); },
  tax: v => { s = G.setTax(s, +v.split('|')[1]); },
  research: v => { s = G.research(s, v); },
  act: v => { const [id, arg] = v.split('|'); s = G.act(s, id, arg); if (!s.over) toast(id === 'propose' || id === 'spy' ? s.news[0].text : 'تم'); },
  next: () => {
    if (s.event) { tab = 'office'; return 'file'; }
    s = G.nextMonth(s);
    if (s.event || s.over) { tab = 'office'; return 'file'; }
    toast(date(s.month));
  },
};

app.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  let r;
  try { r = go[b.dataset.a](b.dataset.v); } catch (err) { toast(err.message); }
  if (r !== 'keep') sure = false;
  render(); save();
  if (r === 'file') (document.getElementById('file') ?? app.querySelector('.file'))?.scrollIntoView({ block: 'center' });
});
app.addEventListener('input', e => { if (e.target.id in draft) draft[e.target.id] = e.target.value; });

function boot(d) {
  s = G.loadSave(d?.s ?? load());
  if (d?.draft) draft = { ...draft, ...d.draft };
  if (d?.tab in TABS) tab = d.tab;
  render();
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ s, tab, draft }));
if (hot?.ready) hot.ready(boot); else boot(hot?.data ?? {});
