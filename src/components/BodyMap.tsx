import type { ReactNode } from 'react';
import type { Muscle } from '../logic/strength.js';

// A simple drawn figure, front and back, 100 x 190 units each. Shapes are our own, coarse to match the nine groups.
type Shape = ReactNode;
const L = (cx: number, cy: number, rx: number, ry: number, rot = 0): Shape => <ellipse cx={cx} cy={cy} rx={rx} ry={ry} transform={rot ? `rotate(${rot} ${cx} ${cy})` : undefined} />;
const pair = (cx: number, cy: number, rx: number, ry: number, rot = 0): Shape => <>{L(50 - cx, cy, rx, ry, -rot)}{L(50 + cx, cy, rx, ry, rot)}</>;

const BODY: Shape = (
  <>
    <circle cx={50} cy={14} r={10} />
    <rect x={45} y={22} width={10} height={8} rx={3} />
    <path d="M32 31h36l3 30-3 34H32l-3-34z" />
    {pair(27, 58, 6, 15, -8)}
    {pair(31, 84, 4.5, 13, -6)}
    <path d="M33 92h34l-2 14H35z" />
    {pair(8, 122, 9, 22)}
    {pair(8, 160, 6, 18)}
  </>
);

const FRONT: [Muscle, Shape][] = [
  ['shoulders', pair(20, 37, 7.5, 6.5, 20)],
  ['chest', <><rect x={35} y={35} width={14} height={18} rx={6} /><rect x={51} y={35} width={14} height={18} rx={6} /></>],
  ['biceps', pair(27, 56, 4.5, 10, -8)],
  ['core', <rect x={39} y={56} width={22} height={36} rx={6} />],
  ['quads', pair(8, 120, 7.5, 19)],
];
const BACK: [Muscle, Shape][] = [
  ['shoulders', pair(20, 37, 7.5, 6.5, 20)],
  ['back', <path d="M37 33h26l3 18-6 28H40l-6-28z" />],
  ['triceps', pair(27, 56, 4.5, 10, -8)],
  ['hamstrings and glutes', <>{pair(8, 99, 8.5, 8)}{pair(8, 126, 7, 15)}</>],
  ['calves', pair(8, 156, 5.5, 12)],
];

// Each group's shade follows its share of the busiest group's weekly sets. The buttons beside it carry the names for screen readers.
export function BodyMap({ level, selected, onSelect }: { level: Record<Muscle, number>; selected: Muscle; onSelect: (m: Muscle) => void }) {
  const max = Math.max(...Object.values(level), 0);
  const fig = (x: number, parts: [Muscle, Shape][], name: string) => (
    <g transform={`translate(${x} 0)`}>
      <g className="body">{BODY}</g>
      {parts.map(([m, s]) => (
        <g key={m} className={`region${m === selected ? ' on' : ''}`} style={{ fillOpacity: level[m] && max ? 0.25 + 0.75 * (level[m] / max) : undefined }} data-empty={!level[m] || undefined} onClick={() => onSelect(m)}>
          {s}
        </g>
      ))}
      <text x={50} y={188} className="body-label">{name}</text>
    </g>
  );
  return (
    <svg className="bodymap" viewBox="0 0 220 192" aria-hidden="true">
      {fig(0, FRONT, 'Front')}
      {fig(120, BACK, 'Back')}
    </svg>
  );
}
