import { lazy, Suspense } from 'react';
import { Navigate, NavLink, useParams } from 'react-router';
import { isSport, sportsWithSessions } from '../logic/sports.js';
import { useStore } from '../store.js';
import { FitnessCard } from '../components/FitnessCard.js';
import { ActivityPanel } from './ActivityPanel.js';
import { TrainingPanel } from './TrainingPanel.js';

// Sport and Session pages load when first opened.
const RunningPage = lazy(() => import('./RunningPage.js').then((m) => ({ default: m.RunningPage })));
const SessionPage = lazy(() => import('./SessionPage.js').then((m) => ({ default: m.SessionPage })));
const StrengthPage = lazy(() => import('./StrengthPage.js').then((m) => ({ default: m.StrengthPage })));

// Chips for All and each Sport that has Sessions. replace, not push, like the tabs.
export function SportChips() {
  const activities = useStore((s) => s.activities);
  const chips = [{ to: '/activity', name: 'All' }, ...sportsWithSessions(activities).map((s) => ({ to: `/activity/${s.slug}`, name: s.name }))];
  return (
    <nav className="chips" aria-label="Sport">
      {chips.map((c) => (
        <NavLink key={c.to} to={c.to} end replace>{c.name}</NavLink>
      ))}
    </nav>
  );
}

export function ActivityRoute() {
  const { sport, id } = useParams();
  if (id && !isSport(sport)) return <Navigate to="/activity" replace />;
  return (
    <>
      <SportChips />
      <Suspense fallback={null}>
        {isSport(sport) && id ? (
          <SessionPage sport={sport} id={Number(id)} />
        ) : sport === 'running' ? (
          <RunningPage />
        ) : sport === 'strength' ? (
          <StrengthPage />
        ) : (
          // Training merges into Activity in its own ticket; until then All shows both.
          <>
            <FitnessCard />
            <TrainingPanel />
            <ActivityPanel />
          </>
        )}
      </Suspense>
    </>
  );
}
