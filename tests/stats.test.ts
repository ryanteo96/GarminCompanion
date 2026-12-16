import assert from 'node:assert/strict';
import { test } from 'vitest';
import { describe, weekRows } from '../src/logic/stats.js';

test('describe summarises latest, average and range, and says so when there is no data', () => {
  assert.equal(describe('HRV', [null, undefined], ' ms'), 'HRV: no data.');
  assert.match(describe('HRV', [50.25, null, 60.5], ' ms'), /^HRV: latest 60[.,]5 ms, average 55[.,]4 ms, range 50[.,]3 to 60[.,]5 ms over 2 points\.$/);
});

test('weekRows marks the weeks the days only partly cover and counts a week with no readings as 0', () => {
  // 2026-11-04 is a Wednesday, 2026-11-22 a Sunday.
  const days = [{ date: '2026-11-04' }, { date: '2026-11-22' }];
  const rows = weekRows([{ week: '2026-11-02', v: 10 }, { week: '2026-11-09', v: null }, { week: '2026-11-16', v: 5 }], days);
  assert.deepEqual(rows, [
    { week: '2026-11-02', partial: true, v: 10 },
    { week: '2026-11-09', partial: false, v: 0 },
    { week: '2026-11-16', partial: false, v: 5 },
  ]);
});
