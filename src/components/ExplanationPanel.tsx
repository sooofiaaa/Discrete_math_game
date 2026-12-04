import { useEffect, useState } from 'react';
import { codexById, CODEX } from '../game/codex';
import { useGame } from '../game/store';

const TABS = [
  { id: 'intuition', label: 'Intuition' },
  { id: 'definition', label: 'Definition' },
  { id: 'example', label: 'Example' },
  { id: 'theorem', label: 'Theorem' },
  { id: 'mistakes', label: 'Pitfalls' },
] as const;

export function CodexEntryView({ conceptId }: { conceptId: string }) {
  const c = codexById(conceptId);
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('intuition');
  const { dispatch } = useGame();
  useEffect(() => {
    dispatch({ type: 'readConcept', id: conceptId });
    setTab('intuition');
  }, [conceptId, dispatch]);
  return (
    <div>
      <div className="tabs">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      <div style={{ minHeight: 140, fontSize: '0.98rem' }}>
        {tab === 'intuition' && <p className="story" style={{ marginTop: 0 }}>{c.intuition}</p>}
        {tab === 'definition' && <p style={{ marginTop: 0 }}>{c.definition}</p>}
        {tab === 'example' && <p style={{ marginTop: 0 }}>{c.example}</p>}
        {tab === 'theorem' && (
          <div>
            <div className="kicker">{c.theorem.name}</div>
            <p style={{ fontWeight: 500 }}>{c.theorem.statement}</p>
            {c.theorem.why && (
              <p className="muted">
                <b>Why: </b>
                {c.theorem.why}
              </p>
            )}
          </div>
        )}
        {tab === 'mistakes' && (
          <ul style={{ marginTop: 0, paddingLeft: 20 }}>
            {c.mistakes.map((m) => (
              <li key={m} style={{ marginBottom: 6 }}>
                {m}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function ExplanationPanel({ conceptId, onClose }: { conceptId: string; onClose: () => void }) {
  const [id, setId] = useState(conceptId);
  const c = codexById(id);
  return (
    <>
      <div className="scrim" onClick={onClose} style={{ zIndex: 60 }} />
      <div className="drawer parchment" style={{ zIndex: 61, width: 'min(700px, calc(100vw - 32px))', top: 60, bottom: 60 }}>
        <header>
          <div>
            <div className="kicker">The Royal Codex</div>
            <h2>{c.title}</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            ×
          </button>
        </header>
        <div className="body">
          <CodexEntryView conceptId={id} />
          <div className="divider" />
          <div className="kicker" style={{ marginBottom: 6 }}>
            Related entries
          </div>
          <div className="row">
            {CODEX.filter((x) => x.id !== id).map((x) => (
              <button key={x.id} className="btn small ghost" onClick={() => setId(x.id)}>
                {x.title}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
