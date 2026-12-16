import { useMemo } from 'react';
import { fitnessSeries, type FitnessPoint } from '../logic/fitness.js';
import { fmtDate, num } from '../logic/format.js';
import { useStore } from '../store.js';
import { Lines, type Line } from './Lines.js';
import { Num } from './Num.js';

const line = (k: 'fitness' | 'fatigue' | 'form'): Line<FitnessPoint> => ({ name: `${k[0].toUpperCase()}${k.slice(1)}`, cls: k, v: (p) => p[k] });

export function FitnessCard() {
  const days = useStore((s) => s.days);
  const activities = useStore((s) => s.activities);
  const points = useMemo(() => fitnessSeries(days, activities), [days, activities]);
  const last = points.at(-1);
  if (!last) return null;
  const summary = `Fitness ${num(last.fitness)}, Fatigue ${num(last.fatigue)}, Form ${num(last.form)} on ${fmtDate(last.date)}, over ${points.length} days.`;
  return (
    <div className="card wide fit" id="fitness">
      <h2 className="cap">Fitness, Fatigue and Form</h2>
      <p className="sr-only">{summary}</p>
      <dl className="fit-now">
        <div className="fitness"><dt>Fitness</dt><dd><Num>{num(last.fitness)}</Num></dd></div>
        <div className="fatigue"><dt>Fatigue</dt><dd><Num>{num(last.fatigue)}</Num></dd></div>
        <div className="form"><dt>Form</dt><dd><Num>{`${last.form > 0 ? '+' : ''}${num(last.form)}`}</Num></dd></div>
      </dl>
      <Lines label={`Fitness and Fatigue over time. ${summary}`} className="tall" height={220} points={points} lines={[line('fitness'), line('fatigue')]} />
      <Lines label={`Form over time. ${summary}`} className="short" height={110} points={points} lines={[line('form')]} />
      <p className="small muted">
        Fitness and Fatigue are exponentially weighted averages of daily load over 42 and 7 days (Banister et al., 1975); Form is Fitness minus Fatigue. Load is Garmin&rsquo;s figure for each Session, or, where Garmin gives none, minutes in heart-rate zones weighted 1 to 5 (Edwards, 1993). They start from zero at the first day loaded, so the early weeks read low. These are estimates, not Garmin&rsquo;s numbers, and not medical advice.
      </p>
    </div>
  );
}
