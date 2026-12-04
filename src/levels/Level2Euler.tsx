import { Icon } from '../art/icons';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { degree, edgeKey, eulerInfo, findEulerTrail, makeGraph, traceTrail, type Graph } from '../math/graph';
import { GraphBoard, LOCATIONS, type BoardEdge, type BoardVertex } from '../components/GraphBoard';
import type { ExperimentApi, LevelConfig } from '../components/ChallengeShell';
import { edgesAlong } from '../components/boardNote';
import { useGame } from '../game/store';

const V = ['A', 'T', 'B', 'C', 'D', 'E'];
const BASE: [string, string][] = [
  ['A', 'T'],
  ['A', 'B'],
  ['A', 'C'],
  ['T', 'C'],
  ['D', 'C'],
  ['D', 'E'],
  ['E', 'C'],
  ['B', 'E'],
];
const name = (id: string) => LOCATIONS[id].name;

type Mode = 'trail' | 'pick-road' | 'circuit';

function Experiment({ api }: { api: ExperimentApi }) {
  const { state } = useGame();
  const [mode, setMode] = useState<Mode>('trail');
  const [extra, setExtra] = useState<[string, string] | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [route, setRoute] = useState<string[]>([]);
  const [showDeg, setShowDeg] = useState(false);
  const [circuitDone, setCircuitDone] = useState(false);

  const g: Graph = useMemo(() => makeGraph(V, extra ? [...BASE, extra] : BASE), [extra]);
  const { used } = traceTrail(g, route);
  const usedIds = new Set(used.map((e) => e.id));
  const remaining = g.edges.length - used.length;
  const cur = route[route.length - 1];
  const info = eulerInfo(g);

  const reset = () => setRoute([]);

  const onVertex = (id: string) => {
    if (api.phase === 'predict') {
      api.toggleMarkVertex(id);
      return;
    }
    if (!api.active) return;
    if (mode === 'pick-road') {
      if (!pick) return setPick(id);
      if (pick === id) return setPick(null);
      if (g.edges.some((e) => e.id === edgeKey(pick, id))) {
        api.setFeedback({ tone: 'warn', at: pick, title: 'A road already exists there', body: 'The charter grants a new road between two villages that are not yet joined.' });
        setPick(null);
        return;
      }
      setExtra([pick, id]);
      setPick(null);
      return;
    }
    if (mode === 'trail' && api.done) return;
    if (mode === 'circuit' && circuitDone) return;
    if (route.length === 0) {
      setRoute([id]);
      return;
    }
    if (id === cur) return;
    const res = traceTrail(g, [...route, id]);
    if (res.error?.reason === 'no-road') {
      api.setFeedback({ tone: 'warn', at: cur, title: 'No road there', body: `There is no road between ${name(cur)} and ${name(id)}. The courier can only follow roads.` });
      return;
    }
    if (res.error?.reason === 'road-used') {
      api.setFeedback({
        tone: 'warn',
        at: cur,
        title: 'That road is already travelled',
        body: `The ${name(cur)} – ${name(id)} road has been used. The royal decree forbids using any road twice.`,
      });
      return;
    }
    setRoute([...route, id]);
  };

  // evaluate route
  useEffect(() => {
    if (!api.active) return;
    if (mode === 'pick-road') {
      if (!extra) {
        api.setFeedback({
          tone: 'info',
          title: 'The Ferry Charter',
          body: 'You may build ONE new road so that the courier can finish where they started. Click two villages to place it. Turn on the road counts if you want to reason first.',
        });
      } else if (info.hasCircuit) {
        api.setFeedback({
          tone: 'success',
          title: 'Every village now has an even number of roads',
          body: `The new ${name(extra[0])} – ${name(extra[1])} road paired up the two odd villages. Now trace a route that uses every road once and returns home.`,
        });
        setMode('circuit');
        setRoute([]);
      } else {
        api.attempt();
        api.setFeedback({
          tone: 'warn',
          title: `Still ${info.odd.length} villages with an odd number of roads`,
          body: (
            <>
              With the new road, the odd villages are <b>{info.odd.map(name).join(', ')}</b>. A circuit is only possible when <i>every</i> village has an even number of roads.
              <div style={{ marginTop: 6 }}>
                <button className="text-btn" onClick={() => setExtra(null)}>
                  Remove the new road
                </button>
              </div>
            </>
          ),
        });
      }
      return;
    }
    if (route.length === 0) {
      api.setFeedback({
        tone: 'info',
        title: mode === 'circuit' ? 'The royal circuit' : 'Choose a starting village',
        body: mode === 'circuit' ? 'Start anywhere — with all degrees even, any start works.' : 'Click the village where the courier sets out, then click neighbouring villages to travel along roads.',
      });
      return;
    }
    if (remaining === 0) {
      const closed = route[0] === route[route.length - 1];
      if (mode === 'trail') {
        api.complete({ signature: route.join('') });
        api.setFeedback({
          tone: 'success',
          at: cur,
          title: 'Every road travelled exactly once!',
          body: `The parcel went from ${name(route[0])} to ${name(cur)} — an Euler trail. ${closed ? '' : 'Notice the route could not return home.'}`,
        });
      } else if (closed) {
        setCircuitDone(true);
        api.addBonus({ id: 'circuit', label: 'Bonus: the royal Euler circuit', knowledge: 20 });
        api.setFeedback({ tone: 'success', title: 'A perfect circuit!', body: 'Every road exactly once, and home again. That is an Euler circuit.' });
      }
      return;
    }
    // stranded?
    const left = g.edges.filter((e) => !usedIds.has(e.id));
    if (!left.some((e) => e.u === cur || e.v === cur)) {
      api.attempt();
      const startDeg = degree(g, route[0]);
      let why: ReactNode;
      if (mode === 'trail' && startDeg % 2 === 0) {
        why = (
          <>
            You began at <b>{name(route[0])}</b>, which has an <b>even</b> number of roads ({startDeg}). Each pass through a village uses two roads — one in, one out. The villages with an <i>odd</i> number of roads always end up with one road left over… unless the route starts or ends there.
          </>
        );
      } else {
        why = (
          <>
            Some untravelled roads are now cut off from {name(cur)}. Before crossing a road, ask: if I use it, can I still get back to the roads I have left behind?
          </>
        );
      }
      api.setFeedback({
        tone: 'warn',
        at: cur,
        title: `Stranded at ${name(cur)} — ${remaining} road${remaining > 1 ? 's' : ''} left`,
        body: (
          <>
            {why}
            <div style={{ marginTop: 6 }}>
              <button className="text-btn" onClick={reset}>
                Start a new route
              </button>
            </div>
          </>
        ),
      });
      return;
    }
    api.setFeedback(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route, api.active, mode, extra]);

  const solution = useMemo(() => (api.revealed ? findEulerTrail(g) : null), [api.revealed, g]);

  const edges: BoardEdge[] = g.edges.map((e) => {
    const idx = used.findIndex((u) => u.id === e.id);
    const isExtra = extra && e.id === edgeKey(extra[0], extra[1]);
    return {
      id: e.id,
      u: e.u,
      v: e.v,
      style: idx >= 0 ? 'trail' : isExtra ? 'golden' : 'road',
      order: idx >= 0 ? idx + 1 : undefined,
    };
  });
  if (solution && route.length === 0 && mode === 'trail') {
    edges.forEach((e) => (e.style = 'hint'));
    const sol = traceTrail(g, solution).used;
    sol.forEach((s, i) => {
      const e = edges.find((x) => x.id === s.id);
      if (e) e.order = i + 1;
    });
  }
  if (mode === 'pick-road' && pick) {
    for (const v of V) if (v !== pick && !g.edges.some((e) => e.id === edgeKey(pick, v))) edges.push({ id: `ghost-${v}`, u: pick, v, style: 'ghost' });
  }

  const vertices: BoardVertex[] = V.map((id) => {
    const d = degree(g, id);
    return {
      id,
      ring: api.phase === 'predict' ? (api.marks.vertices.includes(id) ? 'select' : undefined) : id === cur ? 'current' : id === route[0] ? 'start' : pick === id ? 'select' : solution && solution[0] === id && route.length === 0 ? 'hint' : undefined,
      badge: showDeg ? d : undefined,
      badgeTone: showDeg ? (d % 2 ? 'odd' : 'even') : undefined,
    };
  });

  const side = api.side
    ? createPortal(
        <div>
          <label className="row" style={{ cursor: 'pointer', margin: '6px 0', fontSize: '0.92rem' }}>
            <input type="checkbox" checked={showDeg} onChange={(e) => setShowDeg(e.target.checked)} />
            Count the roads at each village <span className="muted">(degree)</span>
          </label>
          {showDeg && (
            <p className="muted" style={{ margin: '0 0 6px' }}>
              Red shields: odd number of roads. Green: even. Total of all counts = {g.vertices.reduce((s, v) => s + degree(g, v), 0)} = 2 × {g.edges.length} roads.
            </p>
          )}
          <div className="route-controls">
            <button className="text-btn" disabled={route.length === 0 || (mode === 'trail' && api.done) || circuitDone} onClick={() => setRoute(route.slice(0, -1))}>
              <Icon name="undo" size={14} /> Undo step
            </button>
            <button className="text-btn" disabled={route.length === 0 || (mode === 'trail' && api.done) || circuitDone} onClick={reset}>
              <Icon name="restart" size={14} /> Restart route
            </button>
          </div>
          {api.done && mode === 'trail' && (
            <section className="scholar">
              <h3>Optional: the Ferry Charter</h3>
              <p>The king wishes the courier could return home. You may build one extra road. Where must it go?</p>
              <button
                className="btn small ghost"
                onClick={() => {
                  setMode('pick-road');
                  setRoute([]);
                }}
              >
                Accept the charter
              </button>
            </section>
          )}
          {state.levels['g2-euler'] && !api.done && (
            <p className="muted" style={{ marginTop: 8 }}>
              Already solved — a different valid route earns a discovery bonus.
            </p>
          )}
        </div>,
        api.side,
      )
    : null;

  return (
    <>
      <GraphBoard vertices={vertices} edges={edges} restored={!!state.levels['g1-connect']} onVertexClick={onVertex} />
      {(api.phase === 'experiment' || api.phase === 'discover') && (
        <div className="board-status forest-panel">
          <span>
            Roads travelled <b>{used.length}</b> / {g.edges.length}
          </span>
          <span>{cur ? <>Courier at <b>{name(cur)}</b></> : 'Choose a starting village'}</span>
        </div>
      )}
      {side}
    </>
  );
}

export const level2: LevelConfig = {
  id: 'g2-euler',
  story: [
    {
      text: 'With the villages reconnected, the King has a sealed parcel that must be shown on every road of the realm, so that all may see the roads are safe again.',
      at: 'C',
      focus: { edges: BASE },
    },
    {
      text: "But the courier's horse is old. Walking the same road twice would be an insult to the villages along it.",
      at: 'B',
    },
    {
      text: 'So the courier must travel every road exactly once, in one continuous journey.',
      focus: { edges: BASE },
    },
  ],
  objective: 'Trace one continuous route that travels every road exactly once.',
  predict: {
    kind: 'vertices',
    prompt: 'The courier must travel every road exactly once. Where could the journey begin?',
    how: 'Tap every village on the map where you think the courier could set out.',
    noneLabel: 'It cannot be done from anywhere',
    correct: (m) => !m.none && m.vertices.length === 2 && ['A', 'E'].every((v) => m.vertices.includes(v)),
    describe: (m) => (m.none ? 'nowhere' : m.vertices.map(name).join(', ')),
    explain: (
      <>
        The courier can only set out from <b>Ashford</b> or <b>Elmstead</b>, the two villages with an odd number of roads, and the route ends at the other. The steps below show why.
      </>
    ),
  },
  hints: [
    'Count the roads at each village (tick the box in this panel). What do the starting village and the ending village have in common?',
    'There are exactly two villages with an odd number of roads. Start at one of them.',
    'Before crossing a road, check you are not cutting yourself off from untravelled roads. Leave the last road into a region until you have used the rest.',
  ],
  exam: {
    prompt: 'A connected graph has vertex degrees 2, 4, 3, 3, 2, 5, 1. What can you say?',
    options: [
      { id: 'circ', text: 'It has an Euler circuit.' },
      { id: 'trail', text: 'It has an Euler trail but no Euler circuit.' },
      { id: 'none', text: 'It has neither an Euler trail nor an Euler circuit.' },
      { id: 'imp', text: 'No such graph exists — the degree sum is odd.' },
    ],
    correct: 'none',
    explain: (
      <>
        The degree sum is 20 (even), so the graph can exist. But four vertices have odd degree (3, 3, 5, 1). An Euler trail allows at most two odd vertices — its endpoints — so there is neither a trail nor a circuit.
      </>
    ),
  },
  Experiment,
  discover: (o, bonuses) => {
    const route = (o.signature ?? '').split('');
    const circuit = bonuses.some((b) => b.id === 'circuit');
    return {
      title: "Euler's theorem",
      steps: [
        {
          text: (
            <>
              Each time the courier passes <i>through</i> a village, it uses two of its roads: one in, one out. The Castle has four roads, so it can be passed through twice.
            </>
          ),
          focus: { vertices: ['C'], edges: BASE.filter(([a, b]) => a === 'C' || b === 'C') },
        },
        {
          text: (
            <>
              So every village in the middle of the route needs an <b>even</b> number of roads. Ashford and Elmstead have three each: one road is always left over, so the route must begin at one and end at the other.
            </>
          ),
          focus: { vertices: ['A', 'E'] },
        },
        {
          text: (
            <>
              <b>Euler's theorem.</b> A connected graph has a trail using every edge exactly once when it has <b>0 or 2</b> vertices of odd degree. The trail can return to its start only when <b>every</b> degree is even
              {circuit ? ', which is exactly what your Ferry Charter road achieved.' : '.'}
            </>
          ),
          focus: { edges: route.length > 1 ? edgesAlong(route) : BASE },
        },
      ],
    };
  },
};
