import { Amount, Icon } from '../art/icons';
import { useEffect, useState, type ReactNode } from 'react';
import { buildingById, levelById, levelFromXp, titleForLevel, type LevelId } from '../game/content';
import { CODEX } from '../game/codex';
import { LAB_NAME, QUESTS, labOf, type LabTab, type QuestDef, type QuestKind } from '../game/quests';
import { REGIONS, regionById, type RegionId } from '../game/regions';
import { ACHIEVEMENTS, isLevelUnlocked, isRegionUnlocked, regionProgress } from '../game/state';
import { useGame } from '../game/store';

/** A topic name inside a sentence: lower-case its first letter, unless it starts with a name such as Hamming or Euler. */
const NAMES = /^(Euler|Hamilton|Hamming|Fermat|Chinese|Diffie|Reed|RSA|ℤ|𝔽)/;
const inSentence = (t: string) => (NAMES.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));

export function Drawer({ title, sub, onClose, children }: { title: string; sub?: string; onClose: () => void; children: ReactNode }) {
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="drawer parchment" role="dialog" aria-label={title} style={{ width: 'min(600px, calc(100vw - 32px))', bottom: 'auto', maxHeight: 'calc(100% - 180px)' }}>
        <header>
          <div>
            <h2>{title}</h2>
            {sub && <div className="sub">{sub}</div>}
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            ×
          </button>
        </header>
        <div className="body">{children}</div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Full-screen places (Quest Log, Academy, Chronicle)                   */
/* ------------------------------------------------------------------ */

export function Screen({ title, sub, onClose, className, children }: { title: string; sub?: string; onClose: () => void; className?: string; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className={`screen ${className ?? ''}`} role="region" aria-label={title}>
      <header className="screen-head">
        <button className="btn small forest" onClick={onClose}>
          <Icon name="back" size={14} /> Kingdom
        </button>
        <div className="screen-title">
          <h1>{title}</h1>
          {sub && <p>{sub}</p>}
        </div>
      </header>
      <div className="screen-body">{children}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function rewardText(q: QuestDef) {
  return (
    <>
      <Amount icon="gold" value={q.reward.gold} /> <Amount icon="knowledge" value={q.reward.knowledge} /> <Amount icon="xp" value={q.reward.xp} />
    </>
  );
}

function QuestEntry({ q, action }: { q: QuestDef; action: ReactNode }) {
  const { state } = useGame();
  const [hint, setHint] = useState(false);
  const done = state.quests.includes(q.id);
  const open = q.level ? isLevelUnlocked(state, q.level) : true;
  return (
    <li className={`quest ${done ? 'done' : ''} ${open ? '' : 'locked'}`}>
      <span className="quest-mark">
        <Icon name={done ? 'check' : !open ? 'lock' : q.kind} size={20} />
      </span>
      <div className="quest-text">
        <h3>{q.title}</h3>
        <p>{q.objective}</p>
        <p className="quest-meta">
          {q.level ? <>Restores the {buildingById(levelById(q.level).building).name}</> : rewardText(q)}
          {q.hint && !done && (
            <button className="text-btn" onClick={() => setHint((h) => !h)}>
              <Icon name="hint" size={14} /> {hint ? 'Hide the hint' : 'A hint'}
            </button>
          )}
        </p>
        {hint && <p className="quest-hint">{q.hint}</p>}
      </div>
      <div className="quest-act">{action}</div>
    </li>
  );
}

export function QuestPanel({ onClose, onPlay, onLab }: { onClose: () => void; onPlay: (id: LevelId) => void; onLab: (tab: LabTab) => void }) {
  const { state } = useGame();
  const main = QUESTS.filter((q) => q.kind === 'main');
  const nextMain = main.find((q) => !state.quests.includes(q.id) && q.level && isLevelUnlocked(state, q.level));
  const count = (k: QuestKind) => {
    const qs = QUESTS.filter((q) => q.kind === k);
    return `${qs.filter((q) => state.quests.includes(q.id)).length} of ${qs.length}`;
  };
  const labAction = (q: QuestDef) => {
    const lab = labOf(q);
    if (state.quests.includes(q.id) || !lab) return null;
    if (!isRegionUnlocked(state, lab.region)) return <span className="muted">Locked</span>;
    return (
      <button className="text-btn" onClick={() => onLab(lab.tab)}>
        Open the {LAB_NAME[lab.tab]}
      </button>
    );
  };
  return (
    <Screen title="Quest Log" sub="Every quest is solved with mathematics." onClose={onClose} className="screen-quests">
      <div className="book">
        <section className="page">
          <header className="page-head">
            <h2>The main road</h2>
            <span>{count('main')} complete</span>
          </header>
          <ol className="quest-list">
            {main.map((q) => {
              const done = state.quests.includes(q.id);
              const open = q.level && isLevelUnlocked(state, q.level);
              return (
                <QuestEntry
                  key={q.id}
                  q={q}
                  action={
                    !open ? (
                      <span className="muted">Locked</span>
                    ) : q === nextMain ? (
                      <button className="btn small" onClick={() => onPlay(q.level!)}>
                        Play
                      </button>
                    ) : (
                      <button className="text-btn" onClick={() => onPlay(q.level!)}>
                        {done ? 'Replay' : 'Play'}
                      </button>
                    )
                  }
                />
              );
            })}
          </ol>
        </section>
        <section className="page">
          <header className="page-head">
            <h2>Side quests</h2>
            <span>{count('side')} complete</span>
          </header>
          <p className="page-note">Built in the labs of the Royal Academy. They complete themselves when your work qualifies.</p>
          <ol className="quest-list">
            {QUESTS.filter((q) => q.kind === 'side').map((q) => (
              <QuestEntry key={q.id} q={q} action={labAction(q)} />
            ))}
          </ol>
          <header className="page-head">
            <h2>Discoveries</h2>
            <span>{count('discovery')} found</span>
          </header>
          <p className="page-note">Open questions. Experiment in the Lab until you find out.</p>
          <ol className="quest-list">
            {QUESTS.filter((q) => q.kind === 'discovery').map((q) => (
              <QuestEntry key={q.id} q={q} action={labAction(q)} />
            ))}
          </ol>
        </section>
      </div>
    </Screen>
  );
}

/* ------------------------------------------------------------------ */

function RegionBanner({ id }: { id: RegionId }) {
  const { state } = useGame();
  const r = regionById(id);
  const p = regionProgress(state, id);
  const open = isRegionUnlocked(state, id);
  const cloth = open ? r.accent : '#6b6175';
  const h = 120;
  const fill = Math.round(h * p);
  return (
    <figure className={`region-banner ${open ? '' : 'sealed'}`}>
      <svg viewBox="0 0 90 160" width="90" height="160" aria-hidden>
        <defs>
          <linearGradient id={`fog-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3b2f48" stopOpacity="0.2" />
            <stop offset="1" stopColor="#59466d" stopOpacity="0.75" />
          </linearGradient>
          <clipPath id={`cloth-${id}`}>
            <path d="M12 14 H78 V134 L45 118 L12 134Z" />
          </clipPath>
        </defs>
        <line x1="4" y1="12" x2="86" y2="12" stroke="#5a4330" strokeWidth="4" strokeLinecap="round" />
        <circle cx="4" cy="12" r="4" fill="#c69b52" />
        <circle cx="86" cy="12" r="4" fill="#c69b52" />
        <g clipPath={`url(#cloth-${id})`}>
          <rect x="0" y="0" width="90" height="160" fill={cloth} />
          <rect x="0" y="0" width="90" height="160" fill="#16291f" opacity="0.35" />
          <rect x="0" y={134 - fill} width="90" height={fill} fill={cloth} />
          {fill > 0 && <line x1="12" y1={134 - fill} x2="78" y2={134 - fill} stroke="#e2bf78" strokeWidth="1.5" strokeDasharray="3 3" />}
          {!open && <rect x="0" y="0" width="90" height="160" fill={`url(#fog-${id})`} />}
        </g>
        <path d="M12 14 H78 V134 L45 118 L12 134Z" fill="none" stroke="#2c241a" strokeWidth="1.5" />
        <path d="M18 20 H72 V128 L45 113 L18 128Z" fill="none" stroke="#e2bf78" strokeWidth="0.8" opacity="0.7" />
        <text x="45" y="62" textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="26" fill="#f3e8d0" opacity="0.92">
          {r.name[0]}
        </text>
      </svg>
      <figcaption>
        <b>{r.name}</b>
        <span>{!open ? 'Sealed by the Chaos' : r.playable ? `${Math.round(p * 100)}% restored` : 'Awaits a future chapter'}</span>
      </figcaption>
    </figure>
  );
}

function WaxSeal({ got }: { got: boolean }) {
  return (
    <svg width="46" height="46" viewBox="0 0 46 46" aria-hidden className="wax-seal">
      {got ? (
        <>
          <path d="M23 3c4 0 5 3 8 4s6 0 8 3-1 6 0 9 4 5 3 8-5 3-6 6 0 6-3 8-6 1-9 2-4 4-8 4-5-3-8-4-6 0-8-3 1-6 0-9-4-5-3-8 5-3 6-6 0-6 3-8 6-1 9-2 4-4 8-4z" fill="#8f3a30" />
          <circle cx="23" cy="23" r="12" fill="none" stroke="#c46a5c" strokeWidth="1.2" />
          <path d="M23 15l2.4 5 5.4.6-4 3.7 1.1 5.4-4.9-2.8-4.9 2.8 1.1-5.4-4-3.7 5.4-.6z" fill="#c46a5c" />
        </>
      ) : (
        <circle cx="23" cy="23" r="17" fill="none" stroke="#8f6a2c" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.6" />
      )}
    </svg>
  );
}

export function ProgressOverview({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useGame();
  const lv = levelFromXp(state.xp);
  const [confirmReset, setConfirmReset] = useState(false);
  const unnamed = state.rulerName === 'Ruler';
  const [name, setName] = useState(unnamed ? '' : state.rulerName);
  const solo = Object.values(state.levels).filter((l) => l?.noHints).length;
  const pred = state.predictions;
  return (
    <Screen title="The Chronicle" sub="The annals of your reign, as the scribes record them." onClose={onClose} className="screen-chronicle">
      <article className="folio parchment">
        <header className="folio-head">
          <div className="ruler-name">
            <input
              value={name}
              placeholder="Your name"
              autoFocus={unnamed}
              style={{ width: `${Math.max(9, name.length) + 1.5}ch` }}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => dispatch({ type: 'setName', name })}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              maxLength={24}
              aria-label="Ruler name"
            />
            <span>of Discreta</span>
          </div>
          <p className="story">
            {titleForLevel(lv.level)} · level {lv.level}
          </p>
          <div className="xpbar" style={{ width: '100%', maxWidth: 360, height: 6 }}>
            <i style={{ width: `${(100 * lv.into) / lv.span}%` }} />
          </div>
          <p className="muted">
            {lv.span - lv.into} more experience until level {lv.level + 1}.
          </p>
        </header>

        <p className="annal">
          {pred.total === 0 ? (
            <>You have not yet made a prediction. </>
          ) : (
            <>
              You have made {pred.total} prediction{pred.total === 1 ? '' : 's'}, and {pred.correct} came true.{' '}
            </>
          )}
          You have studied {state.conceptsRead.length} of {CODEX.length} entries in the Royal Codex and completed {state.quests.length} of {QUESTS.length} quests.{' '}
          {solo > 0 ? <>You solved {solo === 1 ? 'one challenge' : `${solo} challenges`} without the Royal Scholar's help.</> : <>The Royal Scholar has helped with every challenge so far.</>}
        </p>

        <section>
          <h2>The seven regions</h2>
          <div className="banners">
            {REGIONS.map((r) => (
              <RegionBanner key={r.id} id={r.id} />
            ))}
          </div>
        </section>

        <section>
          <h2>Seals of honour</h2>
          <p className="muted">
            {state.achievements.length} of {ACHIEVEMENTS.length} earned
          </p>
          <ul className="seal-grid">
            {ACHIEVEMENTS.map((a) => {
              const got = state.achievements.includes(a.id);
              return (
                <li key={a.id} className={got ? 'got' : ''}>
                  <WaxSeal got={got} />
                  <div>
                    <b>{a.title}</b>
                    <span>{a.description}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <footer className="folio-foot">
          <span className="muted">Your reign is saved automatically in this browser.</span>
          {!confirmReset ? (
            <button className="text-btn" onClick={() => setConfirmReset(true)}>
              Begin a new reign…
            </button>
          ) : (
            <span className="row" style={{ gap: 14 }}>
              <span style={{ color: 'var(--danger)', fontSize: '.9rem' }}>Erase all progress?</span>
              <button
                className="btn small ghost"
                onClick={() => {
                  dispatch({ type: 'reset' });
                  setConfirmReset(false);
                  onClose();
                }}
              >
                Yes, start over
              </button>
              <button className="text-btn" onClick={() => setConfirmReset(false)}>
                Keep my reign
              </button>
            </span>
          )}
        </footer>
      </article>
    </Screen>
  );
}

/* ------------------------------------------------------------------ */

export function LockedRegionPanel({ id, onClose, onEnter }: { id: RegionId; onClose: () => void; onEnter: () => void }) {
  const { state } = useGame();
  const r = regionById(id);
  const open = isRegionUnlocked(state, id);
  const req = r.requires ? regionById(r.requires) : null;
  return (
    <Drawer title={r.name} sub={`${r.epithet} · ${r.subject}`} onClose={onClose}>
      <p className="story" style={{ marginTop: 4 }}>
        {r.blurb}
      </p>
      {!open && req && (
        <>
          <h3 className="ledger-head" style={{ color: 'var(--purple)' }}>
            Sealed by the Chaos
          </h3>
          <p>
            To lift the fog, first restore <b>{req.name}</b> ({req.subject}) completely. The knowledge you gain there is the key: {req.concepts.slice(0, 3).map(inSentence).join(', ')} and more.
          </p>
          <div className="xpbar" style={{ width: '100%', maxWidth: 360, height: 6 }}>
            <i style={{ width: `${regionProgress(state, req.id) * 100}%` }} />
          </div>
          <p className="muted">
            {Math.round(regionProgress(state, req.id) * 100)}% of {req.name} restored
          </p>
        </>
      )}
      {open && !r.playable && (
        <>
          <h3 className="ledger-head">The fog is thinning</h3>
          <p>The road to {r.name} lies open, but its scholars are still deciphering the ruins. This region arrives in a future chapter of the chronicle.</p>
        </>
      )}
      <h3 className="ledger-head">What {r.name} will teach</h3>
      <p>{r.concepts.join(' · ')}</p>
      {open && r.playable && (
        <div style={{ marginTop: 16 }}>
          <button className="btn" onClick={onEnter}>
            Enter {r.name}
          </button>
        </div>
      )}
    </Drawer>
  );
}
