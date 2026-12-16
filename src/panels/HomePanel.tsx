import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { CARDS } from '../home/cards.js';
import { GROUP, type CardId } from '../home/layout.js';
import { flush, pull, useHome } from '../home/store.js';

// The sheet brings drag and drop with it, so it loads on the first Customize.
const CustomizeSheet = lazy(() => import('../home/CustomizeSheet.js').then((m) => ({ default: m.CustomizeSheet })));

// Consecutive cards of one group, in order.
const runs = (cards: CardId[]): CardId[][] =>
  cards.reduce<CardId[][]>((out, id) => {
    const last = out.at(-1);
    if (last && CARDS[last[0]].group === CARDS[id].group) last.push(id);
    else out.push([id]);
    return out;
  }, []);

export function HomePanel() {
  const sheet = useRef<HTMLDialogElement | null>(null);
  const [sheetOn, setSheetOn] = useState(false);
  const openOnMount = useRef(false);
  const setSheet = (el: HTMLDialogElement | null): void => {
    sheet.current = el;
    if (el && openOnMount.current) {
      openOnMount.current = false;
      el.showModal();
    }
  };
  const customize = (): void => {
    if (sheet.current) return sheet.current.showModal();
    openOnMount.current = true;
    setSheetOn(true);
  };
  const cards = useHome((s) => s.cards);

  useEffect(() => {
    void pull(() => openOnMount.current || (sheet.current?.open ?? false)); // a sheet still loading counts as open
    addEventListener('pagehide', flush);
    return () => {
      removeEventListener('pagehide', flush);
      flush();
    };
  }, []);
  return (
    <>
      <button type="button" className="btn home-customize" onClick={customize}>Customize</button>
      {cards.length === 0 && <p className="card home-empty">Every card is hidden. Use Customize to bring them back.</p>}
      {/* A heading wherever the group changes, so sections follow the owner's own order. */}
      {runs(cards).map((run) => (
        <section key={run[0]} className="home-section" aria-labelledby={`h-${run[0]}`}>
          <h2 id={`h-${run[0]}`} className="section-title">{GROUP[CARDS[run[0]].group]}</h2>
          <div className="home-grid">
            {run.map((id) => {
              const { Component, span } = CARDS[id];
              return (
                <div key={id} className="home-cell" data-card={id} data-span={String(span)}>
                  <Component />
                </div>
              );
            })}
          </div>
        </section>
      ))}
      {sheetOn && (
        <Suspense fallback={null}>
          <CustomizeSheet ref={setSheet} />
        </Suspense>
      )}
    </>
  );
}
