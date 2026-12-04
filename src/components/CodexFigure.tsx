import type { CodexFigure as Figure, FigureEdge, FigureVertex } from '../game/codex';
import { BANNER_COLORS } from './GraphBoard';

/** Road colours per style: outline, then fill. */
const ROAD: Record<'road' | 'gold' | 'warn', [string, string]> = {
  road: ['#7c5f3c', '#c8a979'],
  gold: ['#9c742d', '#ecd08d'],
  warn: ['#8a3a30', '#d98b7d'],
};

function Edge({ e, at }: { e: FigureEdge; at: (id: string) => FigureVertex }) {
  const p = at(e.u),
    q = at(e.v);
  const d = `M${p.x} ${p.y} L${q.x} ${q.y}`;
  const mx = (p.x + q.x) / 2,
    my = (p.y + q.y) / 2;
  const style = e.style ?? 'road';
  return (
    <g>
      {style === 'faint' ? (
        <path d={d} stroke="#6e5a3a" strokeWidth="2" strokeDasharray="4 6" strokeLinecap="round" opacity="0.6" />
      ) : (
        <>
          {style === 'gold' && <path d={d} stroke="#f2b441" strokeWidth="16" strokeLinecap="round" opacity="0.3" />}
          <path d={d} stroke={ROAD[style][0]} strokeWidth="8" strokeLinecap="round" />
          <path d={d} stroke={ROAD[style][1]} strokeWidth="4.5" strokeLinecap="round" />
        </>
      )}
      {e.w !== undefined && (
        <g transform={`translate(${mx} ${my})`}>
          <circle r="10" fill={style === 'faint' ? '#e6dac0' : '#f1dca6'} stroke={style === 'faint' ? '#9d8c6c' : '#8f6a2c'} strokeWidth="1.2" />
          <text textAnchor="middle" y="4" fontSize="11" fontWeight="700" fill={style === 'faint' ? '#7a6c52' : '#4a3410'}>
            {e.w}
          </text>
        </g>
      )}
      {e.order !== undefined && (
        // Step numbers sit 40% of the way along, so crossing roads do not stack them and the order reads as a direction.
        <g transform={`translate(${p.x + (q.x - p.x) * 0.4} ${p.y + (q.y - p.y) * 0.4})`}>
          <rect x="-9" y="-8" width="18" height="16" rx="8" fill="#203d32" stroke="#c69b52" />
          <text textAnchor="middle" y="3.5" fontSize="10" fontWeight="700" fill="#f3e8d0">
            {e.order}
          </text>
        </g>
      )}
    </g>
  );
}

function Vertex({ v }: { v: FigureVertex }) {
  const banner = v.group !== undefined ? BANNER_COLORS[v.group % BANNER_COLORS.length] : null;
  return (
    <g transform={`translate(${v.x} ${v.y})`}>
      {v.ring && <circle r="17" fill="none" stroke="#59466d" strokeWidth="2" strokeDasharray="4 3" />}
      <circle r="10" fill={banner ?? '#f3e8d0'} stroke="#4e3a2a" strokeWidth="2" />
      {!banner && <circle r="3.2" fill="#4e3a2a" />}
      <text className="fig-label" {...LABEL[v.label ?? (v.y < 70 ? 'above' : 'below')]}>
        {v.id}
      </text>
      {v.badge !== undefined && (
        <g transform="translate(21 0)">
          <circle r="9" fill="#315c46" stroke="#e2bf78" strokeWidth="1.2" />
          <text textAnchor="middle" y="3.8" fontSize="10.5" fontWeight="700" fill="#f3e8d0">
            {v.badge}
          </text>
        </g>
      )}
    </g>
  );
}

const LABEL = {
  above: { textAnchor: 'middle', y: -16 },
  below: { textAnchor: 'middle', y: 27 },
  left: { textAnchor: 'end', x: -16, y: 4 },
  right: { textAnchor: 'start', x: 16, y: 4 },
} as const;

/** A small graph drawn in the map's style, with its caption. */
export function CodexFigure({ f }: { f: Figure }) {
  const byId = new Map(f.vertices.map((v) => [v.id, v]));
  const at = (id: string) => byId.get(id)!;
  return (
    <figure className="codex-figure">
      <svg viewBox="0 0 300 172" role="img" aria-label={f.caption}>
        <g fill="none">
          {f.edges.map((e) => (
            <Edge key={e.u + e.v} e={e} at={at} />
          ))}
        </g>
        {f.vertices.map((v) => (
          <Vertex key={v.id} v={v} />
        ))}
      </svg>
      <figcaption>{f.caption}</figcaption>
    </figure>
  );
}
