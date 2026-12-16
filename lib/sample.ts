import { buildDetail, type Detail } from './fit.js';
import { addDays } from './garmin.js';
import type { Activity, Day } from './types.js';

// Bed at about 23:00 (+/- drift), wake after sleep plus a little awake time.
function bedWake(sleepH: number, driftMin: number): { bedtime: string; wake: string } {
  const bed = (23 * 60 + Math.round(driftMin) + 1440) % 1440;
  const wake = (bed + Math.round(sleepH * 60 * 1.07)) % 1440;
  const hhmm = (m: number): string => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  return { bedtime: hhmm(bed), wake: hhmm(wake) };
}

// Three rotating strength workouts: [category, sets, reps per set, kg].
const LIFTS: [string, number, number, number][][] = [
  [['BENCH_PRESS', 4, 8, 60], ['ROW', 4, 10, 50], ['SHOULDER_PRESS', 3, 10, 30], ['TRICEPS_EXTENSION', 3, 12, 20]],
  [['SQUAT', 4, 6, 80], ['DEADLIFT', 3, 5, 100], ['LUNGE', 3, 10, 20], ['CALF_RAISE', 3, 15, 40]],
  [['PULL_UP', 4, 8, 0], ['CURL', 3, 12, 14], ['PUSH_UP', 3, 15, 0], ['PLANK', 3, 1, 0]],
];

// Deterministic demo data in the same shape as normalize(). HRV is wired to sleep and prior-day
// load so the Insights tab has real structure to find.
export function sample(n: number, today = new Date().toISOString().slice(0, 10)): { days: Day[]; activities: Activity[] } {
  let seed = 42;
  const rnd = (): number => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
  const noise = (s: number): number => (rnd() - 0.5) * 2 * s;
  const days: Day[] = [];
  const activities: Activity[] = [];
  let id = 1;
  let prevLoad = 0;
  let prevSteps = 8000;

  for (let i = n - 1; i >= 0; i--) {
    const date = addDays(today, -i);
    const dow = new Date(`${date}T00:00:00Z`).getUTCDay();
    const sleepH = Math.max(4.5, Math.min(9.5, 7 + 0.3 * (prevSteps > 10000 ? 1 : 0) + noise(1.2)));
    const hrv = Math.round(52 + 4 * (sleepH - 7) - 0.04 * prevLoad + noise(4));
    const train = dow === 2 || dow === 4 || dow === 6 || rnd() < 0.1;
    const load = train ? Math.round(60 + rnd() * 140) : 0;
    if (train) {
      const mins = Math.round(30 + load / 3);
      const z = [0.05, 0.3, 0.35, 0.2, 0.1].map((p) => Math.round(p * mins * 60 * (0.7 + rnd() * 0.6)));
      activities.push({
        id: id++, date, name: dow === 6 ? 'Long run' : 'Training session', type: dow === 4 ? 'strength_training' : 'running',
        minutes: mins, km: dow === 4 ? null : Math.round(mins * 0.17 * 100) / 100, avgHr: Math.round(135 + load / 8),
        load, te: Math.round((2 + load / 70) * 10) / 10, zones: z,
        feel: dow === 4 ? null : 25 * (1 + Math.floor(rnd() * 4)), rpe: dow === 4 ? null : 10 * (3 + Math.floor(rnd() * 5)),
        // id was already advanced above
        ...(dow === 4 ? { exercises: LIFTS[(id - 1) % LIFTS.length].map(([category, sets, reps, kg]) => ({ category, sets, reps: sets * reps, volumeKg: sets * reps * kg, maxKg: kg || null })) } : {}),
      });
    }
    const steps = Math.round(7500 + (train ? 3000 : 0) + noise(2500));
    days.push({
      date, steps, calories: Math.round(2300 + load * 3 + noise(150)), restingHr: Math.round(54 - (hrv - 52) * 0.15 + noise(1.5)),
      intensityMin: train ? Math.round(load / 3) : Math.round(rnd() * 12), stress: Math.round(32 + noise(8) - (sleepH - 7) * 2),
      bbHigh: Math.min(100, Math.round(78 + 6 * (sleepH - 7) + noise(6))), bbLow: Math.round(18 + noise(6)),
      hrv, hrvWeekly: Math.round(52 + noise(2)),
      sleepH: Math.round(sleepH * 100) / 100, deepH: Math.round(sleepH * 0.17 * 100) / 100, remH: Math.round(sleepH * 0.22 * 100) / 100,
      lightH: Math.round(sleepH * 0.54 * 100) / 100, awakeH: Math.round(sleepH * 0.07 * 100) / 100,
      sleepScore: Math.max(40, Math.min(98, Math.round(75 + 8 * (sleepH - 7) + noise(5)))),
      ...bedWake(sleepH, noise(25)),
    });
    prevLoad = load;
    prevSteps = steps;
  }
  return { days, activities };
}

const camel = (c: string): string => c.toLowerCase().replace(/_([a-z])/g, (_, x: string) => x.toUpperCase()); // BENCH_PRESS -> benchPress, as the FIT SDK names it

// Demo detail goes through the real parser, so it has exactly the stored shape. 30 minutes at about 5:30/km with a little heart-rate drift.
export function sampleDetail(id: number): Detail {
  const date = (s: number): Date => new Date(Date.UTC(2026, 0, 1) + s * 1000);
  const wobble = (s: number): number => Math.sin(s / 90 + id);
  const recordMesgs = Array.from({ length: 1800 }, (_, s) => ({ timestamp: date(s), heartRate: Math.round(145 + s / 150 + 3 * wobble(s)), speed: 3 + 0.25 * wobble(s / 2) }));
  const lapMesgs = Array.from({ length: 5 }, (_, i) => ({ startTime: date(i * 360), totalElapsedTime: 360, totalDistance: 1090, avgHeartRate: 147 + 2 * i, avgSpeed: 3.03 }));
  // Strength sets ride along on every demo Session; the run body ignores them. Some sets lack a category, as on a real watch.
  const setMesgs = LIFTS[id % LIFTS.length].flatMap(([c, sets, reps, kg], i) =>
    Array.from({ length: sets }, (_, j) => [
      { setType: 'active', category: i === 3 && j === 0 ? undefined : [camel(c)], repetitions: reps, weight: kg, duration: 40 },
      { setType: 'rest', duration: 90 },
    ]).flat(),
  );
  return buildDetail({ recordMesgs, lapMesgs, setMesgs, hrZoneMesgs: [140, 155, 165, 175, 185, 195].map((highBpm) => ({ highBpm })) });
}
