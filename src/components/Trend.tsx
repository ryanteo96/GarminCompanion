import { AxisBottom, AxisLeft } from '@visx/axis';
import { Group } from '@visx/group';
import { ParentSize } from '@visx/responsive';
import { scaleBand, scaleLinear } from '@visx/scale';
import { Area, LinePath } from '@visx/shape';
import type { ReactNode } from 'react';
import type { DayKey, DayWithLoad } from '../../lib/types.js';
import { fmtDate, hm, num } from '../logic/format.js';
import { band, describe, mean, rolling } from '../logic/stats.js';
import { Hover } from './Hover.js';
import { ICONS } from './MetricCard.js';
import { Num } from './Num.js';

const M = { top: 8, right: 12, bottom: 24, left: 36 };
const H = 200;
type Num = number | null | undefined;

// A Recovery card in its signal's ink: the drawn icon and name, a headline figure, anything in `lead`, then the chart.
export function TrendCard({ ink, title, figure, label, empty, wide, lead, children }: { ink: string; title: string; figure: ReactNode; label: string; empty: boolean; wide?: boolean; lead?: ReactNode; children: ReactNode }) {
  return (
    <figure className={`card trend${wide ? ' span-all' : ''}`} data-ink={ink}>
      <figcaption className="mhead">
        {ICONS[ink] && <svg className="mico" viewBox="0 0 24 24" aria-hidden="true">{ICONS[ink]}</svg>}
        <span>{title}</span>
      </figcaption>
      {empty ? (
        <p className="empty muted">No data for this period.</p>
      ) : (
        <>
          <p className="trend-fig">{figure}</p>
          {lead}
          <div role="img" aria-label={label} className="fit-plot trend-plot">
            {children}
          </div>
        </>
      )}
    </figure>
  );
}

// One daily signal as a TrendCard: its average over the range as the figure, then the trend.
export function TrendMetric({ days, k, ink, title, unit = '', f = (v) => num(v) }: { days: DayWithLoad[]; k: DayKey; ink: string; title: string; unit?: string; f?: (v: number) => string }) {
  const vs = days.map((d) => d[k]);
  const avg = mean(vs);
  return (
    <TrendCard ink={ink} title={title} empty={avg == null} label={`${describe(title, vs, unit && ` ${unit}`)} Shaded: your normal range.`} figure={<><span className="cap muted">Average</span> <Num>{f(avg ?? 0)}</Num> <span className="unit">{unit}</span></>}>
      <TrendPlot dates={days.map((d) => d.date)} values={vs} fmt={f} />
    </TrendCard>
  );
}

// Daily readings faint, the 7-day average bold, over the owner's normal range (28-day usual +/- 1 SD), latest reading ringed.
export function TrendPlot({ dates, values, fmt }: { dates: string[]; values: Num[]; fmt: (v: number) => string }) {
  return <ParentSize debounceTime={50}>{({ width }) => width > 0 && <TrendSvg width={width} dates={dates} values={values} fmt={fmt} />}</ParentSize>;
}

