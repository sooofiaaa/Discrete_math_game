import { useCallback, useMemo, useState, type ComponentType, type ReactNode } from 'react';
import { levelById, type LevelId } from '../game/content';
import { computeRewards, type LevelResult, type RewardLine } from '../game/state';
import { useGame } from '../game/store';
import { ExplanationPanel } from './ExplanationPanel';
import { RewardScreen } from './RewardScreen';

export interface Feedback {
  tone: 'info' | 'warn' | 'success';
  title: string;
  body?: ReactNode;
}

export interface Bonus {
  id: string;
  label: string;
  knowledge: number;
}

export interface Outcome {
  signature?: string;
  summary?: ReactNode;
}

export interface ExperimentApi {
  /** Portal target inside the side panel for level-specific controls. */
  side: HTMLElement | null;
  active: boolean;
  done: boolean;
  revealed: boolean;
  hintsShown: number;
  setFeedback: (f: Feedback | null) => void;
  complete: (o: Outcome) => void;
  addBonus: (b: Bonus) => void;
  attempt: () => void;
  bonuses: Bonus[];
}

export interface Question {
  prompt: ReactNode;
  options: { id: string; text: ReactNode }[];
  correct: string;
  explain: ReactNode;
}

export interface LevelConfig {
  id: LevelId;
  story: ReactNode;
  objective: ReactNode;
  predict: Question;
  hints: ReactNode[];
  exam: Question;
  Experiment: ComponentType<{ api: ExperimentApi }>;
  discover: (o: Outcome, bonuses: Bonus[]) => ReactNode;
}

type Phase = 'story' | 'predict' | 'experiment' | 'discover';
const PHASES: { id: Phase; label: string }[] = [
  { id: 'predict', label: 'Predict' },
  { id: 'experiment', label: 'Experiment' },
  { id: 'discover', label: 'Discover' },
];

