import { useGame } from '../game/store';
import { buildingById, type BuildingId } from '../game/content';
import { Castle, House, Village } from '../art/sprites';
import { GraphoriaTerrain, LOCATIONS, riverCrossings } from '../art/GraphoriaTerrain';
import type { RegionScene, SceneArtProps } from './types';

const BUILDING_POS: Partial<Record<BuildingId, { x: number; y: number; roof: string }>> = {
  'post-house': { x: 300, y: 70, roof: '#3f6f8a' },
  waystation: { x: 330, y: 560, roof: '#b0703a' },
  treasury: { x: 905, y: 240, roof: '#c69b52' },
  'guild-hall': { x: 700, y: 440, roof: '#8a5aa0' },
};

/** The roads of the Golden Network, drawn once the last challenge is done. */
const FINAL_ROADS: [string, string][] = [
  ['A', 'T'],
  ['T', 'C'],
  ['D', 'C'],
  ['D', 'E'],
  ['A', 'B'],
];

function Building({ id, level, rising }: { id: BuildingId; level: number; rising?: boolean }) {
  const p = BUILDING_POS[id];
  if (!p) return null;
  const b = buildingById(id);
  return (
    <g transform={`translate(${p.x} ${p.y})`}>
      <g filter="url(#shadow)" className={rising ? 'rising' : undefined}>
        <House x={0} y={0} s={1.6 + 0.15 * Math.max(0, level - 1)} roof={p.roof} ruined={level === 0} smoke={level > 0} />
        {level >= 2 && <House x={-26} y={6} s={0.9} roof={p.roof} />}
        {level >= 3 && <House x={26} y={8} s={0.9} roof={p.roof} flip />}
      </g>
      <NamePlate name={b.name} y={24} dim={!level} small />
      {level > 0 && (
        <text y="-46" textAnchor="middle" fontSize="11" fill="#c69b52">
          {'★'.repeat(level)}
        </text>
      )}
    </g>
  );
}

/** A parchment name plate, as used on every region map. */
export function NamePlate({ name, y, dim = false, small = false }: { name: string; y: number; dim?: boolean; small?: boolean }) {
  const w = name.length * (small ? 3.3 : 4) + (small ? 10 : 12);
  const h = small ? 8 : 9;
  return (
    <g transform={`translate(0 ${y})`} opacity={dim ? 0.75 : 1}>
      <path d={`M${-w} ${-h} H${w} l-${h / 2} ${h} l${h / 2} ${h} H${-w} l${h / 2} ${-h}Z`} fill={dim ? '#cfc6b2' : '#e8d8b8'} stroke="#8f6a2c" strokeWidth={small ? 0.8 : 1} />
      <text textAnchor="middle" y={small ? 3.5 : 4.5} fontSize={small ? 9.5 : 12} fontFamily="Cinzel" fontWeight="700" fill="#2c241a">
        {name}
      </text>
    </g>
  );
}

function GraphoriaArt({ level, rising }: SceneArtProps) {
  const { state } = useGame();
  const restored = level('village-halls') > 0;
  const castle = level('castle');

  // Roads the ruler has actually built
  const roads = new Map<string, [string, string]>();
  const l1 = state.solutions['g1-connect']?.[0];
  if (l1 && restored) for (const k of l1.split('|')) roads.set(k, k.split('-') as [string, string]);
  if (state.levels['g4-mst']) for (const [a, b] of FINAL_ROADS) roads.set([a, b].sort().join('-'), [a, b]);

  return (
    <>
      <GraphoriaTerrain />
      {[...roads.values()].map(([a, b]) => {
        const p = LOCATIONS[a],
          q = LOCATIONS[b];
        return (
          <g key={a + b}>
            <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#7c5f3c" strokeWidth="10" strokeLinecap="round" />
            <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#c8a979" strokeWidth="6" strokeLinecap="round" />
            {riverCrossings([p.x, p.y], [q.x, q.y]).map((c, i) => (
              <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.angle})`}>
                <rect x="-20" y="-9" width="40" height="18" rx="3" fill="#8b6a45" stroke="#4e3a2a" strokeWidth="2" />
              </g>
            ))}
          </g>
        );
      })}
      {(Object.keys(BUILDING_POS) as BuildingId[]).map((id) => (
        <Building key={id} id={id} level={level(id)} rising={rising(id)} />
      ))}
      {Object.values(LOCATIONS).map((l) =>
        l.kind === 'castle' ? (
          <g key={l.id} filter="url(#shadow)" className={rising('castle') ? 'rising' : undefined}>
            <Castle x={l.x} y={l.y + 20} s={0.85 + 0.08 * Math.max(0, castle - 1)} ruined={castle === 0} />
          </g>
        ) : (
          <g key={l.id} filter="url(#shadow)" className={rising('village-halls') ? 'rising' : undefined}>
            <Village x={l.x} y={l.y} s={1.1} roof={l.roof} ruined={!restored} seed={l.id.charCodeAt(0)} />
          </g>
        ),
      )}
      {Object.values(LOCATIONS).map((l) => (
        <g key={l.id} transform={`translate(${l.x} 0)`}>
          <NamePlate name={l.name} y={l.y + (l.kind === 'castle' ? 40 : 36)} />
        </g>
      ))}
    </>
  );
}

export const GRAPHORIA_SCENE: RegionScene = {
  background: '#7d9558',
  Art: GraphoriaArt,
  banners: {
    'g1-connect': [300, 300],
    'g2-euler': [330, 215],
    'g3-hamilton': [365, 395],
    'g4-mst': [700, 250],
    'g5-guilds': [650, 475],
  },
  anchors: {
    'village-halls': [480, 290],
    'post-house': [300, 70],
    waystation: [330, 560],
    treasury: [905, 240],
    'guild-hall': [700, 440],
    castle: [615, 318],
  },
};
