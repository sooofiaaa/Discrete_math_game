import { Icon } from '../art/icons';
import { useState } from 'react';
import { CODEX } from '../game/codex';
import { useGame } from '../game/store';
import { QUESTS } from '../game/quests';
import { CodexEntryView } from './ExplanationPanel';
import { GraphEditor } from './GraphEditor';
import { Drawer } from './Panels';

const LABS = [
  { id: 'graph', name: 'Graph Lab', ready: true },
  { id: 'group', name: 'Group Lab', ready: false },
  { id: 'perm', name: 'Permutation Lab', ready: false },
  { id: 'ring', name: 'Ring Lab', ready: false },
  { id: 'field', name: 'Field Lab', ready: false },
];

export function StudyLaboratory({ onClose }: { onClose: () => void }) {
  const { state } = useGame();
  const [tab, setTab] = useState<string>('graph');
  const [entry, setEntry] = useState(CODEX[0].id);
  const labQuests = QUESTS.filter((q) => q.check);
  return (
    <Drawer title="The Royal Academy" kicker="Laboratory & Library" sub="Experiment freely. Nothing here can break the kingdom." onClose={onClose}>
      <div className="tabs">
        {LABS.map((l) => (
          <button key={l.id} className={tab === l.id ? 'active' : ''} onClick={() => setTab(l.id)} style={{ opacity: l.ready ? 1 : 0.55 }}>
            {!l.ready && <Icon name="lock" size={13} />} 
            {l.name}
          </button>
        ))}
        <button className={tab === 'codex' ? 'active' : ''} onClick={() => setTab('codex')}>
          <Icon name="codex" size={14} /> Codex
        </button>
      </div>

      {tab === 'graph' && (
        <>
          <GraphEditor />
          <div className="divider" />
          <div className="kicker" style={{ marginBottom: 6 }}>
            Lab quests — completed automatically when your graph qualifies
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 8 }}>
            {labQuests.map((q) => {
              const done = state.quests.includes(q.id);
              return (
                <div key={q.id} className="row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap', opacity: done ? 0.65 : 1 }}>
                  <Icon name={done ? 'check' : q.kind === 'side' ? 'side' : 'discovery'} size={18} style={{ color: done ? 'var(--ok)' : 'var(--forest-ink)' }} />
                  <div style={{ fontSize: '.84rem' }}>
                    <b>{q.title}.</b> {q.objective}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {tab === 'codex' && (
        <div className="row" style={{ alignItems: 'flex-start', gap: 20 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 200 }}>
            {CODEX.map((c) => (
              <button key={c.id} className={`btn small ${entry === c.id ? '' : 'ghost'}`} style={{ justifyContent: 'flex-start' }} onClick={() => setEntry(c.id)}>
                {state.conceptsRead.includes(c.id) && <Icon name="check" size={12} />}
                {c.title}
              </button>
            ))}
          </div>
          <div style={{ flex: 1, minWidth: 260 }}>
            <h3 style={{ color: 'var(--forest-deep)' }}>{CODEX.find((c) => c.id === entry)!.title}</h3>
            <CodexEntryView conceptId={entry} />
          </div>
        </div>
      )}

      {LABS.some((l) => l.id === tab && !l.ready) && (
        <div style={{ textAlign: 'center', padding: '40px 10px' }}>
          <svg width="120" height="120" viewBox="0 0 120 120" aria-hidden>
            <circle cx="60" cy="60" r="50" fill="url(#chaos-glow)" />
            <g style={{ transformOrigin: '60px 60px', animation: 'chaos-swirl 12s linear infinite' }}>
              <path d="M60 25 A35 35 0 0 1 95 60 M60 95 A35 35 0 0 1 25 60" stroke="#59466d" strokeWidth="3" fill="none" />
            </g>
            <path d="M48 58 v-6 a12 12 0 0 1 24 0 v6 M44 58 h32 v22 h-32z" fill="#e8d8b8" stroke="#59466d" strokeWidth="2.5" />
          </svg>
          <h3 style={{ color: 'var(--purple)' }}>{LABS.find((l) => l.id === tab)!.name}</h3>
          <p className="story">This wing of the Academy is still sealed by the Chaos. Restore its region on the kingdom map to open it.</p>
        </div>
      )}
    </Drawer>
  );
}
