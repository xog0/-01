/* أثَر — واجهة اللعب */
{
  'use strict';
  const C = window.AtharCore;
  const CS = (window.ATHAR_CASES || [])[0];
  const SEALED = CS && (window.ATHAR_SEALED || {})[CS.id];
  const view = document.getElementById('view');
  const TABS = [['brief', 'الملف'], ['scene', 'المكان'], ['lab', 'الأدلة'], ['people', 'الأشخاص'], ['time', 'الخط الزمني'], ['board', 'اللوحة'], ['verdict', 'الاتهام']];
  const PICKS = ['suspect', 'motive', 'evidence'];
  const ui = { confirm: null, codeMsg: null, busy: false, flash: null };
  let S = C.defaultState();
  let chartObs = null;
  let toastT = 0;
  let saveT = 0;
  let avN = 0;

  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  /* نص للعرض: يعزل الأرقام ذات علامة الدرجة حتى لا تنقلب في السطر العربي */
  const tx = (v) => esc(v).replace(/(\d+(?:\.\d+)?°)/g, '<span class="t">$1</span>');
  const arr = (v) => (Array.isArray(v) ? v : []);
  const suspects = () => CS.people.filter((p) => p.kind === 'suspect');
  const fem = (p) => String((p.avatar || {}).wear || '').startsWith('shayla');
  const kindTag = (p) => (p.kind === 'suspect' ? (fem(p) ? 'مشتبه بها' : 'مشتبه به') : (fem(p) ? 'شاهدة' : 'شاهد'));
  const allEvidence = () => CS.evidence.concat(S.codeOpen && CS.archive ? [CS.archive] : []);
  const findEv = (id) => allEvidence().find((e) => e.id === id) || null;
  const factsWord = (n) => (n === 1 ? 'واقعة جديدة' : n === 2 ? 'واقعتان جديدتان' : n <= 10 ? `${n} وقائع جديدة` : `${n} واقعة جديدة`);

  /* ---------- الحفظ ---------- */
  function load() {
    try {
      const raw = localStorage.getItem(CS.storageKey);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }
  function save() {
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
    if (shayla) {
      const sc = wear === 'shayla-dark' ? '#15191c' : '#365a66';
      s += `<path d="M60 20Q28 22 28 60Q28 94 12 124L108 124Q92 94 92 60Q92 22 60 20Z" fill="${sc}"/><path d="M60 20Q28 22 28 60Q28 94 12 124L40 124Q36 80 40 58Q42 30 60 20Z" fill="#ffffff" opacity=".06"/>`;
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
    if (shayla) s += `<path d="M38 50Q42 30 60 30Q78 30 82 50Q76 38 60 38Q44 38 38 50Z" fill="${wear === 'shayla-dark' ? '#0d1012' : '#2b4953'}"/>`;
    if (wear === 'kuma') {
      s += `<path d="M37 46Q37 24 60 24Q83 24 83 46Z" fill="#f0ead8"/>`;
      for (let i = 0; i < 6; i++) s += `<circle cx="${44 + i * 6.4}" cy="40" r="1.8" fill="#b5543c"/><circle cx="${47 + i * 6.4}" cy="33" r="1.6" fill="#3d6b5a"/>`;
    }
    if (wear === 'cap') s += `<path d="M38 48Q38 27 60 27Q82 27 82 48Z" fill="#26404a"/><path d="M38 48Q62 43 94 50L93 55Q62 49 38 52Z" fill="#1b2f36"/>`;
    return s + '</g></svg>';
  }

  function sceneSvg() {
    let wall = '';
    for (let x = 0; x <= 1200; x += 48) wall += `<line x1="${x}" y1="56" x2="${x}" y2="318"/>`;
    let boxes = '';
    const stack = (x0, y0, cols, rows, op) => {
      boxes += `<g opacity="${op}"><rect x="${x0 - 6}" y="${y0 + 44}" width="${cols * 74 + 8}" height="12" fill="#6e5130"/><rect x="${x0 - 6}" y="${y0 + 44}" width="${cols * 74 + 8}" height="3" fill="#a07a4a"/>`;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = x0 + c * 74;
          const y = y0 - r * 46;
          boxes += `<rect x="${x}" y="${y}" width="70" height="44" rx="3" fill="url(#box)"/><rect x="${x}" y="${y}" width="70" height="7" fill="#000" opacity=".2"/><rect x="${x + 18}" y="${y + 17}" width="34" height="13" rx="2" fill="#efe0c4" opacity=".8"/><rect x="${x + 56}" y="${y}" width="14" height="44" fill="#000" opacity=".14"/>`;
        }
      }
      boxes += '</g>';
    };
    stack(64, 262, 3, 5, 0.95);
    stack(936, 262, 3, 3, 0.7);
    return `<svg viewBox="0 0 1200 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="wallG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2c30"/><stop offset="1" stop-color="#0e1618"/></linearGradient>
        <linearGradient id="floorG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#162022"/><stop offset="1" stop-color="#080c0d"/></linearGradient>
        <linearGradient id="doorG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#66777b"/><stop offset="1" stop-color="#36444a"/></linearGradient>
        <linearGradient id="coneG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8fbff" stop-opacity=".22"/><stop offset="1" stop-color="#e8fbff" stop-opacity="0"/></linearGradient>
        <linearGradient id="frostG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7ad7ea" stop-opacity="0"/><stop offset="1" stop-color="#bff2ff" stop-opacity=".45"/></linearGradient>
        <linearGradient id="box" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a6a3a"/><stop offset="1" stop-color="#6f4826"/></linearGradient>
      </defs>
      <rect width="1200" height="400" fill="url(#wallG)"/>
      <g stroke="#ffffff" stroke-opacity=".05" stroke-width="2">${wall}</g>
      <rect y="30" width="1200" height="14" fill="#24363a"/><rect y="30" width="1200" height="3" fill="#ffffff" opacity=".08"/>
      <rect x="300" y="64" width="128" height="58" rx="6" fill="#203034"/><circle cx="338" cy="93" r="20" fill="#121c1e"/><circle cx="338" cy="93" r="6" fill="#33464a"/><rect x="370" y="78" width="44" height="6" rx="3" fill="#33464a"/><rect x="370" y="92" width="44" height="6" rx="3" fill="#33464a"/>
      <rect y="318" width="1200" height="82" fill="url(#floorG)"/>
      <line x1="0" y1="336" x2="1200" y2="336" stroke="#c9a227" stroke-opacity=".45" stroke-width="5" stroke-dasharray="40 26"/>
      ${boxes}
      <polygon points="560,48 640,48 800,318 400,318" fill="url(#coneG)"/>
      <rect x="556" y="44" width="88" height="10" rx="5" fill="#dff7ff"/>
      <rect x="478" y="58" width="244" height="260" fill="#0b1112"/>
      <rect x="490" y="68" width="220" height="250" fill="url(#doorG)"/>
      <rect x="490" y="68" width="3" height="250" fill="#ffffff" opacity=".25"/>
      <rect x="508" y="86" width="184" height="214" rx="4" fill="none" stroke="#ffffff" stroke-opacity=".12" stroke-width="2"/>
      <text x="584" y="166" text-anchor="middle" font-family="Changa, sans-serif" font-weight="700" font-size="88" fill="#e4eef0" opacity=".85">3</text>
      <rect x="490" y="276" width="220" height="42" fill="url(#frostG)"/>
      <ellipse cx="600" cy="326" rx="200" ry="14" fill="#7ad7ea" opacity=".16"/>
      <rect x="676" y="166" width="12" height="86" rx="6" fill="#c9d3d5"/><rect x="684" y="166" width="4" height="86" rx="2" fill="#000" opacity=".25"/>
      <rect x="650" y="196" width="52" height="20" rx="3" fill="#2a3437"/>
      <path d="M672 216q-8 20 4 34" stroke="#ff5a47" stroke-width="3" fill="none"/>
      <g transform="translate(650 246) rotate(-9)"><rect width="92" height="36" rx="5" fill="#ff5a47"/><rect width="92" height="5" rx="2" fill="#ffffff" opacity=".25"/><circle cx="12" cy="18" r="4.5" fill="#3a120d"/><text x="54" y="25" text-anchor="middle" font-family="Changa, sans-serif" font-weight="700" font-size="18" fill="#1a0d09">A-30418</text></g>
      <text x="800" y="110" text-anchor="middle" font-family="IBM Plex Sans Arabic, sans-serif" font-size="16" fill="#9fb6ba">غرفة 3</text>
      <rect x="744" y="118" width="112" height="60" rx="6" fill="#071012" stroke="#2b5c66" stroke-width="2"/>
      <text x="792" y="161" text-anchor="middle" font-family="Changa, sans-serif" font-weight="700" font-size="34" fill="#7ad7ea">2.1°</text>
      <circle cx="842" cy="130" r="4.5" fill="#7ee0a1"/>
    </svg>`;
  }

  /* منحنى الحرارة: يُرسم بالحجم الحقيقي ويُعاد رسمه عند تغيّر العرض */
  function mountChart() {
    const fig = document.getElementById('tempFig');
    if (!fig) return;
    const svg = fig.querySelector('svg');
    const tip = fig.querySelector('.tip');
    const T = CS.temp;
    const pts = T.series;
    const maxX = pts[pts.length - 1][0];
    const maxY = 16;
    const [h0, m0] = T.start.split(':').map(Number);
    const clock = (v) => {
      const t = (h0 * 60 + m0 + v) % 1440;
      return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
    };
    let geo = null;
    const draw = () => {
      const W = svg.clientWidth;
      const H = svg.clientHeight;
      if (!W || !H) return;
      const tight = W < 520;
      const m = { l: 36, r: 14, t: 34, b: 30 };
      const pw = W - m.l - m.r;
      const ph = H - m.t - m.b;
      const x = (v) => m.l + (v / maxX) * pw;
      const y = (v) => m.t + (1 - v / maxY) * ph;
      let g = `<rect x="${x(T.off)}" y="${m.t}" width="${x(T.on) - x(T.off)}" height="${ph}" fill="#26a9c8" opacity=".07"/>`;
      for (const v of [0, 4, 8, 12, 16]) g += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}" stroke="#ffffff" stroke-opacity=".08"/><text x="${m.l - 6}" y="${y(v) + 4}" text-anchor="end">${v}°</text>`;
      const step = tight ? 120 : 60;
      for (let v = 0; v <= maxX; v += step) g += `<text x="${x(v)}" y="${H - 9}" text-anchor="middle">${clock(v)}</text>`;
      g += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(T.threshold)}" y2="${y(T.threshold)}" stroke="#ff5a47" stroke-width="1.5" stroke-dasharray="5 5"/>`;
      g += `<text class="alarm" x="${W - m.r}" y="${y(T.threshold) - 8}" direction="rtl" text-anchor="start">حد الإنذار \u2066${T.threshold}°\u2069</text>`;
      const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p[0]).toFixed(1)} ${y(p[1]).toFixed(1)}`).join('');
      g += `<path d="${line}L${x(maxX)} ${y(0)}L${x(0)} ${y(0)}Z" fill="#26a9c8" opacity=".1"/>`;
      g += `<path d="${line}" fill="none" stroke="#26a9c8" stroke-width="2.5" stroke-linejoin="round"/>`;
      for (const [v, long, short] of [[T.off, 'إيقاف عن بُعد ' + clock(T.off), 'إيقاف ' + clock(T.off)], [T.on, 'تشغيل عن بُعد ' + clock(T.on), 'تشغيل ' + clock(T.on)]]) {
        g += `<line x1="${x(v)}" x2="${x(v)}" y1="${m.t - 18}" y2="${y(0)}" stroke="#f3e8dc" stroke-opacity=".5" stroke-dasharray="2 4"/>`;
        g += `<text class="lab" x="${x(v) + 5}" y="${m.t - 10}" direction="rtl" text-anchor="end">${tight ? short : long}</text>`;
      }
      const peak = pts.reduce((a, b) => (b[1] > a[1] ? b : a));
      g += `<circle cx="${x(peak[0])}" cy="${y(peak[1])}" r="4.5" fill="#26a9c8"/><text class="lab" x="${x(peak[0]) - 8}" y="${y(peak[1]) - 8}" text-anchor="end">${peak[1]}°</text>`;
      g += `<g id="hov" style="display:none"><line id="hovL" y1="${m.t}" y2="${y(0)}" stroke="#f3e8dc" stroke-opacity=".7"/><circle id="hovC" r="5" fill="#1a120e" stroke="#26a9c8" stroke-width="2.5"/></g>`;
      svg.innerHTML = g;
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
      const h = svg.querySelector('#hov');
      h.style.display = '';
      svg.querySelector('#hovL').setAttribute('x1', px);
      svg.querySelector('#hovL').setAttribute('x2', px);
      svg.querySelector('#hovC').setAttribute('cx', px);
      svg.querySelector('#hovC').setAttribute('cy', py);
      tip.textContent = `${clock(best[0])}  ${best[1]}°`;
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
      <span class="muted">القضية ${tx(CS.no)}، ${tx(CS.date)}</span>
      <h1>${tx(CS.title)}</h1>
      <p class="sub">${tx(CS.subtitle)}</p>
    </section>
    <div class="scene" role="img" aria-label="باب غرفة التبريد رقم 3 مغلق بختم تصدير أحمر، وشاشة الحرارة بجانبه تقرأ 2.1 درجة">${sceneSvg()}</div>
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
            <li>عاين المكان، وحاول فتح خزانة أرشيف الكاميرات.</li>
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
    const cell = (area, cls, title, sub, note, extra) => {
      const inner = `<b>${title}</b><small>${sub}</small>${extra || ''}`;
      return note
        ? `<button type="button" class="a-${area} ${cls}" data-note="${note}">${inner}</button>`
        : `<div class="a-${area} ${cls}">${inner}</div>`;
    };
    return `<div class="plan" role="group" aria-label="مخطط الطابق الأرضي">
      ${cell('r1', 'cold', 'غرفة التبريد 1', 'حُمّلت منها شحنة الليلة')}
      ${cell('r2', 'cold', 'غرفة التبريد 2', 'مخزون الموسم')}
      ${cell('r3', 'cold hot', 'غرفة التبريد 3', 'موضع الجثة', 'n-room3', '<span class="sealtag">A-30418</span>')}
      ${cell('cor', '', 'ممر غرف التبريد', 'عربة العينات متروكة، والكاميرا معطّلة', 'n-corridor')}
      ${cell('dock', 'open', 'الرصيف 2', 'شاحنة التبريد <span class="t">21:20–22:12</span>')}
      ${cell('lab', '', 'مختبر الجودة', 'فحص الرطوبة عصر اليوم')}
      ${cell('off', '', 'مكتب المالك', 'العشاء، ولوحة التاريخ، والخزانة', 'n-office')}
      ${cell('gate', '', 'البوابة', 'كشك الحارس ولوحة الإنذارات')}
      ${cell('yard', 'open', 'ساحة المواقف', 'سيارة الحاج ما زالت في مكانها')}
    </div>`;
  }

  function safeHtml() {
    const pz = CS.scene.puzzle;
    if (S.codeOpen) {
      return `<div class="safe"><h3>${tx(pz.title)}</h3><p class="msg good">فُتحت الخزانة، وأُضيف الدليل ${tx(CS.archive.code)} إلى الأدلة.</p><button type="button" class="btn" data-ev-open="${tx(CS.archive.id)}">اقرأ ${tx(CS.archive.code)}</button></div>`;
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
      <span class="sticky-note">${tx(pz.note)}</span>
      <form id="codeForm" class="codein" autocomplete="off">
        <label for="codeInput" class="sr">رمز الخزانة</label>
        <input id="codeInput" name="code" inputmode="numeric" maxlength="4" placeholder="····">
        <button type="submit" class="btn main">افتح الخزانة</button>
      </form>
      ${ui.codeMsg ? `<p class="msg bad">${tx(ui.codeMsg)}</p>` : ''}
      ${shown}
      <div class="row" style="margin-top:12px">${hintCtl}</div>
    </div>`;
  }

  function scene() {
    const sc = CS.scene;
    return `<h2>المكان</h2>
    <p class="muted">${tx(sc.caption)}. اضغط على الغرف المحددة لقراءة ملاحظات المعاينة.</p>
    <div class="grid2">
      <div>
        ${planHtml()}
        <div class="notes" style="margin-top:16px">${sc.notes.map((n) => `<article class="panel note${ui.flash === n.id ? ' flash' : ''}" id="note-${tx(n.id)}"><h3>${tx(n.title)}</h3><p>${tx(n.body)}</p></article>`).join('')}</div>
      </div>
      <aside class="notes">
        <div class="plaque"><h3>لوحة تاريخ المصنع (مكتب المالك)</h3><ol>${sc.plaque.map(([y, t]) => `<li><b>${tx(y)}</b><span>${tx(t)}</span></li>`).join('')}</ol></div>
        ${safeHtml()}
      </aside>
    </div>`;
  }

  function linkerHtml(evId) {
    const linked = S.links[evId] || [];
    return `<div class="linker"><h3>اربط الدليل بمشتبه به</h3>
      <p class="muted">إذا وضعت الدليل في مواجهة صاحبه، يُفتح معه سؤال مواجهة في الاستجواب.</p>
      <div class="chips">${suspects().map((p) => `<button type="button" class="chip" data-link="${tx(evId)}|${tx(p.id)}" aria-pressed="${linked.includes(p.id)}">${tx(p.short)}</button>`).join('')}</div></div>`;
  }

  function detailHtml(ev) {
    const chart = ev.chart
      ? `<div class="fig" id="tempFig"><svg role="img" aria-label="حرارة الغرفة 3 من 20:00 إلى 06:30: ثابتة عند درجتين حتى 21:51، ثم ترتفع حتى 14.3 درجة عند 01:56، ثم تعود إلى درجتين قبل الخامسة"></svg><div class="tip" aria-hidden="true"></div></div>`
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
    return `<button type="button" class="card" data-ev="${tx(ev.id)}" aria-pressed="${S.selectedEvidence === ev.id}"><span class="code">${tx(ev.code)}</span><b>${tx(ev.title)}${fresh ? ' <span class="new">لم يُفحص</span>' : ''}</b><small>${tx(ev.dept)}</small></button>`;
  }

  function lab() {
    const arc = CS.archive;
    const arcCard = S.codeOpen ? card(arc) : `<div class="card locked"><span class="code">مقفل</span><b>${tx(arc.title)}</b><small>يُفتح برمز الخزانة في مكتب المالك (قسم المكان)</small></div>`;
    const ev = findEv(S.selectedEvidence);
    return `<h2>الأدلة</h2>
    <p class="muted">سبعة تقارير من فريق التحقيق، وثامن مقفل. اقرأ كل تقرير بعناية: التفاصيل الصغيرة تحسم القضية.</p>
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
      return `<div class="q${q.unlock ? ' conf' : ''}"><button type="button" data-ask="${tx(q.id)}" aria-expanded="${asked}"><span class="mark" aria-hidden="true">${asked ? '●' : '○'}</span><span>${q.unlock ? '<b>مواجهة:</b> ' : ''}${tx(q.q)}</span></button>${asked ? `<p class="ans">${tx(q.a)}</p>` : ''}</div>`;
    }).join('')}</div>`;
  }

  function records(p) {
    const day = (d) => `${Number(String(d).split('/')[1]) || esc(d)} سبتمبر`;
    const money = (n) => `${n > 0 ? '+' : '−'}${Math.abs(n).toLocaleString('en-US')}`;
    const bank = arr(p.bank).map((r) => `<tr><td class="t">${day(r.d)}</td><td>${tx(r.desc)}</td><td class="num t ${r.amt > 0 ? 'pos' : 'neg'}">${money(r.amt)}</td></tr>`).join('');
    const calls = arr(p.calls).map((r) => `<tr><td class="t">${tx(r.t)}</td><td>${tx(r.who)}</td><td>${tx(r.dir)}</td><td class="t">${tx(r.dur)}</td></tr>`).join('');
    return `<div class="tables">
      <div><h3>كشف الحساب (ريال)</h3><div class="scroll"><table><thead><tr><th>التاريخ</th><th>البيان</th><th class="num">المبلغ</th></tr></thead><tbody>${bank}</tbody></table></div></div>
      <div><h3>سجل الهاتف: ليلة 15 سبتمبر وصباح 16</h3><div class="scroll"><table><thead><tr><th>الوقت</th><th>الطرف</th><th>النوع</th><th>المدة</th></tr></thead><tbody>${calls}</tbody></table></div></div>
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
    const cards = CS.people.map((p) => `<button type="button" class="pcard" data-person="${tx(p.id)}" aria-pressed="${S.person === p.id}">${avatar(p)}<b>${tx(p.short)}</b><small>${tx(p.role)}</small><span class="tag ${p.kind === 'suspect' ? 's' : 'w'}">${kindTag(p)}</span></button>`).join('');
    return `<h2>الأشخاص</h2>
    <p class="muted">ثلاثة شهود وخمسة مشتبه بهم. الأسئلة مجانية؛ قارن كل رواية بالأدلة والسجلات.</p>
    <div class="people">${cards}</div>
    ${sel ? profile(sel) : '<div class="empty">اختر شخصاً لتبدأ استجوابه.</div>'}`;
  }

  function time() {
    const facts = C.collectFacts(CS, S);
    const total = C.countAllFacts(CS);
    let crossed = false;
    const items = facts.map((f) => {
      const late = C.timeKey(f.t) >= 24 * 60;
      let sep = '';
      if (late && !crossed) { crossed = true; sep = '<li class="mid">بعد منتصف الليل</li>'; }
      return `${sep}<li class="${late ? 'night' : ''}"><span class="tt">${tx(f.t)}</span><div>${tx(f.text)}<span class="src">${tx(f.label)}</span></div></li>`;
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
      const cells = sus.map((p) => `<td><button type="button" class="cell" data-link="${tx(ev.id)}|${tx(p.id)}" aria-pressed="${linked.includes(p.id)}" aria-label="ربط ${tx(ev.code)} بـ${tx(p.short)}" ${seen ? '' : 'disabled'}>${linked.includes(p.id) ? '✓' : ''}</button></td>`).join('');
      return `<tr class="${seen ? '' : 'off'}"><td>${tx(ev.code)}<small>${seen ? esc(ev.title) : 'لم يُفحص بعد'}</small></td>${cells}</tr>`;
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
        <h2>ما حدث تلك الليلة</h2>
        ${arr(d.summary).map((p) => `<p>${tx(p)}</p>`).join('')}
        <h3>مفاتيح الحل</h3>
        <ul class="keys">${arr(d.keys).map((k) => `<li>${tx(k)}</li>`).join('')}</ul>
        <h3>لماذا ليس غيرها</h3>
        <div class="excl">${arr(d.exclusions).map((e) => `<div class="panel"><h3>${tx(e.who)}</h3><p style="margin:0">${tx(e.why)}</p></div>`).join('')}</div>
      </div>
      <aside>
        <h2>الليلة كما وقعت</h2>
        <ol class="tl">${arr(d.timeline).map(([t, x]) => `<li><span class="tt">${tx(t)}</span><div>${tx(x)}</div></li>`).join('')}</ol>
      </aside>
    </div>
    <div class="row" style="margin-top:20px"><button type="button" class="btn" data-act="reset">العب القضية من جديد</button></div>`;
  }

  function verdict() {
    if (S.solved && S.debrief) return solved();
    const byOrder = (list, order) => order.map((id) => list.find((x) => x.id === id)).filter(Boolean);
    const opt = (name, id, inner) => `<label class="opt"><input type="radio" name="${name}" value="${tx(id)}"${S.pick[name] === id ? ' checked' : ''}>${inner}</label>`;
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
  function renderTabs() {
    const n = C.collectFacts(CS, S).length;
    document.getElementById('tabs').innerHTML = TABS.map(([id, label]) => `<button type="button" data-tab="${id}"${S.tab === id ? ' aria-current="page"' : ''}>${label}${id === 'time' && n ? `<span class="n">${n}</span>` : ''}</button>`).join('');
  }

  function render() {
    if (chartObs) { chartObs.disconnect(); chartObs = null; }
    avN = 0;
    const views = { brief, scene, lab, people, time, board, verdict };
    const resetBar = ui.confirm === 'reset'
      ? `<div class="verdict-msg" style="margin:0 0 20px"><b>سيُمحى تقدّمك في هذه القضية كله.</b><div class="confirm"><button type="button" class="btn warn" data-act="reset-yes">نعم، ابدأ من جديد</button><button type="button" class="btn" data-act="cancel">تراجع</button></div></div>`
      : '';
    view.innerHTML = resetBar + (views[S.tab] || brief)();
    mountChart();
    renderTabs();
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
    const v = C.normalizeDigits(input ? input.value : '');
    if (v === CS.scene.puzzle.answer) {
      ui.codeMsg = null;
      ui.confirm = null;
      withFacts(() => { S.codeOpen = true; });
      toast(`فُتحت الخزانة: ${CS.archive.code} في الأدلة`);
      render();
    } else {
      ui.codeMsg = v.length === 4 ? 'الرمز غير صحيح، والخزانة ما زالت مقفلة.' : 'الرمز أربعة أرقام.';
      render();
      const again = document.getElementById('codeInput');
      if (again) again.focus();
    }
  }

  async function submitVerdict() {
    if (ui.busy || S.solved) return;
    if (PICKS.some((k) => !S.pick[k])) { toast('اختر المتهم والدافع والدليل الحاسم أولاً.'); return; }
    if (!SEALED) { toast('ملف الحل غير متاح، تعذّر التحقق.'); return; }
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
        spend(h.cost, 'تلميح رمز الخزانة');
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

  /* ---------- التشغيل ---------- */
  function start(data) {
    if (!C || !CS) {
      view.innerHTML = '<p class="loading">تعذّر تحميل ملف القضية.</p>';
      return;
    }
    document.getElementById('caseName').textContent = `القضية ${CS.no}: ${CS.title}`;
    const fromHot = data && data.state && typeof data.state === 'object' ? data.state : null;
    S = C.mergeState(fromHot || load());
    sanitize();
    if (S.tab === 'scene') S.seen.scene = true;
    if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ state: S }));
    render();
    let n = 0;
    setInterval(() => {
      if (document.hidden || S.solved) return;
      S.seconds += 1;
      document.getElementById('clock').textContent = C.formatClock(S.seconds);
      if (++n % 10 === 0) save();
    }, 1000);
  }

  const hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready(start);
  else start((hot && hot.data) || {});
}
