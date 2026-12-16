import type { Muscle } from '../logic/strength.js';
import { BACK_PARTS, FRONT_PARTS, type Part } from './muscleMapPaths.js';

// Which of our nine groups each MuscleMap part belongs to; parts not listed (head, forearms, adductors, shins...) stay plain.
const GROUP: Record<string, Muscle> = {
  chest: 'chest',
  trapezius: 'back', upperBack: 'back', rotatorCuff: 'back', lowerBack: 'back',
  deltoids: 'shoulders',
  biceps: 'biceps',
  triceps: 'triceps',
  quadriceps: 'quads',
  hamstring: 'hamstrings and glutes', gluteal: 'hamstrings and glutes',
  calves: 'calves',
  abs: 'core', obliques: 'core',
};

// Front and back drawn side by side. Only the chosen group is coloured; every muscle is tappable. The buttons beside
// it carry the names for screen readers.
export function BodyMap({ selected, onSelect }: { selected: Muscle; onSelect: (m: Muscle) => void }) {
  const view = (parts: Part[]) =>
    parts.map(([part, paths], i) => {
      const m = GROUP[part];
      const d = paths.map((p, j) => <path key={j} d={p} />);
      return m ? (
        <g key={i} className={`region${m === selected ? ' on' : ''}`} data-muscle={m} onClick={() => onSelect(m)}>{d}</g>
      ) : (
        <g key={i} className={part === 'hair' ? 'hair' : 'body'}>{d}</g>
      );
    });
  return (
    <svg className="bodymap" viewBox="0 95 1445 1365" aria-hidden="true">
      {view(FRONT_PARTS)}
      {view(BACK_PARTS)}
      <text x={363} y={1440} className="body-label">Front</text>
      <text x={1081} y={1440} className="body-label">Back</text>
    </svg>
  );
}
