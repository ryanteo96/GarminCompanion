import { useMemo } from 'react';
import type { DayKey, DayWithLoad } from '../../lib/types.js';
import { describe } from '../chart.js';
import { Battery } from '../components/Battery.js';
import { Hero } from '../components/Hero.js';
import { MetricCard } from '../components/MetricCard.js';
import { NightBar } from '../components/NightBar.js';
import { Scale } from '../components/Scale.js';
import { SleepPlot, TrendCard, TrendPlot } from '../components/Trend.js';
import { latest, series14, withAge } from '../logic/days.js';
import { fmtDate, hm, hmShort, localToday, num } from '../logic/format.js';
import { explain, loadSeries, loadZone, mean, ratioLabel, readiness, verdict, verdictTone, weekly, type LoadZone, type Readiness, type ReadinessKey } from '../logic/stats.js';
import { useStore } from '../store.js';
import { Num } from '../components/Num.js';

// The four signals behind the readiness score, each as a card that says how it compares with your usual.
const SIGNALS: [ReadinessKey, string, string, string, string][] = [['hrv', 'hrv', 'HRV', 'ms', 'Last night'], ['restingHr', 'rhr', 'Resting HR', 'bpm', 'Daily'], ['sleepH', 'sleep', 'Sleep', '', 'Last night'], ['bbHigh', 'bb', 'Body Battery', '', 'Daily peak']];

const HOW = (
  <details className="how">
    <summary>How is this scored?</summary>
    <p>Readiness compares last night's HRV, resting heart rate, sleep time and Body Battery peak with your own previous 28 days. 60 means typical for you, and each standard deviation from your norm moves it 20 points. Under 30 is strained, 30 to 49 below usual, 50 to 69 typical, 70 and up well recovered. Judging each signal against your own rolling baseline, rather than a population norm, follows how HRV is used to monitor endurance athletes (Plews et al., 2013). It is a simple guide computed here, not a Garmin metric and not medical advice.</p>
    <p>The load ratio is your last 7 days of training load divided by your usual week (28-day total divided by 4). Under 0.8 is lighter than usual, up to 1.3 in your sweet spot, up to 1.5 ramping up, above 1.5 spiking. Those cut-offs come from research on acute-to-chronic workload: injury risk was lowest from 0.8 to 1.3 and rose sharply above 1.5 (Gabbett, 2016).</p>
  </details>
);

// The dot colours the zone key already uses.
const ZONE_DOT: Record<LoadZone, string> = { light: 'zk-light', sweet: 'zk-sweet', ramping: 'zk-ramp', spiking: 'zk-spike' };

export function Today({ r, days, compact }: { r: Readiness | null; days: DayWithLoad[]; compact?: boolean }) {
  if (!r) return <Hero id="today" headingId="today-h" state="" tone="" verdict="Not enough data yet" detail="Readiness needs about a week of HRV and sleep history to compare against." chip={null} main={compact ? undefined : HOW} compact={compact} />;
  const ratio = loadSeries(days).at(-1)?.ratio ?? null;
  // A reading that isn't from today gets a chip at the top, where the verdict is read, with what to do about it.
  const stale = r.date < localToday();
  return (
    <Hero
      id="today"
      compact={compact}
      headingId="today-h"
      state={r.state}
      tone={verdictTone(r, ratio)}
      verdict={verdict(r, ratio)}
      detail={explain(r)}
      chip={stale ? `From ${fmtDate(r.date)}, not today · sync your watch, then Refresh` : null}
      main={
        <>
          {!compact && <p id="today-load" className="loadline">{ratio == null ? '' : `Training load ratio ${ratio.toFixed(2)}: ${ratioLabel(ratio).toLowerCase()}.`}</p>}
          {compact && ratio != null && <p id="today-load" className="load-chip"><i className={ZONE_DOT[loadZone(ratio)!]} aria-hidden="true" />{`Training load ${ratio.toFixed(2)} \u00b7 ${ratioLabel(ratio)}`}</p>}
          <p id="today-date" className="small muted" hidden={stale}>{`Based on ${fmtDate(r.date)}.`}</p>
          {!compact && HOW}
        </>
      }
      score={
        <div className="today-score">
          <p className="score">
            <span id="score-n" className="score-n"><Num>{String(r.score)}</Num></span>
            <span className="of">of 100</span>
          </p>
          <p id="score-state" className="state">{r.label}</p>
          <Scale
            id="scale"
            markerId="marker"
            label={`Readiness ${r.score} out of 100, ${r.label}. Zones: under 30 strained, 30 to 49 below usual, 50 to 69 typical, 70 and up well recovered.`}
            pos={r.score}
            ticks={[{ pos: 30, text: '30' }, { pos: 50, text: '50' }, { pos: 70, text: '70' }]}
          />
          <div className="zonelabels" aria-hidden="true">
            <span>Strained</span><span>Below usual</span><span>Typical</span><span>Well recovered</span>
          </div>
        </div>
      }
    />
  );
}

