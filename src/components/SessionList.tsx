import { useState, type ReactNode } from 'react';
import type { Activity } from '../../lib/types.js';
import { SessionItem } from './SessionItem.js';

const PER_PAGE = [10, 20, 50];

// A Sport page's Sessions, newest first, one per row, paged. `noun` is plural ("runs"); `extra` adds a line under a row.
export function SessionList({ sessions, noun, extra }: { sessions: Activity[]; noun: string; extra?: (a: Activity) => ReactNode }) {
  const [per, setPer] = useState(10);
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(sessions.length / per));
  const at = Math.min(page, pages - 1); // a shorter range can leave the page past the end
  const shown = sessions.slice(at * per, at * per + per);
  return (
    <div className="card sessions-wrap">
      <h3 id="sessions-h" className="cap">{sessions.length ? `${sessions.length} ${sessions.length === 1 ? noun.replace(/s$/, '') : noun} in this range` : `No ${noun} in this range`}</h3>
      <ul id="sessions" className="sessions" aria-labelledby="sessions-h">
        {shown.map((a) => <SessionItem key={a.id} a={a}>{extra?.(a)}</SessionItem>)}
      </ul>
      {sessions.length > PER_PAGE[0] && (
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
  );
}
