// Shared helpers for the simulation modules. They change the draft state they are given; callers copy first.
import { LEVELS } from './trials.js';
import { METRICS, GROUPS, BLOCS, NAMES, TECHS } from './data.js';

const BLOC_IDS = Object.keys(BLOCS);
export const clamp = (v, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, v));
export const copy = s => structuredClone(s);
export const sum = a => a.reduce((x, y) => x + y, 0);

/** mulberry32 step; the seed lives in the state so saves replay identically. */
export function rnd(s) {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const between = (s, a, b) => a + rnd(s) * (b - a);

export const need = (ok, msg) => { if (!ok) throw new Error(msg); };
export const playable = s => need(!s.over, 'انتهت اللعبة');

export const shiftBloc = (s, k, d) => { s.blocs[k] = clamp(s.blocs[k] + d); };

/** People who are already content are harder to please: gains shrink from 55 up. */
export const room = v => (v <= 55 ? 1 : Math.max(0.1, (100 - v) / 45));

export function applyFx(s, fx, post) {
  for (const [key, d] of Object.entries(fx)) {
    if (key === 'treasury' || key === 'debt') s[key] += d;
    else if (key === 'influence') s.influence = clamp(s.influence + d, 0, 10);
    else if (key in s.metrics) s.metrics[key] = clamp(s.metrics[key] + d);
    else if (key in s.groups) s.groups[key] = clamp(s.groups[key] + (d > 0 ? d * room(s.groups[key]) : d));
    else if (key.startsWith('bloc:')) shiftBloc(s, key.slice(5), d);
    else if (key.startsWith('loyal:')) {
      const m = s.ministers[key === 'loyal:@' ? post : key.slice(6)];
      m.loyal = clamp(m.loyal + d);
    } else throw new Error(`unknown effect ${key}`);
  }
}

export function report(s, text) { s.news = [{ month: s.month, text }, ...s.news].slice(0, 40); }

export const anyBloc = s => BLOC_IDS[Math.floor(rnd(s) * BLOC_IDS.length)];

/** A new political figure whose name nobody in the state already has. */
export function makePerson(s, easy = false) {
  const used = new Set([...Object.values(s.ministers), ...Object.values(s.pool).flat(), ...(s.staff ?? []), ...(s.search?.list ?? []), ...Object.values(s.regions ?? {}).map(r => r.governor)].map(m => m.name));
  const free = NAMES.filter(n => !used.has(n));
  return {
    name: (free.length ? free : NAMES)[Math.floor(rnd(s) * (free.length || NAMES.length))],
    skill: Math.round(between(s, easy ? 45 : 30, easy ? 70 : 95)),
    honest: Math.round(between(s, 20, 95)),
    loyal: Math.round(between(s, easy ? 55 : 45, 80)),
    ambition: Math.round(between(s, 20, 90)),
    known: false,
    bloc: anyBloc(s),
  };
}

export const ORDER_KEYS = [...Object.keys(METRICS), ...Object.keys(GROUPS), ...BLOC_IDS.map(b => `bloc:${b}`)];
/** Positive when a change helps the player. */
export const goodness = (k, d) => d * (METRICS[k]?.good ?? 1);

/** Keeps at most five known effects, each within 8 points. Anything else in the input is ignored. */
export function boundFx(raw) {
  const fx = {};
  for (const k of ORDER_KEYS) {
    if (Object.keys(fx).length >= 5) break;
    const v = Object.hasOwn(raw, k) ? raw[k] : 0;
    if (typeof v === 'number' && Number.isFinite(v) && v) fx[k] = clamp(v, -8, 8);
  }
  return fx;
}

/** Fair price in billions: benefits cost money, harm lowers the price. */
export function priceOf(fx) {
  const parts = Object.entries(fx).map(([k, d]) => goodness(k, d));
  return (sum(parts.filter(x => x > 0)) + sum(parts.filter(x => x < 0)) * 0.7) * 0.7;
}

export const DEBT_LIMIT = 200, RICH_LIMIT = 1000;
/** Lenders trust oil countries, and any country that completes a major energy project, up to a trillion. */
export const debtLimit = s => (s.country.resource === 'oil' || TECHS.some(t => t.credit && s.techs.includes(t.id)) ? RICH_LIMIT : DEBT_LIMIT);

/** How hard the world pushes: the chosen level, growing slowly over a long rule. */
export const pressure = s => LEVELS[s.level].press * (1 + Math.min(0.5, reign(s) / 120));

/** Months the present ruler has been in the chair. */
export const reign = s => s.month - (s.since ?? 0);

/** Remembers a decision or turning point for the closing story. */
export function chronicle(s, text, kind = 'choice') { s.chronicle = [...s.chronicle, { month: s.month, text, kind }].slice(-90); }
