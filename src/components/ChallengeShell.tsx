import { useCallback, useEffect, useMemo, useState, type ComponentType, type ReactNode } from 'react';
import { Icon } from '../art/icons';
import { capitalOf, coreLevels, levelById, type LevelId } from '../game/content';
import { regionById } from '../game/regions';
import { computeRewards, type LevelResult } from '../game/state';
import { useGame } from '../game/store';
import { BoardNoteContext, BoardOverlayContext, type Feedback, type Focus } from './boardNote';
import { ExplanationPanel } from './ExplanationPanel';
import { NoteSlip } from './MapNote';
import type { Celebration } from './celebration';
import { STACKED, useNarrow } from './useNarrow';

export type { Feedback, Focus };

/** One beat of the opening story, told on the map beside the place it is about. */
export interface StoryBeat {
  text: ReactNode;
  at?: string;
  focus?: Focus;
}

/** One step of the Discover explanation, with the part of the map it points at. */
export interface DiscoverStep {
  text: ReactNode;
  focus?: Focus;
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

export type Phase = 'story' | 'predict' | 'experiment' | 'discover';

/** What the player has marked on the board as their prediction. */
export interface PredictionMarks {
  count: number | null;
  vertices: string[];
  edge: string | null;
  none: boolean;
}

export interface ExperimentApi {
  /** Portal target inside the side panel for level-specific controls. */
  side: HTMLElement | null;
  phase: Phase;
  active: boolean;
  done: boolean;
  revealed: boolean;
  hintsShown: number;
  setFeedback: (f: Feedback | null) => void;
  complete: (o: Outcome) => void;
  addBonus: (b: Bonus) => void;
  attempt: () => void;
  bonuses: Bonus[];
  /** Prediction marks (editable only during the predict phase). */
  marks: PredictionMarks;
  toggleMarkVertex: (id: string) => void;
  markEdge: (id: string) => void;
}

/**
 * Predictions are made on the board, not picked from a list:
 *  - count:    requisition a number of road planks
 *  - vertices: tap the places you believe qualify
 *  - edge:     tap the one road you believe qualifies
 */
export type PredictConfig = {
  prompt: ReactNode;
  explain: ReactNode;
} & (
  | {
      kind: 'count';
      max: number;
      unit: [string, string];
      correct: (n: number) => boolean;
      /** What the counters look like and say: road planks to requisition (default), or temple candles to light. */
      token?: 'plank' | 'candle';
    }
  | { kind: 'vertices'; how: string; noneLabel?: string; correct: (m: PredictionMarks) => boolean; describe: (m: PredictionMarks) => ReactNode }
  | { kind: 'edge'; how: string; correct: (id: string) => boolean; describe: (id: string) => ReactNode }
);

export interface Question {
  prompt: ReactNode;
  options: { id: string; text: ReactNode }[];
  correct: string;
  explain: ReactNode;
}

export interface LevelConfig {
  id: LevelId;
  story: StoryBeat[];
  objective: ReactNode;
  predict: PredictConfig;
  hints: ReactNode[];
  exam: Question;
  Experiment: ComponentType<{ api: ExperimentApi }>;
  discover: (o: Outcome, bonuses: Bonus[]) => { title: string; steps: DiscoverStep[] };
}

const PHASES: { id: Phase; label: string }[] = [
  { id: 'predict', label: 'Predict' },
  { id: 'experiment', label: 'Experiment' },
  { id: 'discover', label: 'Discover' },
];

const ORDINAL = ['', 'first', 'second', 'third', 'fourth', 'fifth'];

const EMPTY_MARKS: PredictionMarks = { count: null, vertices: [], edge: null, none: false };

export function ChallengeShell({ config, onExit }: { config: LevelConfig; onExit: (c?: Celebration) => void }) {
  const { state, dispatch } = useGame();
  const def = levelById(config.id);
  const [phase, setPhase] = useState<Phase>('story');
  const [marks, setMarks] = useState<PredictionMarks>(EMPTY_MARKS);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [beat, setBeat] = useState(0);
  const [step, setStep] = useState(0);
  const [hintsShown, setHintsShown] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [bonuses, setBonuses] = useState<Bonus[]>([]);
  const [exam, setExam] = useState<string | null>(null);
  const [examLocked, setExamLocked] = useState(false);
  const [codexOpen, setCodexOpen] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [sideEl, setSideEl] = useState<HTMLElement | null>(null);

  const complete = useCallback((o: Outcome) => setOutcome((cur) => cur ?? o), []);
  const addBonus = useCallback((b: Bonus) => setBonuses((cur) => (cur.some((x) => x.id === b.id) ? cur : [...cur, b])), []);
  const attempt = useCallback(() => setAttempts((a) => a + 1), []);
  const toggleMarkVertex = useCallback(
    (id: string) => setMarks((m) => ({ ...m, none: false, vertices: m.vertices.includes(id) ? m.vertices.filter((v) => v !== id) : [...m.vertices, id] })),
    [],
  );
  const markEdge = useCallback((id: string) => setMarks((m) => ({ ...m, edge: m.edge === id ? null : id })), []);

  const api: ExperimentApi = useMemo(
    () => ({
      side: sideEl,
      phase,
      active: phase === 'experiment',
      done: !!outcome,
      revealed,
      hintsShown,
      setFeedback,
      complete,
      addBonus,
      attempt,
      bonuses,
      marks,
      toggleMarkVertex: phase === 'predict' ? toggleMarkVertex : () => {},
      markEdge: phase === 'predict' ? markEdge : () => {},
    }),
    [sideEl, phase, outcome, revealed, hintsShown, complete, addBonus, attempt, bonuses, marks, toggleMarkVertex, markEdge],
  );

  const p = config.predict;
  const predictionReady =
    p.kind === 'count' ? marks.count !== null : p.kind === 'vertices' ? marks.vertices.length > 0 || marks.none : marks.edge !== null;
  const predictionCorrect =
    p.kind === 'count' ? marks.count !== null && p.correct(marks.count) : p.kind === 'vertices' ? p.correct(marks) : marks.edge !== null && p.correct(marks.edge);
  const predictionText =
    p.kind === 'count' ? `${marks.count} ${marks.count === 1 ? p.unit[0] : p.unit[1]}` : p.kind === 'vertices' ? p.describe(marks) : marks.edge && p.describe(marks.edge);

  const Experiment = config.Experiment;

  const beats = config.story;
  const lastBeat = beat >= beats.length - 1;
  const nextBeat = useCallback(() => (beat >= beats.length - 1 ? setPhase('predict') : setBeat((b) => b + 1)), [beat, beats.length]);
  useEffect(() => {
    // The keys belong to the Codex while it is open over the story.
    if (phase !== 'story' || codexOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement))) nextBeat();
      if (e.key === 'ArrowLeft') setBeat((b) => Math.max(0, b - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, nextBeat, codexOpen]);

  const storyNote: Feedback = {
    kind: 'story',
    tone: 'info',
    key: `beat-${beat}`,
    at: beats[beat]?.at,
    body: (
      <>
        <p className="story-text">{beats[beat]?.text}</p>
        <div className="story-controls">
          <span className="story-dots" aria-label={`Part ${beat + 1} of ${beats.length}`}>
            {beats.map((_, i) => (
              <i key={i} className={i === beat ? 'on' : ''} />
            ))}
          </span>
          {beat > 0 && (
            <button className="text-btn" onClick={() => setBeat((b) => b - 1)}>
              Back
            </button>
          )}
          <button className="btn small" onClick={nextBeat} autoFocus>
            {lastBeat ? 'To the prediction' : 'Next'}
          </button>
        </div>
      </>
    ),
  };

  const guess: Focus | null =
    phase === 'experiment' || phase === 'discover'
      ? p.kind === 'vertices'
        ? { vertices: marks.vertices }
        : p.kind === 'edge' && marks.edge
          ? { edges: [marks.edge.split('-') as [string, string]] }
          : null
      : null;
  const discovery = phase === 'discover' && outcome ? config.discover(outcome, bonuses) : null;
  const focus: Focus | null = phase === 'story' ? beats[beat]?.focus ?? null : discovery ? discovery.steps[step]?.focus ?? null : null;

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
    const lines = computeRewards(state, result);
    const firstTime = !state.levels[config.id];
    const celebration: Celebration = {
      level: config.id,
      title: def.title,
      building: def.building,
      firstTime,
      castle:
        firstTime &&
        state.buildings[capitalOf(def.region).id] === 0 &&
        coreLevels(def.region).every((l) => l.id === config.id || !!state.levels[l.id]),
      lines,
      before: { gold: state.gold, knowledge: state.knowledge, prosperity: state.prosperity, xp: state.xp },
    };
    dispatch({ type: 'completeLevel', result, rewards: lines });
    onExit(celebration);
  };

