import type { CSSProperties, ReactNode } from 'react';
import type { Muscle } from '../logic/strength.js';

// A drawn figure, front and back, 100 x 200 units each, x = 50 the midline. Shapes are our own. Points are listed for
// the right half and mirrored; smooth() rounds them into a closed curve.
type Pt = [number, number];
const mirror = (ps: Pt[]): Pt[] => ps.map(([x, y]) => [100 - x, y]);

// Closed Catmull-Rom curve through the points, as cubic Beziers.
export function smooth(ps: Pt[]): string {
  const n = ps.length;
  const p = (i: number): Pt => ps[(i + n) % n];
  const f = (v: number): string => v.toFixed(1);
  let d = `M${f(ps[0][0])} ${f(ps[0][1])}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return `${d}Z`;
}
const shape = (ps: Pt[]): ReactNode => <path d={smooth(ps)} />;
const pair = (ps: Pt[]): ReactNode => <>{shape(ps)}{shape(mirror(ps))}</>;

// The figure is built only from muscles, in the style of an anatomy chart: thin gaps between them, a shade where trained.
// Parts outside the nine groups (head, neck, hips, forearms, hands, knees, shins, feet) are drawn plain, underneath;
// shapes overlap a little and the later one's stroke draws the gap.
const HEAD = <><ellipse cx={50} cy={12} rx={7} ry={9} />{shape([[45, 18], [55, 18], [56, 29], [50, 33], [44, 29]])}</>;
const LIMBS = (
  <>
    {pair([[68, 67], [73, 65], [77, 73], [79.5, 87], [79, 96], [75, 97], [72, 88], [68, 77]])}
    {pair([[75, 97], [79, 96], [80.5, 103], [77.5, 108], [74.5, 104]])}
    {pair([[54, 176], [61, 176], [64, 185], [60, 188], [54, 188]])}
  </>
);
const FRONT_PLAIN = (
  <>
    {HEAD}
    {LIMBS}
    {shape([[40, 86], [60, 86], [64, 96], [58, 104], [50, 106], [42, 104], [36, 96]])}
    {pair([[50.3, 102], [55, 100], [55, 118], [51.5, 120]])}
    {pair([[55.5, 131], [63.5, 131], [64, 140], [56, 140]])}
    {pair([[55, 138], [61, 137], [63, 150], [61, 170], [60.5, 178], [55, 178], [55.5, 160]])}
  </>
);
const BACK_PLAIN = (
  <>
    {HEAD}
    {LIMBS}
    {pair([[55, 134], [64, 134], [64, 141], [55, 141]])}
    {pair([[54, 150], [62, 150], [61, 178], [55, 178]])}
  </>
);

const FRONT: [Muscle, ReactNode][] = [
  ['back', pair([[53, 23], [58, 28], [65, 32], [57, 33], [53, 30]])],
  ['chest', pair([[50.3, 34], [57, 32], [64, 35], [68, 42], [66, 49], [58, 54], [50.3, 52]])],
  ['shoulders', pair([[62, 31], [67, 31], [72, 35], [75, 43], [74, 50], [70, 49], [67, 42], [63, 36]])],
  ['biceps', pair([[66, 46], [72, 48], [74.5, 57], [73.5, 67], [69, 69], [66, 60]])],
  ['core', (
    <>
      {pair([[58, 54], [64, 51], [66, 62], [64, 78], [60, 90], [55, 90], [56.5, 70]])}
      {pair([[50.3, 52], [56.5, 52], [56.5, 63], [50.3, 63]])}
      {pair([[50.3, 63.5], [56.5, 63.5], [56.5, 73], [50.3, 73]])}
      {pair([[50.3, 73.5], [56.5, 73.5], [56, 84], [50.3, 85]])}
      {shape([[45, 85], [55, 85], [54, 95], [50, 100], [46, 95]])}
    </>
  )],
  ['quads', (
    <>
      {pair([[60, 93], [65, 92], [68.5, 104], [68, 120], [65, 134], [60.5, 132], [59, 112]])}
      {pair([[53.5, 102], [58, 95], [61, 108], [61, 126], [58, 134], [54.5, 124]])}
      {pair([[52, 118], [56, 120], [58, 131], [56, 137], [52, 131]])}
    </>
  )],
  ['calves', <>{pair([[61, 139], [65, 146], [64.5, 158], [61.5, 168], [60, 154]])}{pair([[53.2, 142], [56, 139], [57.5, 152], [55, 164], [53.2, 154]])}</>],
];
const BACK: [Muscle, ReactNode][] = [
  ['back', (
    <>
      {pair([[52, 46], [58, 38], [65, 40], [67, 50], [64, 66], [59, 80], [54, 84], [52, 66]])}
      {pair([[50.3, 58], [54, 58], [55.5, 80], [55, 92], [50.3, 92]])}
      {shape([[50, 20], [55, 26], [65, 31], [58, 38], [54, 50], [50, 60], [46, 50], [42, 38], [35, 31], [45, 26]])}
    </>
  )],
  ['shoulders', pair([[63, 31], [68, 31], [73, 35], [75, 43], [74, 49], [70, 48], [66, 40]])],
  ['triceps', pair([[65, 46], [72, 47], [74.5, 56], [73.5, 67], [69, 69], [66, 60]])],
  ['hamstrings and glutes', (
    <>
      {pair([[50.3, 90], [58, 85], [65, 90], [68, 100], [64, 110], [56, 112], [50.3, 108]])}
      {pair([[59, 108], [65, 106], [68.5, 118], [65.5, 136], [61, 137], [59.5, 122]])}
      {pair([[51.5, 110], [58, 109], [60, 122], [60, 136], [55.5, 137], [52.5, 124]])}
    </>
  )],
  ['calves', <>{pair([[59.5, 138], [64, 139], [66, 150], [63, 164], [59.8, 162]])}{pair([[53, 140], [59, 137], [59.5, 160], [56, 166], [53, 154]])}</>],
];

// Each group's shade follows its share of the busiest group's weekly sets. The buttons beside it carry the names for screen readers.
export function BodyMap({ level, selected, onSelect }: { level: Record<Muscle, number>; selected: Muscle; onSelect: (m: Muscle) => void }) {
  const max = Math.max(...Object.values(level), 0);
  const fig = (x: number, plain: ReactNode, parts: [Muscle, ReactNode][], name: string) => (
    <g transform={`translate(${x} 0)`}>
      <g className="body">{plain}</g>
      {parts.map(([m, s]) => (
        <g key={m} className={`region${m === selected ? ' on' : ''}`} style={level[m] && max ? ({ '--k': `${Math.round(30 + 70 * (level[m] / max))}%` } as CSSProperties) : undefined} data-empty={!level[m] || undefined} onClick={() => onSelect(m)}>
          {s}
        </g>
      ))}
      <text x={50} y={198} className="body-label">{name}</text>
    </g>
  );
  return (
    <svg className="bodymap" viewBox="0 0 210 202" aria-hidden="true">
      {fig(0, FRONT_PLAIN, FRONT, 'Front')}
      {fig(110, BACK_PLAIN, BACK, 'Back')}
    </svg>
  );
}
