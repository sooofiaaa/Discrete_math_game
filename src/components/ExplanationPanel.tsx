import { useEffect, useRef, useState } from 'react';
import { Icon } from '../art/icons';
import { codexById, CODEX, type CodexFigure as Figure } from '../game/codex';
import { levelById } from '../game/content';
import { QUESTS } from '../game/quests';
import { useGame } from '../game/store';
import { CodexFigure } from './CodexFigure';

function Figures({ figs }: { figs: Figure[] }) {
  if (!figs.length) return null;
  return (
    <div className={`codex-figures ${figs.length > 1 ? 'pair' : ''}`}>
      {figs.map((f) => (
        <CodexFigure key={f.caption} f={f} />
      ))}
    </div>
  );
}

/** One Codex entry as a page that reads top to bottom: intuition, definition, example, theorem, pitfalls. */
export function CodexEntryView({ conceptId }: { conceptId: string }) {
  const c = codexById(conceptId);
  const { state, dispatch } = useGame();
  useEffect(() => {
    dispatch({ type: 'readConcept', id: conceptId });
  }, [conceptId, dispatch]);
  const labQuests = QUESTS.filter((q) => q.concept === conceptId);
  const figs = (after: Figure['after']) => <Figures figs={c.figures.filter((f) => f.after === after)} />;
  return (
    <article className="codex-page">
      {c.seenIn.length > 0 && (
        <p className="codex-kingdom">
          <Icon name="building" size={15} />
          <span>
            In your kingdom:{' '}
            {c.seenIn.map((id, i) => {
              const done = !!state.levels[id];
              return (
                <span key={id} className="codex-level">
                  {i > 0 && <span className="sep">·</span>}
                  <b>{levelById(id).title}</b>
                  {done && (
                    <span className="done" title="Restored">
                      <Icon name="check" size={13} />
                    </span>
                  )}
                </span>
              );
            })}
          </span>
        </p>
      )}
      {labQuests.length > 0 && (
        <p className="codex-kingdom">
          <Icon name="side" size={15} />
          <span>
            In the Academy:{' '}
            {labQuests.map((q, i) => (
              <span key={q.id} className="codex-level">
                {i > 0 && <span className="sep">·</span>}
                <b>{q.title}</b>
                {state.quests.includes(q.id) && (
                  <span className="done" title="Completed">
                    <Icon name="check" size={13} />
                  </span>
                )}
              </span>
            ))}
          </span>
        </p>
      )}
      <p className="codex-intuition">{c.intuition}</p>
      {figs('intuition')}

      <h3>Definition</h3>
      <p>{c.definition}</p>

      <h3>Example</h3>
      <p>{c.example}</p>
      {figs('example')}

      <section className="codex-theorem">
        <div className="kicker">Theorem</div>
        <h3>{c.theorem.name}</h3>
        <p className="statement">{c.theorem.statement}</p>
        {c.theorem.why && (
          <p className="why">
            <b>Why.</b> {c.theorem.why}
          </p>
        )}
      </section>
      {figs('theorem')}

      <h3>Common pitfalls</h3>
      <ul className="codex-pitfalls">
        {c.mistakes.map((m) => (
          <li key={m}>
            <Icon name="cross" size={12} />
            <span>{m}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}

export function ExplanationPanel({ conceptId, onClose }: { conceptId: string; onClose: () => void }) {
  const [id, setId] = useState(conceptId);
  const c = codexById(id);
  const body = useRef<HTMLDivElement>(null);
  // A related entry opens at its top, not where the last one was scrolled to.
  useEffect(() => {
    if (body.current) body.current.scrollTop = 0;
  }, [id]);
  return (
    <>
      <div className="scrim" onClick={onClose} style={{ zIndex: 60 }} />
      <div className="drawer parchment" style={{ zIndex: 61, width: 'min(760px, calc(100vw - 32px))', top: 60, bottom: 60 }}>
        <header>
          <div>
            <div className="kicker">The Royal Codex</div>
            <h2>{c.title}</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            ×
          </button>
        </header>
        <div className="body" ref={body}>
          <CodexEntryView conceptId={id} />
          <h3 className="ledger-head">Related entries</h3>
          <div className="row" style={{ gap: '6px 18px' }}>
            {CODEX.filter((x) => x.id !== id).map((x) => (
              <button key={x.id} className="text-btn" onClick={() => setId(x.id)}>
                {x.title}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
