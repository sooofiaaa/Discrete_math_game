import { memo } from 'react';
import { Field, Hill, Mountain, Pine, Tree, Windmill, rng, smoothPath, Bird, Cloud } from './sprites';

export const BOARD_W = 1000;
export const BOARD_H = 640;

export interface Location {
  id: string;
  name: string;
  x: number;
  y: number;
  roof: string;
  kind: 'village' | 'castle';
}

export const LOCATIONS: Record<string, Location> = {
  A: { id: 'A', name: 'Ashford', x: 190, y: 170, roof: '#a4493d', kind: 'village' },
  T: { id: 'T', name: 'Thornwick', x: 395, y: 95, roof: '#59466d', kind: 'village' },
  D: { id: 'D', name: 'Dunmore', x: 805, y: 165, roof: '#3f6f8a', kind: 'village' },
  E: { id: 'E', name: 'Elmstead', x: 790, y: 485, roof: '#b0703a', kind: 'village' },
  B: { id: 'B', name: 'Brookmere', x: 215, y: 470, roof: '#7a5a8a', kind: 'village' },
  C: { id: 'C', name: 'Castle Discreta', x: 615, y: 318, roof: '#315c46', kind: 'castle' },
};

export const RIVER: [number, number][] = [
  [590, -20],
  [565, 70],
  [490, 150],
  [445, 245],
  [465, 340],
  [428, 440],
  [470, 540],
  [445, 660],
];

/** Intersection points of segment p–q with the river polyline. */
export function riverCrossings(p: [number, number], q: [number, number]): { x: number; y: number; angle: number }[] {
  const out: { x: number; y: number; angle: number }[] = [];
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [a, b] = [RIVER[i], RIVER[i + 1]];
    const d = (q[0] - p[0]) * (b[1] - a[1]) - (q[1] - p[1]) * (b[0] - a[0]);
    if (Math.abs(d) < 1e-9) continue;
    const t = ((a[0] - p[0]) * (b[1] - a[1]) - (a[1] - p[1]) * (b[0] - a[0])) / d;
    const u = ((a[0] - p[0]) * (q[1] - p[1]) - (a[1] - p[1]) * (q[0] - p[0])) / d;
    if (t > 0 && t < 1 && u >= 0 && u <= 1) {
      out.push({
        x: p[0] + t * (q[0] - p[0]),
        y: p[1] + t * (q[1] - p[1]),
        angle: (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI,
      });
    }
  }
  return out;
}

function nearAny(x: number, y: number, r: number) {
  if (Object.values(LOCATIONS).some((l) => Math.hypot(l.x - x, l.y - y) < r)) return true;
  // keep the river banks clear
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [a, b] = [RIVER[i], RIVER[i + 1]];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2)));
    if (Math.hypot(a[0] + t * (b[0] - a[0]) - x, a[1] + t * (b[1] - a[1]) - y) < 34) return true;
  }
  return false;
}

function forest(seed: number, cx: number, cy: number, rx: number, ry: number, n: number, pines = 0.3) {
  const r = rng(seed);
  const trees: { x: number; y: number; s: number; pine: boolean; hue: number }[] = [];
  for (let i = 0; i < n * 3 && trees.length < n; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r());
    const x = cx + Math.cos(a) * rx * d;
    const y = cy + Math.sin(a) * ry * d;
    if (nearAny(x, y, 70)) continue;
    trees.push({ x, y, s: 0.7 + r() * 0.5, pine: r() < pines, hue: Math.floor(r() * 3) });
  }
  return trees.sort((a, b) => a.y - b.y);
}

const FORESTS = [
  ...forest(11, 70, 330, 75, 70, 26, 0.2),
  ...forest(12, 360, 600, 110, 45, 22, 0.15),
  ...forest(13, 930, 330, 80, 95, 26, 0.5),
  ...forest(14, 640, 590, 90, 40, 16, 0.2),
  ...forest(15, 300, 300, 50, 50, 12, 0.1),
  ...forest(16, 650, 120, 50, 40, 10, 0.6),
  ...forest(17, 60, 60, 60, 50, 12, 0.4),
  ...forest(18, -150, 300, 110, 260, 30, 0.4),
  ...forest(19, 1120, 300, 90, 260, 26, 0.5),
].sort((a, b) => a.y - b.y);

const riverD = smoothPath(RIVER);