  const phaseIdx = PHASES.findIndex((ph) => ph.id === phase);
  // On phones the note would cover most of the map, so the story is told in the panel below it instead.
  const narrow = useNarrow();
  // Whenever the panel sits under the board, feedback goes there too: into a slip at its top, just below the board.
  const stacked = useNarrow(STACKED);
  const note = phase === 'story' ? (narrow ? null : storyNote) : phase === 'experiment' && !stacked ? feedback : null;
  const slip = phase === 'experiment' && stacked ? feedback : null;

  return (
    <div className="challenge">
      <div className="board">
        <BoardOverlayContext.Provider value={{ focus, guess }}>
          <BoardNoteContext.Provider value={{ note, dismiss: () => setFeedback(null) }}>
            <Experiment api={api} />
          </BoardNoteContext.Provider>
        </BoardOverlayContext.Provider>
        {(phase === 'experiment' || phase === 'discover') && (
          <div className="prediction-tag" title="Your prediction stays marked on the map">
            <span className="pennant" aria-hidden />
            You predicted <b>{predictionText}</b>
          </div>
        )}
        <div className="board-topbar">
          <div className="leave">
            <button className="btn small forest" onClick={() => (phase === 'story' ? onExit() : setConfirmLeave((c) => !c))} aria-expanded={confirmLeave}>
              <Icon name="back" size={14} /> {regionById(def.region).name}
            </button>
            {confirmLeave && (
              <div className="leave-confirm forest-panel" role="alertdialog" aria-label="Leave the challenge?">
                <p>Leave the challenge? {outcome ? 'You have not claimed your rewards yet.' : 'Your progress here will be lost.'}</p>
                <div className="row" style={{ gap: 14 }}>
                  <button className="btn small ghost" onClick={() => onExit()}>
                    Leave
                  </button>
                  <button className="text-btn" onClick={() => setConfirmLeave(false)}>
                    Stay
                  </button>
                </div>
              </div>
            )}
          </div>
          <button className="btn small forest" onClick={() => setCodexOpen(true)}>
            <Icon name="codex" size={15} /> Royal Codex
          </button>
        </div>
        {phase === 'predict' && p.kind === 'count' && (
          <PlankPicker max={p.max} value={marks.count} unit={p.unit} token={p.token ?? 'plank'} onPick={(n) => setMarks((m) => ({ ...m, count: n }))} />
        )}
      </div>

      <aside className="side parchment">
        <BoardNoteContext.Provider value={{ note: slip, dismiss: () => setFeedback(null) }}>
          <NoteSlip />
        </BoardNoteContext.Provider>
        <header className="panel-head">
          <div className="panel-eyebrow">
            The {ORDINAL[def.order]} challenge of {regionById(def.region).name}
          </div>
          <h2>{def.title}</h2>
          <nav className="stage-tabs" aria-label="Challenge stages">
            {PHASES.map((ph, i) => (
              <span key={ph.id} className={i === phaseIdx ? 'on' : i < phaseIdx ? 'done' : ''} aria-current={i === phaseIdx ? 'step' : undefined}>
                <i>{i < phaseIdx ? '✓' : i + 1}</i>
                {ph.label}
              </span>
            ))}
          </nav>
        </header>

        {phase === 'story' && (
          <>
            <p className="objective-line">
              <Icon name="objective" size={18} />
              <span>{config.objective}</span>
            </p>
            {narrow ? <div className="story-panel">{storyNote.body}</div> : <p className="muted">The story unfolds on the map.</p>}
            <button className="text-btn" onClick={() => setPhase('predict')}>
              Skip to the prediction
            </button>
          </>
        )}

        {phase === 'predict' && (
          <>
            <p className="lead">{p.prompt}</p>
            <p className="instruction">
              {p.kind === 'count'
                ? p.token === 'candle'
                  ? `Light one candle for each ${p.unit[0]}, at the foot of the board.`
                  : 'Choose how many road planks to requisition from the quarry, at the foot of the map.'
                : p.how}
            </p>
            {p.kind === 'vertices' && (
              <p className="pick-summary">
                {marks.none ? <i>{p.noneLabel}</i> : marks.vertices.length ? <>Marked: {p.describe(marks)}</> : <i>Nothing marked yet.</i>}
                {p.noneLabel && (
                  <button className={`text-btn ${marks.none ? 'on' : ''}`} onClick={() => setMarks((m) => ({ ...m, vertices: [], none: !m.none }))}>
                    {marks.none ? 'Undo' : p.noneLabel}
                  </button>
                )}
              </p>
            )}
            {p.kind === 'edge' && <p className="pick-summary">{marks.edge ? <>Marked: {p.describe(marks.edge)}</> : <i>No road marked yet.</i>}</p>}
            <p className="muted">Commit to your best guess. You will test it with your own hands next, and being wrong costs nothing.</p>
            <button
              className="btn stage-action"
              disabled={!predictionReady}
              onClick={() => {
                setPhase('experiment');
              }}
            >
              Commit prediction
            </button>
          </>
        )}

        {phase === 'experiment' && (
          <p className="objective-line">
            <Icon name="objective" size={18} />
            <span>{config.objective}</span>
          </p>
        )}

        {/* Level-specific controls are portalled here */}
        <div ref={setSideEl} className="level-controls" style={{ display: phase === 'experiment' ? 'block' : 'none' }} />

        {phase === 'experiment' && (
          <>
            {outcome ? (
              <button className="btn stage-action" style={{ marginTop: 14 }} onClick={() => {
                  // Score the prediction only now, when Discover reveals the verdict.
                  dispatch({ type: 'prediction', correct: predictionCorrect });
                  setPhase('discover');
                }}>
                Continue to Discovery
              </button>
            ) : (
              <section className="scholar">
                <h3>The Royal Scholar</h3>
                {config.hints.slice(0, hintsShown).map((h, i) => (
                  <p key={i} className="marginalia">
                    <span className="num">{i + 1}</span>
                    {h}
                  </p>
                ))}
                {hintsShown === 0 && <p className="muted">Solving without the Scholar earns extra knowledge.</p>}
                <div className="row" style={{ gap: 14 }}>
                  {hintsShown < config.hints.length && (
                    <button className="text-btn" onClick={() => setHintsShown((h) => h + 1)}>
                      <Icon name="hint" size={15} /> {hintsShown === 0 ? 'Ask for a hint' : 'Another hint'}
                    </button>
                  )}
                  {(attempts >= 3 || hintsShown >= config.hints.length) && !revealed && (
                    <button
                      className="text-btn"
                      onClick={() => {
                        setRevealed(true);
                        setFeedback({ tone: 'info', title: 'The Scholar sketches a solution', body: 'It is drawn faintly on the map. Trace it yourself to finish.' });
                      }}
                    >
                      Reveal a solution
                    </button>
                  )}
                </div>
              </section>
            )}
          </>
        )}

        {phase === 'discover' && outcome && (
          <>
            <section className={`verdict ${predictionCorrect ? 'right' : ''}`}>
              <h3>
                <Icon name={predictionCorrect ? 'check' : 'spark'} size={16} />
                {predictionCorrect ? 'Your prediction held' : 'Your prediction, revisited'}
              </h3>
              <p>
                You predicted <b>{predictionText}</b>. {p.explain}
              </p>
            </section>
            {discovery && (
              <section className="principle">
                <h3>{discovery.title}</h3>
                <ol className="figure-steps">
                  {discovery.steps.map((st, i) => (
                    <li key={i}>
                      <button className={i === step ? 'on' : ''} aria-current={i === step ? 'step' : undefined} onClick={() => setStep(i)}>
                        <span className="num">{i + 1}</span>
                        <span>{st.text}</span>
                      </button>
                    </li>
                  ))}
                </ol>
                {step < discovery.steps.length - 1 ? (
                  <button className="text-btn" onClick={() => setStep((n) => n + 1)}>
                    Show the next step on the map
                  </button>
                ) : (
                  <p className="muted">Tap any step to see it on the map again.</p>
                )}
              </section>
            )}
            <button className="text-btn" onClick={() => setCodexOpen(true)}>
              <Icon name="codex" size={15} /> Read the full Codex entry
            </button>

            <section className="exam">
              <h3>The Royal Examination</h3>
              <p className="lead">{config.exam.prompt}</p>
              <ol className="answers">
                {config.exam.options.map((o, i) => (
                  <li key={o.id}>
                    <button
                      disabled={examLocked}
                      className={`answer ${exam === o.id ? 'sel' : ''} ${examLocked && o.id === config.exam.correct ? 'right' : ''} ${
                        examLocked && exam === o.id && o.id !== config.exam.correct ? 'wrong' : ''
                      }`}
                      onClick={() => setExam(o.id)}
                    >
                      <span className="letter">{String.fromCharCode(97 + i)}</span>
                      <span>{o.text}</span>
                    </button>
                  </li>
                ))}
              </ol>
              {!examLocked ? (
                <div className="row" style={{ marginTop: 10, gap: 16 }}>
                  <button className="btn" disabled={!exam} onClick={() => setExamLocked(true)}>
                    Give your answer
                  </button>
                  <button className="text-btn" onClick={claim}>
                    Skip and claim rewards
                  </button>
                </div>
              ) : (
                <>
                  <p className={`exam-verdict ${exam === config.exam.correct ? 'right' : 'wrong'}`}>
                    <b>{exam === config.exam.correct ? 'Precisely reasoned. ' : 'Not quite. '}</b>
                    {config.exam.explain}
                  </p>
                  <button className="btn" onClick={claim}>
                    Claim rewards
                  </button>
                </>
              )}
            </section>
          </>
        )}
      </aside>

      {codexOpen && <ExplanationPanel conceptId={def.concept} onClose={() => setCodexOpen(false)} />}
    </div>
  );
}

