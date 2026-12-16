import { AxisBottom, AxisLeft } from '@visx/axis';
import { Group } from '@visx/group';
import { ParentSize } from '@visx/responsive';
import { scaleLinear, scalePoint } from '@visx/scale';
import { LinePath } from '@visx/shape';
import { fmtDate, num } from '../logic/format.js';
import { Hover } from './Hover.js';

const M = { top: 8, right: 12, bottom: 24, left: 36 };

export interface Line<P> { name: string; cls: string; v: (p: P) => number | null }

function Svg<P extends { date: string }>({ width, height, points, lines }: { width: number; height: number; points: P[]; lines: Line<P>[] }) {
  const w = Math.max(width - M.left - M.right, 0);
  const h = height - M.top - M.bottom;
  const x = scalePoint<string>({ domain: points.map((p) => p.date), range: [0, w] });
  const all = points.flatMap((p) => lines.map((l) => l.v(p))).filter((v): v is number => v != null);
  const y = scaleLinear<number>({ domain: [Math.min(0, ...all), Math.max(1, ...all)], range: [h, 0], nice: true });
  const step = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor(w / 70))));
  return (
    <svg width={width} height={height} aria-hidden="true">
      <Group left={M.left} top={M.top}>
        <AxisLeft scale={y} numTicks={4} axisClassName="ax" tickClassName="ax" hideAxisLine />
        <AxisBottom scale={x} top={h} tickValues={points.filter((_, i) => i % step === 0).map((p) => p.date)} tickFormat={fmtDate} axisClassName="ax" tickClassName="ax" />
        <line className="zero" x1={0} x2={w} y1={y(0)} y2={y(0)} />
        {lines.map((l) => (
          <LinePath key={l.cls} className={`ln ${l.cls}`} data={points} defined={(p) => l.v(p) != null} x={(p) => x(p.date) ?? 0} y={(p) => y(l.v(p) ?? 0)} />
        ))}
        <Hover
          w={w}
          h={h}
          tips={points.map((p) => ({
            x: x(p.date) ?? 0,
            dots: lines.flatMap((l) => { const v = l.v(p); return v == null ? [] : [{ y: y(v), cls: l.cls }]; }),
            lines: [fmtDate(p.date), ...lines.flatMap((l) => { const v = l.v(p); return v == null ? [] : [`${l.name} ${num(v)}`]; })],
          }))}
        />
      </Group>
    </svg>
  );
}

// Daily lines over a shared date axis, from zero. `label` is what a screen reader hears.
export function Lines<P extends { date: string }>({ label, className, height, points, lines }: { label: string; className: string; height: number; points: P[]; lines: Line<P>[] }) {
  return (
    <div role="img" aria-label={label} className={`fit-plot ${className}`}>
      <ParentSize debounceTime={50}>{({ width }) => width > 0 && <Svg width={width} height={height} points={points} lines={lines} />}</ParentSize>
    </div>
  );
}