export const GraphoriaTerrain = memo(function GraphoriaTerrain({ birds = true }: { birds?: boolean }) {
  return (
    <g>
      {/* ground */}
      <rect x="-500" y="-300" width={BOARD_W + 1000} height={BOARD_H + 600} fill="#9aae6c" />
      <g filter="url(#blur-l)" opacity="0.9">
        <ellipse cx="200" cy="140" rx="220" ry="120" fill="#a9bb78" />
        <ellipse cx="760" cy="520" rx="240" ry="120" fill="#a6b874" />
        <ellipse cx="660" cy="300" rx="160" ry="110" fill="#b2c07e" />
        <ellipse cx="80" cy="360" rx="120" ry="140" fill="#7f9a5e" />
        <ellipse cx="930" cy="330" rx="110" ry="160" fill="#7c975c" />
        <ellipse cx="360" cy="620" rx="200" ry="60" fill="#829d60" />
        <ellipse cx="900" cy="40" rx="200" ry="90" fill="#a59f86" />
      </g>
      <rect x="-500" y="-300" width={BOARD_W + 1000} height={BOARD_H + 600} filter="url(#paper)" fill="#fff" />

      {/* gentle hills */}
      <Hill x={300} y={210} s={1.3} color="#93a967" />
      <Hill x={690} y={420} s={1.6} color="#98ad6a" />
      <Hill x={560} y={225} s={1.1} color="#a1b371" />
      <Hill x={120} y={520} s={1.2} color="#8ea563" />

      {/* lake */}
      <g filter="url(#wobble-s)">
        <ellipse cx="95" cy="595" rx="80" ry="38" fill="#6f9cae" />
        <ellipse cx="95" cy="595" rx="70" ry="30" fill="url(#river)" />
      </g>
      <path d="M50 590 q10 -3 20 0 M110 600 q10 -3 20 0" stroke="#e8f1f3" strokeWidth="1.2" fill="none" className="anim-shimmer" />

      {/* river */}
      <path d={riverD} stroke="#5d7d4e" strokeWidth="44" fill="none" opacity="0.45" filter="url(#wobble-s)" />
      <path d={riverD} stroke="#6b8ea0" strokeWidth="32" fill="none" strokeLinecap="round" />
      <path d={riverD} stroke="url(#river)" strokeWidth="26" fill="none" strokeLinecap="round" />
      <path d={riverD} stroke="#d8ecf1" strokeWidth="2" fill="none" strokeDasharray="6 26" className="anim-flow" opacity="0.75" />
      <path d={riverD} stroke="#d8ecf1" strokeWidth="1.2" fill="none" strokeDasharray="3 40" strokeDashoffset="14" className="anim-flow" opacity="0.6" transform="translate(5 2)" />

      {/* northern mountains */}
      <Mountain x={880} y={70} s={0.95} />
      <Mountain x={965} y={95} s={0.75} tone={2} />
      <Mountain x={760} y={60} s={0.65} />
      <Mountain x={40} y={150} s={0.6} tone={2} snow={false} />

      {/* farmland */}
      <Field x={140} y={215} w={56} h={22} rot={-12} />
      <Field x={250} y={120} w={44} h={20} color="#b7a55b" rot={8} />
      <Field x={285} y={520} w={60} h={24} color="#c2b067" rot={-6} />
      <Field x={150} y={420} w={46} h={18} color="#9aa85e" rot={10} />
      <Field x={860} y={530} w={56} h={22} color="#c9b56a" rot={6} />
      <Field x={720} y={545} w={40} h={20} color="#a7b064" rot={-10} />
      <Field x={735} y={210} w={50} h={20} color="#bfae63" rot={-4} />
      <Windmill x={300} y={430} s={1.1} />
      <Windmill x={880} y={455} s={0.9} />

      {/* forests */}
      {FORESTS.map((t, i) =>
        t.pine ? <Pine key={i} x={t.x} y={t.y} s={t.s} /> : <Tree key={i} x={t.x} y={t.y} s={t.s} hue={t.hue} />,
      )}

      {birds && (
        <g className="anim-drift">
          <Bird x={520} y={60} s={1.1} />
          <Bird x={540} y={50} s={0.9} delay={0.3} />
          <Bird x={556} y={64} s={0.8} delay={0.6} />
        </g>
      )}
      <g style={{ animation: 'drift 40s ease-in-out infinite' }} opacity="0.55">
        <Cloud x={150} y={40} s={0.9} />
        <Cloud x={720} y={600} s={0.8} />
      </g>
    </g>
  );
});
