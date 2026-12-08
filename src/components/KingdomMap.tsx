import { useCallback, useEffect, useRef, useState, type PointerEvent as RPE, type ReactNode, type WheelEvent as RWE } from 'react';
import { Alchemy, ArtDefs, Bird, Castle, Cloud, Crystal, Field, Hill, Mountain, Obelisk, Pine, Ship, Temple, Tree, TwistTower, Village, rng, smoothPath } from '../art/sprites';
import { REGIONS, type RegionId } from '../game/regions';
import { isRegionUnlocked, regionProgress } from '../game/state';
import { useGame } from '../game/store';

const W = 1600;
const H = 1000;

/* Region geography (in map coordinates) */
const REGION_SHAPES: Record<RegionId, { path: [number, number][]; label: [number, number]; focus: [number, number, number, number] }> = {
  graphoria: {
    path: [
      [250, 470],
      [430, 430],
      [640, 450],
      [880, 520],
      [930, 680],
      [860, 850],
      [620, 900],
      [380, 880],
      [230, 780],
      [190, 620],
    ],
    label: [575, 455],
    focus: [170, 410, 800, 520],
  },
  permutopia: {
    path: [
      [150, 200],
      [330, 150],
      [560, 190],
      [640, 330],
      [600, 440],
      [430, 430],
      [250, 470],
      [140, 380],
    ],
    label: [390, 230],
    focus: [120, 130, 560, 360],
  },
  fieldlands: {
    path: [
      [560, 190],
      [760, 110],
      [990, 120],
      [1060, 240],
      [980, 360],
      [800, 400],
      [640, 330],
    ],
    label: [820, 170],
    focus: [540, 90, 540, 330],
  },
  symmetria: {
    path: [
      [990, 120],
      [1240, 150],
      [1450, 260],
      [1470, 440],
      [1300, 520],
      [1080, 500],
      [980, 360],
      [1060, 240],
    ],
    label: [1230, 230],
    focus: [960, 120, 540, 420],
  },
  ringheim: {
    path: [
      [1080, 500],
      [1300, 520],
      [1470, 440],
      [1490, 660],
      [1380, 850],
      [1120, 880],
      [930, 680],
      [880, 520],
      [980, 360],
    ],
    label: [1190, 600],
    focus: [880, 470, 620, 430],
  },
  codeholm: {
    path: [
      [58, 892],
      [112, 858],
      [182, 864],
      [218, 908],
      [196, 960],
      [126, 984],
      [70, 958],
    ],
    label: [138, 812],
    focus: [4, 780, 260, 230],
  },
  arcanum: {
    path: [
      [1322, 902],
      [1378, 870],
      [1448, 874],
      [1496, 908],
      [1482, 958],
      [1414, 984],
      [1344, 968],
    ],
    label: [1410, 812],
    focus: [1266, 780, 280, 230],
  },
};

const COAST: [number, number][] = [
  [120, 220],
  [260, 140],
  [470, 150],
  [640, 110],
  [800, 80],
  [1020, 95],
  [1250, 120],
  [1460, 220],
  [1530, 420],
  [1520, 650],
  [1420, 860],
  [1180, 930],
  [900, 900],
  [640, 935],
  [380, 915],
  [200, 820],
  [120, 640],
  [80, 420],
];

const coastD = smoothPath(COAST, true);

/** Scatter helpers */
function scatter(seed: number, n: number, box: [number, number, number, number], inside: (x: number, y: number) => boolean) {
  const r = rng(seed);
  const out: { x: number; y: number; s: number; k: number }[] = [];
  let tries = 0;
  while (out.length < n && tries++ < n * 20) {
    const x = box[0] + r() * box[2];
    const y = box[1] + r() * box[3];
    if (!inside(x, y)) continue;
    out.push({ x, y, s: 0.7 + r() * 0.5, k: Math.floor(r() * 3) });
  }
  return out.sort((a, b) => a.y - b.y);
}

