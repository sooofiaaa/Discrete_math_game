import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { componentIndex, components, edgeKey, edgeSetSignature, findCycle, isConnected, isTree, makeGraph, removeEdge, type Graph } from '../math/graph';
import { BANNER_COLORS, GraphBoard, LOCATIONS, type BoardEdge, type BoardVertex } from '../components/GraphBoard';
import type { ExperimentApi, LevelConfig } from '../components/ChallengeShell';
import { useGame } from '../game/store';

const V = ['A', 'T', 'D', 'E', 'B'];
const SOLUTION: [string, string][] = [
  ['A', 'T'],
  ['A', 'B'],
  ['B', 'E'],
  ['E', 'D'],
];
const name = (id: string) => LOCATIONS[id].name;

function cycleText(c: string[]) {
  return c.map(name).join(' → ');
}

function Experiment({ api }: { api: ExperimentApi }) {
  const { state } = useGame();
  const [pairs, setPairs] = useState<[string, string][]>([]);
  const [sel, setSel] = useState<string | null>(null);
  // Royal test (after completion): predict whether removing a road disconnects
  const [testEdge, setTestEdge] = useState<string | null>(null);
  const [testGuess, setTestGuess] = useState<'stay' | 'split' | null>(null);
  const [testRevealed, setTestRevealed] = useState(false);

  const g: Graph = useMemo(() => makeGraph(V, pairs), [pairs]);
  const shown: Graph = testRevealed && testEdge ? removeEdge(g, testEdge) : g;
  const comp = componentIndex(shown);
  const nComp = components(shown).length;
  const cycle = findCycle(g);

  const toggle = (a: string, b: string) => {
    if (!api.active || api.done) return;
    const k = edgeKey(a, b);
    setPairs((cur) => (cur.some(([x, y]) => edgeKey(x, y) === k) ? cur.filter(([x, y]) => edgeKey(x, y) !== k) : [...cur, [a, b]]));
  };

  const onVertex = (id: string) => {
    if (!api.active || api.done) return;
    if (!sel) return setSel(id);
    if (sel === id) return setSel(null);
    toggle(sel, id);
    setSel(null);
  };

  // live evaluation
  useEffect(() => {
    if (!api.active || api.done) return;
    const m = g.edges.length;
    const c = components(g).length;
    if (m === 0) {
      api.setFeedback({
        tone: 'info',
        title: 'Five isolated villages',
        body: 'Click one village, then another, to build a road between them. Click a road (or the same pair again) to tear it down. Each banner colour marks a group of villages that can reach each other.',
      });
      return;
    }
    if (isTree(g)) {
      api.complete({ signature: edgeSetSignature(g.edges) });
      api.setFeedback({
        tone: 'success',
        title: 'The kingdom is whole!',
        body: `All five villages share one banner — connected with just ${m} roads. Notice: no loops anywhere.`,
      });
      return;
    }
    if (isConnected(g)) {
      api.attempt();
      api.setFeedback({
        tone: 'warn',
        title: `Connected — but with ${m} roads`,
        body: (
          <>
            Every village can reach every other, yet the treasury groans. There is a loop: <b>{cycle && cycleText(cycle)}</b> (glowing red). On a loop, any single road can vanish and travellers simply go the long way round — so one of those roads is redundant.
          </>
        ),
      });
      return;
    }
    if (m >= 4 && cycle) {
      api.attempt();
      api.setFeedback({
        tone: 'warn',
        title: `${m} roads, yet ${c} separate groups`,
        body: (
          <>
            The loop <b>{cycleText(cycle)}</b> spends a road connecting villages that were already connected. A road only helps if it joins two <i>different</i> banner colours.
          </>
        ),
      });
      return;
    }
    api.setFeedback({
      tone: 'info',
      title: `${c} separate groups`,
      body: `Each road you build can merge at most two groups. With ${c} groups left, you need at least ${c - 1} more road${c - 1 === 1 ? '' : 's'}.`,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g, api.active, api.done]);

  const solved = api.done;
  const testable = solved && !testRevealed;
  const bridgeGuessRight = testGuess === 'split';

  const edges: BoardEdge[] = [];
  const cycleKeys = new Set<string>();
  if (cycle && !solved) for (let i = 1; i < cycle.length; i++) cycleKeys.add(edgeKey(cycle[i - 1], cycle[i]));
  for (const e of g.edges) {
    const removed = testRevealed && e.id === testEdge;
    edges.push({
      id: e.id,
      u: e.u,
      v: e.v,
      style: removed ? 'faded' : e.id === testEdge ? 'hint' : cycleKeys.has(e.id) ? 'warn' : solved ? 'golden' : 'road',
      onClick: api.active && !api.done ? () => toggle(e.u, e.v) : testable && !testGuess ? () => setTestEdge(e.id) : undefined,
    });
  }
  if (sel) {
    for (const v of V) if (v !== sel && !g.edges.some((e) => e.id === edgeKey(sel, v))) edges.push({ id: `ghost-${v}`, u: sel, v, style: 'ghost' });
  }
  if (api.revealed && !solved) {
    for (const [a, b] of SOLUTION) if (!g.edges.some((e) => e.id === edgeKey(a, b))) edges.push({ id: `sol-${a}${b}`, u: a, v: b, style: 'hint' });
  }

  const vertices: BoardVertex[] = V.map((id) => ({
    id,
    ring: sel === id ? 'select' : undefined,
    banner: BANNER_COLORS[comp[id] % BANNER_COLORS.length],
  }));

  const side = api.side
    ? createPortal(
        <div>
          {solved && (
            <div style={{ marginTop: 10 }}>
              <div className="divider" />
              <div className="kicker">Optional · The Chaos strikes a road</div>
              {!testEdge && <p style={{ margin: '6px 0' }}>Click any road on the map. The Chaos will try to destroy it — but first, predict the consequence.</p>}
              {testEdge && !testRevealed && (
                <>
                  <p style={{ margin: '6px 0' }}>
                    If the road <b>{testEdge.split('-').map(name).join(' – ')}</b> is destroyed, what happens?
                  </p>
                  {(['stay', 'split'] as const).map((o) => (
                    <button key={o} className={`choice ${testGuess === o ? 'sel' : ''}`} onClick={() => setTestGuess(o)}>
                      {o === 'stay' ? 'All villages stay connected' : 'The kingdom splits into two groups'}
                    </button>
                  ))}
                  <button
                    className="btn small"
                    disabled={!testGuess}
                    onClick={() => {
                      setTestRevealed(true);
                      if (testGuess === 'split') api.addBonus({ id: 'bridge-test', label: 'Bonus: predicted the bridge', knowledge: 10 });
                    }}
                  >
                    Let the Chaos strike
                  </button>
                </>
              )}
              {testRevealed && (
                <div className={`feedback ${bridgeGuessRight ? 'success' : ''}`}>
                  <span className="ft">{bridgeGuessRight ? 'Exactly as you foresaw' : 'The kingdom splits!'}</span>
                  The banners show {nComp} groups now. In a tree there is exactly <b>one</b> path between any two villages, so every road is a <i>bridge</i>: remove any one and some villages lose their only connection.
                  <div style={{ marginTop: 8 }}>
                    <button
                      className="btn small ghost"
                      onClick={() => {
                        setTestRevealed(false);
                        setTestEdge(null);
                        setTestGuess(null);
                      }}
                    >
                      Restore the road
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
          {state.levels['g1-connect'] && !solved && (
            <p className="muted" style={{ marginTop: 8 }}>
              You have solved this before. Find a <i>differently shaped</i> network to earn a discovery bonus.
            </p>
          )}
        </div>,
        api.side,
      )
    : null;

  return (
    <>
      <GraphBoard vertices={vertices} edges={edges} restored={solved || !!state.levels['g1-connect']} onVertexClick={onVertex} />
      <div className="board-status forest-panel">
        <span>
          Roads <b>{g.edges.length}</b>
        </span>
        <span>
          Villages <b>5</b>
        </span>
        <span>
          Banner groups <b>{nComp}</b>
        </span>
        <span>{isConnected(shown) ? '✓ connected' : '✗ not connected'}</span>
      </div>
      {side}
    </>
  );
}

export const level1: LevelConfig = {
  id: 'g1-connect',
  story: (
    <>
      When the Chaos swept through Graphoria, the enchanted roads crumbled to dust. Ashford, Thornwick, Dunmore, Elmstead and Brookmere now stand alone, their banners each a different colour, their markets empty.
      <br />
      <br />
      Gold is scarce. The council begs you: reconnect every village — but do not build a single road more than you must.
    </>
  ),
  objective: 'Connect all five villages so every village can reach every other, using the fewest possible roads.',
  predict: {
    prompt: 'What is the smallest number of roads that can connect all five villages?',
    options: [
      { id: '3', text: '3 roads' },
      { id: '4', text: '4 roads' },
      { id: '5', text: '5 roads — one per village' },
      { id: '10', text: '10 roads — every pair needs its own road' },
    ],
    correct: '4',
    explain: (
      <>
        Five villages start as five separate groups. Every road can merge <i>at most two</i> groups into one, so reaching a single group needs at least 5 − 1 = <b>4</b> roads. Three is never enough; five always leaves a spare road on a loop.
      </>
    ),
  },
  hints: [
    'Watch the banner colours. A road between two villages that already share a colour does not help.',
    'Each useful road reduces the number of banner colours by exactly one. You start with five colours and want one.',
    'A straight chain works — e.g. Ashford – Thornwick, then keep extending the chain to a new village each time.',
  ],
  exam: {
    prompt: 'A connected graph has 12 vertices and 11 edges. What can you conclude?',
    options: [
      { id: 'tree', text: 'It must be a tree (it has no cycles).' },
      { id: 'cycle', text: 'It must contain a cycle.' },
      { id: 'either', text: 'It might or might not contain a cycle.' },
      { id: 'disc', text: 'This is impossible — it cannot be connected.' },
    ],
    correct: 'tree',
    explain: (
      <>
        A connected graph on <span className="math">n</span> vertices has at least <span className="math">n − 1</span> edges, and it is a tree exactly when it has <i>exactly</i> <span className="math">n − 1</span>. If it had a cycle, we could delete a cycle edge and stay connected with only 10 edges — contradicting the lower bound.
      </>
    ),
  },
  Experiment,
  discover: () => (
    <div>
      <div className="kicker">The principle</div>
      <p style={{ margin: '4px 0 8px' }}>
        A graph is <b>connected</b> if there is a path between every pair of vertices. A connected graph with no cycles is a <b>tree</b>.
      </p>
      <p className="muted" style={{ margin: '4px 0' }}>
        Your network is a tree on 5 vertices with 4 edges. In general: <b>every tree on n vertices has exactly n − 1 edges</b>, and every connected graph on n vertices has <i>at least</i> n − 1. Adding any road to your tree would create exactly one cycle; removing any road would disconnect it.
      </p>
    </div>
  ),
};
