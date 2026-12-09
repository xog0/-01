/* أثَر — واجهة اللعب (محرّك عام: كل ما يخص القضية يأتي من ملف بياناتها) */
{
  'use strict';
  const C = window.AtharCore;
  const CASES = window.ATHAR_CASES || [];
  const view = document.getElementById('view');
  const TABS = [['brief', 'الملف'], ['scene', 'المكان'], ['lab', 'الأدلة'], ['people', 'الأشخاص'], ['time', 'الخط الزمني'], ['board', 'اللوحة'], ['verdict', 'الاتهام']];
  const PICKS = ['suspect', 'motive', 'evidence'];
  const ui = { confirm: null, codeMsg: null, busy: false, flash: null, library: false, level: 'all' };
  let CS = null;
  let SEALED = null;
  let S = C.defaultState();
  let chartObs = null;
  let toastT = 0;
  let saveT = 0;
  let avN = 0;

  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  /* نص للعرض: الأوقات بنظام 12 ساعة، وتُعزل الأرقام ذات النقطتين أو علامة الدرجة حتى لا تنقلب في السطر العربي */
  const tx = (v) => esc(C.times12(v))
    .replace(/(?<![\d:])(\d{1,2}:\d{2})(?![\d:])/g, '<span class="t">$1</span>')
    .replace(/(-?\d+(?:\.\d+)?°)/g, '<span class="t">$1</span>');
  /* وقت الخط الزمني: الرقم كبير والإشارة (ص/م) صغيرة بجانبه */
  const tt = (t) => {
    const [hm, ap] = C.to12(t).split('\u00a0');
    return `<span class="t">${esc(hm)}</span>${ap ? `<small class="ap">${esc(ap)}</small>` : ''}`;
  };
  const arr = (v) => (Array.isArray(v) ? v : []);
  const suspects = () => CS.people.filter((p) => p.kind === 'suspect');
  const fem = (p) => String((p.avatar || {}).wear || '').startsWith('shayla');
  const kindTag = (p) => (p.kind === 'suspect' ? (fem(p) ? 'مشتبه بها' : 'مشتبه به') : (fem(p) ? 'شاهدة' : 'شاهد'));
  const allEvidence = () => CS.evidence.concat(S.codeOpen && CS.archive ? [CS.archive] : []);
  const findEv = (id) => allEvidence().find((e) => e.id === id) || null;
  const factsWord = (n) => (n === 1 ? 'واقعة جديدة' : n === 2 ? 'واقعتان جديدتان' : n <= 10 ? `${n} وقائع جديدة` : `${n} واقعة جديدة`);
  const caseById = (id) => CASES.find((c) => c.id === id) || null;
  const levelOf = (cs) => C.LEVELS.find((l) => l.id === cs.level) || C.LEVELS[1];
  const levelTag = (cs) => `<span class="lvl lvl-${esc(levelOf(cs).id)}">${esc(levelOf(cs).label)}</span>`;
  const ordered = () => C.LEVELS.flatMap((l) => CASES.filter((c) => levelOf(c).id === l.id));
  const stateOf = (cs) => (CS && cs.id === CS.id ? S : peek(cs));

  /* ---------- الحفظ ---------- */
  function peek(cs) {
    try {
      const raw = localStorage.getItem(cs.storageKey);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }
  function save() {
    if (!CS) return;
    try { localStorage.setItem(CS.storageKey, JSON.stringify(S)); } catch (e) { /* التخزين غير متاح */ }
  }
  function saveSoon() {
    clearTimeout(saveT);
    saveT = setTimeout(save, 600);
  }

  function sanitize() {
    if (!TABS.some((t) => t[0] === S.tab)) S.tab = 'brief';
    if (!CS.people.some((p) => p.id === S.person)) S.person = null;
    if (!['questions', 'records'].includes(S.personView)) S.personView = 'questions';
    if (typeof S.notes !== 'string') S.notes = '';
    for (const k of ['seconds', 'attempts', 'codeHint']) if (typeof S[k] !== 'number' || !isFinite(S[k]) || S[k] < 0) S[k] = 0;
    S.codeHint = Math.min(S.codeHint, CS.scene.puzzle.hints.length);
    S.codeOpen = S.codeOpen === true;
    S.hint = S.hint === true;
    if (!findEv(S.selectedEvidence)) S.selectedEvidence = null;
    const okIds = { suspect: suspects().map((p) => p.id), motive: CS.verdict.motives.map((m) => m.id), evidence: CS.verdict.evidence.map((e) => e.id) };
    for (const k of PICKS) if (!okIds[k].includes(S.pick[k])) S.pick[k] = '';
    const same = (a, ids) => Array.isArray(a) && a.length === ids.length && ids.every((i) => a.includes(i));
    if (!S.orders || !same(S.orders.motives, okIds.motive) || !same(S.orders.evidence, okIds.evidence)) {
      S.orders = { motives: C.shuffled(okIds.motive), evidence: C.shuffled(okIds.evidence) };
    }
    const d = S.debrief;
    if (S.solved && !(d && typeof d === 'object' && Array.isArray(d.summary))) { S.solved = false; S.debrief = null; }
  }

  /* تخطيط المخطط يختلف بين القضايا، فيُولَّد من بياناتها */
  function applyCaseStyle() {
    const p = CS.scene.plan;
    const areas = (rows) => rows.map((r) => `"${r}"`).join(' ');
    const css = `.plan{grid-template-columns:${p.cols};grid-template-areas:${areas(p.rows)}}`
      + `@media (max-width:600px){.plan{grid-template-columns:${p.phoneCols};grid-template-areas:${areas(p.phoneRows)}}}`
      + p.cells.map((c) => `.a-${c.area}{grid-area:${c.area}}`).join('');
    let el = document.getElementById('caseStyle');
    if (!el) {
      el = document.createElement('style');
      el.id = 'caseStyle';
      document.head.appendChild(el);
    }
    el.textContent = css;
  }

  function useCase(id, hotState) {
    if (CS) save();
    CS = caseById(id) || CASES[CASES.length - 1];
    SEALED = (window.ATHAR_SEALED || {})[CS.id] || null;
    S = C.mergeState(hotState || peek(CS));
    sanitize();
    if (S.tab === 'scene') S.seen.scene = true;
    ui.confirm = null;
    ui.codeMsg = null;
    ui.busy = false;
    ui.flash = null;
    applyCaseStyle();
  }

  /* ---------- أدوات صغيرة ---------- */
  function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('on'), 2800);
  }
  function hud() {
    document.getElementById('score').textContent = String(S.score);
    document.getElementById('clock').textContent = C.formatClock(S.seconds);
  }
  function bump() {
    const el = document.getElementById('score');
    el.classList.add('bump');
    setTimeout(() => el.classList.remove('bump'), 700);
  }
  function spend(cost, why) {
    S.score = Math.max(0, S.score - cost);
    bump();
    toast(`−${cost} نقطة: ${why}`);
  }
  function withFacts(fn) {
    const before = C.collectFacts(CS, S).length;
    fn();
    const added = C.collectFacts(CS, S).length - before;
    if (added > 0) toast(`أُضيفت ${factsWord(added)} إلى الخط الزمني`);
  }
  function unlockedSet() {
    const out = new Set();
    for (const p of suspects()) for (const q of p.questions) if (q.unlock && C.isUnlocked(q, p.id, S.links)) out.add(q.id);
    return out;
  }
  function narrow() { return window.innerWidth <= 760; }
  function scrollToId(id) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ block: 'start' });
  }

  /* ---------- الرسوم ---------- */
  function avatar(p) {
    const a = p.avatar || {};
    const n = ++avN;
    const skin = a.skin || '#b07a52';
    const top = a.top || '#ddd';
    const wear = a.wear || '';
    const ghutra = wear.startsWith('ghutra');
    const shayla = wear.startsWith('shayla');
    let s = `<svg viewBox="0 0 120 120" aria-hidden="true"><defs><clipPath id="av${n}"><rect width="120" height="120" rx="26"/></clipPath>`;
    if (wear === 'ghutra-red') s += `<pattern id="sh${n}" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#f4efe6"/><rect width="4" height="4" fill="#c23b30"/><rect x="4" y="4" width="4" height="4" fill="#c23b30"/></pattern>`;
    s += `</defs><g clip-path="url(#av${n})"><rect width="120" height="120" fill="#33251d"/><circle cx="30" cy="22" r="40" fill="#3d2d24"/>`;
    const cloth = wear === 'ghutra-red' ? `url(#sh${n})` : '#f4f1ea';
    const scarf = a.scarf || (wear === 'shayla-dark' ? '#15191c' : '#365a66');
    if (shayla) {
      s += `<path d="M60 20Q28 22 28 60Q28 94 12 124L108 124Q92 94 92 60Q92 22 60 20Z" fill="${scarf}"/><path d="M60 20Q28 22 28 60Q28 94 12 124L40 124Q36 80 40 58Q42 30 60 20Z" fill="#ffffff" opacity=".06"/>`;
    } else {
      s += `<path d="M10 124Q14 90 60 86Q106 90 110 124Z" fill="${top}"/><path d="M60 86Q106 90 110 124L84 124Q84 98 60 92Z" fill="#000" opacity=".14"/>`;
      s += `<rect x="51" y="70" width="18" height="20" rx="6" fill="${skin}"/><rect x="51" y="70" width="18" height="8" fill="#000" opacity=".15"/>`;
      if (ghutra) s += `<path d="M36 52L20 124L42 124L44 70Z" fill="${cloth}"/><path d="M84 52L100 124L78 124L76 70Z" fill="${cloth}"/><path d="M84 52L100 124L88 124L78 70Z" fill="#000" opacity=".1"/>`;
    }
    const rx = shayla ? 18 : 20;
    s += `<ellipse cx="60" cy="58" rx="${rx}" ry="${shayla ? 22 : 24}" fill="${skin}"/><path d="M60 34Q${60 + rx} 36 ${60 + rx} 58Q${60 + rx} 80 60 82Z" fill="#000" opacity=".12"/>`;
    s += `<path d="M48 51h8M64 51h8" stroke="#1b1512" stroke-width="2.4" stroke-linecap="round"/><circle cx="52" cy="57" r="2.3" fill="#1b1512"/><circle cx="68" cy="57" r="2.3" fill="#1b1512"/><path d="M55 72q5 2 10 0" stroke="#5a2e22" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    if (a.beard) {
      const bc = a.beard === 'grey' ? '#d6d0c6' : a.beard === 'black' ? '#1b1512' : '#3a2a22';
      const op = a.beard === 'short' ? '.55' : '1';
      s += `<path d="M41 62Q43 86 60 88Q77 86 79 62Q75 76 60 77Q45 76 41 62Z" fill="${bc}" opacity="${op}"/><path d="M53 68q7-3 14 0" stroke="${bc}" stroke-width="3" fill="none" opacity="${op}"/>`;
    }
    if (a.glasses) s += `<g fill="none" stroke="#0e0b09" stroke-width="2.2"><circle cx="52" cy="57" r="7"/><circle cx="68" cy="57" r="7"/><path d="M59 57h2"/></g>`;
    if (ghutra) s += `<path d="M34 62Q32 28 60 26Q88 28 86 62Q84 44 60 42Q36 44 34 62Z" fill="${cloth}"/><ellipse cx="60" cy="33" rx="25" ry="6" fill="none" stroke="#111" stroke-width="4"/><ellipse cx="60" cy="38" rx="26" ry="6" fill="none" stroke="#111" stroke-width="3"/>`;
    if (shayla) s += `<path d="M38 50Q42 30 60 30Q78 30 82 50Q76 38 60 38Q44 38 38 50Z" fill="${scarf}"/><path d="M38 50Q42 30 60 30Q78 30 82 50Q76 38 60 38Q44 38 38 50Z" fill="#000" opacity=".3"/>`;
    if (wear === 'kuma') {
      s += `<path d="M37 46Q37 24 60 24Q83 24 83 46Z" fill="#f0ead8"/>`;
      for (let i = 0; i < 6; i++) s += `<circle cx="${44 + i * 6.4}" cy="40" r="1.8" fill="#b5543c"/><circle cx="${47 + i * 6.4}" cy="33" r="1.6" fill="#3d6b5a"/>`;
    }
    if (wear === 'cap') s += `<path d="M38 48Q38 27 60 27Q82 27 82 48Z" fill="${a.cap || '#26404a'}"/><path d="M38 48Q62 43 94 50L93 55Q62 49 38 52Z" fill="${a.cap || '#26404a'}"/><path d="M38 48Q62 43 94 50L93 55Q62 49 38 52Z" fill="#000" opacity=".3"/>`;
    return s + '</g></svg>';
  }

  /* منحنى القضية: يُرسم بالحجم الحقيقي ويُعاد رسمه عند تغيّر العرض */
  function mountChart() {
    const fig = document.getElementById('caseFig');
    const K = CS.chart;
    if (!fig || !K) return;
    const svg = fig.querySelector('svg');
    const tip = fig.querySelector('.tip');
    const pts = K.series;
    const maxX = pts[pts.length - 1][0];
    const [h0, m0] = K.start.split(':').map(Number);
    const clock = (v, compact) => {
      const t = (h0 * 60 + m0 + v) % 1440;
      return C.to12(`${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`, compact);
    };
    const LINE = '#26a9c8';
    let geo = null;
    const draw = () => {
      const W = svg.clientWidth;
      const H = svg.clientHeight;
      if (!W || !H) return;
      const tight = W < 520;
      const yLabels = [];
      for (let v = Math.ceil(K.yMin / K.yStep) * K.yStep; v <= K.yMax; v += K.yStep) yLabels.push(`${v}${K.unit}`);
      /* هامش يسار يتسع لأعرض عنوان على المحور، بقياس النص نفسه بخط الرسم */
      const labelW = (t) => {
        const cx = (draw.cx = draw.cx || document.createElement('canvas').getContext('2d'));
        if (!cx) return 7.2 * t.length;
        cx.font = '13px "IBM Plex Sans Arabic", sans-serif';
        return cx.measureText(t).width;
      };
      const m = { l: Math.max(40, Math.ceil(14 + Math.max(...yLabels.map(labelW)))), r: 14, t: 34, b: 30 };
      const pw = W - m.l - m.r;
      const ph = H - m.t - m.b;
      const x = (v) => m.l + (v / maxX) * pw;
      const y = (v) => m.t + (1 - (v - K.yMin) / (K.yMax - K.yMin)) * ph;
      let g = '';
      if (K.band) g += `<rect x="${x(K.band.from)}" y="${m.t}" width="${x(K.band.to) - x(K.band.from)}" height="${ph}" fill="${LINE}" opacity=".07"/>`;
      for (let v = Math.ceil(K.yMin / K.yStep) * K.yStep; v <= K.yMax; v += K.yStep) {
        g += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}" stroke="#ffffff" stroke-opacity=".08"/><text x="${m.l - 6}" y="${y(v) + 4}" text-anchor="end">${v}${K.unit}</text>`;
      }
      const step = tight ? 120 : 60;
      for (let v = 0; v <= maxX; v += step) {
        const edge = x(v) > W - m.r - 18;
        g += `<text x="${edge ? W - 2 : x(v)}" y="${H - 9}" text-anchor="${edge ? 'end' : 'middle'}">${clock(v, true)}</text>`;
      }
      if (K.threshold) {
        const th = K.threshold;
        const col = th.tone === 'alarm' ? '#ff5a47' : '#f3e8dc';
        g += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(th.v)}" y2="${y(th.v)}" stroke="${col}" stroke-opacity="${th.tone === 'alarm' ? 1 : 0.55}" stroke-width="1.5" stroke-dasharray="5 5"/>`;
        /* side: 'left' يضع العنوان في بداية المحور إن كان المنحنى يعبر الخط قرب نهايته */
        const thLeft = th.side === 'left';
        g += `<text class="${th.tone === 'alarm' ? 'alarm' : 'lab'}" x="${thLeft ? m.l + 6 : W - m.r}" y="${y(th.v) - 8}" direction="rtl" text-anchor="${thLeft ? 'end' : 'start'}">${esc(th.label)} \u2068${th.v}${K.unit}\u2069</text>`;
      }
      const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p[0]).toFixed(1)} ${y(p[1]).toFixed(1)}`).join('');
      g += `<path d="${line}L${x(maxX)} ${y(K.yMin)}L${x(0)} ${y(K.yMin)}Z" fill="${LINE}" opacity=".1"/>`;
      g += `<path d="${line}" fill="none" stroke="${LINE}" stroke-width="2.5" stroke-linejoin="round"/>`;
      for (const mk of arr(K.markers)) {
        g += `<line x1="${x(mk.at)}" x2="${x(mk.at)}" y1="${m.t - 18}" y2="${y(K.yMin)}" stroke="#f3e8dc" stroke-opacity=".5" stroke-dasharray="2 4"/>`;
        const flip = x(mk.at) > m.l + pw * 0.55;
        g += `<text class="lab mk" x="${x(mk.at) + (flip ? -5 : 5)}" y="${m.t - 10}" direction="rtl" text-anchor="${flip ? 'start' : 'end'}">${esc(tight ? mk.short : mk.label)} ${clock(mk.at)}</text>`;
      }
      if (K.peak) {
        const pk = pts.reduce((a, b) => (b[1] > a[1] ? b : a));
        g += `<circle cx="${x(pk[0])}" cy="${y(pk[1])}" r="4.5" fill="${LINE}"/><text class="lab" x="${x(pk[0]) - 8}" y="${y(pk[1]) - 8}" text-anchor="end">${pk[1]}${K.unit}</text>`;
      }
      g += `<g id="hov" style="display:none"><line id="hovL" y1="${m.t}" y2="${y(K.yMin)}" stroke="#f3e8dc" stroke-opacity=".7"/><circle id="hovC" r="5" fill="#1a120e" stroke="${LINE}" stroke-width="2.5"/></g>`;
      svg.innerHTML = g;
      const mks = [...svg.querySelectorAll('text.mk')];
      for (let i = 1; i < mks.length; i++) {
        const a = mks[i - 1].getBBox();
        const b = mks[i].getBBox();
        if (a.y === b.y && a.x < b.x + b.width + 24 && b.x < a.x + a.width + 24) mks[i].setAttribute('y', m.t - 23);
      }
      geo = { x, y, m, pw };
    };
    const hide = () => {
      tip.style.opacity = '0';
      const h = svg.querySelector('#hov');
      if (h) h.style.display = 'none';
    };
    svg.addEventListener('pointermove', (e) => {
      if (!geo) return;
      const r = svg.getBoundingClientRect();
      const v = ((e.clientX - r.left - geo.m.l) / geo.pw) * maxX;
      if (v < -10 || v > maxX + 10) return hide();
      let best = pts[0];
      for (const p of pts) if (Math.abs(p[0] - v) < Math.abs(best[0] - v)) best = p;
      const px = geo.x(best[0]);
      const py = geo.y(best[1]);
      svg.querySelector('#hov').style.display = '';
      svg.querySelector('#hovL').setAttribute('x1', px);
      svg.querySelector('#hovL').setAttribute('x2', px);
      svg.querySelector('#hovC').setAttribute('cx', px);
      svg.querySelector('#hovC').setAttribute('cy', py);
      tip.textContent = `${clock(best[0])}  ${best[1]}${K.unit}`;
      tip.style.left = `${Math.min(Math.max(px, 60), r.width - 60)}px`;
      const below = py < 80;
      tip.style.top = `${below ? py + 14 : py - 12}px`;
      tip.style.transform = below ? 'translate(-50%,0)' : 'translate(-50%,-100%)';
      tip.style.opacity = '1';
    });
    svg.addEventListener('pointerleave', hide);
    chartObs = new ResizeObserver(draw);
    chartObs.observe(svg);
    draw();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw).catch(() => {});
  }

  /* ---------- الأقسام ---------- */
  function hintBox() {
    if (S.hint) return `<div class="hintbox open"><h3>تلميح</h3><p>${tx(CS.hint.text)}</p></div>`;
    const body = ui.confirm === 'hint'
      ? `<div class="confirm"><span>سيُخصم ${CS.hint.cost} نقطة.</span><button type="button" class="btn warn" data-act="hint-yes">اكشف التلميح</button><button type="button" class="btn" data-act="cancel">تراجع</button></div>`
      : `<button type="button" class="btn" data-act="hint">اطلب تلميحاً (−${CS.hint.cost})</button>`;
    return `<div class="hintbox"><h3>عالق؟</h3><p class="muted">تلميح يوجّه تفكيرك دون أن يكشف الحل.</p>${body}</div>`;
  }

  function brief() {
    return `<section class="case-head">
      <span class="muted">القضية ${tx(CS.no)} · ${levelTag(CS)} · ${tx(CS.date)}</span>
      <h1>${tx(CS.title)}</h1>
      <p class="sub">${tx(CS.subtitle)}</p>
    </section>
    <div class="scene" role="img" aria-label="${esc(CS.heroAlt)}">${CS.hero}</div>
    <div class="grid2">
      <div class="hook">
        ${CS.hook.map((p) => `<p>${tx(p)}</p>`).join('')}
        <div class="row"><button type="button" class="btn main" data-tab="scene">ابدأ بمعاينة المكان</button><button type="button" class="btn" data-tab="lab">افتح الأدلة</button></div>
        ${hintBox()}
      </div>
      <aside>
        <div class="facts">${CS.facts.map(([k, v]) => `<div><small>${tx(k)}</small><b>${tx(v)}</b></div>`).join('')}</div>
        <div class="panel">
          <h3>طريقك إلى الحل</h3>
          <ol class="steps">
            <li>${tx(CS.text.step1)}</li>
            <li>افحص الأدلة. كل تقرير تقرؤه يضيف وقائعه إلى الخط الزمني.</li>
            <li>استجوب الشهود والمشتبه بهم، وراجع حساباتهم ومكالماتهم.</li>
            <li>اربط الأدلة بالمشتبه بهم في اللوحة لتفتح أسئلة المواجهة.</li>
            <li>قدّم اتهاماً كاملاً: المتهم، والدافع، والدليل الحاسم.</li>
          </ol>
          <p class="muted" style="margin:14px 0 0">تبدأ بـ100 نقطة. الاتهام الصحيح +50، والخاطئ −20، أو −10 إن أصبت المتهم وأخطأت التفاصيل. لكل تلميح ثمن.</p>
        </div>
        <p class="muted" style="margin-top:12px">${tx(CS.place)}</p>
      </aside>
    </div>`;
  }

  function planHtml() {
    const p = CS.scene.plan;
    return `<div class="plan" role="group" aria-label="${esc(p.label)}">${p.cells.map((c) => {
      const inner = `<b>${tx(c.title)}</b><small>${tx(c.sub)}</small>${c.tag ? `<span class="sealtag">${tx(c.tag)}</span>` : ''}`;
      return c.note
        ? `<button type="button" class="a-${esc(c.area)} ${esc(c.cls || '')}" data-note="${esc(c.note)}">${inner}</button>`
        : `<div class="a-${esc(c.area)} ${esc(c.cls || '')}">${inner}</div>`;
    }).join('')}</div>`;
  }

  function safeHtml() {
    const pz = CS.scene.puzzle;
    if (S.codeOpen) {
      return `<div class="safe"><h3>${tx(pz.title)}</h3><p class="msg good">فُتح، وأُضيف الدليل ${tx(CS.archive.code)} إلى الأدلة.</p><button type="button" class="btn" data-ev-open="${esc(CS.archive.id)}">اقرأ ${tx(CS.archive.code)}</button></div>`;
    }
    const shown = pz.hints.slice(0, S.codeHint).map((h) => `<p class="hintbox open" style="margin:10px 0 0">${tx(h.text)}</p>`).join('');
    const next = pz.hints[S.codeHint];
    let hintCtl = '';
    if (next) {
      hintCtl = ui.confirm === 'code-hint'
        ? `<div class="confirm"><span>سيُخصم ${next.cost} نقطة.</span><button type="button" class="btn warn" data-act="code-hint-yes">اكشف</button><button type="button" class="btn" data-act="cancel">تراجع</button></div>`
        : `<button type="button" class="btn" data-act="code-hint">${S.codeHint ? 'اكشف الرمز' : 'تلميح للرمز'} (−${next.cost})</button>`;
    }
    return `<div class="safe">
      <h3>${tx(pz.title)}</h3>
      <p>${tx(pz.body)}</p>
      <form id="codeForm" class="codein" autocomplete="off">
        <label for="codeInput" class="sr">الرمز</label>
        <input id="codeInput" name="code" inputmode="numeric" maxlength="5" placeholder="····">
        <button type="submit" class="btn main">افتح</button>
      </form>
      ${ui.codeMsg ? `<p class="msg bad">${tx(ui.codeMsg)}</p>` : ''}
      ${shown}
      <div class="row" style="margin-top:12px">${hintCtl}</div>
    </div>`;
  }

  function scene() {
    const sc = CS.scene;
    const b = sc.board;
    return `<h2>المكان</h2>
    <p class="muted">${tx(sc.caption)}. اضغط على الأماكن المحددة لقراءة ملاحظات المعاينة.</p>
    <div class="grid2">
      <div>
        ${planHtml()}
        <div class="notes" style="margin-top:16px">${sc.notes.map((n) => `<article class="panel note${ui.flash === n.id ? ' flash' : ''}" id="note-${esc(n.id)}"><h3>${tx(n.title)}</h3><p>${tx(n.body)}</p></article>`).join('')}</div>
      </div>
      <aside class="notes">
        <div class="${b.style === 'chalk' ? 'slate' : 'plaque'}"><h3>${tx(b.title)}</h3><ol>${b.rows.map(([k, t]) => `<li><b>${tx(k)}</b><span>${tx(t)}</span></li>`).join('')}</ol></div>
        ${safeHtml()}
      </aside>
    </div>`;
  }

  function linkerHtml(evId) {
    const linked = S.links[evId] || [];
    return `<div class="linker"><h3>اربط الدليل بمشتبه به</h3>
      <p class="muted">إذا وضعت الدليل في مواجهة صاحبه، يُفتح معه سؤال مواجهة في الاستجواب.</p>
      <div class="chips">${suspects().map((p) => `<button type="button" class="chip" data-link="${esc(evId)}|${esc(p.id)}" aria-pressed="${linked.includes(p.id)}">${tx(p.short)}</button>`).join('')}</div></div>`;
  }

  function detailHtml(ev) {
    const chart = CS.chart && CS.chart.ev === ev.id
      ? `<div class="fig" id="caseFig"><svg role="img" aria-label="${esc(C.times12(CS.chart.aria))}"></svg><div class="tip" aria-hidden="true"></div></div>`
      : '';
    return `<article class="panel detail">
      <h2><span class="code">${tx(ev.code)}</span>${tx(ev.title)}</h2>
      <p class="muted">${tx(ev.dept)}</p>
      <p><b>${tx(ev.summary)}</b></p>
      ${chart}
      <dl class="dl">${ev.points.map(([k, v]) => `<dt>${tx(k)}</dt><dd>${tx(v)}</dd>`).join('')}</dl>
      ${linkerHtml(ev.id)}
    </article>`;
  }

  function card(ev) {
    const fresh = !S.seen['ev:' + ev.id];
    return `<button type="button" class="card" data-ev="${esc(ev.id)}" aria-pressed="${S.selectedEvidence === ev.id}"><span class="code">${tx(ev.code)}</span><b>${tx(ev.title)}${fresh ? ' <span class="new">لم يُفحص</span>' : ''}</b><small>${tx(ev.dept)}</small></button>`;
  }

  function lab() {
    const arc = CS.archive;
    const arcCard = S.codeOpen ? card(arc) : `<div class="card locked"><span class="code">مقفل</span><b>${tx(arc.title)}</b><small>${tx(arc.lockedHint)}</small></div>`;
    const ev = findEv(S.selectedEvidence);
    return `<h2>الأدلة</h2>
    <p class="muted">${tx(CS.text.lab)}</p>
    <div class="grid2 wide2">
      <div class="cards">${CS.evidence.map(card).join('')}${arcCard}</div>
      <div class="sticky" id="detail">${ev ? detailHtml(ev) : '<div class="empty">اختر دليلاً من القائمة لقراءة تقريره.</div>'}</div>
    </div>`;
  }

  function questions(p) {
    return `<div class="qs">${p.questions.map((q) => {
      if (!C.isUnlocked(q, p.id, S.links)) {
        return `<div class="q locked"><div>سؤال مواجهة مقفل. اربط بـ${tx(p.short)} الدليل الذي يضعه في الزاوية، من قسم الأدلة أو اللوحة.</div></div>`;
      }
      const asked = !!S.asked[q.id];
      return `<div class="q${q.unlock ? ' conf' : ''}"><button type="button" data-ask="${esc(q.id)}" aria-expanded="${asked}"><span class="mark" aria-hidden="true">${asked ? '●' : '○'}</span><span>${q.unlock ? '<b>مواجهة:</b> ' : ''}${tx(q.q)}</span></button>${asked ? `<p class="ans">${tx(q.a)}</p>` : ''}</div>`;
    }).join('')}</div>`;
  }

  function records(p) {
    const R = CS.records;
    const day = (d) => esc(C.dayMonth(d, R.month));
    const money = (n) => `${n > 0 ? '+' : '−'}${Math.abs(n).toLocaleString('en-US')}`;
    const bank = arr(p.bank).map((r) => `<tr><td class="t">${day(r.d)}</td><td>${tx(r.desc)}</td><td class="num t ${r.amt > 0 ? 'pos' : 'neg'}">${money(r.amt)}</td></tr>`).join('');
    const calls = arr(p.calls).map((r) => `<tr><td class="hm">${tx(r.t)}</td><td>${tx(r.who)}</td><td>${tx(r.dir)}</td><td class="t">${esc(r.dur)}</td></tr>`).join('');
    return `<div class="tables">
      <div><h3>كشف الحساب (ريال)</h3><div class="scroll"><table><thead><tr><th>التاريخ</th><th>البيان</th><th class="num">المبلغ</th></tr></thead><tbody>${bank}</tbody></table></div></div>
      <div><h3>${tx(R.calls)}</h3><div class="scroll"><table><thead><tr><th>الوقت</th><th>الطرف</th><th>النوع</th><th>المدة</th></tr></thead><tbody>${calls}</tbody></table></div></div>
    </div>`;
  }

  function profile(p) {
    const isS = p.kind === 'suspect';
    const pv = isS ? S.personView : 'questions';
    const seg = isS
      ? `<div class="seg" role="group" aria-label="طريقة الفحص"><button type="button" data-pview="questions" aria-pressed="${pv === 'questions'}">الاستجواب</button><button type="button" data-pview="records" aria-pressed="${pv === 'records'}">الحساب والمكالمات</button></div>`
      : '';
    return `<section class="panel" id="profile">
      <div class="profile">${avatar(p)}<div><h2>${tx(p.name)}</h2><p class="muted">${tx(p.role)}، ${tx(p.age)} عاماً <span class="tag ${isS ? 's' : 'w'}">${kindTag(p)}</span></p><p>${tx(p.about)}</p><p>${tx(p.relation)}</p></div></div>
      ${seg}
      ${pv === 'records' ? records(p) : questions(p)}
    </section>`;
  }

  function people() {
    const sel = CS.people.find((p) => p.id === S.person);
    const cards = CS.people.map((p) => `<button type="button" class="pcard" data-person="${esc(p.id)}" aria-pressed="${S.person === p.id}">${avatar(p)}<b>${tx(p.short)}</b><small>${tx(p.role)}</small><span class="tag ${p.kind === 'suspect' ? 's' : 'w'}">${kindTag(p)}</span></button>`).join('');
    return `<h2>الأشخاص</h2>
    <p class="muted">${tx(CS.text.people)}</p>
    <div class="people">${cards}</div>
    ${sel ? profile(sel) : '<div class="empty">اختر شخصاً لتبدأ استجوابه.</div>'}`;
  }

  function time() {
    const facts = C.collectFacts(CS, S);
    const total = C.countAllFacts(CS);
    let crossed = false;
    const items = facts.map((f) => {
      const late = C.timeKey(f.t, CS.dayStart) >= 24 * 60;
      let sep = '';
      if (late && !crossed) { crossed = true; sep = '<li class="mid">بعد منتصف الليل</li>'; }
      return `${sep}<li class="${late ? 'night' : ''}"><span class="tt">${tt(f.t)}</span><div>${tx(f.text)}<span class="src">${tx(f.label)}</span></div></li>`;
    }).join('');
    const pct = Math.round((facts.length / total) * 100);
    return `<h2>الخط الزمني</h2>
    <p class="muted">يُبنى من كل ما تكشفه: تقارير الأدلة، والمعاينة، وإجابات الأشخاص، وسجلاتهم.</p>
    <div class="grid2">
      <div>${facts.length ? `<ol class="tl">${items}</ol>` : '<div class="empty">لا وقائع بعد. ابدأ بمعاينة المكان وفحص الأدلة.</div>'}</div>
      <aside class="sticky">
        <div class="panel">
          <h3>اكتشفت ${facts.length} من ${total} واقعة</h3>
          <div class="meter" aria-hidden="true"><i style="width:${pct}%"></i></div>
          <h3><label for="notes">دفتر ملاحظاتك</label></h3>
          <textarea id="notes" maxlength="5000" placeholder="اكتب شكوكك هنا. تُحفظ تلقائياً في هذا المتصفح.">${esc(S.notes)}</textarea>
        </div>
      </aside>
    </div>`;
  }

  function board() {
    const sus = suspects();
    const opened = unlockedSet().size;
    const total = sus.reduce((n, p) => n + p.questions.filter((q) => q.unlock).length, 0);
    const rows = allEvidence().map((ev) => {
      const seen = !!S.seen['ev:' + ev.id];
      const linked = S.links[ev.id] || [];
      const cells = sus.map((p) => `<td><button type="button" class="cell" data-link="${esc(ev.id)}|${esc(p.id)}" aria-pressed="${linked.includes(p.id)}" aria-label="ربط ${esc(ev.code)} بـ${esc(p.short)}" ${seen ? '' : 'disabled'}>${linked.includes(p.id) ? '✓' : ''}</button></td>`).join('');
      return `<tr class="${seen ? '' : 'off'}"><td>${tx(ev.code)}<small>${seen ? tx(ev.title) : 'لم يُفحص بعد'}</small></td>${cells}</tr>`;
    }).join('');
    return `<h2>لوحة الربط</h2>
    <p class="muted">ضع كل دليل في مواجهة من يخصّه. الربط الصحيح يفتح سؤال مواجهة مع المشتبه به. الأدلة غير المفحوصة لا تُربط.</p>
    <div class="panel" style="margin-bottom:14px"><b>أسئلة المواجهة المفتوحة: ${opened} من ${total}</b></div>
    <div class="scroll"><table class="board"><thead><tr><th>الدليل</th>${sus.map((p) => `<th>${tx(p.short)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  function verdictMsg() {
    if (S.lastVerdict === 'wrong') return `<div class="verdict-msg" role="alert"><b>الاتهام لا يصمد.</b> لدى من اتهمته ما يبرئه. خُصمت ${-C.RULES.wrongSuspect} نقطة.</div>`;
    if (S.lastVerdict === 'partial') return `<div class="verdict-msg partial" role="alert"><b>أصبت في المتهم، لكن القضية لم تكتمل.</b> الدافع أو الدليل الحاسم لا يصمد أمام النيابة. خُصمت ${-C.RULES.wrongDetail} نقاط.</div>`;
    return '';
  }

  function solved() {
    const d = S.debrief;
    return `<section class="solved-head">
      <span class="tag w" style="justify-self:start">القضية مغلقة</span>
      <h1>${tx(d.headline)}</h1>
      <p style="margin:0">الجاني: <b>${tx(d.culprit)}</b></p>
      <div class="big">
        <div><b>${S.score}</b><small>النقاط</small></div>
        <div><b class="t">${C.formatClock(S.seconds)}</b><small>الوقت</small></div>
        <div><b>${tx(C.rankFor(S.score))}</b><small>رتبتك</small></div>
        <div><b>${S.attempts}</b><small>محاولات الاتهام</small></div>
      </div>
    </section>
    <div class="grid2">
      <div>
        <h2>${tx(CS.text.story || 'ما حدث تلك الليلة')}</h2>
        ${arr(d.summary).map((p) => `<p>${tx(p)}</p>`).join('')}
        <h3>مفاتيح الحل</h3>
        <ul class="keys">${arr(d.keys).map((k) => `<li>${tx(k)}</li>`).join('')}</ul>
        <h3>${tx(d.notOthers || 'استبعاد البقية')}</h3>
        <div class="excl">${arr(d.exclusions).map((e) => `<div class="panel"><h3>${tx(e.who)}</h3><p style="margin:0">${tx(e.why)}</p></div>`).join('')}</div>
      </div>
      <aside>
        <h2>${tx(CS.text.timeline || 'الليلة كما وقعت')}</h2>
        <ol class="tl">${arr(d.timeline).map(([t, x]) => `<li><span class="tt">${tt(t)}</span><div>${tx(x)}</div></li>`).join('')}</ol>
      </aside>
    </div>
    <div class="row" style="margin-top:20px">${nextCase() ? `<button type="button" class="btn main" data-case="${esc(nextCase().id)}">القضية التالية: ${tx(nextCase().no)} ${tx(nextCase().title)}</button>` : ''}<button type="button" class="btn" data-act="library">كل القضايا</button><button type="button" class="btn" data-act="reset">العب القضية من جديد</button></div>`;
  }

  function verdict() {
    if (S.solved && S.debrief) return solved();
    const byOrder = (list, order) => order.map((id) => list.find((x) => x.id === id)).filter(Boolean);
    const opt = (name, id, inner) => `<label class="opt"><input type="radio" name="${name}" value="${esc(id)}"${S.pick[name] === id ? ' checked' : ''}>${inner}</label>`;
    return `<h2>الاتهام</h2>
    <p class="muted">اختر المتهم، والدافع، والدليل الذي يحسم القضية. الاتهام الصحيح +${C.RULES.solved} نقطة، وكل خطأ يكلّفك.</p>
    <form id="verdictForm">
      <fieldset class="pickset"><legend>المتهم</legend><div class="opts sus">${suspects().map((p) => opt('suspect', p.id, `${avatar(p)}<span>${tx(p.name)}</span>`)).join('')}</div></fieldset>
      <fieldset class="pickset"><legend>الدافع</legend><div class="opts">${byOrder(CS.verdict.motives, S.orders.motives).map((m) => opt('motive', m.id, `<span>${tx(m.text)}</span>`)).join('')}</div></fieldset>
      <fieldset class="pickset"><legend>الدليل الحاسم</legend><div class="opts">${byOrder(CS.verdict.evidence, S.orders.evidence).map((e) => opt('evidence', e.id, `<span>${tx(e.text)}</span>`)).join('')}</div></fieldset>
      <div class="row"><button type="submit" class="btn main"${ui.busy ? ' disabled' : ''}>${ui.busy ? 'جارٍ التحقق…' : 'قدّم الاتهام'}</button><span class="muted">محاولات سابقة: ${S.attempts}</span></div>
      ${verdictMsg()}
    </form>`;
  }

  /* ---------- الرسم العام ---------- */
  function renderChrome() {
    const n = C.collectFacts(CS, S).length;
    document.getElementById('tabs').innerHTML = TABS.map(([id, label]) => `<button type="button" data-tab="${id}"${S.tab === id ? ' aria-current="page"' : ''}>${label}${id === 'time' && n ? `<span class="n">${n}</span>` : ''}</button>`).join('');
    const tabs = document.getElementById('tabs');
    tabs.hidden = ui.library;
    document.querySelector('.stats').hidden = ui.library;
    document.querySelector('.foot .link').hidden = ui.library;
    const solvedN = CASES.filter((c) => { const st = stateOf(c); return !!(st && st.solved); }).length;
    const libBtn = `<button type="button" data-act="library" aria-pressed="${ui.library}" title="كل القضايا"><span class="ico" aria-hidden="true">☰</span><span class="nm">القضايا</span><span class="cnt t">${solvedN}/${CASES.length}</span></button>`;
    const cur = ui.library ? '' : `<span class="cur"><b>${esc(CS.no)}</b><span class="nm">${tx(CS.title)}</span>${levelTag(CS)}</span>`;
    document.getElementById('cases').innerHTML = libBtn + cur;
  }

  /* القضية التالية المقترحة: أول قضية لم تُحل، بترتيب المستويات */
  function nextCase() {
    return ordered().find((c) => c.id !== CS.id && !((stateOf(c) || {}).solved)) || null;
  }

  /* ---------- ملفات القضايا ---------- */
  function libCard(c) {
    const st = stateOf(c);
    const facts = Object.fromEntries(c.facts);
    let state = '<span class="state">لم تبدأ</span>';
    if (st && st.solved) state = `<span class="state done">محلولة ✓ ${esc(st.score)} نقطة، ${tx(C.rankFor(st.score))}</span>`;
    else if (st && (st.seconds > 0 || Object.keys(st.seen || {}).length)) state = `<span class="state going">قيد التحقيق: ${esc(st.score)} نقطة</span>`;
    return `<button type="button" class="libcard" data-case="${esc(c.id)}">
      <span class="thumb" aria-hidden="true">${c.hero}</span>
      <span class="body">
        <span class="hd"><span class="code">${esc(c.no)}</span>${levelTag(c)}</span>
        <b>${tx(c.title)}</b>
        <small>${tx(c.subtitle)}</small>
        <span class="meta">${tx(facts['الوقت المتوقع'] || '')} · ${tx(facts['المشتبه بهم'] || '')} مشتبه بهم</span>
        ${state}
      </span>
    </button>`;
  }

  function library() {
    const counts = Object.fromEntries(C.LEVELS.map((l) => [l.id, CASES.filter((c) => levelOf(c).id === l.id).length]));
    const chip = (id, label, n) => `<button type="button" class="chip" data-level="${id}" aria-pressed="${ui.level === id}">${label} <span class="t">${n}</span></button>`;
    const groups = C.LEVELS.filter((l) => counts[l.id] && (ui.level === 'all' || ui.level === l.id)).map((l) => `
      <section class="lvlgroup">
        <h2>${levelTag({ level: l.id })} ${tx(l.label)}</h2>
        <p class="muted">${tx(l.about)}</p>
        <div class="libgrid">${CASES.filter((c) => levelOf(c).id === l.id).map(libCard).join('')}</div>
      </section>`).join('');
    return `<section class="case-head">
      <span class="muted">ملفات أثَر</span>
      <h1>اختر قضيتك</h1>
      <p class="sub">${CASES.length === 2 ? 'قضيتان' : `${CASES.length} قضايا`} في ثلاثة مستويات. لكل قضية نقاطها ووقتها وتقدّمها المحفوظ وحدها في هذا المتصفح.</p>
    </section>
    <div class="chips" role="group" aria-label="تصفية حسب المستوى">${chip('all', 'الكل', CASES.length)}${C.LEVELS.map((l) => chip(l.id, l.label, counts[l.id])).join('')}</div>
    ${groups}`;
  }

  function render() {
    if (chartObs) { chartObs.disconnect(); chartObs = null; }
    avN = 0;
    const views = { brief, scene, lab, people, time, board, verdict };
    const resetBar = ui.confirm === 'reset'
      ? `<div class="verdict-msg" style="margin:0 0 20px"><b>سيُمحى تقدّمك في هذه القضية كله.</b><div class="confirm"><button type="button" class="btn warn" data-act="reset-yes">نعم، ابدأ من جديد</button><button type="button" class="btn" data-act="cancel">تراجع</button></div></div>`
      : '';
    view.innerHTML = ui.library ? library() : resetBar + (views[S.tab] || brief)();
    if (!ui.library) mountChart();
    renderChrome();
    hud();
    save();
  }

  function go(tab) {
    if (!TABS.some((t) => t[0] === tab)) return;
    S.tab = tab;
    ui.confirm = null;
    ui.codeMsg = null;
    if (tab === 'scene') withFacts(() => { S.seen.scene = true; });
    render();
    window.scrollTo(0, 0);
  }

  function setHash(h) {
    if (location.hash === '#' + h) return;
    try { history.replaceState(null, '', '#' + h); } catch (e) { location.hash = h; }
  }

  function switchCase(id) {
    if (!caseById(id)) return;
    const same = CS && CS.id === id;
    if (same && !ui.library) return;
    if (!same) useCase(id);
    ui.library = false;
    render();
    window.scrollTo(0, 0);
    setHash(id);
  }

  function showLibrary() {
    save();
    ui.library = true;
    ui.confirm = null;
    render();
    window.scrollTo(0, 0);
    setHash('cases');
  }

  function openEv(id) {
    const ev = findEv(id);
    if (!ev) return;
    S.selectedEvidence = id;
    withFacts(() => { S.seen['ev:' + id] = true; });
    if (S.tab !== 'lab') { S.tab = 'lab'; window.scrollTo(0, 0); }
    render();
    if (narrow()) scrollToId('detail');
  }

  function toggleLink(evId, pid) {
    const ev = findEv(evId);
    const p = suspects().find((x) => x.id === pid);
    if (!ev || !p || !S.seen['ev:' + evId]) return;
    const before = unlockedSet();
    const list = (S.links[evId] || []).slice();
    const i = list.indexOf(pid);
    if (i >= 0) list.splice(i, 1); else list.push(pid);
    S.links[evId] = list;
    const fresh = [...unlockedSet()].filter((q) => !before.has(q));
    if (fresh.length) toast(`فُتح سؤال مواجهة مع ${p.short}`);
    render();
  }

  function checkCode() {
    const input = document.getElementById('codeInput');
    const v = C.normalizeDigits(input ? input.value : '').replace(/\D/g, '');
    if (v === CS.scene.puzzle.answer) {
      ui.codeMsg = null;
      ui.confirm = null;
      withFacts(() => { S.codeOpen = true; });
      toast(`فُتح: ${CS.archive.code} في الأدلة`);
      render();
    } else {
      ui.codeMsg = v.length === 4 ? 'الرمز غير صحيح، وما زال مقفلاً.' : 'الرمز أربعة أرقام.';
      render();
      const again = document.getElementById('codeInput');
      if (again) again.focus();
    }
  }

  async function submitVerdict() {
    if (ui.busy || S.solved) return;
    if (PICKS.some((k) => !S.pick[k])) { toast('اختر المتهم والدافع والدليل الحاسم أولاً.'); return; }
    if (!SEALED) { toast('ملف الحل غير متاح، تعذّر التحقق.'); return; }
    const forCase = CS.id;
    ui.busy = true;
    render();
    let r;
    try {
      r = await C.checkVerdict(SEALED, S.pick);
    } catch (e) {
      ui.busy = false;
      render();
      toast('تعذّر التحقق من الاتهام في هذا المتصفح.');
      return;
    }
    ui.busy = false;
    if (CS.id !== forCase) return;
    S.attempts += 1;
    const delta = C.verdictDelta(r);
    S.score = Math.max(0, S.score + delta);
    if (r.debrief) {
      S.solved = true;
      S.debrief = r.debrief;
      S.lastVerdict = null;
      toast(`+${delta} نقطة: أُغلقت القضية`);
    } else {
      S.lastVerdict = r.suspect ? 'partial' : 'wrong';
      bump();
    }
    render();
    window.scrollTo(0, 0);
  }

  /* ---------- الأحداث ---------- */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.case) return switchCase(d.case);
    if (d.level) {
      if (d.level !== 'all' && !C.LEVELS.some((l) => l.id === d.level)) return;
      ui.level = d.level;
      return render();
    }
    if (d.tab) return go(d.tab);
    if (d.ev) return openEv(d.ev);
    if (d.evOpen) return openEv(d.evOpen);
    if (d.person) {
      if (!CS.people.some((p) => p.id === d.person)) return;
      S.person = d.person;
      S.personView = 'questions';
      render();
      scrollToId('profile');
      return;
    }
    if (d.pview) {
      if (!['questions', 'records'].includes(d.pview) || !S.person) return;
      S.personView = d.pview;
      if (d.pview === 'records') withFacts(() => { S.seen['rec:' + S.person] = true; });
      return render();
    }
    if (d.ask) {
      const p = CS.people.find((x) => x.id === S.person);
      const q = p && p.questions.find((x) => x.id === d.ask);
      if (!q || !C.isUnlocked(q, p.id, S.links) || S.asked[q.id]) return;
      withFacts(() => { S.asked[q.id] = true; });
      return render();
    }
    if (d.link) {
      const [evId, pid] = d.link.split('|');
      return toggleLink(evId, pid);
    }
    if (d.note) {
      ui.flash = d.note;
      render();
      scrollToId('note-' + d.note);
      setTimeout(() => {
        ui.flash = null;
        const el = document.getElementById('note-' + d.note);
        if (el) el.classList.remove('flash');
      }, 1600);
      return;
    }
    switch (d.act) {
      case 'library': return showLibrary();
      case 'hint': ui.confirm = 'hint'; return render();
      case 'hint-yes':
        if (S.hint) return;
        ui.confirm = null;
        S.hint = true;
        spend(CS.hint.cost, 'تلميح القضية');
        return render();
      case 'code-hint': ui.confirm = 'code-hint'; return render();
      case 'code-hint-yes': {
        const h = CS.scene.puzzle.hints[S.codeHint];
        ui.confirm = null;
        if (!h) return render();
        S.codeHint += 1;
        spend(h.cost, 'تلميح الرمز');
        return render();
      }
      case 'reset':
        ui.confirm = 'reset';
        render();
        window.scrollTo(0, 0);
        return;
      case 'reset-yes':
        S = C.defaultState();
        sanitize();
        ui.confirm = null;
        ui.codeMsg = null;
        render();
        window.scrollTo(0, 0);
        return;
      case 'cancel': ui.confirm = null; return render();
      default:
    }
  });

  document.addEventListener('submit', (e) => {
    e.preventDefault();
    if (e.target.id === 'codeForm') checkCode();
    else if (e.target.id === 'verdictForm') submitVerdict();
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (!t.closest('#verdictForm') || !PICKS.includes(t.name)) return;
    S.pick[t.name] = t.value;
    sanitize();
    save();
  });

  document.addEventListener('input', (e) => {
    if (e.target.id !== 'notes') return;
    S.notes = e.target.value.slice(0, 5000);
    saveSoon();
  });

  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  window.addEventListener('hashchange', () => (location.hash === '#cases' ? showLibrary() : switchCase(location.hash.slice(1))));

  /* ---------- التشغيل ---------- */
  function start(data) {
    if (!C || !CASES.length) {
      view.innerHTML = '<p class="loading">تعذّر تحميل ملفات القضايا.</p>';
      return;
    }
    const hotOk = data && typeof data === 'object' && caseById(data.caseId) && data.state && typeof data.state === 'object';
    const fromHash = caseById(location.hash.slice(1));
    const id = hotOk ? data.caseId : fromHash ? fromHash.id : ordered()[0].id;
    useCase(id, hotOk ? data.state : null);
    ui.library = hotOk ? data.library === true : !fromHash;
    if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ caseId: CS.id, state: S, library: ui.library }));
    render();
    let n = 0;
    setInterval(() => {
      if (document.hidden || S.solved || ui.library) return;
      S.seconds += 1;
      document.getElementById('clock').textContent = C.formatClock(S.seconds);
      if (++n % 10 === 0) save();
    }, 1000);
  }

  const hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready(start);
  else start((hot && hot.data) || {});
}
