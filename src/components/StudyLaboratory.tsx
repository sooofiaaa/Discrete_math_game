import { Icon } from '../art/icons';
import { useState } from 'react';
import { CODEX, codexById } from '../game/codex';
import { useGame } from '../game/store';
import { QUESTS, labOf } from '../game/quests';
import { isRegionUnlocked } from '../game/state';
import { regionById, type RegionId } from '../game/regions';
import { CodexEntryView } from './ExplanationPanel';
import { GraphEditor } from './GraphEditor';
import { GroupLab } from './GroupLab';
import { PermLab } from './PermLab';
import { RingLab } from './RingLab';
import { FieldLab } from './FieldLab';
import { CodeLab } from './CodeLab';
import { CipherLab } from './CipherLab';
import { Screen } from './Panels';

/** A lab opens once its region can be reached on the kingdom map. */
const LABS: { id: string; name: string; region: RegionId; built: boolean }[] = [
  { id: 'graph', name: 'Graph Lab', region: 'graphoria', built: true },
  { id: 'group', name: 'Group Lab', region: 'symmetria', built: true },
  { id: 'perm', name: 'Permutation Lab', region: 'permutopia', built: true },
  { id: 'ring', name: 'Ring Lab', region: 'ringheim', built: true },
  { id: 'field', name: 'Field Lab', region: 'fieldlands', built: true },
  { id: 'code', name: 'Code Lab', region: 'codeholm', built: true },
  { id: 'cipher', name: 'Cipher Lab', region: 'arcanum', built: true },
];

export function StudyLaboratory({ onClose, initialTab = 'graph' }: { onClose: () => void; initialTab?: string }) {
  const { state } = useGame();
  const [tab, setTab] = useState<string>(initialTab);
  const [entry, setEntry] = useState(CODEX[0].id);
  const labs = LABS.map((l) => ({ ...l, ready: l.built && isRegionUnlocked(state, l.region) }));
  const labQuests = QUESTS.filter((q) => labOf(q)?.tab === tab);
  const sealed = labs.find((l) => l.id === tab && !l.ready);

  return (
    <Screen title="The Royal Academy" sub="Experiment freely. Nothing here can break the kingdom." onClose={onClose} className="screen-academy">
      <div className="academy">
        <nav className="academy-rail" aria-label="Academy wings">
          <h3>Laboratories</h3>
          {labs.map((l) => (
            <button key={l.id} className={`rail-item ${tab === l.id ? 'on' : ''} ${l.ready ? '' : 'sealed'}`} onClick={() => setTab(l.id)}>
              {!l.ready && <Icon name="lock" size={14} />}
              <span>
                {l.name}
                <small>{regionById(l.region).subject}</small>
              </span>
            </button>
          ))}
          <h3>Library</h3>
          <button className={`rail-item ${tab === 'codex' ? 'on' : ''}`} onClick={() => setTab('codex')}>
            <Icon name="codex" size={15} />
            <span>
              The Royal Codex
              <small>
                {state.conceptsRead.length} of {CODEX.length} entries studied
              </small>
            </span>
          </button>
        </nav>

        <main className="academy-desk parchment">
          {(tab === 'graph' || ((tab === 'group' || tab === 'perm' || tab === 'ring' || tab === 'field' || tab === 'code' || tab === 'cipher') && !sealed)) && (
            <>
              {tab === 'graph' ? <GraphEditor /> : tab === 'group' ? <GroupLab /> : tab === 'perm' ? <PermLab /> : tab === 'ring' ? <RingLab /> : tab === 'field' ? <FieldLab /> : tab === 'code' ? <CodeLab /> : <CipherLab />}
              <section className="lab-quests">
                <h3>Lab quests</h3>
                <p className="muted">These complete themselves as soon as {tab === 'graph' ? 'the graph on the parchment' : 'what is on the bench'} qualifies.</p>
                <ul>
                  {labQuests.map((q) => {
                    const done = state.quests.includes(q.id);
                    return (
                      <li key={q.id} className={done ? 'done' : ''}>
                        <Icon name={done ? 'check' : q.kind === 'side' ? 'side' : 'discovery'} size={17} />
                        <span>
                          <b>{q.title}.</b> {q.objective}
                          {q.concept && (
                            <>
                              {' '}
                              <button
                                className="text-btn codex-link"
                                onClick={() => {
                                  setEntry(q.concept!);
                                  setTab('codex');
                                }}
                              >
                                Read: {codexById(q.concept).title}
                              </button>
                            </>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            </>
          )}

          {tab === 'codex' && (
            <div className="library">
              <ol className="library-index">
                {CODEX.map((c) => (
                  <li key={c.id}>
                    <button className={entry === c.id ? 'on' : ''} onClick={() => setEntry(c.id)}>
                      {c.title}
                      {state.conceptsRead.includes(c.id) && <Icon name="check" size={13} />}
                    </button>
                  </li>
                ))}
              </ol>
              <article className="library-entry">
                <h2>{CODEX.find((c) => c.id === entry)!.title}</h2>
                <CodexEntryView conceptId={entry} />
              </article>
            </div>
          )}

          {sealed && (
            <div className="sealed-wing">
              <svg width="120" height="120" viewBox="0 0 120 120" aria-hidden>
                <circle cx="60" cy="60" r="50" fill="url(#chaos-glow)" />
                <g style={{ transformOrigin: '60px 60px', animation: 'chaos-swirl 12s linear infinite' }}>
                  <path d="M60 25 A35 35 0 0 1 95 60 M60 95 A35 35 0 0 1 25 60" stroke="#59466d" strokeWidth="3" fill="none" />
                </g>
                <path d="M48 58 v-6 a12 12 0 0 1 24 0 v6 M44 58 h32 v22 h-32z" fill="#e8d8b8" stroke="#59466d" strokeWidth="2.5" />
              </svg>
              <h2>{sealed.name}</h2>
              <p className="story">
                This wing of the Academy is sealed by the Chaos.{' '}
                {sealed.built ? `It opens when the road to ${regionById(sealed.region).name} is clear on the kingdom map.` : `Restore ${regionById(sealed.region).name} on the kingdom map to open it.`}
              </p>
            </div>
          )}
        </main>
      </div>
    </Screen>
  );
}
