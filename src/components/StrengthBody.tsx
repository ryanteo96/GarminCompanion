import type { Detail } from '../../lib/fit.js';
import { num } from '../logic/format.js';
import { byCategory, catName } from '../logic/strength.js';

// Sets, reps and volume by exercise category, from the FIT's active sets.
export function StrengthBody({ detail }: { detail: Detail }) {
  const rows = byCategory(detail.sets);
  if (!rows.length) return <p className="muted small">This Session&rsquo;s file has no recorded sets.</p>;
  const total = rows.reduce((t, r) => ({ sets: t.sets + r.sets, reps: t.reps + r.reps, kg: t.kg + r.volumeKg }), { sets: 0, reps: 0, kg: 0 });
  return (
    <div className="fit strength">
      <table className="laps">
        <caption className="cap">By exercise</caption>
        <thead><tr><th>Exercise</th><th>Sets</th><th>Reps</th><th>Volume</th><th>Top weight</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.category}>
              <td>{catName(r.category)}</td>
              <td>{r.sets}</td>
              <td>{num(r.reps)}</td>
              <td>{r.volumeKg ? `${num(r.volumeKg)} kg` : '—'}</td>
              <td>{r.maxKg ? `${num(r.maxKg, 1)} kg` : '—'}</td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><th scope="row">Total</th><td>{total.sets}</td><td>{num(total.reps)}</td><td>{total.kg ? `${num(total.kg)} kg` : '—'}</td><td /></tr></tfoot>
      </table>
      <p className="small muted">Grouped by exercise category, because your watch names the specific exercise on only some sets. Volume is weight times reps; bodyweight sets add none.</p>
    </div>
  );
}
