import { Amount, Icon } from '../art/icons';
import { useState, type ReactNode } from 'react';
import { BUILDINGS, LEVELS, levelFromXp, titleForLevel, type LevelId } from '../game/content';
import { CODEX } from '../game/codex';
import { QUESTS, type QuestKind } from '../game/quests';
import { REGIONS, regionById, type RegionId } from '../game/regions';
import { ACHIEVEMENTS, isLevelUnlocked, isRegionUnlocked, regionProgress } from '../game/state';
import { useGame } from '../game/store';

export function Drawer({ title, sub, onClose, children, kicker }: { title: string; sub?: string; kicker?: string; onClose: () => void; children: ReactNode }) {
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="drawer parchment" role="dialog" aria-label={title}>
        <header>
          <div>
            {kicker && <div className="kicker">{kicker}</div>}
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

const KIND_INFO: Record<QuestKind, { label: string; blurb: string }> = {
  main: { label: 'Main quests', blurb: 'Advance the story and restore the realm.' },
  side: { label: 'Side quests', blurb: 'Optional challenges in the Graph Lab of the Royal Academy.' },
  discovery: { label: 'Discovery quests', blurb: 'Questions to explore. Experiment in the Graph Lab until you find out.' },
};

export function QuestPanel({ onClose, onPlay, onLab }: { onClose: () => void; onPlay: (id: LevelId) => void; onLab: () => void }) {
  const { state } = useGame();
  const [kind, setKind] = useState<QuestKind>('main');
  const [hint, setHint] = useState<string | null>(null);
  const list = QUESTS.filter((q) => q.kind === kind);
  return (
    <Drawer title="Quest Log" kicker="The Royal Ledger" sub="Every quest is solved with mathematics." onClose={onClose}>
      <div className="tabs">
        {(Object.keys(KIND_INFO) as QuestKind[]).map((k) => {
          const qs = QUESTS.filter((q) => q.kind === k);
          return (
            <button key={k} className={k === kind ? 'active' : ''} onClick={() => setKind(k)}>
              {KIND_INFO[k].label} · {qs.filter((q) => state.quests.includes(q.id)).length}/{qs.length}
            </button>
          );
        })}
      </div>
      <p className="muted" style={{ marginTop: 0 }}>
        {KIND_INFO[kind].blurb}
      </p>
      {list.map((q) => {
        const done = state.quests.includes(q.id);
        const lvlOpen = q.level ? isLevelUnlocked(state, q.level) : true;
        return (
          <div key={q.id} style={{ display: 'flex', gap: 14, padding: '12px 0', borderBottom: '1px dotted rgba(143,106,44,.5)', opacity: lvlOpen ? 1 : 0.55 }}>
            <div style={{ width: 30, display: 'grid', placeItems: 'start center', paddingTop: 2, color: 'var(--forest-ink)' }}>
              <Icon name={done ? 'check' : !lvlOpen ? 'lock' : kind} size={24} style={done ? { color: 'var(--ok)' } : undefined} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: 'var(--font-title)', fontWeight: 700, color: 'var(--forest-deep)' }}>{q.title}</div>
              <div style={{ fontSize: '.92rem' }}>{q.objective}</div>
              <div className="row" style={{ marginTop: 6 }}>
                {q.level ? (
                  <span className="chip">Restores {LEVELS.find((l) => l.id === q.level)!.title}</span>
                ) : (
                  <span className="chip">
                    <Amount icon="gold" value={q.reward.gold} /> <Amount icon="knowledge" value={q.reward.knowledge} /> <Amount icon="xp" value={q.reward.xp} />
                  </span>
                )}
                {q.hint && !done && (
                  <button className="btn small ghost" onClick={() => setHint(hint === q.id ? null : q.id)}>
                    <Icon name="hint" size={14} /> Hint
                  </button>
                )}
              </div>
              {hint === q.id && <div className="hint">{q.hint}</div>}
            </div>
            <div>
              {q.level && lvlOpen && (
                <button className="btn small" onClick={() => onPlay(q.level!)}>
                  {done ? 'Replay' : 'Go'}
                </button>
              )}
              {!q.level && !done && (
                <button className="btn small ghost" onClick={onLab}>
                  Open Lab
                </button>
              )}
            </div>
          </div>
        );
      })}
    </Drawer>
  );
}

