/* أثَر — منطق اللعبة الخالص (يعمل في المتصفح وفي Node للاختبارات) */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AtharCore = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const ITERATIONS = 120000;
  const enc = new TextEncoder();
  const dec = new TextDecoder();

  /* مستويات القضايا، بالترتيب الذي تُعرض به */
  const LEVELS = [
    { id: 'easy', label: 'مبتدئ', about: 'مشتبه بهم أقل وأدلة أقل، وكذبة واضحة تقود إلى الحل. بداية مناسبة لمن يلعب أول مرة.' },
    { id: 'medium', label: 'متوسط', about: 'دليل مضلِّل واحد على الأقل، ويحتاج الحل قراءة سجل أو منحنى بعناية ومقارنته بروايات الأشخاص.' },
    { id: 'hard', label: 'صعب', about: 'أكثر من دليل مضلِّل، والدليل الحاسم لا يظهر إلا بربط مصدرين أو أكثر.' },
    { id: 'expert', label: 'خبير', about: 'ستة مشتبه بهم، وأكاذيب نصفها صحيح، وأكثر من شخص يبدو مذنباً. الحل يحتاج استنتاجاً من منحنى وربط ثلاثة مصادر أو أكثر.' }
  ];

  /* ترتيب أوقات اليوم: ما قبل ساعة البداية (الظهر افتراضياً) يُعد بعد منتصف الليل.
     القضايا النهارية تمرّر ساعة بداية أبكر، مثل 5 */
  function timeKey(t, dayStart) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '').trim());
    if (!m) return Number.MAX_SAFE_INTEGER;
    const pivot = Number.isInteger(dayStart) && dayStart >= 0 && dayStart <= 23 ? dayStart : 12;
    let h = Number(m[1]);
    if (h < pivot) h += 24;
    return h * 60 + Number(m[2]);
  }

  function normalizeDigits(s) {
    return String(s || '')
      .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 1632))
      .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 1776))
      .trim();
  }

  /* عرض الوقت بنظام 12 ساعة. بيانات القضايا تبقى بنظام 24 ساعة للترتيب والاختبارات */
  const NBSP = '\u00a0';
  const DAY_PART = /^\s*(?:صباح|مساء|فجر|ظهر|عصر|ليل|[صم](?![\u0621-\u064A]))/;
  const hour12 = (h) => (h % 12 === 0 ? 12 : h % 12);
  function to12(t, compact) {
    const m = /^(\d{1,2}):([0-5]\d)$/.exec(String(t == null ? '' : t).trim());
    if (!m || Number(m[1]) > 23) return String(t == null ? '' : t);
    const h = Number(m[1]);
    const suffix = h < 12 ? 'ص' : 'م';
    return compact && m[2] === '00' ? `${hour12(h)}${NBSP}${suffix}` : `${hour12(h)}:${m[2]}${NBSP}${suffix}`;
  }
  /* يحوّل كل وقت داخل نص حر. إن تلاه «صباحاً» أو «مساءً» أو «ص/م» يكتفي بتصحيح الساعة */
  function times12(text) {
    const s = String(text == null ? '' : text);
    return s.replace(/(^|[^\d:])(\d{1,2}):([0-5]\d)(?![\d:])/g, (all, pre, hh, mm, at) => {
      const h = Number(hh);
      if (h > 23) return all;
      if (DAY_PART.test(s.slice(at + all.length))) return `${pre}${hour12(h)}:${mm}`;
      return `${pre}${hour12(h)}:${mm}${NBSP}${h < 12 ? 'ص' : 'م'}`;
    });
  }

  const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  /* «12/03» ← «3 ديسمبر». يأخذ الشهر من التاريخ نفسه، وإلا استعمل الشهر الاحتياطي */
  function dayMonth(d, fallback) {
    const m = /^(\d{1,2})\/(\d{1,2})$/.exec(String(d == null ? '' : d).trim());
    if (!m) return String(d == null ? '' : d);
    const month = MONTHS[Number(m[1]) - 1] || fallback || '';
    return `${Number(m[2])} ${month}`.trim();
  }

  function formatClock(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(sec / 3600);
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return h ? `${h}:${m}:${s}` : `${m}:${s}`;
  }

  function toB64(bytes) {
    let bin = '';
    bytes = new Uint8Array(bytes);
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function fromB64(s) {
    const bin = atob(s);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function subtle() {
    const c = (typeof crypto !== 'undefined' && crypto) || (typeof globalThis !== 'undefined' && globalThis.crypto);
    if (!c || !c.subtle) throw new Error('crypto.subtle unavailable');
    return c.subtle;
  }

  async function sha256hex(str) {
    const buf = await subtle().digest('SHA-256', enc.encode(str));
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
  }

  function partHash(salt, kind, id) {
    return sha256hex(`${salt}|${kind}|${id}`);
  }

  async function deriveKey(password, saltB64, iterations) {
    const base = await subtle().importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
    return subtle().deriveKey(
      { name: 'PBKDF2', salt: fromB64(saltB64), iterations: iterations || ITERATIONS, hash: 'SHA-256' },
      base,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  function answerKey(pick) {
    return `${pick.suspect}|${pick.motive}|${pick.evidence}`;
  }

  /* يُستخدم في أداة الختم فقط: يحوّل الحل الصريح إلى بصمات وصندوق مشفّر */
  async function sealSolution(secret, saltB64, iterations) {
    const iters = iterations || ITERATIONS;
    const c = typeof crypto !== 'undefined' ? crypto : globalThis.crypto;
    const salt = saltB64 || toB64(c.getRandomValues(new Uint8Array(16)));
    const iv = c.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(answerKey(secret.solution), salt, iters);
    const ct = await subtle().encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(secret.debrief)));
    return {
      v: 1,
      salt,
      iterations: iters,
      parts: {
        suspect: await partHash(salt, 'suspect', secret.solution.suspect),
        motive: await partHash(salt, 'motive', secret.solution.motive),
        evidence: await partHash(salt, 'evidence', secret.solution.evidence)
      },
      box: { iv: toB64(iv), ct: toB64(ct) }
    };
  }

  async function openDebrief(sealed, pick) {
    try {
      const key = await deriveKey(answerKey(pick), sealed.salt, sealed.iterations);
      const pt = await subtle().decrypt({ name: 'AES-GCM', iv: fromB64(sealed.box.iv) }, key, fromB64(sealed.box.ct));
      return JSON.parse(dec.decode(pt));
    } catch (e) {
      return null;
    }
  }

  /* يقارن كل جزء من الاتهام ببصمته، ولا يفك الملخص إلا عند صحة الأجزاء الثلاثة */
  async function checkVerdict(sealed, pick) {
    const [s, m, e] = await Promise.all([
      partHash(sealed.salt, 'suspect', pick.suspect),
      partHash(sealed.salt, 'motive', pick.motive),
      partHash(sealed.salt, 'evidence', pick.evidence)
    ]);
    const result = {
      suspect: s === sealed.parts.suspect,
      motive: m === sealed.parts.motive,
      evidence: e === sealed.parts.evidence,
      debrief: null
    };
    if (result.suspect && result.motive && result.evidence) {
      result.debrief = await openDebrief(sealed, pick);
      if (!result.debrief) result.suspect = result.motive = result.evidence = false;
    }
    return result;
  }

  const RULES = { start: 100, solved: 50, wrongSuspect: -20, wrongDetail: -10 };

  function verdictDelta(r) {
    if (r.suspect && r.motive && r.evidence) return RULES.solved;
    if (!r.suspect) return RULES.wrongSuspect;
    return RULES.wrongDetail;
  }

  function rankFor(score) {
    if (score >= 135) return 'كبير المحققين';
    if (score >= 110) return 'محقق أول';
    if (score >= 80) return 'محقق';
    return 'محقق متدرّب';
  }

  function shuffled(list, rand) {
    const a = list.slice();
    const r = rand || Math.random;
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function defaultState() {
    return {
      v: 1,
      score: RULES.start,
      seconds: 0,
      tab: 'brief',
      person: null,
      personView: 'questions',
      seen: {},
      asked: {},
      links: {},
      selectedEvidence: null,
      notes: '',
      hint: false,
      codeHint: 0,
      codeOpen: false,
      pick: { suspect: '', motive: '', evidence: '' },
      orders: null,
      attempts: 0,
      lastVerdict: null,
      solved: false,
      debrief: null
    };
  }

  function mergeState(saved) {
    const base = defaultState();
    if (!saved || typeof saved !== 'object') return base;
    const out = Object.assign(base, saved);
    out.pick = Object.assign({ suspect: '', motive: '', evidence: '' }, saved.pick || {});
    for (const k of ['seen', 'asked', 'links']) if (!out[k] || typeof out[k] !== 'object') out[k] = {};
    if (typeof out.score !== 'number' || !isFinite(out.score)) out.score = RULES.start;
    out.score = Math.max(0, out.score);
    return out;
  }

  /* هل فُتح سؤال المواجهة؟ يكفي أن يربط اللاعب الدليل المطلوب بالمشتبه به */
  function isUnlocked(q, personId, links) {
    if (!q.unlock) return true;
    return (links[q.unlock] || []).includes(personId);
  }

  /* الوقائع المكتشفة: كل مصدر شوهد يضيف وقائعه إلى الخط الزمني */
  function collectFacts(cs, state) {
    const facts = [];
    const add = (list, src, label) => {
      for (const f of list || []) facts.push({ id: f.id, t: f.t, text: f.text, src, label });
    };
    const seen = state.seen || {};
    for (const ev of cs.evidence) if (seen['ev:' + ev.id]) add(ev.facts, 'ev:' + ev.id, ev.code);
    if (state.codeOpen && cs.archive) add(cs.archive.facts, 'ev:' + cs.archive.id, cs.archive.code);
    for (const n of cs.scene.notes) if (seen['scene']) add(n.facts, 'scene', 'المكان');
    for (const p of cs.people) {
      for (const q of p.questions) if (state.asked[q.id]) add(q.facts, 'q:' + q.id, p.short);
      if (seen['rec:' + p.id]) {
        for (const row of (p.bank || []).concat(p.calls || [])) if (row.fact) add([row.fact], 'rec:' + p.id, p.short);
      }
    }
    const uniq = new Map();
    for (const f of facts) if (!uniq.has(f.id)) uniq.set(f.id, f);
    return Array.from(uniq.values()).sort((a, b) => timeKey(a.t, cs.dayStart) - timeKey(b.t, cs.dayStart));
  }

  function countAllFacts(cs) {
    const ids = new Set();
    const take = (l) => (l || []).forEach((f) => ids.add(f.id));
    cs.evidence.forEach((e) => take(e.facts));
    if (cs.archive) take(cs.archive.facts);
    cs.scene.notes.forEach((n) => take(n.facts));
    cs.people.forEach((p) => {
      p.questions.forEach((q) => take(q.facts));
      (p.bank || []).concat(p.calls || []).forEach((r) => r.fact && ids.add(r.fact.id));
    });
    return ids.size;
  }

  return {
    ITERATIONS, RULES, LEVELS, timeKey, to12, times12, dayMonth, normalizeDigits, formatClock, sha256hex, partHash,
    sealSolution, openDebrief, checkVerdict, verdictDelta, rankFor, shuffled,
    defaultState, mergeState, isUnlocked, collectFacts, countAllFacts, toB64, fromB64
  };
});
