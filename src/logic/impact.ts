import type { Day } from '../../lib/types.js';
import { mean, sd, shift } from './stats.js';

// Impact (Plews et al.): the night after a Session against the owner's usual, where the usual is the 7-day mean of
// ln HRV (or of resting heart rate) up to the Session's day, and a change within half its day-to-day SD is "about usual"
// (the smallest worthwhile change, Buchheit 2014). Garmin dates a night by the morning it ends, so the night after a
// Session on day D is dated D + 1. Association, not cause.
// Higher HRV and lower resting HR are better, as readiness reads them.
export type Verdict = 'better' | 'worse' | 'usual';
export interface NightChange { value: number; usual: number; change: number; verdict: Verdict } // change: % for HRV, bpm for resting HR
export interface Impact { hrv: NightChange | null; rhr: NightChange | null }

const WINDOW = 7;
const MIN = 3; // readings the usual needs inside its 7 days

function nightChange(days: Map<string, Day>, date: string, key: 'hrv' | 'restingHr'): NightChange | null {
  const next = days.get(shift(date, 1))?.[key];
  const base = Array.from({ length: WINDOW }, (_, i) => days.get(shift(date, -i))?.[key]).filter((v): v is number => v != null && v > 0);
  if (next == null || next <= 0 || base.length < MIN) return null;
  const log = key === 'hrv'; // HRV is skewed, so Plews works in ln
  const xs = log ? base.map(Math.log) : base;
  const m = mean(xs)!;
  const s = sd(xs) ?? 0;
  const x = log ? Math.log(next) : next;
  const verdict: Verdict = Math.abs(x - m) <= 0.5 * s ? 'usual' : (x > m) === log ? 'better' : 'worse';
  return log ? { value: next, usual: Math.exp(m), change: (Math.exp(x - m) - 1) * 100, verdict } : { value: next, usual: m, change: next - m, verdict };
}

// Null until the next night's data exists.
export function impactOf(days: Day[] | Map<string, Day>, date: string): Impact | null {
  const by = days instanceof Map ? days : new Map(days.map((d) => [d.date, d]));
  const i = { hrv: nightChange(by, date, 'hrv'), rhr: nightChange(by, date, 'restingHr') };
  return i.hrv || i.rhr ? i : null;
}

export interface NightsSummary { n: number; change: number; worse: number }
export interface ImpactSummary { n: number; hrv: NightsSummary | null; rhr: NightsSummary | null }

const summarise = (xs: NightChange[]): NightsSummary | null =>
  xs.length ? { n: xs.length, change: mean(xs.map((x) => x.change))!, worse: xs.filter((x) => x.verdict === 'worse').length } : null;

// A Sport's Sessions taken together: the mean change the night after, and how often it was worse than usual.
// Two Sessions on one day share a night, so each day counts once.
export function impactSummary(days: Day[], dates: string[]): ImpactSummary {
  const by = new Map(days.map((d) => [d.date, d]));
  const all = [...new Set(dates)].map((d) => impactOf(by, d)).filter((x) => x != null);
  return { n: all.length, hrv: summarise(all.flatMap((x) => (x.hrv ? [x.hrv] : []))), rhr: summarise(all.flatMap((x) => (x.rhr ? [x.rhr] : []))) };
}