function pointInPoly(x: number, y: number, poly: [number, number][]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i],
      [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

const GRAPH_TREES = scatter(21, 46, [190, 450, 740, 450], (x, y) => {
  if (!pointInPoly(x, y, REGION_SHAPES.graphoria.path)) return false;
  const keep: [number, number][] = [
    [330, 560],
    [430, 690],
    [620, 610],
    [760, 720],
    [520, 790],
    [300, 760],
    [700, 520],
  ];
  return keep.every(([kx, ky]) => Math.hypot(kx - x, ky - y) > 62) && Math.abs(x - (500 + (y - 600) * 0.3)) > 26;
});
const PERM_TREES = scatter(22, 18, [150, 160, 480, 290], (x, y) => pointInPoly(x, y, REGION_SHAPES.permutopia.path) && Math.hypot(x - 390, y - 300) > 110);
const RING_TREES = scatter(23, 18, [900, 500, 580, 380], (x, y) => pointInPoly(x, y, REGION_SHAPES.ringheim.path) && Math.hypot(x - 1190, y - 700) > 150);
const SYM_TREES = scatter(24, 14, [1000, 140, 460, 360], (x, y) => pointInPoly(x, y, REGION_SHAPES.symmetria.path) && Math.hypot(x - 1240, y - 360) > 150);

/* Graphoria village positions on the world map (match GraphoriaTerrain layout, scaled) */
const MAP_VILLAGES = [
  { id: 'A', x: 330, y: 560, roof: '#a4493d' },
  { id: 'T', x: 430, y: 500, roof: '#59466d' },
  { id: 'D', x: 760, y: 560, roof: '#3f6f8a' },
  { id: 'E', x: 760, y: 760, roof: '#b0703a' },
  { id: 'B', x: 330, y: 760, roof: '#7a5a8a' },
];
const MAP_CASTLE = { x: 620, y: 655 };
const MAP_ROADS: Record<string, [string, string][]> = {
  'g1-connect': [
    ['A', 'T'],
    ['A', 'B'],
    ['B', 'E'],
    ['E', 'D'],
  ],
  'g2-euler': [['T', 'C']],
  'g4-mst': [
    ['D', 'C'],
    ['A', 'C'],
  ],
};
const mapPt = (id: string) => (id === 'C' ? MAP_CASTLE : MAP_VILLAGES.find((v) => v.id === id)!);
const MAP_RIVER: [number, number][] = [
  [600, 440],
  [560, 520],
  [520, 600],
  [540, 680],
  [500, 780],
  [520, 920],
];

interface Props {
  onOpenRegion: (id: RegionId) => void;
  onLockedRegion: (id: RegionId) => void;
}

type VB = [number, number, number, number];

/** Fit a requested view to the screen's shape, keeping its centre, and keep it over the map. */
function fitView(v: VB, a: number): VB {
  const cx = v[0] + v[2] / 2;
  const cy = v[1] + v[3] / 2;
  const maxW = Math.max(W * 1.1, H * 1.1 * a);
  const w = Math.max(360, Math.min(maxW, Math.max(v[2], v[3] * a)));
  const h = w / a;
  const place = (lo: number, hi: number, size: number, c: number) => (size >= hi - lo ? (lo + hi) / 2 - size / 2 : Math.max(lo, Math.min(hi - size, c - size / 2)));
  return [place(-120, W + 120, w, cx), place(-120, H + 120, h, cy), w, h];
}

/** The resting view: the whole island on wide screens; on tall screens, a readable strip centred on Graphoria. */
function homeView(a: number): VB {
  if (a >= 1) return fitView([0, 0, W, H], a);
  const w = Math.min(W, H * 1.5 * a);
  const h = w / a;
  return fitView([570 - w / 2, 640 - h / 2, w, h], a);
}

const screenAspect = () => (window.innerHeight ? window.innerWidth / window.innerHeight : 1.6);

export function KingdomMap({ onOpenRegion, onLockedRegion }: Props) {
  const { state } = useGame();
  const [aspect, setAspect] = useState(screenAspect);
  const [vb, setVb] = useState<VB>(() => homeView(screenAspect()));
  const anim = useRef<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ x: number; y: number; vb: VB; moved: boolean } | null>(null);
  const [dragging, setDragging] = useState(false);
  // Keep the view the same shape as the screen, so there is never letterboxing.
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth && el.clientHeight) setAspect(el.clientWidth / el.clientHeight);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => setVb(homeView(aspect)), [aspect]);

  const animateTo = useCallback((target: VB, done?: () => void) => {
    if (anim.current) cancelAnimationFrame(anim.current);
    const start = performance.now();
    let from: VB = [0, 0, W, H];
    setVb((cur) => ((from = cur), cur));
    const dur = 650;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / dur);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      setVb(from.map((f, i) => f + (target[i] - f) * e) as VB);
      if (k < 1) anim.current = requestAnimationFrame(step);
      else done?.();
    };
    anim.current = requestAnimationFrame(step);
  }, []);

  useEffect(() => () => void (anim.current && cancelAnimationFrame(anim.current)), []);

  const clampVb = (v: VB): VB => fitView(v, aspect);

  const toMap = (clientX: number, clientY: number) => {
    const svg = svgRef.current!;
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const m = svg.getScreenCTM()!.inverse();
    const p = pt.matrixTransform(m);
    return [p.x, p.y];
  };

  const onWheel = (e: RWE) => {
    const [mx, my] = toMap(e.clientX, e.clientY);
    const f = e.deltaY > 0 ? 1.12 : 1 / 1.12;
    setVb((v) => clampVb([mx - (mx - v[0]) * f, my - (my - v[1]) * f, v[2] * f, v[3] * f]));
  };

  const zoomBy = (f: number) => setVb((v) => clampVb([v[0] + (v[2] * (1 - f)) / 2, v[1] + (v[3] * (1 - f)) / 2, v[2] * f, v[3] * f]));

  const onDown = (e: RPE) => {
    drag.current = { x: e.clientX, y: e.clientY, vb, moved: false };
  };
  const onMove = (e: RPE) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x,
      dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 5) return;
    if (!d.moved) {
      d.moved = true;
      setDragging(true);
      (e.target as Element).setPointerCapture?.(e.pointerId);
    }
    const svg = svgRef.current!;
    const scale = d.vb[2] / svg.clientWidth;
    const s = Math.max(scale, d.vb[3] / svg.clientHeight);
    setVb(clampVb([d.vb[0] - dx * s, d.vb[1] - dy * s, d.vb[2], d.vb[3]]));
  };
  const onUp = () => {
    setTimeout(() => {
      drag.current = null;
      setDragging(false);
    }, 0);
  };

  const clickRegion = (id: RegionId) => {
    if (drag.current?.moved) return;
    const f = REGION_SHAPES[id].focus;
    const unlocked = isRegionUnlocked(state, id);
    const region = REGIONS.find((r) => r.id === id)!;
    if (unlocked && region.playable) animateTo(clampVb(f), () => onOpenRegion(id));
    else {
      animateTo(clampVb([f[0] - 100, f[1] - 60, f[2] + 200, f[3] + 120]));
      onLockedRegion(id);
    }
  };

  const restored = !!state.levels['g1-connect'];
  const castleUp = state.buildings.castle > 0;

  return (
    <>
      <svg
        ref={svgRef}
        className={`map-svg ${dragging ? 'dragging' : ''}`}
        viewBox={vb.join(' ')}
        preserveAspectRatio="xMidYMid meet"
        onWheel={onWheel}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerLeave={onUp}
        role="application"
        aria-label="Map of the Kingdom of Discreta"
      >
        <ArtDefs />
        {/* Sea */}
        <rect x={-2000} y={-2400} width={W + 4000} height={H + 4800} fill="url(#sea)" />
        <rect x={-400} y={-1400} width={W + 800} height={H + 2800} filter="url(#paper)" fill="#fff" />
        {Array.from({ length: 26 }, (_, i) => {
          const r = rng(100 + i);
          const x = r() * W,
            y = r() * H;
          return <path key={i} d={`M${x} ${y} q8 -5 16 0 t16 0`} stroke="#dbe9ee" strokeWidth="1.4" fill="none" opacity="0.55" className="anim-shimmer" style={{ animationDelay: `${(i % 7) * 0.4}s` }} />;
        })}
        <Ship x={1220} y={968} s={1.1} />
        <Ship x={300} y={975} s={0.9} />

        {/* Continent */}
        <g filter="url(#wobble)">
          <path d={coastD} fill="#cdbf95" transform="translate(0 10)" opacity="0.6" />
          <path d={coastD} fill="#e2d3a8" stroke="#8f6a2c" strokeWidth="3" />
          <path d={coastD} fill="#a8b679" transform="translate(0 0) scale(1)" style={{ transform: 'scale(0.985)', transformOrigin: '800px 500px' }} />
        </g>
        <path d={coastD} fill="none" stroke="#5f8797" strokeWidth="1.5" opacity="0.5" transform="translate(800 500) scale(1.025) translate(-800 -500)" strokeDasharray="4 6" />

        {/* Region grounds */}
        <g filter="url(#wobble)">
          <path d={smoothPath(REGION_SHAPES.permutopia.path, true)} fill="#c8b07a" opacity="0.75" />
          <path d={smoothPath(REGION_SHAPES.fieldlands.path, true)} fill="#a9b8b9" opacity="0.8" />
          <path d={smoothPath(REGION_SHAPES.symmetria.path, true)} fill="#a99ab6" opacity="0.7" />
          <path d={smoothPath(REGION_SHAPES.ringheim.path, true)} fill="#b9b27b" opacity="0.65" />
          <path d={smoothPath(REGION_SHAPES.graphoria.path, true)} fill="#93ae68" opacity="0.9" />
        </g>
        <g filter="url(#blur-l)" opacity="0.55">
          <ellipse cx="560" cy="650" rx="220" ry="140" fill="#a9c07a" />
          <ellipse cx="820" cy="220" rx="150" ry="80" fill="#d4e6ea" />
          <ellipse cx="1230" cy="330" rx="160" ry="90" fill="#bba9cc" />
          <ellipse cx="1190" cy="700" rx="170" ry="110" fill="#d3c486" />
          <ellipse cx="380" cy="300" rx="140" ry="80" fill="#dcc08a" />
        </g>

        {/* ---------- Codeholm (a fortress isle off the south-west coast) ---------- */}
        <g filter="url(#wobble)">
          <path d={smoothPath(REGION_SHAPES.codeholm.path, true)} fill="#cdbf95" transform="translate(0 8)" opacity="0.6" />
          <path d={smoothPath(REGION_SHAPES.codeholm.path, true)} fill="#e2d3a8" stroke="#8f6a2c" strokeWidth="3" />
          <path d={smoothPath(REGION_SHAPES.codeholm.path, true)} fill="#9fae8a" style={{ transform: 'scale(0.9)', transformOrigin: '137px 922px' }} />
        </g>
        <RegionGroup id="codeholm" onClick={clickRegion}>
          <Lighthouse x={166} y={944} lit={isRegionUnlocked(state, 'codeholm') && !!state.levels['c1-lanterns']} />
          <path d="M86 946 h44 v-22 h-8 v8 h-8 v-8 h-8 v8 h-8 v-8 h-12Z" fill="#b9ad94" stroke="#6e5f48" strokeWidth="1.5" />
          {[92, 104, 116].map((x, i) => (
            <circle key={x} cx={x} cy={914 - (i % 2) * 4} r="3" fill={isRegionUnlocked(state, 'codeholm') ? '#f3d27a' : '#8a8478'} />
          ))}
        </RegionGroup>

        {/* ---------- Arcanum (a walled isle off the south-east coast) ---------- */}
        <g filter="url(#wobble)">
          <path d={smoothPath(REGION_SHAPES.arcanum.path, true)} fill="#cdbf95" transform="translate(0 8)" opacity="0.6" />
          <path d={smoothPath(REGION_SHAPES.arcanum.path, true)} fill="#e2d3a8" stroke="#8f6a2c" strokeWidth="3" />
          <path d={smoothPath(REGION_SHAPES.arcanum.path, true)} fill="#a39a86" style={{ transform: 'scale(0.9)', transformOrigin: '1410px 925px' }} />
        </g>
        <RegionGroup id="arcanum" onClick={clickRegion}>
          <Keep x={1412} y={950} lit={isRegionUnlocked(state, 'arcanum') && !!state.levels['a1-stair']} />
        </RegionGroup>

        {/* ---------- Fieldlands (mountain plateau with great crystals) ---------- */}
        <RegionGroup id="fieldlands" onClick={clickRegion}>
          <Mountain x={640} y={250} s={1.1} />
          <Mountain x={760} y={220} s={1.35} />
          <Mountain x={940} y={230} s={1.2} />
          <Mountain x={1010} y={300} s={0.9} tone={1} />
          <Mountain x={700} y={330} s={0.8} tone={2} />
          <Crystal x={830} y={300} s={1.5} dim={!isRegionUnlocked(state, 'fieldlands')} />
          <Crystal x={880} y={330} s={0.9} color="#b9a6e0" dim={!isRegionUnlocked(state, 'fieldlands')} />
          <Crystal x={780} y={345} s={0.8} color="#a8e0cf" dim={!isRegionUnlocked(state, 'fieldlands')} />
          <Pine x={660} y={360} s={0.9} snow />
          <Pine x={960} y={350} s={0.9} snow />
        </RegionGroup>

        {/* ---------- Permutopia ---------- */}
        <RegionGroup id="permutopia" onClick={clickRegion}>
          {PERM_TREES.map((t, i) => (
            <Tree key={i} x={t.x} y={t.y} s={t.s * 0.9} hue={2} />
          ))}
          <TwistTower x={330} y={300} s={1.1} tilt={-8} />
          <TwistTower x={390} y={330} s={1.4} tilt={6} />
          <TwistTower x={450} y={295} s={1} tilt={-4} />
          <TwistTower x={510} y={340} s={0.8} tilt={10} />
          <g style={{ transformOrigin: '400px 300px', animation: 'chaos-swirl 30s linear infinite' }}>
            <path d="M330 340 A80 30 0 0 1 480 300" stroke="#8f6a2c" strokeWidth="2" strokeDasharray="4 6" fill="none" opacity="0.6" />
          </g>
          <Field x={250} y={360} w={60} h={24} color="#d2a86a" rot={20} />
          <Field x={540} y={250} w={50} h={20} color="#d8b77d" rot={-30} />
        </RegionGroup>

        {/* ---------- Symmetria ---------- */}
        <RegionGroup id="symmetria" onClick={clickRegion}>
          {SYM_TREES.map((t, i) => (
            <Pine key={i} x={t.x} y={t.y} s={t.s * 0.85} />
          ))}
          <Mountain x={1380} y={290} s={0.9} tone={1} />
          <Temple x={1240} y={380} s={1.4} glow={isRegionUnlocked(state, 'symmetria')} />
          <Obelisk x={1150} y={400} s={0.9} />
          <Obelisk x={1330} y={400} s={0.9} />
          <Temple x={1120} y={300} s={0.7} />
          <Temple x={1360} y={460} s={0.7} />
          <g transform="translate(1240 450)" opacity="0.7">
            <polygon points="0,-26 25,-8 15,22 -15,22 -25,-8" fill="none" stroke="#e6dcc6" strokeWidth="2" />
            <polygon points="0,-12 11,-4 7,10 -7,10 -11,-4" fill="none" stroke="#c69b52" strokeWidth="1.4" />
          </g>
        </RegionGroup>

        {/* ---------- Ringheim ---------- */}
        <RegionGroup id="ringheim" onClick={clickRegion}>
          {RING_TREES.map((t, i) => (
            <Tree key={i} x={t.x} y={t.y} s={t.s * 0.9} hue={1} />
          ))}
          <Alchemy x={1190} y={680} s={1.6} />
          <Alchemy x={1340} y={760} s={0.9} />
          <Alchemy x={1060} y={760} s={0.8} />
          <g transform="translate(1190 760)">
            <circle r="40" fill="none" stroke="#5f8c86" strokeWidth="3" strokeDasharray="6 8" style={{ animation: 'chaos-swirl 20s linear infinite' }} />
            {Array.from({ length: 6 }, (_, i) => (
              <circle key={i} cx={40 * Math.cos((i * Math.PI) / 3)} cy={40 * Math.sin((i * Math.PI) / 3) * 0.5} r="5" fill="#c69b52" />
            ))}
          </g>
          <Hill x={1400} y={600} s={1.2} color="#a9a06a" />
        </RegionGroup>

        {/* ---------- Graphoria ---------- */}
        <RegionGroup id="graphoria" onClick={clickRegion}>
          <Hill x={420} y={620} s={1.4} color="#87a35f" />
          <Hill x={700} y={820} s={1.3} color="#89a560" />
          <path d={smoothPath(MAP_RIVER)} stroke="#6b8ea0" strokeWidth="18" fill="none" strokeLinecap="round" />
          <path d={smoothPath(MAP_RIVER)} stroke="url(#river)" strokeWidth="13" fill="none" strokeLinecap="round" />
          <path d={smoothPath(MAP_RIVER)} stroke="#d8ecf1" strokeWidth="1.5" strokeDasharray="5 20" fill="none" className="anim-flow" />
          <Field x={260} y={620} w={50} h={20} rot={-10} />
          <Field x={680} y={600} w={44} h={18} color="#bba95e" rot={8} />
          <Field x={840} y={700} w={50} h={20} color="#c9b56a" rot={-6} />
          {GRAPH_TREES.map((t, i) => (i % 4 === 0 ? <Pine key={i} x={t.x} y={t.y} s={t.s * 0.85} /> : <Tree key={i} x={t.x} y={t.y} s={t.s * 0.85} hue={t.k} />))}
          {/* restored roads appear on the world map */}
          {Object.entries(MAP_ROADS).flatMap(([lvl, roads]) =>
            state.levels[lvl as keyof typeof state.levels]
              ? roads.map(([a, b]) => {
                  const p = mapPt(a),
                    q = mapPt(b);
                  return (
                    <g key={lvl + a + b}>
                      <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#7c5f3c" strokeWidth="7" strokeLinecap="round" />
                      <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#d2b585" strokeWidth="3.5" strokeLinecap="round" />
                    </g>
                  );
                })
              : [],
          )}
          {MAP_VILLAGES.map((v) => (
            <Village key={v.id} x={v.x} y={v.y} s={0.9} roof={v.roof} ruined={!restored} seed={v.id.charCodeAt(0)} />
          ))}
          <Castle x={MAP_CASTLE.x} y={MAP_CASTLE.y} s={0.85} ruined={!castleUp} />
          {!restored && (
            <g className="anim-bob">
              <circle cx={MAP_CASTLE.x} cy={MAP_CASTLE.y - 110} r="22" fill="url(#gold-glow)" className="anim-pulse" />
              <text x={MAP_CASTLE.x} y={MAP_CASTLE.y - 102} textAnchor="middle" fontSize="26" fontFamily="Cinzel" fontWeight="700" fill="#6e5020">
                !
              </text>
            </g>
          )}
        </RegionGroup>

        {/* Chaos over locked regions */}
        {REGIONS.filter((r) => !isRegionUnlocked(state, r.id)).map((r) => (
          <ChaosFog key={r.id} id={r.id} />
        ))}

        {/* Banners */}
        {REGIONS.map((r) => {
          const [lx, ly] = REGION_SHAPES[r.id].label;
          const unlocked = isRegionUnlocked(state, r.id);
          const prog = regionProgress(state, r.id);
          return (
            <g key={r.id} transform={`translate(${lx} ${ly})`} className="region-hit" onClick={() => clickRegion(r.id)}>
              <g className="region-banner" filter="url(#shadow)">
                <path d="M-112 -22 H112 L100 0 L112 22 H-112 L-100 0Z" fill={unlocked ? '#e8d8b8' : '#b9b0a0'} stroke={unlocked ? '#8f6a2c' : '#59466d'} strokeWidth="2" />
                <path d="M-104 -16 H104 M-104 16 H104" stroke={unlocked ? '#c69b52' : '#77766c'} strokeWidth="0.8" />
                <text textAnchor="middle" y="1" fontFamily="Cinzel" fontWeight="700" fontSize="20" fill={unlocked ? '#203d32' : '#3f3150'} letterSpacing="2">
                  {r.name.toUpperCase()}
                </text>
                <text textAnchor="middle" y="14" fontFamily="Cormorant Garamond" fontStyle="italic" fontSize="12" fill={unlocked ? '#5a4c38' : '#3f3150'}>
                  {r.subject}
                </text>
                {unlocked && r.playable ? (
                  <g transform="translate(0 34)">
                    <rect x="-50" y="-4" width="100" height="8" rx="4" fill="#203d32" stroke="#c69b52" />
                    <rect x="-48" y="-2" width={96 * prog} height="4" rx="2" fill="#e2bf78" />
                  </g>
                ) : (
                  <g transform="translate(0 38)">
                    <circle r="13" fill="#59466d" stroke="#c69b52" strokeWidth="1.5" />
                    <path d="M-5 -1 v-3 a5 5 0 0 1 10 0 v3 M-7 -1 h14 v9 h-14z" fill="none" stroke="#e8d8b8" strokeWidth="1.8" />
                  </g>
                )}
              </g>
            </g>
          );
        })}

        {/* Ambient life */}
        <g className="anim-drift">
          <Bird x={300} y={420} />
          <Bird x={318} y={410} delay={0.4} />
          <Bird x={1000} y={560} delay={0.2} />
        </g>
        <g style={{ animation: 'drift-slow 120s linear infinite' }} opacity="0.85">
          <Cloud x={0} y={140} s={1.4} />
          <Cloud x={-600} y={620} s={1.1} />
        </g>
        <g style={{ animation: 'drift-slow 160s linear infinite', animationDelay: '-80s' }} opacity="0.75">
          <Cloud x={0} y={420} s={1.2} />
          <Cloud x={-900} y={860} s={1.5} />
        </g>

        {/* Compass rose */}
        <g transform="translate(1440 150)" opacity="0.85">
          <circle r="44" fill="#e8d8b8" stroke="#8f6a2c" strokeWidth="2" />
          <circle r="36" fill="none" stroke="#c69b52" strokeWidth="1" />
          <path d="M0 -40 L7 0 L0 40 L-7 0Z" fill="#203d32" />
          <path d="M-40 0 L0 7 L40 0 L0 -7Z" fill="#8f6a2c" />
          <path d="M0 -40 L7 0 L0 0Z" fill="#c69b52" />
          <text y="-48" textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="14" fill="#203d32">
            N
          </text>
        </g>
      </svg>
      <div className="map-vignette" aria-hidden />
      <div className="map-controls">
        <button onClick={() => zoomBy(0.8)} aria-label="Zoom in">
          +
        </button>
        <button onClick={() => zoomBy(1.25)} aria-label="Zoom out">
          −
        </button>
        <button onClick={() => animateTo(homeView(aspect))} aria-label="Show whole kingdom" style={{ fontSize: '0.9rem' }}>
          ⌂
        </button>
      </div>
    </>
  );
}

