import type { Activity, Exercise } from '../../lib/types.js';
import type { SetRow } from '../../lib/fit.js';
import { isPartialWeek, weekStart } from './stats.js';

export const MUSCLES = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings and glutes', 'calves', 'core'] as const;
export type Muscle = (typeof MUSCLES)[number];

// Garmin spells a category BENCH_PRESS in the activity list and benchPress in the FIT file; both become "benchpress".
export const catKey = (c: string): string => c.toLowerCase().replace(/[^a-z]/g, '');
export const catName = (c: string): string => {
  const s = c.replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

// Our own reasoned assignment from standard anatomy (issue #12), not a published table. [primary, secondary].
// Categories not listed (olympic lifts, total body, plyometrics, carries, cardio, warm-up) count toward no group.
const P = (primary: Muscle[], secondary: Muscle[] = []): [Muscle[], Muscle[]] => [primary, secondary];
const MAP: Record<string, [Muscle[], Muscle[]]> = {
  benchpress: P(['chest'], ['triceps', 'shoulders']),
  shoulderpress: P(['shoulders'], ['triceps']),
  pushup: P(['chest'], ['triceps', 'shoulders', 'core']),
  flye: P(['chest'], ['shoulders']),
  lateralraise: P(['shoulders']),
  shoulderstability: P(['shoulders']),
  shrug: P(['shoulders'], ['back']),
  tricepsextension: P(['triceps']),
  curl: P(['biceps']),
  pullup: P(['back'], ['biceps']),
  row: P(['back'], ['biceps', 'shoulders']),
  deadlift: P(['hamstrings and glutes', 'back'], ['quads', 'core']),
  squat: P(['quads'], ['hamstrings and glutes', 'core']),
  lunge: P(['quads'], ['hamstrings and glutes']),
  legcurl: P(['hamstrings and glutes']),
  hipraise: P(['hamstrings and glutes'], ['core']),
  hipswing: P(['hamstrings and glutes'], ['core']),
  hipstability: P(['hamstrings and glutes'], ['core']),
  hyperextension: P(['back', 'hamstrings and glutes']),
  calfraise: P(['calves']),
  core: P(['core']),
  crunch: P(['core']),
  situp: P(['core']),
  legraise: P(['core']),
  plank: P(['core']),
  chop: P(['core']),
};
export const musclesOf = (category: string): [Muscle[], Muscle[]] => MAP[catKey(category)] ?? [[], []];

// Fractional sets (Pelland et al. 2025): each set counts 1.0 for a primary mover and 0.5 for a secondary one.
export function fractionalSets(exercises: Pick<Exercise, 'category' | 'sets'>[]): Record<Muscle, number> {
  const out = Object.fromEntries(MUSCLES.map((m) => [m, 0])) as Record<Muscle, number>;
  for (const e of exercises) {
    const [primary, secondary] = musclesOf(e.category);
    for (const m of primary) out[m] += e.sets;
    for (const m of secondary) out[m] += e.sets * 0.5;
  }
  return out;
}

// Groups a Session worked, primary movers first, each once.
export const targeted = (exercises: Pick<Exercise, 'category'>[]): Muscle[] => {
  const all = exercises.map((e) => musclesOf(e.category));
  return [...new Set([...all.flatMap(([p]) => p), ...all.flatMap(([, s]) => s)])];
};

export interface StrengthWeek { week: string; partial: boolean; sessions: number; muscles: Record<Muscle, number> }

// Every Monday week the days span, with Sessions counted and fractional sets summed per group. Empty weeks are 0.
export function strengthWeeks(days: { date: string }[], sessions: Pick<Activity, 'date' | 'exercises'>[]): StrengthWeek[] {
  if (!days.length) return [];
  const [first, last] = [days[0].date, days[days.length - 1].date];
  const weeks = new Map<string, StrengthWeek>();
  for (const { date } of days) {
    const week = weekStart(date);
    if (!weeks.has(week)) weeks.set(week, { week, partial: isPartialWeek(week, first, last), sessions: 0, muscles: fractionalSets([]) });
  }
  for (const s of sessions) {
    const w = weeks.get(weekStart(s.date));
    if (!w) continue;
    w.sessions++;
    const f = fractionalSets(s.exercises ?? []);
    for (const m of MUSCLES) w.muscles[m] += f[m];
  }
  return [...weeks.values()];
}

export interface StrengthMonth { month: string; sessions: number; minutes: number; sets: number }

// Calendar months, newest first. Neutral facts: no streaks or goals.
export function strengthMonths(sessions: Pick<Activity, 'date' | 'minutes' | 'exercises'>[]): StrengthMonth[] {
  const by = new Map<string, StrengthMonth>();
  for (const s of sessions) {
    const month = s.date.slice(0, 7);
    const m = by.get(month) ?? { month, sessions: 0, minutes: 0, sets: 0 };
    m.sessions++;
    m.minutes += s.minutes ?? 0;
    m.sets += (s.exercises ?? []).reduce((t, e) => t + e.sets, 0);
    by.set(month, m);
  }
  return [...by.values()].sort((a, b) => b.month.localeCompare(a.month));
}

export interface CategoryRow { category: string; sets: number; reps: number; volumeKg: number; maxKg: number | null }

// The Session page's strength body: the FIT's active sets grouped by category, in the order first done.
// The specific exercise is on only some sets, so category is the grain. Sets with no category are grouped as "unknown".
export function byCategory(sets: SetRow[]): CategoryRow[] {
  const by = new Map<string, CategoryRow>();
  for (const s of sets) {
    if (s.setType !== 'active') continue;
    const category = s.category ?? 'unknown';
    const r = by.get(category) ?? { category, sets: 0, reps: 0, volumeKg: 0, maxKg: null };
    r.sets++;
    r.reps += s.reps ?? 0;
    r.volumeKg += (s.reps ?? 0) * (s.weightKg ?? 0);
    if (s.weightKg != null && s.weightKg > (r.maxKg ?? 0)) r.maxKg = s.weightKg;
    by.set(category, r);
  }
  return [...by.values()];
}
