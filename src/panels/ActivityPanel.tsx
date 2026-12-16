import { useMemo } from 'react';
import type { DayKey, DayWithLoad } from '../../lib/types.js';
import { MetricCard } from '../components/MetricCard.js';
import { TrendMetric } from '../components/Trend.js';
import { WeekBars } from '../components/WeekBars.js';
import { avg7, dayWhen, latest, series14 } from '../logic/days.js';
import { num } from '../logic/format.js';
import { describe, isPartialWeek, mean, weekly, weekRows } from '../logic/stats.js';
import { useStore } from '../store.js';

const GOAL = 150; // Garmin's weekly intensity-minutes goal

const avg28 = (days: DayWithLoad[], k: DayKey): number | null => mean(days.slice(-28).map((d) => d[k]));

export function StepsCard({ days, n = 14 }: { days: DayWithLoad[]; n?: number }) {
  return <MetricCard ink="steps" label="Steps" when={dayWhen(days, 'steps')} value={num(latest(days, 'steps'))} subs={[`7-day avg ${num(avg7(days, 'steps'))}`]} series={series14(days, 'steps', 'Steps', avg28(days, 'steps'), num, n)} />;
}

export function IntensityCard({ days }: { days: DayWithLoad[] }) {
  const weeks = weekly(days, 'intensityMin');
  const thisWeek = weeks.at(-1)?.v;
  const partial = weeks.length > 0 && isPartialWeek(weeks[weeks.length - 1].week, days[0].date, days[days.length - 1].date);
  return (
    <MetricCard
      ink="int"
      label="Intensity"
      when={partial ? 'This week so far' : 'This week'}
      value={num(thisWeek)}
      unit="min"
      subs={[`Goal ${GOAL} min`, thisWeek != null && thisWeek < GOAL ? `${num(GOAL - thisWeek)} min to go` : '']}
      pill={(thisWeek ?? 0) >= GOAL ? ['good', 'Goal reached'] : undefined}
      progress={thisWeek == null ? null : thisWeek / GOAL}
    />
  );
}

export function StressCard({ days, n = 14 }: { days: DayWithLoad[]; n?: number }) {
  return <MetricCard ink="stress" label="Stress" when={dayWhen(days, 'stress')} value={num(latest(days, 'stress'))} subs={[`Daily average · 7-day avg ${num(avg7(days, 'stress'))}`]} series={series14(days, 'stress', 'Average stress', avg28(days, 'stress'), num, n)} />;
}

export function ActivityPanel() {
  const days = useStore((s) => s.days);
  const im = useMemo(() => weekRows(weekly(days, 'intensityMin'), days), [days]);
  const wk = im.some((w) => w.partial) ? ' Lighter bars are partial weeks.' : '';

  return (
    <>
      <div className="metrics" id="k-activity">
        <StepsCard days={days} />
        <IntensityCard days={days} />
        <MetricCard ink="cal" label="Calories" when={dayWhen(days, 'calories')} value={num(latest(days, 'calories'))} subs={[`7-day avg ${num(avg7(days, 'calories'))}`]} series={series14(days, 'calories', 'Calories', avg28(days, 'calories'))} />
        <StressCard days={days} />
      </div>
      <div className="grid">
        <TrendMetric days={days} k="steps" ink="steps" title="Daily steps" />
        <figure className="card">
          <figcaption>Weekly intensity minutes</figcaption>
          <WeekBars label={`${describe('Weekly intensity minutes', im.map((w) => w.v))} Dashed: the ${GOAL}-minute goal.${wk}`} weeks={im} v={(w) => w.v} tip={(v) => `${num(v)} min`} cls="int" goal={GOAL} />
        </figure>
        <TrendMetric days={days} k="stress" ink="stress" title="Average stress" />
      </div>
    </>
  );
}