function RegionGroup({ id, onClick, children }: { id: RegionId; onClick: (id: RegionId) => void; children: ReactNode }) {
  const { state } = useGame();
  const unlocked = isRegionUnlocked(state, id);
  return (
    <g className="region-hit" onClick={() => onClick(id)} filter={unlocked ? undefined : 'url(#chaos)'}>
      <path d={smoothPath(REGION_SHAPES[id].path, true)} fill="transparent" />
      <path className="region-outline" d={smoothPath(REGION_SHAPES[id].path, true)} fill={unlocked ? 'rgba(255,240,200,0.12)' : 'rgba(89,70,109,0.12)'} stroke={unlocked ? '#e2bf78' : '#8a6aa8'} strokeWidth="4" strokeDasharray="10 8" />
      {children}
    </g>
  );
}

function ChaosFog({ id }: { id: RegionId }) {
  const [cx, cy] = REGION_SHAPES[id].label;
  const r = rng(id.length * 31);
  return (
    <g pointerEvents="none">
      <g filter="url(#blur-l)" opacity="0.75">
        {Array.from({ length: 5 }, (_, i) => (
          <ellipse
            key={i}
            cx={cx + (r() - 0.5) * 200}
            cy={cy + 60 + (r() - 0.5) * 120}
            rx={90 + r() * 70}
            ry={40 + r() * 30}
            fill={i % 2 ? '#59466d' : '#7a6a8a'}
            opacity={0.35 + r() * 0.2}
            style={{ animation: `drift ${12 + i * 3}s ease-in-out infinite`, animationDelay: `${-i * 2}s` }}
          />
        ))}
      </g>
      <g transform={`translate(${cx} ${cy + 80})`} opacity="0.55">
        <g style={{ animation: 'chaos-swirl 16s linear infinite' }}>
          <path d="M0 -30 A30 30 0 0 1 30 0 M0 30 A30 30 0 0 1 -30 0 M-15 -10 A18 18 0 0 1 15 -10" stroke="#3f3150" strokeWidth="2.5" fill="none" />
        </g>
      </g>
    </g>
  );
}

