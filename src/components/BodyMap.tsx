import type { ReactNode } from 'react';
import type { Muscle } from '../logic/strength.js';

// A drawn figure, front and back, 100 x 200 units each, x = 50 the midline. Outlines are our own, coarse to match the
// nine groups. Points are listed for the right half and mirrored; smooth() rounds them into a closed curve.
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

// Right half of the outline, from the neck down the arm and back up the inside of the leg to the crotch.
const HALF: Pt[] = [
  [55, 27], [58, 31], [67, 33], [74, 39], [76, 52], [77, 68], [79, 84], [80, 97], [79, 104], [75, 104], [73, 96], [71, 82],
  [69, 69], [67, 57], [65, 52], [64, 66], [62, 82], [66, 94], [67, 114], [64, 136], [65, 152], [61, 178], [63, 186], [55, 187],
  [54, 178], [53, 156], [53, 138], [53, 116], [50, 102],
];
const SILHOUETTE = (
  <>
    <ellipse cx={50} cy={15} rx={8.5} ry={10.5} />
    <path d={smooth([...HALF, ...mirror(HALF).reverse()])} />
  </>
);

const FRONT: [Muscle, ReactNode][] = [
  ['shoulders', pair([[61, 33], [68, 34], [74, 40], [73, 49], [68, 47], [63, 40]])],
  ['chest', pair([[51, 37], [60, 35], [66, 41], [64, 50], [56, 54], [51, 51]])],
  ['biceps', pair([[66, 51], [71, 53], [72, 63], [69, 69], [66, 62]])],
  ['core', <>{shape([[44, 56], [56, 56], [57, 72], [55, 90], [50, 93], [45, 90], [43, 72]])}{pair([[58, 57], [62, 63], [61, 80], [58, 87], [57, 70]])}</>],
  ['quads', pair([[54, 99], [62, 95], [66, 110], [63, 131], [58, 136], [53, 121]])],
  ['calves', pair([[61, 142], [64, 150], [62, 166], [59, 156]])],
];
const BACK: [Muscle, ReactNode][] = [
  ['shoulders', pair([[61, 33], [68, 34], [74, 40], [73, 49], [68, 47], [63, 40]])],
  ['back', <>{shape([[50, 27], [57, 30], [63, 34], [56, 41], [50, 47], [44, 41], [37, 34], [43, 30]])}{pair([[52, 46], [62, 42], [64, 56], [60, 73], [53, 79], [51, 61]])}{shape([[47, 78], [53, 78], [55, 88], [50, 90], [45, 88]])}</>],
  ['triceps', pair([[67, 49], [72, 51], [73, 62], [70, 69], [67, 60]])],
  ['hamstrings and glutes', <>{pair([[51, 92], [60, 89], [66, 97], [64, 107], [55, 109], [51, 104]])}{pair([[54, 111], [62, 109], [64, 123], [61, 137], [56, 137], [53, 123]])}</>],
  ['calves', pair([[54, 140], [61, 140], [64, 151], [61, 167], [56, 167], [53, 153]])],
];

// Each group's shade follows its share of the busiest group's weekly sets. The buttons beside it carry the names for screen readers.
export function BodyMap({ level, selected, onSelect }: { level: Record<Muscle, number>; selected: Muscle; onSelect: (m: Muscle) => void }) {
  const max = Math.max(...Object.values(level), 0);
  const fig = (x: number, parts: [Muscle, ReactNode][], name: string) => (
    <g transform={`translate(${x} 0)`}>
      <g className="body">{SILHOUETTE}</g>
      {parts.map(([m, s]) => (
        <g key={m} className={`region${m === selected ? ' on' : ''}`} style={{ fillOpacity: level[m] && max ? 0.25 + 0.75 * (level[m] / max) : undefined }} data-empty={!level[m] || undefined} onClick={() => onSelect(m)}>
          {s}
        </g>
      ))}
      <text x={50} y={198} className="body-label">{name}</text>
    </g>
  );
  return (
    <svg className="bodymap" viewBox="0 0 210 202" aria-hidden="true">
      {fig(0, FRONT, 'Front')}
      {fig(110, BACK, 'Back')}
    </svg>
  );
}
