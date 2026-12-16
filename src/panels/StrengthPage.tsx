import { useMemo } from 'react';
import { SessionItem } from '../components/SessionItem.js';
import { SportImpact } from '../components/Impact.js';
import { WeekBars } from '../components/WeekBars.js';
import { hm, num } from '../logic/format.js';
import { sportOf } from '../logic/sports.js';
import { catName, MUSCLES, strengthMonths, strengthWeeks, targeted } from '../logic/strength.js';
import { useStore } from '../store.js';

const newestFirst = (a: { date: string; id: number }, b: { date: string; id: number }): number => b.date.localeCompare(a.date) || b.id - a.id;
const monthName = (m: string): string => new Date(`${m}-15T12:00:00Z`).toLocaleDateString(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' });
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const mean = (a: number[]): number => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);

export function StrengthPage() {
  const days = useStore((s) => s.days);
  const activities = useStore((s) => s.activities);
  const sessions = useMemo(() => activities.filter((a) => sportOf(a.type) === 'strength').sort(newestFirst), [activities]);
  const weeks = useMemo(() => strengthWeeks(days, sessions), [days, sessions]);
  const months = useMemo(() => strengthMonths(sessions), [sessions]);
  const full = weeks.filter((w) => !w.partial);
  const wk = weeks.some((w) => w.partial) ? ' Lighter bars are partial weeks.' : '';
  const summarised = sessions.some((s) => s.exercises?.length);

  return (
    <div className="running strength">
      <h2 className="sr-only">Strength</h2>
      <div className="card">
        <h3 className="cap">Sessions per week</h3>
        <WeekBars label={`Strength Sessions per week. ${num(mean(full.map((w) => w.sessions)), 1)} a week on average over full weeks.${wk}`} weeks={weeks} v={(w) => w.sessions} tip={(v) => `${v} Session${v === 1 ? '' : 's'}`} cls="load" />
        <table className="laps">
          <caption className="cap">By month</caption>
          <thead><tr><th>Month</th><th>Sessions</th><th>Time</th><th>Sets</th></tr></thead>
          <tbody>
            {months.map((m) => (
              <tr key={m.month}>
                <td>{monthName(m.month)}</td>
                <td>{m.sessions}</td>
                <td>{hm(m.minutes / 60)}</td>
                <td>{m.sets || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="card">
        <h3 className="cap">Weekly sets per muscle group</h3>
        {summarised ? (
          <div className="muscles">
            {MUSCLES.map((m) => (
              <div key={m}>
                <h4 className="small">{cap(m)} <span className="muted">{num(mean(full.map((w) => w.muscles[m])), 1)} a week</span></h4>
                <WeekBars label={`${cap(m)}: weekly sets, counting 1 per set as a primary mover and 0.5 as a secondary one. ${num(mean(full.map((w) => w.muscles[m])), 1)} a week on average over full weeks.${wk}`} weeks={weeks} v={(w) => w.muscles[m]} tip={(v) => `${num(v, 1)} sets`} cls="fit" short />
              </div>
            ))}
          </div>
        ) : (
          <p className="small muted">No exercise summary from Garmin for these Sessions yet. It appears once your watch records the exercises.</p>
        )}
      </div>
      <SportImpact days={days} dates={sessions.map((r) => r.date)} noun="strength Sessions" />
      <div className="sessions-wrap">
        <h3 id="sessions-h" className="cap">{sessions.length ? `${sessions.length} Session${sessions.length === 1 ? '' : 's'} in this range` : 'No strength Sessions in this range'}</h3>
        <ul id="sessions" className="sessions" aria-labelledby="sessions-h">
          {sessions.map((a) => {
            const ex = a.exercises ?? [];
            const kg = ex.reduce((t, e) => t + e.volumeKg, 0);
            return (
              <SessionItem key={a.id} a={a}>
                {ex.length > 0 && (
                  <>
                    <div className="a-meta">
                      {ex.map((e) => (
                        <span key={e.category}>{`${catName(e.category)} ${e.sets}×${num(e.reps / (e.sets || 1))}${e.maxKg ? ` · ${num(e.maxKg, 1)} kg` : ''}`}</span>
                      ))}
                    </div>
                    <div className="a-meta">
                      <span>{`${ex.reduce((t, e) => t + e.sets, 0)} sets, ${num(ex.reduce((t, e) => t + e.reps, 0))} reps${kg ? `, ${num(kg)} kg volume` : ''}`}</span>
                      <span>{targeted(ex).map(cap).join(', ')}</span>
                    </div>
                  </>
                )}
              </SessionItem>
            );
          })}
        </ul>
      </div>
      <p className="small muted">
        Muscle groups count each set 1.0 for a primary mover and 0.5 for a secondary one, summed per week (fractional sets, Pelland et al., 2025), with sets per muscle group as the unit (Schoenfeld, Ogborn and Krieger, 2017). Which groups each exercise category works is our own assignment from standard anatomy, not a published table, and it can&rsquo;t tell variations within a category apart. Reps per set are averaged across the category. These are estimates, not Garmin&rsquo;s numbers, and not medical advice.
      </p>
    </div>
  );
}
