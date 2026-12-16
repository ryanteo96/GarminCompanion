import { AxisBottom, AxisLeft } from '@visx/axis';
import { Group } from '@visx/group';
import { ParentSize } from '@visx/responsive';
import { scaleBand, scaleLinear } from '@visx/scale';
import { fmtDate } from '../logic/format.js';
import { Hover } from './Hover.js';

const M = { top: 8, right: 12, bottom: 24, left: 40 };

interface Week { week: string; partial: boolean }
interface BarsProps<W extends Week> {
  weeks: W[];
  v: (w: W) => number;
  tip: (v: number) => string; // the hover readout of one week's value
  cls: string;
  short?: boolean; // the small multiples on the Strength page
  goal?: number; // a dashed reference line, such as a weekly goal
}

function Svg<W extends Week>({ width, weeks, v, tip, cls, short, goal }: BarsProps<W> & { width: number }) {
  const height = short ? 110 : 140;
  const w = Math.max(width - M.left - M.right, 0);
  const h = height - M.top - M.bottom;
  const x = scaleBand<string>({ domain: weeks.map((d) => d.week), range: [0, w], padding: 0.2 });
  const y = scaleLinear<number>({ domain: [0, Math.max(1, goal ?? 0, ...weeks.map(v))], range: [h, 0], nice: true });
  const every = Math.ceil(weeks.length / (short ? 3 : 6)); // keep the week labels from colliding
  return (
    <svg width={width} height={height} aria-hidden="true">
      <Group left={M.left} top={M.top}>
        <AxisLeft scale={y} tickValues={y.ticks(short ? 3 : 4).filter(Number.isInteger)} tickFormat={(n) => String(n)} axisClassName="ax" tickClassName="ax" hideAxisLine />
        <AxisBottom scale={x} top={h} tickValues={weeks.filter((_, i) => i % every === 0).map((d) => d.week)} tickFormat={fmtDate} axisClassName="ax" tickClassName="ax" />
        {weeks.map((d) => (
          <rect key={d.week} className={`bar ${cls}${d.partial ? ' partial' : ''}`} x={x(d.week)} y={y(v(d))} width={x.bandwidth()} height={h - y(v(d))} />
        ))}
        {goal != null && <line className="goal" x1={0} x2={w} y1={y(goal)} y2={y(goal)} />}
        <Hover w={w} h={h} tips={weeks.map((d) => ({ x: (x(d.week) ?? 0) + x.bandwidth() / 2, dots: [{ y: y(v(d)), cls }], lines: [`Week of ${fmtDate(d.week)}${d.partial ? ' (partial)' : ''}`, tip(v(d))] }))} />
      </Group>
    </svg>
  );
}

// Weekly totals as bars; a partial week is drawn lighter.
export function WeekBars<W extends Week>({ label, ...p }: BarsProps<W> & { label: string }) {
  return (
    <div role="img" aria-label={label} className={`fit-plot ${p.short ? 'short' : 'chart'}`}>
      <ParentSize debounceTime={50}>{({ width }) => width > 0 && <Svg width={width} {...p} />}</ParentSize>
    </div>
  );
}
