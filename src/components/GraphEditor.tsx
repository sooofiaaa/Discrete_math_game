import { Icon } from '../art/icons';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent as RKE, type MouseEvent as RME, type PointerEvent as RPE } from 'react';
import {
  bridges,
  componentIndex,
  components,
  degree,
  eulerInfo,
  findCycle,
  findEulerTrail,
  findHamiltonianPath,
  hasCycle,
  inDegree,
  isBipartite,
  isConnected,
  isStronglyConnected,
  isTree,
  matchingInfo,
  neighbourhood,
  outDegree,
  shortestPath,
  traceTrail,
  type Edge,
  type Graph,
} from '../math/graph';
import { QUESTS } from '../game/quests';
import { useGame } from '../game/store';
import { BANNER_COLORS } from './GraphBoard';

interface LabVertex {
  id: string;
  x: number;
  y: number;
}
interface LabState {
  vertices: LabVertex[];
  edges: Edge[];
  directed: boolean;
}

const W = 800,
  H = 520,
  R = 18;
const LAB_KEY = 'discreta.lab.v1';

type Tool = 'build' | 'erase' | 'path';
type Highlight = 'none' | 'cycle' | 'euler' | 'hamilton' | 'bridges' | 'matching';

const circle = (n: number, r = 170, cx = W / 2, cy = H / 2 + 10) =>
  Array.from({ length: n }, (_, i) => ({
    id: String.fromCharCode(97 + i),
    x: Math.round(cx + r * Math.sin((2 * Math.PI * i) / n)),
    y: Math.round(cy - r * Math.cos((2 * Math.PI * i) / n)),
  }));
const E = (pairs: string[], directed = false): Edge[] =>
  pairs.map((p) => ({ id: directed ? `${p[0]}->${p[1]}` : [p[0], p[1]].sort().join('-'), u: p[0], v: p[1] }));

const PRESETS: { name: string; make: () => LabState }[] = [
  { name: 'Empty', make: () => ({ vertices: [], edges: [], directed: false }) },
  { name: 'Path P₅', make: () => ({ vertices: circle(5), edges: E(['ab', 'bc', 'cd', 'de']), directed: false }) },
  { name: 'Cycle C₅', make: () => ({ vertices: circle(5), edges: E(['ab', 'bc', 'cd', 'de', 'ea']), directed: false }) },
  { name: 'Star K₁,₅', make: () => ({ vertices: [{ id: 'a', x: W / 2, y: H / 2 + 10 }, ...circle(5).map((v, i) => ({ ...v, id: String.fromCharCode(98 + i) }))], edges: E(['ab', 'ac', 'ad', 'ae', 'af']), directed: false }) },
  { name: 'Complete K₄', make: () => ({ vertices: circle(4, 150), edges: E(['ab', 'ac', 'ad', 'bc', 'bd', 'cd']), directed: false }) },
  { name: 'Complete K₅', make: () => ({ vertices: circle(5), edges: E(['ab', 'ac', 'ad', 'ae', 'bc', 'bd', 'be', 'cd', 'ce', 'de']), directed: false }) },
  {
    name: 'Königsberg-style',
    make: () => ({
      vertices: [
        { id: 'a', x: 400, y: 90 },
        { id: 'b', x: 250, y: 270 },
        { id: 'c', x: 550, y: 270 },
        { id: 'd', x: 400, y: 450 },
      ],
      edges: [
        { id: 'a-b', u: 'a', v: 'b' },
        { id: 'a-b#1', u: 'a', v: 'b' },
        { id: 'b-d', u: 'b', v: 'd' },
        { id: 'b-d#1', u: 'b', v: 'd' },
        { id: 'a-c', u: 'a', v: 'c' },
        { id: 'c-d', u: 'c', v: 'd' },
        { id: 'b-c', u: 'b', v: 'c' },
      ],
      directed: false,
    }),
  },
  {
    // The second fair of the Guild Fair: four guilds (b, c, e, f) share three workshops (j, k, l).
    name: 'Guild fair',
    make: () => ({
      vertices: [...'abcdef'].map((id, i) => ({ id, x: 250, y: 70 + i * 76 })).concat([...'ghijkl'].map((id, i) => ({ id, x: 550, y: 70 + i * 76 }))),
      edges: E(['ag', 'ah', 'bj', 'bk', 'cl', 'cj', 'dh', 'di', 'ek', 'el', 'fj', 'fl']),
      directed: false,
    }),
  },
  { name: 'Directed cycle', make: () => ({ vertices: circle(4, 150), edges: E(['ab', 'bc', 'cd', 'da'], true), directed: true }) },
];

