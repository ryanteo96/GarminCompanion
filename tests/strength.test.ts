import assert from 'node:assert/strict';
import { test } from 'vitest';
import { normalize } from '../lib/garmin.js';
import { byCategory, catKey, catName, fractionalSets, strengthMonths, strengthWeeks, targeted } from '../src/logic/strength.js';

const set = (category: string | null, reps: number | null, weightKg: number | null, setType = 'active') => ({ setType, category, subtype: null, reps, weightKg, durationS: 30 });
const range = (from: string, n: number) => Array.from({ length: n }, (_, i) => ({ date: new Date(Date.parse(`${from}T00:00:00Z`) + i * 864e5).toISOString().slice(0, 10) }));

test('the activity list and the FIT file spell a category differently but share one key and name', () => {
  assert.equal(catKey('BENCH_PRESS'), catKey('benchPress'));
  assert.equal(catName('BENCH_PRESS'), 'Bench press');
  assert.equal(catName('tricepsExtension'), 'Triceps extension');
});

test('byCategory groups active sets by category, skips rest sets, and keeps sets with no category', () => {
  const rows = byCategory([set('benchPress', 8, 60), set(null, 0, null, 'rest'), set('benchPress', 6, 70), set(null, 10, 20), set('pullUp', 8, null)]);
  assert.deepEqual(rows, [
    { category: 'benchPress', sets: 2, reps: 14, volumeKg: 8 * 60 + 6 * 70, maxKg: 70 },
    { category: 'unknown', sets: 1, reps: 10, volumeKg: 200, maxKg: 20 },
    { category: 'pullUp', sets: 1, reps: 8, volumeKg: 0, maxKg: null },
  ]);
});

test('fractionalSets counts a primary mover 1.0 and a secondary 0.5 per set; unmapped categories count nowhere', () => {
  const f = fractionalSets([{ category: 'BENCH_PRESS', sets: 4 }, { category: 'ROW', sets: 2 }, { category: 'OLYMPIC_LIFT', sets: 5 }]);
  assert.equal(f.chest, 4);
  assert.equal(f.triceps, 2);
  assert.equal(f.shoulders, 2 + 1);
  assert.equal(f.back, 2);
  assert.equal(f.biceps, 1);
  assert.equal(f.quads, 0);
  assert.deepEqual(targeted([{ category: 'ROW' }, { category: 'CURL' }]), ['back', 'biceps', 'shoulders']);
});

test('strengthWeeks counts Sessions and sums fractional sets per Monday week, with empty weeks at 0', () => {
  const w = strengthWeeks(range('2026-11-04', 15), [
    { date: '2026-11-05', exercises: [{ category: 'SQUAT', sets: 4, reps: 32, volumeKg: 0, maxKg: null }] },
    { date: '2026-11-17', exercises: undefined },
  ]);
  assert.deepEqual(w.map((x) => [x.week, x.sessions, x.muscles.quads, x.muscles.core, x.partial]), [
    ['2026-11-02', 1, 4, 2, true],
    ['2026-11-09', 0, 0, 0, false],
    ['2026-11-16', 1, 0, 0, true],
  ]);
});

test('strengthMonths totals Sessions, minutes and sets per month, newest first', () => {
  const s = (date: string, minutes: number | null, sets: number) => ({ date, minutes, exercises: [{ category: 'CURL', sets, reps: 0, volumeKg: 0, maxKg: null }] });
  assert.deepEqual(strengthMonths([s('2026-10-30', 40, 10), s('2026-11-02', 50, 12), s('2026-11-09', null, 8)]), [
    { month: '2026-11', sessions: 2, minutes: 50, sets: 20 },
    { month: '2026-10', sessions: 1, minutes: 40, sets: 10 },
  ]);
});

test('normalize reads the per-category strength summary, with weights from grams to kilograms', () => {
  const { activities } = normalize({
    acts: [
      { activityId: 1, startTimeLocal: '2026-11-05 07:00:00', activityType: { typeKey: 'strength_training' }, summarizedExerciseSets: [{ category: 'BENCH_PRESS', sets: 3, reps: 24, volume: 1440000, maxWeight: 60000 }, { category: null, sets: 1 }] },
      { activityId: 2, startTimeLocal: '2026-11-06 07:00:00', activityType: { typeKey: 'running' } },
    ],
  });
  assert.deepEqual(activities[0].exercises, [{ category: 'BENCH_PRESS', sets: 3, reps: 24, volumeKg: 1440, maxKg: 60 }]);
  assert.equal(activities[1].exercises, undefined);
});
