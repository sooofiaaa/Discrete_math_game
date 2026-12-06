import { useState } from 'react';
import { ChallengeShell } from './components/ChallengeShell';
import { KingdomMap } from './components/KingdomMap';
import { NavBar, type View } from './components/NavBar';
import { LockedRegionPanel, ProgressOverview, QuestPanel } from './components/Panels';
import { PlayerHUD } from './components/PlayerHUD';
import { RegionView, hasScene } from './components/RegionView';
import { StudyLaboratory } from './components/StudyLaboratory';
import { Toasts } from './components/Toasts';
import { levelById, type LevelId } from './game/content';
import { QUESTS, type LabTab } from './game/quests';
import type { RegionId } from './game/regions';
import { isLevelUnlocked } from './game/state';
import { useGame } from './game/store';
import { LEVEL_CONFIGS } from './levels';
import { HudHoldContext, type Celebration } from './components/celebration';

function Intro() {
  const { state, dispatch } = useGame();
  const [name, setName] = useState(state.rulerName === 'Ruler' ? '' : state.rulerName);
  return (
    <div className="reward" style={{ background: 'radial-gradient(circle at center, rgba(32,61,50,.55), rgba(10,18,13,.92) 70%)' }}>
      <div className="card parchment" style={{ width: 'min(600px, 100%)', textAlign: 'left' }}>
        <h1 style={{ textAlign: 'center', color: 'var(--forest-deep)', fontSize: 'clamp(1.6rem, 5vw, 2.3rem)', margin: '6px 0 2px' }}>The Kingdom of Discreta</h1>
        <p className="story">
          Once, the laws of mathematics held Discreta together. Roads joined every village; temples stood in perfect symmetry; crystals glowed with the power of the fields.
        </p>
        <p className="story">
          Then came <b style={{ color: 'var(--purple)' }}>the Chaos</b>. Roads crumbled, symmetries shattered, and the old order fell into fog. Only a ruler who truly <i>understands</i> the laws can restore them.
        </p>
        <p className="story">The crown has passed to you. Your journey begins in Graphoria, the land of roads.</p>
        <label htmlFor="ruler-name" style={{ display: 'block', margin: '18px 0 6px', fontWeight: 600 }}>What is your name, ruler?</label>
        <div className="row">
          <input
            id="ruler-name"
            value={name}
            maxLength={24}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            style={{ flex: 1, minWidth: 160, font: 'inherit', fontFamily: 'var(--font-title)', fontWeight: 700, fontSize: '1.05rem', padding: '9px 12px', border: '1px solid var(--gold-deep)', background: 'rgba(255,250,235,.7)', borderRadius: 4 }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && name.trim()) {
                dispatch({ type: 'setName', name });
                dispatch({ type: 'introSeen' });
              }
            }}
          />
          <button
            className="btn"
            disabled={!name.trim()}
            onClick={() => {
              dispatch({ type: 'setName', name });
              dispatch({ type: 'introSeen' });
            }}
          >
            Take the crown
          </button>
        </div>
      </div>
    </div>
  );
}

export function App() {
  const { state } = useGame();
  const [view, setView] = useState<View>('map');
  const [region, setRegion] = useState<RegionId | null>(null);
  const [locked, setLocked] = useState<RegionId | null>(null);
  const [level, setLevel] = useState<LevelId | null>(null);
  const [celebration, setCelebration] = useState<Celebration | null>(null);
  const [hold, setHold] = useState(false);
  const [labTab, setLabTab] = useState<LabTab>('graph');

  const openQuests = QUESTS.filter((q) => q.kind === 'main' && q.level && !state.quests.includes(q.id) && isLevelUnlocked(state, q.level)).length;

  const play = (id: LevelId) => {
    setView('map');
    setRegion(levelById(id).region);
    setLevel(id);
  };

  return (
    <HudHoldContext.Provider value={{ hold, from: hold ? celebration?.before ?? null : null }}>
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      {!region && <KingdomMap onOpenRegion={(id) => setRegion(id)} onLockedRegion={(id) => setLocked(id)} />}
      {region && hasScene(region) && !level && (
        <RegionView
          key={region}
          regionId={region}
          onPlay={(id) => setLevel(id)}
          onBack={() => setRegion(null)}
          celebration={celebration}
          onLanded={() => setHold(false)}
          onCelebrationDone={() => {
            setCelebration(null);
            setHold(false);
          }}
        />
      )}

      {!level && state.introSeen && (
        <>
          {view === 'map' && <PlayerHUD onName={() => setView('chronicle')} />}
          {!celebration && <NavBar
            view={view}
            questBadge={openQuests}
            onChange={(v) => {
              if (v === 'map') setRegion(null);
              setView(v);
            }}
          />}
        </>
      )}

      {view === 'quests' && !level && (
        <QuestPanel
          onClose={() => setView('map')}
          onPlay={play}
          onLab={(tab) => {
            setLabTab(tab);
            setView('academy');
          }}
        />
      )}
      {view === 'academy' && !level && <StudyLaboratory key={labTab} initialTab={labTab} onClose={() => setView('map')} />}
      {view === 'chronicle' && !level && <ProgressOverview onClose={() => setView('map')} />}
      {locked && !level && (
        <LockedRegionPanel
          id={locked}
          onClose={() => setLocked(null)}
          onEnter={() => {
            setRegion(locked);
            setLocked(null);
          }}
        />
      )}

      {level && (
        <ChallengeShell
          key={level}
          config={LEVEL_CONFIGS[level]!}
          onExit={(c) => {
            if (c) {
              setCelebration(c);
              setHold(true);
              setRegion(levelById(level).region);
              setView('map');
            }
            setLevel(null);
          }}
        />
      )}
      <Toasts />
      {!state.introSeen && <Intro />}
    </div>
    </HudHoldContext.Provider>
  );
}