/** A lighthouse for the map: a striped tower whose lamp shines once Codeholm is restored. */
function Lighthouse({ x, y, lit }: { x: number; y: number; lit: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="3" cy="3" rx="20" ry="5" fill="#2f2a22" opacity="0.25" />
      {lit && <circle cy="-78" r="34" fill="url(#gold-glow)" className="anim-pulse" />}
      <path d="M-12 0 L-7 -64 H7 L12 0Z" fill="#efe6d2" stroke="#6e5f48" strokeWidth="1.5" />
      <path d="M-10.4 -20 L-9.4 -34 H9.4 L10.4 -20Z M-8.6 -46 L-8 -56 H8 L8.6 -46Z" fill="#a4493d" />
      <rect x="-9" y="-72" width="18" height="9" rx="2" fill={lit ? '#f3d27a' : '#8a8478'} stroke="#6e5f48" strokeWidth="1.2" />
      <path d="M-10 -72 L0 -82 L10 -72Z" fill="#4a4252" />
    </g>
  );
}

/** The Cipher Keep for the map: a walled keep whose keyhole glows once Arcanum is restored. */
function Keep({ x, y, lit }: { x: number; y: number; lit: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="3" cy="3" rx="54" ry="8" fill="#2f2a22" opacity="0.25" />
      <path d="M-50 0 V-22 h7 v-6 h7 v6 h7 v-6 h7 v6 h44 v-6 h7 v6 h7 v-6 h7 v6 h4 V0Z" fill="#b9ad94" stroke="#6e5f48" strokeWidth="1.5" />
      <path d="M-16 -22 V-62 h6 v-6 h6 v6 h8 v-6 h6 v6 h6 V-22Z" fill="#c9bfa8" stroke="#6e5f48" strokeWidth="1.5" />
      {lit && <circle cy="-42" r="20" fill="url(#gold-glow)" className="anim-pulse" />}
      <circle cy="-46" r="4" fill={lit ? '#f3d27a' : '#6a6070'} />
      <path d="M-3 -44 L3 -44 L5 -34 H-5Z" fill={lit ? '#f3d27a' : '#6a6070'} />
      <path d="M-8 0 V-10 a8 8 0 0 1 16 0 V0Z" fill="#4a4252" />
    </g>
  );
}
