import { useMemo, useState } from 'react';
import { BodyMap } from '../components/BodyMap.js';
import { SessionItem } from '../components/SessionItem.js';
import { SportImpact } from '../components/Impact.js';
import { WeekBars } from '../components/WeekBars.js';
import { hm, num, sentenceCase } from '../logic/format.js';
import { newestFirst, sportOf } from '../logic/sports.js';
import { mean } from '../logic/stats.js';
import { catName, MUSCLES, strengthMonths, strengthWeeks, type Muscle } from '../logic/strength.js';
import { useStore } from '../store.js';

const monthName = (m: string): string => new Date(`${m}-15T12:00:00Z`).toLocaleDateString(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' });

const PER_PAGE = [10, 20, 50];

export function StrengthPage() {
  const days = useStore((s) => s.days);
  const activities = useStore((s) => s.activities);
  const sessions = useMemo(() => activities.filter((a) => sportOf(a.type) === 'strength').sort(newestFirst), [activities]);
  const [per, setPer] = useState(10);
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(sessions.length / per));
  const at = Math.min(page, pages - 1); // a shorter range can leave the page past the end
  const shown = sessions.slice(at * per, at * per + per);
  const weeks = useMemo(() => strengthWeeks(days, sessions), [days, sessions]);
  const months = useMemo(() => strengthMonths(sessions), [sessions]);
  const full = weeks.filter((w) => !w.partial);
  const wk = weeks.some((w) => w.partial) ? ' Lighter bars are partial weeks.' : '';
  const perWeek = useMemo(() => Object.fromEntries(MUSCLES.map((m) => [m, mean(full.map((w) => w.muscles[m])) ?? 0])) as Record<Muscle, number>, [full]);
  const top = Math.max(...Object.values(perWeek));
  const [chosen, setPick] = useState<Muscle | null>(null);
  const pick = chosen ?? MUSCLES.reduce((a, b) => (perWeek[b] > perWeek[a] ? b : a)); // the busiest group until one is chosen
  const summarised = sessions.some((s) => s.exercises?.length);

  return (
    <div className="running strength">
      <h2 className="sr-only">Strength</h2>
      <div className="card">
        <h3 className="cap">Sessions per week</h3>
        <WeekBars label={`Strength Sessions per week. ${num(mean(full.map((w) => w.sessions)) ?? 0, 1)} a week on average over full weeks.${wk}`} weeks={weeks} v={(w) => w.sessions} tip={(v) => `${v} Session${v === 1 ? '' : 's'}`} cls="load" />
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
        <p className="small muted">Average over full weeks. A stronger colour means more sets; tap a group for its trend.</p>
        {summarised ? (
          <div className="muscles">
            <BodyMap level={perWeek} selected={pick} onSelect={setPick} />
            <div>
              <ul className="muscle-list" aria-label="Muscle groups">
                {MUSCLES.map((m) => (
                  <li key={m}>
                    <button type="button" aria-pressed={m === pick} onClick={() => setPick(m)}>
                      <i style={{ opacity: perWeek[m] && top ? 0.25 + 0.75 * (perWeek[m] / top) : 0 }} aria-hidden="true" />
                      {sentenceCase(m)}
                      <span>{num(perWeek[m], 1)}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <h4 className="small">{`${sentenceCase(pick)}, sets per week`}</h4>
              <WeekBars label={`${sentenceCase(pick)}: weekly sets, counting 1 per set as a primary mover and 0.5 as a secondary one. ${num(perWeek[pick], 1)} a week on average over full weeks.${wk}`} weeks={weeks} v={(w) => w.muscles[pick]} tip={(v) => `${num(v, 1)} sets`} cls="load" short />
            </div>
          </div>
        ) : (
          <p className="small muted">No exercise summary from Garmin for these Sessions yet. It appears once your watch records the exercises.</p>
        )}
      </div>
      <SportImpact days={days} dates={sessions.map((r) => r.date)} noun="strength Sessions" />
      <div className="card sessions-wrap">
        <h3 id="sessions-h" className="cap">{sessions.length ? `${sessions.length} Session${sessions.length === 1 ? '' : 's'} in this range` : 'No strength Sessions in this range'}</h3>
        <ul id="sessions" className="sessions" aria-labelledby="sessions-h">
          {shown.map((a) => {
            const ex = a.exercises ?? [];
            const kg = ex.reduce((t, e) => t + e.volumeKg, 0);
            return (
              <SessionItem key={a.id} a={a}>
                {ex.length > 0 && (
                  <p className="a-ex">
                    {`${ex.reduce((t, e) => t + e.sets, 0)} sets${kg ? ` · ${num(kg)} kg` : ''} · `}
                    <span>{ex.map((e) => catName(e.category)).join(', ')}</span>
                  </p>
                )}
              </SessionItem>
            );
          })}
        </ul>
        {sessions.length > 10 && (
          <nav className="pager" aria-label="Session pages">
            <label>
              <span>Per page</span>
              <select value={per} onChange={(e) => { setPer(Number(e.target.value)); setPage(0); }}>
                {PER_PAGE.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <span className="muted small" aria-live="polite">{`${at * per + 1}–${at * per + shown.length} of ${sessions.length}`}</span>
            <button type="button" className="btn small" disabled={at === 0} onClick={() => setPage(at - 1)}>Previous</button>
            <button type="button" className="btn small" disabled={at >= pages - 1} onClick={() => setPage(at + 1)}>Next</button>
          </nav>
        )}
      </div>
      <p className="small muted">
        Muscle groups count each set 1.0 for a primary mover and 0.5 for a secondary one, summed per week (fractional sets, Pelland et al., 2025), with sets per muscle group as the unit (Schoenfeld, Ogborn and Krieger, 2017). Which groups each exercise category works is our own assignment from standard anatomy, not a published table, and it can&rsquo;t tell variations within a category apart. These are estimates, not Garmin&rsquo;s numbers, and not medical advice.
      </p>
    </div>
  );
}