function TrendSvg({ width, dates, values, fmt }: { width: number; dates: string[]; values: Num[]; fmt: (v: number) => string }) {
  const h = H - M.top - M.bottom;
  const avg = rolling(values);
  const b = band(values);
  const seen = [...values, ...b.flatMap((r) => (r ? [r.lo, r.hi] : []))].filter((v): v is number => v != null);
  const y = scaleLinear<number>({ domain: [Math.min(...seen), Math.max(...seen)], range: [h, 0], nice: true });
  const left = Math.max(M.left, 12 + 7 * Math.max(...y.ticks(4).map((v) => fmt(v).length))); // room for "12,000"
  const w = Math.max(width - left - M.right, 0);
  const x = scaleLinear<number>({ domain: [0, Math.max(1, dates.length - 1)], range: [0, w] });
  const idx = dates.map((_, i) => i);
  const last = values.findLastIndex((v) => v != null);
  return (
    <svg width={width} height={H} aria-hidden="true">
      <Group left={left} top={M.top}>
        <AxisLeft scale={y} numTicks={4} tickFormat={(v) => fmt(Number(v))} axisClassName="ax" tickClassName="ax" hideAxisLine hideTicks />
        <AxisBottom scale={x} top={h} numTicks={Math.max(2, Math.min(6, Math.floor(w / 90)))} tickFormat={(v) => (Number.isInteger(Number(v)) ? fmtDate(dates[Number(v)]) : '')} axisClassName="ax" tickClassName="ax" />
        <Area className="band" data={idx} defined={(i) => b[i] != null} x={(i) => x(i)} y0={(i) => y(b[i]!.lo)} y1={(i) => y(b[i]!.hi)} />
        <LinePath className="raw" data={idx} defined={(i) => values[i] != null} x={(i) => x(i)} y={(i) => y(values[i]!)} />
        <LinePath className="avg" data={idx} defined={(i) => avg[i] != null} x={(i) => x(i)} y={(i) => y(avg[i]!)} />
        {last >= 0 && <circle className="last" cx={x(last)} cy={y(values[last]!)} r={5} />}
        <Hover
          w={w}
          h={h}
          tips={idx.flatMap((i) => (values[i] == null ? [] : [{ x: x(i), dots: [{ y: y(values[i]), cls: 'ink' }], lines: [fmtDate(dates[i]), fmt(values[i]), ...(avg[i] != null ? [`7-day ${fmt(avg[i])}`] : [])] }]))}
        />
      </Group>
    </svg>
  );
}

const STAGES = [['deep', 'Deep'], ['rem', 'REM'], ['light', 'Light'], ['awake', 'Awake']] as const;
export interface SleepBar { label: string; deep: Num; rem: Num; light: Num; awake: Num }

// Stage hours stacked per night (or per week), deep at the base.
export function SleepPlot({ bars, tipTitle }: { bars: SleepBar[]; tipTitle: (label: string) => string }) {
  return <ParentSize debounceTime={50}>{({ width }) => width > 0 && <SleepSvg width={width} bars={bars} tipTitle={tipTitle} />}</ParentSize>;
}

function SleepSvg({ width, bars, tipTitle }: { width: number; bars: SleepBar[]; tipTitle: (label: string) => string }) {
  const w = Math.max(width - M.left - M.right, 0);
  const h = H - M.top - M.bottom;
  const total = (d: SleepBar): number => STAGES.reduce((t, [k]) => t + (d[k] ?? 0), 0);
  const x = scaleBand<string>({ domain: bars.map((d) => d.label), range: [0, w], padding: 0.25 });
  const y = scaleLinear<number>({ domain: [0, Math.max(1, ...bars.map(total))], range: [h, 0], nice: true });
  const every = Math.ceil(bars.length / Math.max(2, Math.floor(w / 90)));
  return (
    <svg width={width} height={H} aria-hidden="true">
      <Group left={M.left} top={M.top}>
        <AxisLeft scale={y} numTicks={4} tickFormat={(v) => `${Number(v)}h`} axisClassName="ax" tickClassName="ax" hideAxisLine hideTicks />
        <AxisBottom scale={x} top={h} tickValues={bars.filter((_, i) => i % every === 0).map((d) => d.label)} axisClassName="ax" tickClassName="ax" />
        {bars.map((d) => {
          let base = 0;
          return STAGES.map(([k]) => {
            const v = d[k] ?? 0;
            const r = <rect key={`${d.label}-${k}`} className={`seg ${k}`} x={x(d.label)} y={y(base + v)} width={x.bandwidth()} height={Math.max(0, y(base) - y(base + v))} />;
            base += v;
            return r;
          });
        })}
        <Hover w={w} h={h} tips={bars.map((d) => ({ x: (x(d.label) ?? 0) + x.bandwidth() / 2, dots: [], lines: [tipTitle(d.label), `${hm(total(d) - (d.awake ?? 0))} asleep`, ...STAGES.flatMap(([k, n]) => (d[k] ? [`${n} ${hm(d[k])}`] : []))] }))} />
      </Group>
    </svg>
  );
}
