import { Icon } from '../art/icons';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { componentIndex, components, edgeKey, edgeSetSignature, findCycle, isConnected, isTree, makeGraph, removeEdge, type Graph } from '../math/graph';
import { BANNER_COLORS, GraphBoard, LOCATIONS, type BoardEdge, type BoardVertex } from '../components/GraphBoard';
import type { ExperimentApi, LevelConfig } from '../components/ChallengeShell';
import { edgesFromSignature } from '../components/boardNote';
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
        title: 'The kingdom is whole',
        body: `All five villages fly one banner, joined by just ${m} roads, and there is no loop anywhere.`,
      });
      return;
    }
    if (isConnected(g)) {
      api.attempt();
      api.setFeedback({
        tone: 'warn',
        at: cycle?.[0],
        title: `Connected, but with ${m} roads`,
        body: (
          <>
            Every village can reach every other, yet the treasury groans. There is a loop through <b>{cycle && cycleText(cycle)}</b>, marked in red. On a loop, any single road can vanish and travellers simply go the long way round — so one
            of those roads is redundant.
          </>
        ),
      });
      return;
    }
    if (m >= 4 && cycle) {
      api.attempt();
      api.setFeedback({
        tone: 'warn',
        at: cycle[0],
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

  // The Chaos test belongs to the experiment: discovery shows the whole tree again.
  useEffect(() => {
    if (api.phase === 'experiment') return;
    setTestRevealed(false);
    setTestEdge(null);
    setTestGuess(null);
  }, [api.phase]);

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
            <section className="scholar">
              <h3>Optional: the Chaos strikes a road</h3>
              {!testEdge && <p className="instruction">Click any road on the map. Before the Chaos destroys it, predict what will happen.</p>}
              {testEdge && !testRevealed && (
                <>
                  <p className="lead">If the {testEdge.split('-').map(name).join(' – ')} road is destroyed…</p>
                  {(['stay', 'split'] as const).map((o) => (
                    <button key={o} className={`choice ${testGuess === o ? 'sel' : ''}`} onClick={() => setTestGuess(o)}>
                      {o === 'stay' ? 'every village stays connected' : 'the kingdom splits into two groups'}
                    </button>
                  ))}
                  <button
                    className="btn small ghost"
                    style={{ marginTop: 10 }}
                    disabled={!testGuess}
                    onClick={() => {
                      setTestRevealed(true);
                      api.setFeedback(null);
                      if (testGuess === 'split') api.addBonus({ id: 'bridge-test', label: 'Bonus: predicted the bridge', knowledge: 10 });
                    }}
                  >
                    Let the Chaos strike
                  </button>
                </>
              )}
              {testRevealed && (
                <>
                  <p>
                    <b>{bridgeGuessRight ? 'Exactly as you foresaw.' : 'The kingdom splits.'}</b> The banners now show {nComp} groups. A tree has exactly one path between any two villages, so every road is a <i>bridge</i>: lose any one and
                    some villages are cut off.
                  </p>
                  <button
                    className="text-btn"
                    onClick={() => {
                      setTestRevealed(false);
                      setTestEdge(null);
                      setTestGuess(null);
                    }}
                  >
                    <Icon name="restart" size={14} /> Restore the road
                  </button>
                </>
              )}
            </section>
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
      {(api.phase === 'experiment' || api.phase === 'discover') && (
        <div className="board-status forest-panel">
          <span>
            Roads <b>{shown.edges.length}</b>
          </span>
          <span>
            Banner groups <b>{nComp}</b>
          </span>
          <span>{isConnected(shown) ? 'All villages connected' : 'Not yet connected'}</span>
        </div>
      )}
      {side}
    </>
  );
}

export const level1: LevelConfig = {
  id: 'g1-connect',
  story: [
    {
      text: 'When the Chaos swept through Graphoria, the enchanted roads crumbled to dust.',
      focus: { vertices: ['A', 'T', 'D', 'E', 'B'] },
    },
    {
      text: 'Ashford, Thornwick, Dunmore, Elmstead and Brookmere now stand alone. Each flies its own banner, and their markets are empty.',
      at: 'T',
      focus: { vertices: ['A', 'T', 'D', 'E', 'B'] },
    },
    {
      text: 'Gold is scarce. The council begs you: reconnect every village, but do not build a single road more than you must.',
    },
  ],
  objective: 'Connect all five villages so every village can reach every other, using the fewest possible roads.',
  predict: {
    kind: 'count',
    prompt: 'What is the smallest number of roads that can connect all five villages?',
    max: 10,
    unit: ['road', 'roads'],
    correct: (n) => n === 4,
    explain: (
      <>
        Five villages start as five separate groups, and each road can merge <i>at most two</i> groups into one. Reaching a single group therefore takes at least 5 − 1 = <b>4</b> roads. Three is never enough, and a fifth road always closes
        a loop.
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
        A connected graph on <span className="math">n</span> vertices has at least <span className="math">n − 1</span> edges, and it is a tree exactly when it has <i>exactly</i> <span className="math">n − 1</span>. If it had a cycle, we
        could delete a cycle edge and stay connected with only 10 edges — contradicting the lower bound.
      </>
    ),
  },
  Experiment,
  discover: (o) => {
    const built = edgesFromSignature(o.signature);
    return {
      title: 'Connected graphs and trees',
      steps: [
        {
          text: (
            <>
              Your roads join all five villages, so the graph is <b>connected</b>: there is a path between every pair of vertices.
            </>
          ),
          focus: { vertices: V, edges: built },
        },
        {
          text: (
            <>
              It has no loop anywhere, so it is a <b>tree</b>. Five villages, four roads: every tree on <span className="math">n</span> vertices has exactly <span className="math">n − 1</span> edges.
            </>
          ),
          focus: { edges: built },
        },
        {
          text: <>Each road is the only link between two parts of the kingdom. Remove this one and the villages split into two groups; add any new road and it closes exactly one loop.</>,
          focus: { edges: built.slice(0, 1) },
        },
      ],
    };
  },
};