/* ------------------------------------------------------------------ */

export function ProgressOverview({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useGame();
  const lv = levelFromXp(state.xp);
  const [confirmReset, setConfirmReset] = useState(false);
  const [name, setName] = useState(state.rulerName);
  return (
    <Drawer title="The Chronicle" kicker="Annals of your reign" onClose={onClose}>
      <div className="row" style={{ gap: 24, alignItems: 'flex-start' }}>
        <div style={{ flex: '1 1 260px' }}>
          <div className="kicker">Ruler</div>
          <div className="row" style={{ margin: '4px 0' }}>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => dispatch({ type: 'setName', name })}
              maxLength={24}
              aria-label="Ruler name"
              style={{ font: 'inherit', fontFamily: 'var(--font-title)', fontWeight: 700, padding: '4px 8px', border: '1px solid rgba(143,106,44,.5)', background: 'rgba(255,250,235,.5)', borderRadius: 4, width: 170 }}
            />
            <span className="story" style={{ fontSize: '1.05rem' }}>
              of Discreta
            </span>
          </div>
          <div className="story">
            Level {lv.level} · {titleForLevel(lv.level)}
          </div>
          <div className="xpbar" style={{ width: '100%', height: 8, margin: '6px 0' }}>
            <i style={{ width: `${(100 * lv.into) / lv.span}%` }} />
          </div>
          <div className="muted">
            {lv.into} / {lv.span} XP to the next level
          </div>
        </div>
        <div style={{ flex: '1 1 260px' }}>
          <div className="kicker">Learning</div>
          <table className="ledger">
            <tbody>
              <tr>
                <td>Predictions made</td>
                <td className="num">
                  {state.predictions.correct} correct of {state.predictions.total}
                </td>
              </tr>
              <tr>
                <td>Codex entries studied</td>
                <td className="num">
                  {state.conceptsRead.length} / {CODEX.length}
                </td>
              </tr>
              <tr>
                <td>Challenges without hints</td>
                <td className="num">{Object.values(state.levels).filter((l) => l?.noHints).length}</td>
              </tr>
              <tr>
                <td>Quests completed</td>
                <td className="num">
                  {state.quests.length} / {QUESTS.length}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="divider" />
      <div className="kicker" style={{ marginBottom: 6 }}>
        The five regions
      </div>
      {REGIONS.map((r) => {
        const p = regionProgress(state, r.id);
        const open = isRegionUnlocked(state, r.id);
        return (
          <div key={r.id} className="row" style={{ padding: '6px 0' }}>
            <span style={{ width: 120, fontFamily: 'var(--font-title)', fontWeight: 700, color: open ? 'var(--forest-deep)' : 'var(--purple)' }}>{r.name}</span>
            <span className="muted" style={{ width: 120 }}>
              {r.subject}
            </span>
            <div className="xpbar" style={{ flex: 1, minWidth: 80, height: 8, marginTop: 0 }}>
              <i style={{ width: `${p * 100}%` }} />
            </div>
            <span className={`chip ${open ? (r.playable ? 'ok' : '') : 'purple'}`}>{!open ? 'Sealed by Chaos' : r.playable ? `${Math.round(p * 100)}%` : 'Coming soon'}</span>
          </div>
        );
      })}

      <div className="divider" />
      <div className="kicker" style={{ marginBottom: 6 }}>
        Achievements · {state.achievements.length}/{ACHIEVEMENTS.length}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 10 }}>
        {ACHIEVEMENTS.map((a) => {
          const got = state.achievements.includes(a.id);
          return (
            <div key={a.id} style={{ display: 'flex', gap: 10, alignItems: 'center', opacity: got ? 1 : 0.5 }}>
              <svg width="40" height="40" viewBox="0 0 40 40" style={{ flexShrink: 0 }} aria-hidden>
                <circle cx="20" cy="20" r="18" fill={got ? '#c69b52' : '#b9b0a0'} stroke={got ? '#6e5020' : '#77766c'} strokeWidth="2" />
                <circle cx="20" cy="20" r="13" fill="none" stroke={got ? '#f1dca6' : '#d3cbbb'} strokeWidth="1" />
                <path d="M20 10l3 6.5 7 .7-5.3 4.7 1.6 6.9L20 25.3l-6.3 3.5 1.6-6.9L10 17.2l7-.7z" fill={got ? '#203d32' : '#8f877a'} />
              </svg>
              <div>
                <div style={{ fontWeight: 600, fontSize: '.88rem' }}>{a.title}</div>
                <div className="muted" style={{ fontSize: '.78rem', lineHeight: 1.3 }}>
                  {a.description}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="divider" />
      <div className="kicker" style={{ marginBottom: 6 }}>
        Buildings
      </div>
      <div className="row">
        {BUILDINGS.map((b) => (
          <span key={b.id} className={`chip ${state.buildings[b.id] ? 'ok' : ''}`}>
            {b.name}: {b.tiers[state.buildings[b.id]]}
          </span>
        ))}
      </div>

      <div className="divider" />
      <div className="row">
        <span className="muted">Progress is saved automatically in this browser.</span>
        <span className="spacer" />
        {!confirmReset ? (
          <button className="btn small ghost" onClick={() => setConfirmReset(true)}>
            Begin a new reign…
          </button>
        ) : (
          <>
            <span style={{ color: 'var(--danger)', fontSize: '.88rem' }}>Erase all progress?</span>
            <button
              className="btn small"
              onClick={() => {
                dispatch({ type: 'reset' });
                setConfirmReset(false);
                onClose();
              }}
            >
              Yes, start over
            </button>
            <button className="btn small ghost" onClick={() => setConfirmReset(false)}>
              Cancel
            </button>
          </>
        )}
      </div>
    </Drawer>
  );
}

/* ------------------------------------------------------------------ */

export function LockedRegionPanel({ id, onClose, onEnter }: { id: RegionId; onClose: () => void; onEnter: () => void }) {
  const { state } = useGame();
  const r = regionById(id);
  const open = isRegionUnlocked(state, id);
  const req = r.requires ? regionById(r.requires) : null;
  return (
    <Drawer title={r.name} kicker={r.epithet} sub={r.subject} onClose={onClose}>
      <p className="story" style={{ marginTop: 4 }}>
        {r.blurb}
      </p>
      {!open && req && (
        <div className="feedback warn">
          <span className="ft">Sealed by the Chaos</span>
          To lift the fog, first restore <b>{req.name}</b> ({req.subject}) completely. The knowledge you gain there is the key: {req.concepts.slice(0, 3).join(', ').toLowerCase()} and more.
          <div className="xpbar" style={{ width: '100%', height: 8, marginTop: 8 }}>
            <i style={{ width: `${regionProgress(state, req.id) * 100}%` }} />
          </div>
        </div>
      )}
      {open && !r.playable && (
        <div className="feedback">
          <span className="ft">The fog is thinning…</span>
          The road to {r.name} lies open, but its scholars are still deciphering the ruins. This region arrives in a future chapter of the chronicle.
        </div>
      )}
      <div className="kicker" style={{ margin: '12px 0 6px' }}>
        Knowledge required to restore {r.name}
      </div>
      <div className="row">
        {r.concepts.map((c) => (
          <span key={c} className="chip purple">
            {c}
          </span>
        ))}
      </div>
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
