import type { Day } from '../../lib/types.js';
import { mean, sd, shift } from './stats.js';

// Impact (Plews et al.): the night after a Session against the owner's usual, where the usual is the 7-day mean of
// ln HRV (or of resting heart rate) up to the Session's day, and a change within half its day-to-day SD is "about usual"
// (the smallest worthwhile change, Buchheit 2014). Garmin dates a night by the morning it ends, so the night after a
// Session on day D is dated D + 1. Association, not cause.
export type Direction = 'higher' | 'lower' | 'usual';
export interface Signal { value: number; usual: number; change: number; dir: Direction } // change: % for HRV, bpm for resting HR
export interface Impact { hrv: Signal | null; rhr: Signal | null }

const WINDOW = 7;
const MIN = 3; // readings the usual needs inside its 7 days

function compare(days: Map<string, Day>, date: string, k: 'hrv' | 'restingHr'): Signal | null {
  const next = days.get(shift(date, 1))?.[k];
  const base = Array.from({ length: WINDOW }, (_, i) => days.get(shift(date, -i))?.[k]).filter((v): v is number => v != null && v > 0);
  if (next == null || next <= 0 || base.length < MIN) return null;
  const log = k === 'hrv'; // HRV is skewed, so Plews works in ln
  const xs = log ? base.map(Math.log) : base;
  const m = mean(xs)!;
  const s = sd(xs) ?? 0;
  const x = log ? Math.log(next) : next;
  const dir: Direction = Math.abs(x - m) <= 0.5 * s ? 'usual' : x > m ? 'higher' : 'lower';
  return log ? { value: next, usual: Math.exp(m), change: (Math.exp(x - m) - 1) * 100, dir } : { value: next, usual: m, change: next - m, dir };
}

// Null until the next night's data exists.
export function impactOf(days: Day[] | Map<string, Day>, date: string): Impact | null {
  const by = days instanceof Map ? days : new Map(days.map((d) => [d.date, d]));
  const i = { hrv: compare(by, date, 'hrv'), rhr: compare(by, date, 'restingHr') };
  return i.hrv || i.rhr ? i : null;
}

export interface ImpactSummary { n: number; hrv: { n: number; change: number; lower: number } | null; rhr: { n: number; change: number; higher: number } | null }

// A Sport's Sessions taken together: the mean change the night after, and how often HRV fell or resting HR rose
// beyond usual. Two Sessions on one day share a night, so each day counts once.
export function impactSummary(days: Day[], dates: string[]): ImpactSummary {
  const by = new Map(days.map((d) => [d.date, d]));
  const all = [...new Set(dates)].map((d) => impactOf(by, d)).filter((x) => x != null);
  const hrv = all.flatMap((x) => (x.hrv ? [x.hrv] : []));
  const rhr = all.flatMap((x) => (x.rhr ? [x.rhr] : []));
  return {
    n: all.length,
    hrv: hrv.length ? { n: hrv.length, change: mean(hrv.map((x) => x.change))!, lower: hrv.filter((x) => x.dir === 'lower').length } : null,
    rhr: rhr.length ? { n: rhr.length, change: mean(rhr.map((x) => x.change))!, higher: rhr.filter((x) => x.dir === 'higher').length } : null,
  };
}