export function SignalCard({ k, days, r, n = 14 }: { k: ReadinessKey; days: DayWithLoad[]; r: Readiness | null; n?: number }) {
  const [, ink, label, unit, when] = SIGNALS.find(([key]) => key === k)!;
  const sleepScore = latest(days, 'sleepScore');
  const value = latest(days, k);
  const f = k === 'sleepH' ? hm : num;
  const short = k === 'sleepH' ? hmShort : num; // "+55m vs usual 7h"
  const p = r?.parts.find((x) => x.k === k && x.value === value); // only compare the reading the score used
  const u = unit && ` ${unit}`;
  let delta = '';
  let pill: [string, string] | undefined;
  if (p) {
    const diff = p.value - p.base;
    const shown = k === 'sleepH' ? Math.round(Math.abs(diff) * 60) : Math.round(Math.abs(diff));
    delta = shown === 0 ? `Usual ${short(p.base)}${u}` : `${diff > 0 ? '+' : '−'}${short(Math.abs(diff))}${u} vs usual ${short(p.base)}${u}`;
    pill = p.z >= 0.5 ? ['good', 'Better'] : p.z <= -0.5 ? ['bad', 'Worse'] : ['', 'About usual'];
  }
  return (
    <MetricCard
      ink={ink}
      label={label}
      when={when}
      pill={pill}
      value={f(value)}
      unit={k === 'sleepH' || k === 'bbHigh' ? '' : unit}
      glyph={k === 'bbHigh' ? <Battery value={value} /> : undefined}
      subs={[delta, withAge(days, k, k === 'sleepH' && sleepScore != null ? `Score ${num(sleepScore)}` : '')]}
      series={series14(days, k, label, p?.base ?? null, f, n)}
    />
  );
}

function Cards({ days, r }: { days: DayWithLoad[]; r: Readiness | null }) {
  return (
    <div className="metrics" id="k-recovery">
      {SIGNALS.map(([k]) => (
        <SignalCard key={k} k={k} days={days} r={r} />
      ))}
    </div>
  );
}

const byWeek = (d: DayWithLoad[], k: DayKey): Map<string, number | null> => new Map(weekly(d, k, 'mean').map((x) => [x.week, x.v]));

// The four Signals over the chart range, each in its ink over your normal range, and the sleep stages.
function Charts({ days }: { days: DayWithLoad[] }) {
  const dates = useMemo(() => days.map((d) => d.date), [days]);
  const short = days.length <= 31; // nightly sleep bars for a month or less, weekly averages beyond
  const sleep = useMemo(
    () =>
      short
        ? days.map((d) => ({ label: fmtDate(d.date), deep: d.deepH, rem: d.remH, light: d.lightH, awake: d.awakeH }))
        : [...byWeek(days, 'sleepH').keys()].map((week) => {
            const m = (k: DayKey) => byWeek(days, k).get(week);
            return { label: fmtDate(week), deep: m('deepH'), rem: m('remH'), light: m('lightH'), awake: m('awakeH') };
          }),
    [days, short],
  );
  const trend = (k: DayKey, ink: string, title: string, unit: string, f: (v: number) => string = (v) => num(v)) => {
    const vs = days.map((d) => d[k]);
    const avg = mean(vs);
    return (
      <TrendCard ink={ink} title={title} empty={avg == null} label={`${describe(title, vs, unit && ` ${unit}`)} Shaded: your normal range.`} figure={<><span className="cap muted">Average</span> <Num>{f(avg ?? 0)}</Num> <span className="unit">{unit}</span></>}>
        <TrendPlot dates={dates} values={vs} fmt={f} />
      </TrendCard>
    );
  };
  const sleepAvg = mean(days.map((d) => d.sleepH));
  return (
    <div className="grid">
      {trend('hrv', 'hrv', 'Heart rate variability', 'ms')}
      {trend('restingHr', 'rhr', 'Resting heart rate', 'bpm')}
      {trend('bbHigh', 'bb', 'Body Battery, daily peak', '')}
      <TrendCard ink="sleep" title={short ? 'Sleep stages, nightly' : 'Sleep stages, weekly average per night'} empty={sleepAvg == null} label={`Sleep stages (deep, REM, light, awake) in hours. ${describe('Total sleep', days.map((d) => d.sleepH), ' h')}`} figure={<><span className="cap muted">Average</span> <Num>{hm(sleepAvg)}</Num> <span className="unit">asleep</span></>} lead={<NightBar days={days} />}>
        <SleepPlot bars={sleep} tipTitle={(l) => (short ? l : `Week of ${l}`)} />
      </TrendCard>
    </div>
  );
}

export function RecoveryPanel() {
  const days = useStore((s) => s.days);
  const r = useMemo(() => readiness(days), [days]);
  return (
    <>
      <Today r={r} days={days} />
      <Cards days={days} r={r} />
      <Charts days={days} />
    </>
  );
}
