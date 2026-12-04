import { Icon } from '../art/icons';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { eulerInfo, findHamiltonianPath, isHamiltonianCycle, isHamiltonianPath, makeGraph, neighbours, traceTrail, type Graph } from '../math/graph';
import { GraphBoard, LOCATIONS, type BoardEdge, type BoardVertex } from '../components/GraphBoard';
import type { ExperimentApi, LevelConfig } from '../components/ChallengeShell';
import { edgesAlong } from '../components/boardNote';
import { useGame } from '../game/store';

const V = ['A', 'T', 'D', 'E', 'B', 'C'];
const PAIRS: [string, string][] = [
  ['A', 'T'],
  ['T', 'D'],
  ['D', 'E'],
  ['E', 'B'],
  ['B', 'A'],
  ['C', 'A'],
  ['C', 'D'],
  ['C', 'E'],
  ['C', 'T'],
];
const G: Graph = makeGraph(V, PAIRS);
const name = (id: string) => LOCATIONS[id].name;

function Experiment({ api }: { api: ExperimentApi }) {
  const { state } = useGame();
  const [route, setRoute] = useState<string[]>([]);
  const [cycleDone, setCycleDone] = useState(false);
  const cur = route[route.length - 1];
  const closed = route.length > 1 && route[0] === cur;
  const visited = new Set(route);

  const onVertex = (id: string) => {
    if (!api.active || cycleDone) return;
    if (route.length === 0) return setRoute([id]);
    if (id === cur) return;
    // closing the loop
    if (id === route[0] && route.length === V.length) {
      if (neighbours(G, cur).includes(id)) {
        setRoute([...route, id]);
      } else {
        api.setFeedback({ tone: 'warn', at: cur, title: 'No road home', body: `There is no road from ${name(cur)} back to ${name(id)}. Your path is still valid — but it is not a cycle.` });
      }
      return;
    }
    if (api.done && route.length === V.length) return;
    if (!neighbours(G, cur).includes(id)) {
      api.setFeedback({ tone: 'warn', at: cur, title: 'No road there', body: `${name(cur)} and ${name(id)} are not joined by a road.` });
      return;
    }
    if (visited.has(id)) {
      api.setFeedback({
        tone: 'warn',
        at: id,
        title: `The king has already slept in ${name(id)}`,
        body: 'Every village must host the king exactly once. Choose a village not yet visited.',
      });
      return;
    }
    setRoute([...route, id]);
  };

  useEffect(() => {
    if (!api.active) return;
    if (route.length === 0) {
      api.setFeedback({ tone: 'info', title: 'Choose where the progress begins', body: 'Click a starting village, then neighbouring villages in order. Numbers show the order of visits.' });
      return;
    }
    if (closed && isHamiltonianCycle(G, route)) {
      setCycleDone(true);
      api.addBonus({ id: 'cycle', label: 'Bonus: a Hamiltonian cycle', knowledge: 20 });
      api.complete({ signature: canonicalCycle(route) });
      api.setFeedback({ tone: 'success', at: cur, title: 'Home again — a Hamiltonian cycle!', body: 'Every village exactly once, and back to the start along a road.' });
      return;
    }
    if (isHamiltonianPath(G, route)) {
      const canClose = neighbours(G, cur).includes(route[0]);
      api.complete({ signature: route.join('') });
      const unused = G.edges.length - (route.length - 1);
      api.setFeedback({
        tone: 'success',
        at: cur,
        title: 'Every village visited exactly once!',
        body: (
          <>
            A <b>Hamiltonian path</b>. Notice that {unused} roads were never used — and that is perfectly fine.{' '}
            {canClose ? (
              <b>
                There is a road from {name(cur)} back to {name(route[0])} — click {name(route[0])} to close the loop for a bonus!
              </b>
            ) : (
              <>Optional: can you find a route that also ends next to its start, closing a loop?</>
            )}
          </>
        ),
      });
      return;
    }
    const options = neighbours(G, cur).filter((n) => !visited.has(n));
    if (options.length === 0) {
      api.attempt();
      const missed = V.filter((v) => !visited.has(v));
      api.setFeedback({
        tone: 'warn',
        at: cur,
        title: `Dead end at ${name(cur)}`,
        body: (
          <>
            Every neighbour of {name(cur)} has already been visited, but <b>{missed.map(name).join(', ')}</b> still {missed.length === 1 ? 'awaits' : 'await'} the king. Undo a few steps and try a different order.
            {missed.includes('C') && ' The castle is linked to four villages — weave it into the middle of your route rather than leaving it for last.'}
          </>
        ),
      });
      return;
    }
    api.setFeedback(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route, api.active]);

  const solution = useMemo(() => (api.revealed ? findHamiltonianPath(G, { cycle: true }) : null), [api.revealed]);
  const { used } = traceTrail(G, route);
  const usedIds = new Set(used.map((e) => e.id));
  const showSol = solution && route.length === 0;
  const solEdges = showSol ? traceTrail(G, solution!).used : [];

  const edges: BoardEdge[] = G.edges.map((e) => ({
    id: e.id,
    u: e.u,
    v: e.v,
    style: usedIds.has(e.id) ? 'trail' : solEdges.some((s) => s.id === e.id) ? 'hint' : api.done && route.length >= V.length ? 'faded' : 'road',
  }));

  const vertices: BoardVertex[] = V.map((id) => {
    const order = route.indexOf(id);
    return {
      id,
      ring: id === cur ? 'current' : id === route[0] ? 'start' : order >= 0 ? 'visited' : undefined,
      order: order >= 0 ? order + 1 : showSol ? solution!.indexOf(id) + 1 : undefined,
    };
  });

  const side = api.side
    ? createPortal(
        <div>
          <div className="route-controls">
            <button className="text-btn" disabled={route.length === 0 || cycleDone} onClick={() => setRoute(route.slice(0, -1))}>
              <Icon name="undo" size={14} /> Undo step
            </button>
            <button className="text-btn" disabled={route.length === 0 || cycleDone} onClick={() => setRoute([])}>
              <Icon name="restart" size={14} /> Restart route
            </button>
          </div>
          <section className="scholar">
            <h3>Delivery and Progress compared</h3>
            <p>
              The courier had to use every <b>road</b> once. The king must visit every <b>settlement</b> once, and may leave roads untravelled.
            </p>
            <p className="muted">
              Roads used so far: {used.length} of {G.edges.length}
            </p>
          </section>
          {state.levels['g3-hamilton'] && !api.done && <p className="muted">Already solved — a new route earns a discovery bonus.</p>}
        </div>,
        api.side,
      )
    : null;

  return (
    <>
      <GraphBoard vertices={vertices} edges={edges} restored castleRestored={!!state.levels['g4-mst']} onVertexClick={onVertex} />
      {(api.phase === 'experiment' || api.phase === 'discover') && (
        <div className="board-status forest-panel">
          <span>
            Settlements visited <b>{new Set(route).size}</b> / {V.length}
          </span>
          <span>
            Roads used <b>{used.length}</b>
          </span>
          <span>{cur ? <>King at <b>{name(cur)}</b></> : 'Choose where to begin'}</span>
        </div>
      )}
      {side}
    </>
  );
}

function canonicalCycle(route: string[]) {
  const c = route.slice(0, -1);
  const rots = c.flatMap((_, i) => {
    const r = [...c.slice(i), ...c.slice(0, i)];
    return [r.join(''), [r[0], ...r.slice(1).reverse()].join('')];
  });
  return 'cycle:' + rots.sort()[0];
}

const odd = eulerInfo(G).odd;

export const level3: LevelConfig = {
  id: 'g3-hamilton',
  story: [
    {
      text: 'Long ago, each new ruler made a Royal Progress: a journey sleeping one night in every settlement of Graphoria.',
      focus: { vertices: V },
    },
    {
      text: 'Never twice in the same place, lest the others feel slighted. The castle, too, must host the ruler exactly once.',
      at: 'C',
      focus: { vertices: ['C'] },
    },
    {
      text: 'The old route was lost in the Chaos. The heralds have mapped the roads that remain. Find a progress worthy of a ruler.',
      focus: { edges: PAIRS },
    },
  ],
  objective: 'Trace a route that visits every village and the castle exactly once. Bonus: return to where you began.',
  predict: {
    kind: 'count',
    prompt: 'On a route that visits all six settlements once, how many of the nine roads will the king travel?',
    max: 9,
    unit: ['road', 'roads'],
    correct: (n) => n === 5,
    explain: (
      <>
        A route through six settlements makes five journeys between them, so it uses exactly <b>5</b> roads (6 if it returns home). Four roads go unused, unlike the Royal Delivery, which needed every road. Visiting every <b>vertex</b> once is a different problem from using every <b>edge</b> once.
      </>
    ),
  },
  hints: [
    'You only need 5 of the 9 roads. Do not worry about the rest.',
    'The castle is joined to four villages; Brookmere only to two. Low-degree villages are best visited at the ends or squeezed between their only neighbours.',
    'Try starting at Ashford and going to Thornwick, then pass through the castle.',
  ],
  exam: {
    prompt: 'Which statement is true for graphs with at least 3 vertices?',
    options: [
      { id: 'a', text: 'Every graph with an Euler circuit also has a Hamiltonian cycle.' },
      { id: 'b', text: 'A graph with a vertex of degree 1 cannot have a Hamiltonian cycle.' },
      { id: 'c', text: 'If every vertex has even degree, the graph has a Hamiltonian cycle.' },
      { id: 'd', text: 'A Hamiltonian cycle uses every edge of the graph.' },
    ],
    correct: 'b',
    explain: (
      <>
        A Hamiltonian cycle enters and leaves every vertex, using two of its edges — impossible at a vertex of degree 1. The others fail: the "bow-tie" (two triangles sharing a vertex) has an Euler circuit and all degrees even, but no Hamiltonian cycle; and a Hamiltonian cycle uses exactly n edges, often fewer than |E|.
      </>
    ),
  },
  Experiment,
  discover: (o, bonuses) => {
    const sig = o.signature ?? '';
    const cycle = sig.startsWith('cycle:');
    const route = (cycle ? sig.slice(6) : sig).split('');
    const walked = edgesAlong(cycle ? [...route, route[0]] : route);
    const loop = bonuses.some((b) => b.id === 'cycle');
    return {
      title: 'Hamiltonian paths',
      steps: [
        {
          text: (
            <>
              Your progress visited all six settlements exactly once, using {walked.length} of the 9 roads. A route through every <i>vertex</i> exactly once is a <b>Hamiltonian path</b>
              {loop ? <>; yours returns home, so it is a <b>Hamiltonian cycle</b>.</> : '.'}
            </>
          ),
          focus: { edges: walked },
        },
        {
          text: (
            <>
              Here {odd.length} settlements ({odd.map(name).join(', ')}) have an odd number of roads, so the courier's Euler trail is impossible on this map. Yet the king's route exists: the two problems are different.
            </>
          ),
          focus: { vertices: odd },
        },
        {
          text: (
            <>
              Unlike Euler's, no simple count decides whether a Hamiltonian path exists. Dirac's theorem gives one <i>sufficient</i> condition: if every vertex has degree at least <span className="math">n/2</span> (here 3), a Hamiltonian cycle exists. Brookmere has only two roads, so the theorem says nothing about this map, yet a route exists anyway.
            </>
          ),
          focus: { vertices: ['B'] },
        },
      ],
    };
  },
};