function loadLab(): LabState {
  try {
    const raw = localStorage.getItem(LAB_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  return PRESETS[2].make();
}

function nextId(vs: LabVertex[]) {
  const used = new Set(vs.map((v) => v.id));
  for (let i = 0; i < 26; i++) {
    const c = String.fromCharCode(97 + i);
    if (!used.has(c)) return c;
  }
  for (let i = 1; ; i++) if (!used.has(`v${i}`)) return `v${i}`;
}

/** A spot for a new vertex that keeps clear of the others, searching outwards from the centre. */
function freeSpot(vs: LabVertex[]) {
  const cx = W / 2,
    cy = H / 2 + 10;
  for (let ring = 0; ring < 12; ring++) {
    const steps = Math.max(1, ring * 6);
    for (let k = 0; k < steps; k++) {
      const a = (2 * Math.PI * k) / steps;
      const x = Math.round(cx + ring * 40 * Math.cos(a));
      const y = Math.round(cy + ring * 34 * Math.sin(a));
      if (x < R * 2 || x > W - R * 2 || y < R * 2 || y > H - R * 2) continue;
      if (vs.every((v) => Math.hypot(v.x - x, v.y - y) > 70)) return { x, y };
    }
  }
  return { x: Math.round(cx), y: Math.round(cy) };
}

const isActivate = (e: RKE) => e.key === 'Enter' || e.key === ' ';

export function GraphEditor() {
  const { state: game, dispatch } = useGame();
  const [lab, setLab] = useState<LabState>(loadLab);
  const [tool, setTool] = useState<Tool>('build');
  const [sel, setSel] = useState<string | null>(null);
  const [pathPair, setPathPair] = useState<string[]>([]);
  const [hl, setHl] = useState<Highlight>('none');
  /** Quests only count graphs the player has actually worked on, not untouched presets. */
  const [edited, setEdited] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const addBtn = useRef<HTMLButtonElement>(null);
  /** Read out to screen readers after each keyboard (or mouse) change. */
  const [said, say] = useState('');
  /** Vertex to move keyboard focus to once it is drawn (after adding one, or deleting the focused one). */
  const [focusId, setFocusId] = useState<string | null>(null);
  const drag = useRef<{ id: string; moved: boolean; sx: number; sy: number } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(LAB_KEY, JSON.stringify(lab));
    } catch {
      /* ignore */
    }
  }, [lab]);

  const g: Graph = useMemo(() => ({ vertices: lab.vertices.map((v) => v.id), edges: lab.edges, directed: lab.directed }), [lab]);
  const pos = useMemo(() => Object.fromEntries(lab.vertices.map((v) => [v.id, v])), [lab.vertices]);

  // Quest checks
  useEffect(() => {
    if (!edited) return;
    for (const q of QUESTS) {
      if (!q.check || game.quests.includes(q.id)) continue;
      if (q.check(g)) dispatch({ type: 'completeQuest', id: q.id });
    }
  }, [g, game.quests, dispatch, edited]);

  /* ---------------- analysis ---------------- */
  const n = g.vertices.length;
  const m = g.edges.length;
  const comps = components(g);
  const compIdx = componentIndex(g);
  const connected = isConnected(g);
  const strong = g.directed ? isStronglyConnected(g) : connected;
  const cyclic = hasCycle(g);
  const tree = !g.directed && isTree(g);
  const bip = isBipartite(g);
  const eul = !g.directed ? eulerInfo(g) : null;
  const small = n <= 10;
  const hamCycle = small && n >= 3 ? findHamiltonianPath(g, { cycle: true }) : null;
  const hamPath = small && n > 0 ? findHamiltonianPath(g) : null;
  const bridgeList = !g.directed ? bridges(g) : [];
  const degSeq = g.vertices.map((v) => degree(g, v)).sort((a, b) => b - a);
  const match = !g.directed && m > 0 ? matchingInfo(g) : null;

  const highlighted = useMemo(() => {
    const ids = new Set<string>();
    let walk: string[] | null = null;
    if (hl === 'cycle') walk = findCycle(g);
    if (hl === 'euler' && !g.directed) walk = findEulerTrail(g);
    if (hl === 'hamilton') walk = hamCycle ?? hamPath;
    if (hl === 'bridges') bridgeList.forEach((b) => ids.add(b.id));
    if (hl === 'matching' && match)
      for (const [a, b] of Object.entries(match.matching)) {
        const e = g.edges.find((x) => (x.u === a && x.v === b) || (x.u === b && x.v === a));
        if (e) ids.add(e.id);
      }
    if (tool === 'path' && pathPair.length === 2) walk = shortestPath(g, pathPair[0], pathPair[1])?.path ?? null;
    if (walk) traceTrail(g, walk).used.forEach((e) => ids.add(e.id));
    return { ids, walk };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hl, g, tool, pathPair]);

  /** With the matching highlighted, the crowded group (if any) and the vertices it is joined to. */
  const crowd = new Set(hl === 'matching' ? (match?.crowded ?? []) : []);
  const crowdNeighbours = new Set(crowd.size ? neighbourhood(g, [...crowd]) : []);

  useEffect(() => {
    if (!focusId) return;
    svgRef.current?.querySelector<SVGGElement>(`[data-vid="${focusId}"]`)?.focus();
    setFocusId(null);
  }, [focusId, lab.vertices]);

  /* ---------------- interaction ---------------- */
  const toLocal = (e: { clientX: number; clientY: number }) => {
    const svg = svgRef.current!;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM()!.inverse());
    return { x: Math.max(R, Math.min(W - R, p.x)), y: Math.max(R, Math.min(H - R, p.y)) };
  };

  const addEdge = (a: string, b: string) => {
    setEdited(true);
    setLab((L) => {
      const existing = L.edges.find((e) => (e.u === a && e.v === b) || (!L.directed && e.u === b && e.v === a));
      if (existing) {
        say(`Edge ${a} to ${b} removed.`);
        return { ...L, edges: L.edges.filter((e) => e !== existing) };
      }
      say(`Edge ${a} to ${b} added.`);
      return { ...L, edges: [...L.edges, { id: `e${Math.random().toString(36).slice(2, 9)}`, u: a, v: b }] };
    });
  };

  const onBgClick = (e: RME) => {
    if (tool !== 'build') return;
    if (sel) return setSel(null);
    const p = toLocal(e);
    setEdited(true);
    setLab((L) => ({ ...L, vertices: [...L.vertices, { id: nextId(L.vertices), x: Math.round(p.x), y: Math.round(p.y) }] }));
  };

  const onVertexDown = (e: RPE, id: string) => {
    e.stopPropagation();
    drag.current = { id, moved: false, sx: e.clientX, sy: e.clientY };
    (e.target as Element).setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: RPE) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 4) return;
    d.moved = true;
    const p = toLocal(e);
    setLab((L) => ({ ...L, vertices: L.vertices.map((v) => (v.id === d.id ? { ...v, x: Math.round(p.x), y: Math.round(p.y) } : v)) }));
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.moved) return;
    activate(d.id);
  };

  const removeVertex = (id: string) => {
    setEdited(true);
    setLab((L) => ({ ...L, vertices: L.vertices.filter((v) => v.id !== id), edges: L.edges.filter((e) => e.u !== id && e.v !== id) }));
    setSel(null);
    setPathPair((p) => p.filter((x) => x !== id));
    say(`Vertex ${id} removed.`);
  };

  /** What a click (or Enter) on a vertex does with the current tool. */
  const activate = (id: string) => {
    if (tool === 'erase') return removeVertex(id);
    if (tool === 'path') {
      const next = pathPair.length >= 2 ? [id] : pathPair.includes(id) ? pathPair : [...pathPair, id];
      setPathPair(next);
      if (next.length === 1) say(`Path starts at ${id}. Choose where it ends.`);
      else {
        const sp = shortestPath(g, next[0], next[1]);
        say(sp ? `Shortest path ${sp.path.join(', ')}, length ${sp.distance}.` : `No path from ${next[0]} to ${next[1]}.`);
      }
      return;
    }
    if (!sel) {
      setSel(id);
      say(`Vertex ${id} selected. Choose another vertex to join it, or the same one to cancel.`);
    } else if (sel === id) {
      setSel(null);
      say('Selection cleared.');
    } else {
      addEdge(sel, id);
      setSel(null);
    }
  };

  const addVertex = () => {
    const id = nextId(lab.vertices);
    const p = freeSpot(lab.vertices);
    setEdited(true);
    setLab((L) => ({ ...L, vertices: [...L.vertices, { id, ...p }] }));
    setFocusId(id);
    say(`Vertex ${id} added.`);
  };

  const onVertexKey = (e: RKE, id: string) => {
    const step = e.shiftKey ? 40 : 10;
    const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (move) {
      e.preventDefault();
      setLab((L) => ({
        ...L,
        vertices: L.vertices.map((v) => (v.id === id ? { ...v, x: Math.max(R, Math.min(W - R, v.x + move[0])), y: Math.max(R, Math.min(H - R, v.y + move[1])) } : v)),
      }));
    } else if (isActivate(e)) {
      e.preventDefault();
      activate(id);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      const rest = lab.vertices.filter((v) => v.id !== id);
      removeVertex(id);
      // Keep the keyboard user on the parchment: the next vertex, or the Add button when none are left.
      if (rest.length) setFocusId(rest[Math.min(rest.length - 1, lab.vertices.findIndex((v) => v.id === id))].id);
      else addBtn.current?.focus();
    } else if (e.key === 'Escape' && sel) {
      setSel(null);
      say('Selection cleared.');
    }
  };

  const removeEdge = (id: string) => {
    if (tool !== 'erase' && tool !== 'build') return;
    const edge = lab.edges.find((x) => x.id === id);
    setEdited(true);
    setLab((L) => ({ ...L, edges: L.edges.filter((x) => x.id !== id) }));
    if (edge) say(`Edge ${edge.u} to ${edge.v} removed.`);
  };
  const onEdgeClick = (e: RME, id: string) => {
    e.stopPropagation();
    removeEdge(id);
  };

  /* ---------------- rendering ---------------- */
  const edgeGeom = (e: Edge, i: number) => {
    const a = pos[e.u],
      b = pos[e.v];
    if (!a || !b) return null;
    // parallel edge offset
    const siblings = lab.edges.filter((x) => (x.u === e.u && x.v === e.v) || (x.u === e.v && x.v === e.u));
    const k = siblings.findIndex((x) => x.id === e.id);
    const off = siblings.length > 1 ? (k - (siblings.length - 1) / 2) * 34 : lab.directed && lab.edges.some((x) => x.u === e.v && x.v === e.u) ? 16 : 0;
    const dx = b.x - a.x,
      dy = b.y - a.y,
      len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len,
      ny = dx / len;
    const sign = e.u < e.v ? 1 : -1;
    const cx = (a.x + b.x) / 2 + nx * off * sign,
      cy = (a.y + b.y) / 2 + ny * off * sign;
    if (e.u === e.v) {
      return { d: `M${a.x} ${a.y - R} C${a.x - 40} ${a.y - 80} ${a.x + 40} ${a.y - 80} ${a.x} ${a.y - R}`, mx: a.x, my: a.y - 60, ex: a.x, ey: a.y - R, ang: 90, i };
    }
    // endpoint shortened for arrowheads
    const t = 1 - (R + 3) / len;
    const ex = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * cx + t * t * b.x;
    const ey = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * cy + t * t * b.y;
    const ang = (Math.atan2(b.y - cy, b.x - cx) * 180) / Math.PI;
    const end = lab.directed ? `${ex} ${ey}` : `${b.x} ${b.y}`;
    return { d: `M${a.x} ${a.y} Q${cx} ${cy} ${end}`, mx: (a.x + 2 * cx + b.x) / 4, my: (a.y + 2 * cy + b.y) / 4, ex, ey, ang, i };
  };

  const Prop = ({ ok, label, why }: { ok: boolean | null; label: string; why: string }) => (
    <div className={`prop ${ok ? 'yes' : ok === false ? 'no' : 'na'}`}>
      <div className="prop-head">
        <b>{label}</b>
        <span>{ok === null ? '—' : ok ? 'yes' : 'no'}</span>
      </div>
      <p>{why}</p>
    </div>
  );

  const oddCount = eul?.odd.length ?? 0;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 290px', gap: 18 }} className="lab-grid">
      <div>
        <div className="row" style={{ marginBottom: 8 }}>
          <div className="seg" role="group" aria-label="Tool">
          {(['build', 'erase', 'path'] as Tool[]).map((t) => (
            <button
              key={t}
              className={tool === t ? 'on' : ''}
              aria-pressed={tool === t}
              onClick={() => {
                setTool(t);
                setSel(null);
                setPathPair([]);
              }}
            >
              <Icon name={t === 'build' ? 'build' : t === 'erase' ? 'erase' : 'path'} size={14} /> {t === 'build' ? 'Build' : t === 'erase' ? 'Erase' : 'Shortest path'}
            </button>
          ))}
          </div>
          <button ref={addBtn} className="btn small ghost" onClick={addVertex}>
            + Add vertex
          </button>
          <span className="spacer" />
          <label className="row" style={{ fontSize: '.86rem', cursor: 'pointer', gap: 6 }}>
            <input
              type="checkbox"
              checked={lab.directed}
              onChange={(e) => {
                const directed = e.target.checked;
                setLab((L) => ({
                  ...L,
                  directed,
                  edges: L.edges.map((x, i) => ({ ...x, id: directed ? `${x.u}->${x.v}#${i}` : `${[x.u, x.v].sort().join('-')}#${i}` })),
                }));
                setHl('none');
              }}
            />
            Directed
          </label>
        </div>
        <div style={{ position: 'relative', borderRadius: 6, overflow: 'hidden', border: '1px solid rgba(143,106,44,.6)', background: '#efe2c4', boxShadow: 'inset 0 0 40px rgba(120,80,30,.25)' }}>
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            style={{ width: '100%', display: 'block', touchAction: 'none', cursor: tool === 'build' ? 'crosshair' : 'default' }}
            role="group"
            aria-label={`Graph parchment: ${n} vertices, ${m} edges`}
            onClick={onBgClick}
            onPointerMove={onMove}
            onPointerUp={onUp}
          >
            <defs>
              <pattern id="lab-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M40 0H0V40" fill="none" stroke="#c9b48a" strokeWidth="0.6" />
              </pattern>
              <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0 0L10 5L0 10z" fill="#5a4330" />
              </marker>
              <marker id="arrow-hl" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0 0L10 5L0 10z" fill="#a4493d" />
              </marker>
            </defs>
            <rect width={W} height={H} fill="url(#lab-grid)" />
            {lab.edges.map((e, i) => {
              const geo = edgeGeom(e, i);
              if (!geo) return null;
              const on = highlighted.ids.has(e.id);
              const order = highlighted.walk ? traceTrail(g, highlighted.walk).used.findIndex((x) => x.id === e.id) : -1;
              return (
                <g
                  key={e.id}
                  className="lab-edge"
                  onClick={(ev) => onEdgeClick(ev, e.id)}
                  style={{ cursor: 'pointer' }}
                  // Edges can only be removed, so they take focus only with the tools that remove them.
                  tabIndex={tool === 'path' ? undefined : 0}
                  role={tool === 'path' ? undefined : 'button'}
                  aria-label={`Edge ${e.u} ${lab.directed ? 'to' : 'and'} ${e.v}. Press Enter to remove.`}
                  onKeyDown={(ev) => {
                    if (isActivate(ev) || ev.key === 'Delete' || ev.key === 'Backspace') {
                      ev.preventDefault();
                      removeEdge(e.id);
                      // The edge disappears with the focus, so hand it to one of its ends.
                      setFocusId(e.u);
                    }
                  }}
                >
                  <path d={geo.d} stroke="transparent" strokeWidth="16" fill="none" />
                  <path d={geo.d} className="kbd-ring" strokeWidth="12" fill="none" strokeLinecap="round" />
                  <path
                    d={geo.d}
                    stroke={on ? '#a4493d' : '#5a4330'}
                    strokeWidth={on ? 4.5 : 2.6}
                    fill="none"
                    strokeLinecap="round"
                    markerEnd={lab.directed && e.u !== e.v ? (on ? 'url(#arrow-hl)' : 'url(#arrow)') : undefined}
                  />
                  {on && order >= 0 && hl !== 'bridges' && hl !== 'matching' && (
                    <g transform={`translate(${geo.mx} ${geo.my})`}>
                      <circle r="9" fill="#a4493d" />
                      <text textAnchor="middle" y="3.5" fontSize="10" fill="#fff" fontWeight="700">
                        {order + 1}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
            {sel && tool === 'build' && <circle cx={pos[sel]?.x} cy={pos[sel]?.y} r={R + 8} fill="none" stroke="#c69b52" strokeWidth="2" strokeDasharray="5 4" className="anim-pulse" />}
            {lab.vertices.map((v) => {
              const d = lab.directed ? `${inDegree(g, v.id)}/${outDegree(g, v.id)}` : String(degree(g, v.id));
              const col = BANNER_COLORS[compIdx[v.id] % BANNER_COLORS.length];
              const inPath = pathPair.includes(v.id);
              return (
                <g
                  key={v.id}
                  data-vid={v.id}
                  className="lab-vertex"
                  transform={`translate(${v.x} ${v.y})`}
                  onPointerDown={(e) => onVertexDown(e, v.id)}
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => onVertexKey(e, v.id)}
                  style={{ cursor: 'grab' }}
                  tabIndex={0}
                  role="button"
                  aria-label={`Vertex ${v.id}, degree ${d}${sel === v.id ? ', selected' : ''}${inPath ? ', path end' : ''}${crowd.has(v.id) ? ', in the crowded group' : ''}`}
                >
                  <circle r={R + 9} className="kbd-ring" fill="none" strokeWidth="3" />
                  {crowd.has(v.id) && <circle r={R + 7} fill="none" stroke="#a4493d" strokeWidth="3" />}
                  {crowdNeighbours.has(v.id) && <circle r={R + 7} fill="none" stroke="#a4493d" strokeWidth="2" strokeDasharray="4 4" />}
                  <circle r={R + 3} fill={col} opacity="0.35" />
                  <circle r={R} fill={inPath ? '#e2bf78' : '#f6ecd6'} stroke={sel === v.id ? '#c69b52' : '#203d32'} strokeWidth={sel === v.id ? 3 : 2} />
                  <text textAnchor="middle" y="5" fontFamily="Cinzel" fontWeight="700" fontSize="15" fill="#203d32">
                    {v.id}
                  </text>
                  <g transform={`translate(${R - 2} ${-R + 2})`}>
                    <rect x={-1} y={-9} width={lab.directed ? 26 : 16} height="15" rx="7" fill={!lab.directed && degree(g, v.id) % 2 ? '#a4493d' : '#315c46'} />
                    <text x={lab.directed ? 12 : 7} y="2.5" textAnchor="middle" fontSize="10" fontWeight="700" fill="#f3e8d0">
                      {d}
                    </text>
                  </g>
                </g>
              );
            })}
            {n === 0 && (
              <text x={W / 2} y={H / 2} textAnchor="middle" fontFamily="Cormorant Garamond" fontStyle="italic" fontSize="22" fill="#8f6a2c">
                Click anywhere on the parchment, or use Add vertex, to place a vertex.
              </text>
            )}
          </svg>
        </div>
        <p className="muted" style={{ margin: '6px 0' }}>
          {tool === 'build' && 'Click empty parchment to add a vertex · click two vertices to add (or remove) an edge · drag to move · click an edge to delete it. Shields show degree' + (lab.directed ? ' (in/out).' : ' — red means odd.')}
          {tool === 'erase' && 'Click a vertex or edge to remove it.'}
          {tool === 'path' &&
            (pathPair.length < 2
              ? 'Click two vertices to find a shortest path between them.'
              : (() => {
                  const sp = shortestPath(g, pathPair[0], pathPair[1]);
                  return sp ? `Shortest path ${sp.path.join(' → ')} has length ${sp.distance}.` : `No path from ${pathPair[0]} to ${pathPair[1]} — they lie in different components.`;
                })())}
        </p>
        <p className="muted kbd-hint">
          Keyboard: Tab to a vertex or edge · Enter acts like a click · arrow keys move a vertex (Shift for bigger steps) · Delete removes · Esc clears the selection.
        </p>
        <p className="sr-only" aria-live="polite">
          {said}
        </p>
        <div className="presets">
          <span className="muted">Start from</span>
          {PRESETS.map((p) => (
            <button
              key={p.name}
              className="text-btn"
              onClick={() => {
                setLab(p.make());
                setEdited(false);
                setSel(null);
                setHl('none');
                setPathPair([]);
              }}
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3>Properties</h3>
        <p className="lab-counts">
          <span className="math">|V| = {n}</span> · <span className="math">|E| = {m}</span> · {comps.length} component{comps.length === 1 ? '' : 's'}
        </p>
        {!g.directed && (
          <div className="muted" style={{ fontSize: '.8rem', marginBottom: 4 }}>
            Degrees ({degSeq.join(', ') || '—'}) sum to {degSeq.reduce((a, b) => a + b, 0)} = 2·{m}. Odd-degree vertices: {oddCount}.
          </div>
        )}
        <Prop
          ok={n === 0 ? null : g.directed ? strong : connected}
          label={g.directed ? 'Strongly connected' : 'Connected'}
          why={
            g.directed
              ? strong
                ? 'Every vertex can reach every other following the arrows.'
                : connected
                  ? 'Weakly connected only: ignoring arrows it is one piece, but some vertex cannot reach another along arrows.'
                  : `It falls into ${comps.length} pieces even ignoring direction.`
              : connected
                ? 'There is a path between every pair of vertices.'
                : `${comps.length} components (shown by halo colour). ${n > 0 && m < n - 1 ? `At least ${n - 1} edges are needed to connect ${n} vertices.` : ''}`
          }
        />
        <Prop ok={n === 0 ? null : !cyclic} label="Acyclic (no cycles)" why={cyclic ? 'Contains a cycle — try "Show a cycle" below.' : g.directed ? 'No directed cycle: a DAG.' : `A forest: exactly |V| − components = ${n - comps.length} edges.`} />
        {!g.directed && (
          <Prop
            ok={n === 0 ? null : tree}
            label="Tree"
            why={tree ? `Connected and acyclic with ${m} = ${n} − 1 edges. Every edge is a bridge.` : connected ? `Connected but has ${m} edges, not ${n - 1}: there is a cycle.` : cyclic ? 'Neither connected nor acyclic.' : 'Acyclic but disconnected — a forest, not a tree.'}
          />
        )}
        <Prop ok={n === 0 ? null : bip} label="Bipartite" why={bip ? 'Vertices split into two groups with every edge between groups (no odd cycle).' : 'Contains an odd cycle, so two colours are not enough.'} />
        {eul && (
          <Prop
            ok={m === 0 ? null : eul.hasTrail}
            label={eul.hasCircuit ? 'Euler circuit' : 'Euler trail'}
            why={
              !eul.edgeConnected
                ? 'The edges are not all in one component.'
                : eul.hasCircuit
                  ? 'Every degree is even — a closed walk can use each edge once.'
                  : eul.hasTrail
                    ? `Exactly two odd vertices (${eul.odd.join(', ')}) — a trail must start at one and end at the other.`
                    : `${oddCount} odd vertices — an Euler trail allows at most 2.`
            }
          />
        )}
        <Prop
          ok={!small || n < 1 ? null : !!(hamCycle || hamPath)}
          label={hamCycle ? 'Hamiltonian cycle' : 'Hamiltonian path'}
          why={!small ? 'Too many vertices to search quickly (> 10).' : hamCycle ? `Cycle through every vertex: ${hamCycle.join(' → ')}.` : hamPath ? `Path through every vertex: ${hamPath.join(' → ')} (no cycle).` : 'No route visits every vertex exactly once.'}
        />
        {!g.directed && (
          <Prop
            ok={match ? match.perfect : null}
            label="Perfect matching"
            why={
              m === 0
                ? 'No edges to pair vertices with.'
                : !match
                  ? 'Matchings here are studied in bipartite graphs, and this one has an odd cycle.'
                  : match.perfect
                    ? `${match.size} edges pair off all ${n} vertices.`
                    : match.crowded
                      ? `The largest matching has ${match.size} edges and leaves ${n - 2 * match.size} unpaired. ${match.crowded.join(', ')} have only ${neighbourhood(g, match.crowded).join(', ')} as neighbours: ${match.crowded.length} vertices, ${neighbourhood(g, match.crowded).length} partners (Hall’s theorem).`
                      : `The largest matching has ${match.size} edges.`
            }
          />
        )}
        {!g.directed && <Prop ok={m === 0 ? null : bridgeList.length === 0} label="Bridgeless" why={bridgeList.length ? `${bridgeList.length} bridge(s): removing one disconnects the graph.` : 'Every edge lies on a cycle.'} />}

        <h3 style={{ marginTop: 14 }}>Highlight</h3>
        <div className="seg wrap" role="group" aria-label="Highlight" style={{ marginTop: 6 }}>
          {(
            [
              ['none', 'None'],
              ['cycle', 'A cycle'],
              ['euler', 'Euler trail'],
              ['hamilton', 'Hamilton route'],
              ['bridges', 'Bridges'],
              ['matching', 'Matching'],
            ] as [Highlight, string][]
          )
            .filter(([k]) => !(g.directed && (k === 'euler' || k === 'bridges' || k === 'matching')))
            .map(([k, label]) => (
              <button key={k} className={hl === k ? 'on' : ''} aria-pressed={hl === k} onClick={() => setHl(k)}>
                {label}
              </button>
            ))}
        </div>
        {hl !== 'none' && highlighted.ids.size === 0 && <p className="muted">Nothing to highlight for this graph.</p>}
        {hl === 'matching' && crowd.size > 0 && <p className="muted">Solid rings: a crowded group. Dashed rings: every vertex it is joined to.</p>}
      </div>
    </div>
  );
}
