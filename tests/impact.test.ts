import assert from 'node:assert/strict';
import { test } from 'vitest';
import { impactOf, impactSummary } from '../src/logic/impact.js';
import { shift } from '../src/logic/stats.js';

// Seven steady days ending on 2026-11-07, then the night after.
const week = (hrv: number[], rhr: number[], next: { hrv?: number | null; restingHr?: number | null } | null) => [
  ...hrv.map((h, i) => ({ date: shift('2026-11-07', i - 6), hrv: h, restingHr: rhr[i] })),
  ...(next ? [{ date: '2026-11-08', ...next }] : []),
];

test('the night after is compared with the 7-day usual: HRV as a percent on a log scale, resting HR in bpm', () => {
  const i = impactOf(week([48, 52, 50, 49, 51, 50, 50], [50, 50, 51, 49, 50, 50, 50], { hrv: 40, restingHr: 55 }), '2026-11-07')!;
  const usual = Math.exp([48, 52, 50, 49, 51, 50, 50].map(Math.log).reduce((a, b) => a + b) / 7);
  assert.ok(Math.abs(i.hrv!.usual - usual) < 1e-9);
  assert.ok(Math.abs(i.hrv!.change - (40 / usual - 1) * 100) < 1e-9);
  assert.equal(i.hrv!.verdict, 'worse', 'HRV down');
  assert.equal(i.rhr!.usual, 50);
  assert.equal(i.rhr!.change, 5);
  assert.equal(i.rhr!.verdict, 'worse', 'resting HR up');
});

test('higher HRV and lower resting HR are better', () => {
  const i = impactOf(week([50, 50, 50, 50, 50, 50, 50], [50, 50, 50, 50, 50, 50, 50], { hrv: 60, restingHr: 45 }), '2026-11-07')!;
  assert.deepEqual([i.hrv!.verdict, i.rhr!.verdict], ['better', 'better']);
});

test('a change within half the day-to-day SD is about usual', () => {
  const i = impactOf(week([40, 60, 40, 60, 40, 60, 50], [50, 50, 50, 50, 50, 50, 50], { hrv: 52, restingHr: 50 }), '2026-11-07')!;
  assert.equal(i.hrv!.verdict, 'usual');
  assert.equal(i.rhr!.verdict, 'usual', 'no variation and no change');
});

test('nothing is shown until the night after exists, or with under 3 days of usual', () => {
  assert.equal(impactOf(week([50, 50, 50, 50, 50, 50, 50], [50, 50, 50, 50, 50, 50, 50], null), '2026-11-07'), null);
  assert.equal(impactOf(week([50, 50, 50, 50, 50, 50, 50], [50, 50, 50, 50, 50, 50, 50], { hrv: null, restingHr: null }), '2026-11-07'), null);
  const sparse = [{ date: '2026-11-06', hrv: 50, restingHr: 50 }, { date: '2026-11-07', hrv: 50, restingHr: 50 }, { date: '2026-11-08', hrv: 40, restingHr: 55 }];
  assert.equal(impactOf(sparse, '2026-11-07'), null);
});

test('impactSummary averages the nights after, counts each day once, and skips Sessions without a night yet', () => {
  const days = week([50, 50, 50, 50, 50, 50, 50], [50, 50, 50, 50, 50, 50, 50], { hrv: 45, restingHr: 52 });
  const s = impactSummary(days, ['2026-11-07', '2026-11-07', '2026-11-08']);
  assert.equal(s.n, 1);
  assert.equal(s.hrv!.n, 1);
  assert.ok(Math.abs(s.hrv!.change + 10) < 1e-9);
  assert.deepEqual([s.hrv!.worse, s.rhr!.change, s.rhr!.worse], [1, 2, 1]);
  assert.deepEqual(impactSummary(days, []), { n: 0, hrv: null, rhr: null });
});