export function ChallengeShell({ config, onExit }: { config: LevelConfig; onExit: () => void }) {
  const { state, dispatch } = useGame();
  const def = levelById(config.id);
  const [phase, setPhase] = useState<Phase>('story');
  const [prediction, setPrediction] = useState<string | null>(null);
  const [predictionLocked, setPredictionLocked] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [hintsShown, setHintsShown] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [bonuses, setBonuses] = useState<Bonus[]>([]);
  const [exam, setExam] = useState<string | null>(null);
  const [examLocked, setExamLocked] = useState(false);
  const [codexOpen, setCodexOpen] = useState(false);
  const [rewards, setRewards] = useState<{ lines: RewardLine[]; result: LevelResult } | null>(null);
  const [sideEl, setSideEl] = useState<HTMLElement | null>(null);

  const complete = useCallback((o: Outcome) => setOutcome((cur) => cur ?? o), []);
  const addBonus = useCallback((b: Bonus) => setBonuses((cur) => (cur.some((x) => x.id === b.id) ? cur : [...cur, b])), []);
  const attempt = useCallback(() => setAttempts((a) => a + 1), []);

  const api: ExperimentApi = useMemo(
    () => ({
      side: sideEl,
      active: phase === 'experiment',
      done: !!outcome,
      revealed,
      hintsShown,
      setFeedback,
      complete,
      addBonus,
      attempt,
      bonuses,
    }),
    [sideEl, phase, outcome, revealed, hintsShown, complete, addBonus, attempt, bonuses],
  );

  const predictionCorrect = prediction === config.predict.correct;
  const Experiment = config.Experiment;

  const claim = () => {
    const result: LevelResult = {
      level: config.id,
      hintsUsed: hintsShown,
      revealed,
      predictionCorrect,
      examCorrect: exam === null ? null : exam === config.exam.correct,
      bonuses,
      signature: outcome?.signature,
    };
    setRewards({ lines: computeRewards(state, result), result });
  };

  const finish = () => {
    if (rewards) dispatch({ type: 'completeLevel', result: rewards.result, rewards: rewards.lines });
    onExit();
  };

  const phaseIdx = PHASES.findIndex((p) => p.id === phase);

  return (
    <div className="challenge">
      <div className="board">
        <Experiment api={api} />
        <div className="board-topbar">
          <button className="btn small forest" onClick={onExit}>
            ← Graphoria
          </button>
          <button className="btn small forest" onClick={() => setCodexOpen(true)}>
            📜 Royal Codex
          </button>
        </div>
      </div>

      <aside className="side parchment">
        <div className="kicker">Graphoria · Challenge {def.order}</div>
        <h2 style={{ fontSize: '1.45rem', color: 'var(--forest-deep)', marginTop: 2 }}>{def.title}</h2>

        <div className="stages" aria-label="Challenge stages">
          {PHASES.map((p, i) => (
            <span key={p.id} style={{ display: 'contents' }}>
              {i > 0 && <span className="line" />}
              <span className={`st ${i === phaseIdx ? 'on' : ''} ${i < phaseIdx ? 'done' : ''}`}>
                <i>{i < phaseIdx ? '✓' : i + 1}</i>
                {p.label}
              </span>
            </span>
          ))}
        </div>

        {phase === 'story' && (
          <>
            <div className="story">{config.story}</div>
            <div className="objective">
              <span style={{ fontSize: 20 }}>🎯</span>
              <div>
                <b>OBJECTIVE</b>
                {config.objective}
              </div>
            </div>
            <button className="btn" onClick={() => setPhase('predict')}>
              Begin
            </button>
          </>
        )}

        {phase === 'predict' && (
          <>
            <div className="kicker" style={{ marginBottom: 6 }}>
              Stage A · Make a prediction
            </div>
            <div style={{ fontWeight: 500, marginBottom: 6 }}>{config.predict.prompt}</div>
            {config.predict.options.map((o) => (
              <button
                key={o.id}
                className={`choice ${prediction === o.id ? 'sel' : ''}`}
                disabled={predictionLocked}
                onClick={() => setPrediction(o.id)}
              >
                {o.text}
              </button>
            ))}
            <p className="muted">Commit to your best guess — you will test it with your own hands next. There is no penalty for being wrong.</p>
            <button
              className="btn"
              disabled={!prediction}
              onClick={() => {
                setPredictionLocked(true);
                dispatch({ type: 'prediction', correct: prediction === config.predict.correct });
                setPhase('experiment');
              }}
            >
              Commit prediction
            </button>
          </>
        )}

        {phase === 'experiment' && (
          <>
            <div className="kicker">Stage B · Experiment</div>
            <div className="objective">
              <span style={{ fontSize: 20 }}>🎯</span>
              <div>
                <b>OBJECTIVE</b>
                {config.objective}
              </div>
            </div>
          </>
        )}

        {/* Level-specific controls are portalled here */}
        <div ref={setSideEl} style={{ display: phase === 'experiment' ? 'block' : 'none' }} />

        {phase === 'experiment' && (
          <>
            {feedback && (
              <div className={`feedback ${feedback.tone === 'info' ? '' : feedback.tone}`}>
                <span className="ft">{feedback.title}</span>
                {feedback.body}
              </div>
            )}

            {outcome ? (
              <div style={{ marginTop: 14 }}>
                <button className="btn" onClick={() => setPhase('discover')}>
                  Continue to Discovery →
                </button>
              </div>
            ) : (
              <div style={{ marginTop: 16 }}>
                <div className="divider" />
                <div className="row">
                  <span className="kicker">The Royal Scholar</span>
                  <span className="spacer" />
                  {hintsShown < config.hints.length && (
                    <button className="btn small ghost" onClick={() => setHintsShown((h) => h + 1)}>
                      🦉 Ask for a hint
                    </button>
                  )}
                </div>
                {hintsShown === 0 && <p className="muted" style={{ margin: '6px 0' }}>Stuck? The Scholar offers gentle nudges — solving without them earns extra knowledge.</p>}
                {config.hints.slice(0, hintsShown).map((h, i) => (
                  <div key={i} className="hint">
                    <b>Hint {i + 1}.</b> {h}
                  </div>
                ))}
                {(attempts >= 3 || hintsShown >= config.hints.length) && !revealed && (
                  <button
                    className="btn small ghost"
                    style={{ marginTop: 8 }}
                    onClick={() => {
                      setRevealed(true);
                      setFeedback({ tone: 'info', title: 'The Scholar reveals a solution', body: 'Study it on the map, then try reproducing it yourself.' });
                    }}
                  >
                    Reveal a solution
                  </button>
                )}
              </div>
            )}
          </>
        )}

        {phase === 'discover' && outcome && (
          <>
            <div className="kicker">Stage C · Discover</div>
            <div className={`feedback ${predictionCorrect ? 'success' : ''}`}>
              <span className="ft">{predictionCorrect ? 'Your prediction was right' : 'Your prediction, revisited'}</span>
              You predicted: <i>{config.predict.options.find((o) => o.id === prediction)?.text}</i>
              <div style={{ marginTop: 6 }}>{config.predict.explain}</div>
            </div>
            {config.discover(outcome, bonuses)}
            <button className="btn small ghost" style={{ margin: '6px 0 4px' }} onClick={() => setCodexOpen(true)}>
              📜 Read the full Codex entry
            </button>

            <div className="divider" />
            <div className="kicker">The Royal Examination</div>
            <div style={{ fontWeight: 500, margin: '4px 0 6px' }}>{config.exam.prompt}</div>
            {config.exam.options.map((o) => (
              <button
                key={o.id}
                disabled={examLocked}
                className={`choice ${exam === o.id ? 'sel' : ''} ${examLocked && o.id === config.exam.correct ? 'right' : ''} ${
                  examLocked && exam === o.id && o.id !== config.exam.correct ? 'wrong' : ''
                }`}
                onClick={() => setExam(o.id)}
              >
                {o.text}
              </button>
            ))}
            {!examLocked ? (
              <div className="row" style={{ marginTop: 8 }}>
                <button className="btn" disabled={!exam} onClick={() => setExamLocked(true)}>
                  Submit answer
                </button>
                <button className="btn ghost small" onClick={claim}>
                  Skip & claim rewards
                </button>
              </div>
            ) : (
              <>
                <div className={`feedback ${exam === config.exam.correct ? 'success' : 'warn'}`}>
                  <span className="ft">{exam === config.exam.correct ? 'Precisely reasoned' : 'Not quite — here is why'}</span>
                  {config.exam.explain}
                </div>
                <button className="btn" onClick={claim}>
                  Claim rewards
                </button>
              </>
            )}
          </>
        )}
      </aside>

      {codexOpen && <ExplanationPanel conceptId={def.concept} onClose={() => setCodexOpen(false)} />}
      {rewards && <RewardScreen title={def.title} lines={rewards.lines} firstTime={!state.levels[config.id]} building={def.building} onDone={finish} />}
    </div>
  );
}
