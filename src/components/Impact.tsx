import type { Day } from '../../lib/types.js';
import { num } from '../logic/format.js';
import { impactOf, impactSummary, type NightChange, type NightsSummary, type Verdict } from '../logic/impact.js';
import { shift } from '../logic/stats.js';
import { Num } from './Num.js';

// The verdict word and its colour, as RecoveryPanel's metric cards show them.
const WORD: Record<Verdict, [string, string]> = { better: ['good', 'Better'], worse: ['bad', 'Worse'], usual: ['', 'About usual'] };
const signed = (x: number, dp = 0): string => `${x < 0 ? '−' : '+'}${num(Math.abs(x), dp)}`;

const NOTE = (
  <p className="small muted">
    Compares the night after with your 7-day usual: the mean of the 7 days up to that day, on a log scale for HRV (Plews et al.). A change within half your day-to-day variation counts as about usual (Buchheit, 2014). This shows association, not cause: sleep, stress, illness and other training move these too. These are estimates, not Garmin&rsquo;s numbers, and not medical advice.
  </p>
);

function Fact({ label, s, unit, delta }: { label: string; s: NightChange | null; unit: string; delta: string }) {
  return (
    <div>
      <dt className="cap">{label}</dt>
      <dd><Num>{s ? `${num(s.value)} ${unit}` : '—'}</Num></dd>
      {s && <dd className="small"><span className={`pill ${WORD[s.verdict][0]}`.trim()}>{WORD[s.verdict][1]}</span>{` · ${delta} vs 7-day usual ${num(s.usual)} ${unit}`}</dd>}
    </div>
  );
}

// The Session's own next night. Shown once that night's data exists.
export function SessionImpact({ days, date }: { days: Day[]; date: string }) {
  const i = impactOf(days, date);
  if (!i) return days.some((d) => d.date > date) ? null : <p className="muted small" role="status">The night after this Session shows here once your watch has synced it.</p>;
  return (
    <section className="impact" aria-labelledby="impact-h">
      <h3 id="impact-h" className="cap">The night after</h3>
      <dl className="session-facts">
        <Fact label="HRV" s={i.hrv} unit="ms" delta={i.hrv ? `${signed(i.hrv.change)}%` : ''} />
        <Fact label="Resting heart rate" s={i.rhr} unit="bpm" delta={i.rhr ? `${signed(i.rhr.change)} bpm` : ''} />
      </dl>
      {NOTE}
    </section>
  );
}

function SportFact({ label, s, value }: { label: string; s: NightsSummary | null; value: (s: NightsSummary) => string }) {
  return (
    <div>
      <dt className="cap">{label}</dt>
      <dd><Num>{s ? value(s) : '—'}</Num></dd>
      {s && <dd className="small">{`Average vs your 7-day usual over ${s.n} night${s.n === 1 ? '' : 's'}; worse than usual after ${s.worse} of them`}</dd>}
    </div>
  );
}

// A Sport's Sessions taken together. `noun` is plural: "runs", "strength Sessions".
export function SportImpact({ days, dates, noun }: { days: Day[]; dates: string[]; noun: string }) {
  const s = impactSummary(days, dates);
  // Sessions whose night has not happened yet are not counted.
  const pending = dates.some((d) => !days.some((x) => x.date === shift(d, 1)));
  return (
    <section className="card impact" aria-labelledby="impact-sport-h">
      <h3 id="impact-sport-h" className="cap">{`The night after your ${noun}`}</h3>
      {s.n ? (
        <dl className="session-facts">
          <SportFact label="HRV" s={s.hrv} value={(x) => `${signed(x.change)}%`} />
          <SportFact label="Resting heart rate" s={s.rhr} value={(x) => `${signed(x.change, 1)} bpm`} />
        </dl>
      ) : (
        <p className="small muted">{`Not enough data yet: this needs ${noun} with HRV or resting heart rate on the night after and on at least 3 of the 7 days before.`}</p>
      )}
      {pending && s.n > 0 && <p className="small muted">The latest Session counts once its night has synced.</p>}
      {NOTE}
    </section>
  );
}