/** A quarry cart of road planks at the foot of the board: click a plank to requisition that many. */
const TOKENS = {
  plank: { verb: 'Requisition', empty: () => 'Choose your planks' },
  candle: { verb: 'Light', empty: (unit: string) => `Light one candle for each ${unit}` },
};

function PlankPicker({
  max,
  value,
  unit,
  token,
  onPick,
}: {
  max: number;
  value: number | null;
  unit: [string, string];
  token: 'plank' | 'candle';
  onPick: (n: number) => void;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? value ?? 0;
  return (
    <div className="plank-picker forest-panel" onMouseLeave={() => setHover(null)}>
      <div className="plank-row" role="radiogroup" aria-label={`Number of ${unit[1]}`}>
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} ${n === 1 ? unit[0] : unit[1]}`}
            className={`plank ${token} ${n <= shown ? 'lit' : ''}`}
            onMouseEnter={() => setHover(n)}
            onFocus={() => setHover(n)}
            onClick={() => onPick(n)}
          >
            {token === 'plank' ? (
              <svg viewBox="0 0 22 44" width="22" height="44" aria-hidden>
                <rect x="3" y="2" width="16" height="40" rx="2.5" />
                <path d="M6 10h10M6 22h10M6 34h10" />
              </svg>
            ) : (
              <svg viewBox="0 0 22 44" width="22" height="44" aria-hidden>
                <path className="flame" d="M11 2 C15 8 15 12 11 15 C7 12 7 8 11 2Z" />
                <rect x="6" y="16" width="10" height="26" rx="1.5" />
              </svg>
            )}
          </button>
        ))}
      </div>
      <div className="plank-label">
        {shown ? (
          <>
            {TOKENS[token].verb} <b>{shown}</b> {shown === 1 ? unit[0] : unit[1]}
          </>
        ) : (
          TOKENS[token].empty(unit[0])
        )}
      </div>
    </div>
  );
}
