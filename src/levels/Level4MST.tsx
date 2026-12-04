import { Icon } from '../art/icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { componentIndex, components, edgeSetSignature, findCycle, findImprovingSwap, isTree, kruskal, makeGraph, totalWeight, withEdges, type Graph } from '../math/graph';
import { BANNER_COLORS, GraphBoard, LOCATIONS, type BoardEdge, type BoardVertex } from '../components/GraphBoard';
import type { ExperimentApi, LevelConfig } from '../components/ChallengeShell';
import { useGame } from '../game/store';

const V = ['A', 'T', 'B', 'C', 'D', 'E'];
const G: Graph = makeGraph(V, [
  ['A', 'T', 4],
  ['A', 'B', 6],
  ['A', 'C', 7],
  ['T', 'C', 3],
  ['T', 'D', 9],
  ['D', 'C', 2],
  ['D', 'E', 5],
  ['C', 'E', 8],
  ['B', 'C', 10],
  ['B', 'E', 11],
]);
const MST = kruskal(G);
const ALL_COST = totalWeight(G.edges);
const name = (id: string) => LOCATIONS[id].name;
const roadName = (id: string) => {
  const e = G.edges.find((x) => x.id === id)!;
  return `${name(e.u)} – ${name(e.v)}`;
};

function Experiment({ api }: { api: ExperimentApi }) {
  const { state } = useGame();
  const [built, setBuilt] = useState<string[]>([]);
  const failedTrees = useRef(0);
  const lastTreeSig = useRef<string | null>(null);

  const sub = useMemo(() => withEdges(G, G.edges.filter((e) => built.includes(e.id))), [built]);
  const cost = totalWeight(sub.edges);
  const nComp = components(sub).length;
  const comp = componentIndex(sub);
  const cycle = findCycle(sub);

  const toggle = (id: string) => {
    if (api.phase === 'predict') return api.markEdge(id);
    if (!api.active || api.done) return;
    setBuilt((b) => (b.includes(id) ? b.filter((x) => x !== id) : [...b, id]));
  };

  useEffect(() => {
    if (!api.active || api.done) return;
    if (built.length === 0) {
      api.setFeedback({
        tone: 'info',
        title: 'The treasury awaits your plan',
        body: `Click a dotted road to commission it; click it again to cancel. Building every road would cost ${ALL_COST} gold. How little can you spend?`,
      });
      return;
    }
    if (isTree(sub)) {
      const sig = edgeSetSignature(sub.edges);
      if (cost === MST.weight) {
        if (failedTrees.current === 0) api.addBonus({ id: 'optimal-first', label: 'Bonus: optimal on the first plan', knowledge: 15 });
        api.complete({ signature: sig });
        api.setFeedback({
          tone: 'success',
          title: `Optimal! ${cost} gold for the whole network`,
          body: `You saved ${ALL_COST - cost} gold compared to building every road. No other spanning network is cheaper — the Discovery stage explains why.`,
        });
        return;
      }
      if (lastTreeSig.current !== sig) {
        failedTrees.current++;
        lastTreeSig.current = sig;
        api.attempt();
      }
      const swap = findImprovingSwap(G, built);
      api.setFeedback({
        tone: 'warn',
        at: failedTrees.current >= 2 && swap ? swap.add.u : undefined,
        title: `Everything connected for ${cost} gold — but the Treasurer frowns`,
        body:
          failedTrees.current >= 2 && swap ? (
            <>
              Try this: the unbuilt road <b>{roadName(swap.add.id)}</b> costs {swap.add.w}. Adding it would form a loop with your road <b>{roadName(swap.remove.id)}</b> (cost {swap.remove.w}). Swap them to save {swap.saving} gold.
            </>
          ) : (
            <>
              This is a valid spanning tree, but a cheaper one exists. Look for an unbuilt road that is cheaper than some road on the loop it would create.
            </>
          ),
      });
      return;
    }
    if (cycle) {
      api.setFeedback({
        tone: 'warn',
        at: cycle[0],
        title: 'A loop wastes gold',
        body: (
          <>
            The roads around <b>{cycle.map(name).join(' → ')}</b> form a loop. The most expensive road on it connects nothing new — cancel it.
          </>
        ),
      });
      return;
    }
    api.setFeedback(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [built, api.active, api.done]);

  const cycleIds = new Set<string>();
  if (cycle) for (let i = 1; i < cycle.length; i++) {
    const e = sub.edges.find((x) => (x.u === cycle[i - 1] && x.v === cycle[i]) || (x.v === cycle[i - 1] && x.u === cycle[i]));
    if (e) cycleIds.add(e.id);
  }
  const showSol = api.revealed && !api.done;

  const edges: BoardEdge[] = G.edges.map((e) => {
    const isBuilt = built.includes(e.id);
    if (api.phase === 'predict') {
      const marked = api.marks.edge === e.id;
      return { id: e.id, u: e.u, v: e.v, style: marked ? 'hint' : 'ghost', label: String(e.w), labelTone: marked ? 'gold' : 'muted', onClick: () => toggle(e.id) };
    }
    return {
      id: e.id,
      u: e.u,
      v: e.v,
      style: isBuilt ? (cycleIds.has(e.id) ? 'warn' : api.done ? 'golden' : 'road') : showSol && MST.tree.some((t) => t.id === e.id) ? 'hint' : 'ghost',
      label: String(e.w),
      labelTone: isBuilt ? 'gold' : 'muted',
      onClick: api.active && !api.done ? () => toggle(e.id) : undefined,
    };
  });

  const vertices: BoardVertex[] = V.map((id) => ({ id, banner: BANNER_COLORS[comp[id] % BANNER_COLORS.length] }));

  const sorted = [...G.edges].sort((a, b) => (a.w ?? 0) - (b.w ?? 0));
  const side = api.side
    ? createPortal(
        <div>
          <table className="ledger">
            <thead>
              <tr>
                <th>Road</th>
                <th style={{ textAlign: 'right' }}>Cost</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {sorted.map((e) => (
                <tr key={e.id} style={{ cursor: api.done ? undefined : 'pointer' }} onClick={() => toggle(e.id)}>
                  <td>{roadName(e.id)}</td>
                  <td className="num">{e.w}</td>
                  <td style={{ width: 24, color: 'var(--forest)' }}>{built.includes(e.id) && <Icon name="build" size={15} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="route-controls">
            <button className="text-btn" disabled={api.done || built.length === 0} onClick={() => setBuilt([])}>
              Cancel all roads
            </button>
          </div>
          {state.levels['g4-mst'] && !api.done && <p className="muted">Already solved. With distinct costs, the cheapest network is unique — can you see why?</p>}
        </div>,
        api.side,
      )
    : null;

  return (
    <>
      <GraphBoard vertices={vertices} edges={edges} restored castleRestored={api.done || !!state.levels['g4-mst']} />
      {(api.phase === 'experiment' || api.phase === 'discover') && (
        <div className="board-status forest-panel">
          <span>
            Cost <b>{cost}</b> gold
          </span>
          <span>
            Roads <b>{built.length}</b>
          </span>
          <span>
            Banner groups <b>{nComp}</b>
          </span>
        </div>
      )}
      {side}
    </>
  );
}

export const level4: LevelConfig = {
  id: 'g4-mst',
  story: (
    <>
      Graphoria lives again — but the Chaos gnawed through the treasury too. To restore Castle Discreta, every settlement must be linked by permanent stone roads.
      <br />
      <br />
      The royal engineers have priced every possible road. Spend as little gold as possible: any coin saved will rebuild the Golden Treasury.
    </>
  ),
  objective: 'Choose roads so that all six settlements are connected, at the lowest total cost.',
  predict: {
    kind: 'edge',
    prompt: 'Before you plan, mark the one road you are certain the cheapest network must include.',
    how: 'Tap a road (or its cost) on the map.',
    correct: (id) => MST.tree.some((t) => t.id === id),
    describe: (id) => `${roadName(id)} (${G.edges.find((e) => e.id === id)!.w} gold)`,
    explain: (
      <>
        The safest choice is the cheapest road of all, <b>Dunmore – Castle Discreta</b> for 2 gold. A single road can never close a loop, and any network that left it out could swap it in for a dearer road and get cheaper. Building greedily, cheapest first and skipping loops, is <b>Kruskal's algorithm</b>, and it always produces the cheapest network.
      </>
    ),
  },
  hints: [
    'You need exactly 5 roads for 6 settlements — any more and there is a loop.',
    'Look at the cost ledger in this panel, sorted cheapest first. Consider roads in that order.',
    'Take a road only if it joins two different banner colours. If it would join two villages that already share a colour, skip it.',
  ],
  exam: {
    prompt: 'In a connected weighted graph where all edge costs are different, the single cheapest edge…',
    options: [
      { id: 'always', text: '…belongs to every minimum spanning tree.' },
      { id: 'maybe', text: '…might be left out if it lies on a cycle.' },
      { id: 'never', text: '…is never needed; only the vertex degrees matter.' },
    ],
    correct: 'always',
    explain: (
      <>
        Divide the vertices into two groups with the cheapest edge's endpoints on opposite sides. That edge is the cheapest of all edges crossing the division, so by the <b>cut property</b> (with distinct costs) it lies in every MST. Kruskal also picks it first — a single edge can never close a cycle.
      </>
    ),
  },
  Experiment,
  discover: () => (
    <div>
      <h3>Why your network is optimal</h3>
      <p>
        A <b>minimum spanning tree</b> connects all vertices with least total weight. Kruskal's algorithm considers roads cheapest-first and keeps each one unless it closes a cycle:
      </p>
      <table className="ledger">
        <tbody>
          {MST.steps.map((s) => (
            <tr key={s.edge.id} style={{ opacity: s.accepted ? 1 : 0.6 }}>
              <td>{roadName(s.edge.id)}</td>
              <td className="num">{s.edge.w}</td>
              <td>{s.accepted ? 'joins two groups' : 'would close a loop'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted">
        Total: <b>{MST.weight} gold</b>. Why it cannot be beaten: if some spanning tree skipped one of these roads <i>e</i>, adding <i>e</i> would create a cycle on which <i>e</i> is not the most expensive road — removing that dearer road gives a cheaper tree (the <b>cycle property</b>).
      </p>
    </div>
  ),
};
