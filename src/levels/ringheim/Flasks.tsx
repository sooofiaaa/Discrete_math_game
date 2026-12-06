import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArtDefs } from '../../art/sprites';
import type { ExperimentApi, LevelConfig } from '../../components/ChallengeShell';
import { BoardOverlayContext } from '../../components/boardNote';
import { BoardNote } from '../../components/MapNote';
import { useNarrow } from '../../components/useNarrow';
import { useGame } from '../../game/store';
import { gcd, inverseOf, isZeroDivisor, mul, zeroDivisors } from '../../math/ring';
import { pressable } from '../pressable';

/* ------------------------------------------------------------------ */
/* The hall and its shelves                                            */
/* ------------------------------------------------------------------ */

/** The Hall of Flasks counts in twelves: mixing is multiplying in ℤ₁₂. */
export const HALL = 12;
/** The second shelf, sorted by reasoning alone: ℤ₁₀. */
export const SHELF = 10;
/** The flasks of the hall that annihilate: the zero divisors of ℤ₁₂. */
export const ANNIHILATING = zeroDivisors(HALL);
/** The prediction: how many of the flasks 1 … 11 annihilate. */
export const PREDICTED = ANNIHILATING.length;
/** Found them all in this many mixes or fewer for the bonus (four mixes suffice: 2 × 6, 3 × 4, 8 × 9, 10 × 6). */
const FEW_MIXES = 6;

/** Some flask that annihilates a, or null if a is stable. */
export const partnerOf = (a: number, n: number) => Array.from({ length: n - 1 }, (_, i) => i + 1).find((b) => mul(a, b, n) === 0) ?? null;

const flasksOf = (n: number) => Array.from({ length: n - 1 }, (_, i) => i + 1);

/* ------------------------------------------------------------------ */
/* The board                                                           */
/* ------------------------------------------------------------------ */

const INK = '#3e3022';
const SHELF_X = 30;
const SHELF_W = 560;
const SHELF_Y = 96;
const SHELF_H = 478;
const ROW_BASE = [306, 516];
const STEP = 86;
const CARD_X = 622;
const CARD_W = 340;
const CARD_Y = 70;
const CARD_H = 470;
const SLOT_A = { x: CARD_X + 80, y: CARD_Y + 140 };
const SLOT_B = { x: CARD_X + CARD_W - 80, y: CARD_Y + 140 };
const BASIN = { x: CARD_X + CARD_W / 2, y: CARD_Y + 262 };
const PHONE_VIEW = '20 60 950 500';

const LIQUID = ['#9fd3c7', '#d6a0c8', '#e3c56f', '#a8c4e8', '#e8a98a', '#b7d48f', '#c9b2e6', '#f0c987', '#8fcfd8', '#e5a3b0', '#bcd6a2'];

/** Where flask a stands: the first half on the upper shelf, the rest below. */
const flaskAt = (a: number, n: number) => {
  const count = n - 1;
  const perRow = Math.ceil(count / 2);
  const row = a <= perRow ? 0 : 1;
  const inRow = row === 0 ? perRow : count - perRow;
  const col = row === 0 ? a - 1 : a - 1 - perRow;
  return { x: SHELF_X + SHELF_W / 2 + (col - (inRow - 1) / 2) * STEP, y: ROW_BASE[row] };
};

type Tag = 'z' | 'u';

interface FlaskProps {
  n: number;
  x: number;
  y: number;
  broken: boolean;
  selected: boolean;
  ghost: boolean;
  tag: Tag | null | undefined;
  ghostTag: Tag | null;
  miss: string | null;
  focus: boolean;
  label: string;
  onPress: () => void;
}

function Flask({ n, x, y, broken, selected, ghost, tag, ghostTag, miss, focus, label, onPress }: FlaskProps) {
  const cy = y - 36;
  const liquid = broken ? '#4a3f52' : LIQUID[(n - 1) % LIQUID.length];
  const shownTag = tag ?? ghostTag;
  return (
    <g {...pressable(label, onPress)}>
      <rect x={x - 40} y={y - 124} width="80" height={tag !== undefined ? 168 : 130} fill="transparent" />
      {focus && <circle cx={x} cy={cy - 14} r="58" className="focus-place" />}
      <ellipse cx={x} cy={y} rx="32" ry="5" fill={INK} opacity="0.25" />
      {selected && <circle cx={x} cy={cy} r="42" fill="#f3d27a" opacity="0.45" stroke="#c69b52" strokeWidth="3" />}
      {ghost && <circle cx={x} cy={cy} r="42" fill="none" stroke="#a8453a" strokeWidth="2.5" strokeDasharray="5 5" />}
      <rect x={x - 10} y={y - 110} width="20" height="48" fill="#dfe9e6" stroke="#7d8f8a" strokeWidth="1.5" />
      <rect x={x - 14} y={y - 116} width="28" height="9" rx="3" fill="#b9c8c4" stroke="#7d8f8a" strokeWidth="1.5" />
      {!broken && <rect x={x - 6} y={y - 104} width="12" height="10" rx="2" fill="#a07a4a" />}
      <circle cx={x} cy={cy} r="34" fill="#eef4f2" stroke="#7d8f8a" strokeWidth="2" />
      <circle cx={x} cy={cy + 3} r="29" fill={liquid} />
      <path d={`M${x - 22} ${cy - 14} a26 26 0 0 1 16 -14`} stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.7" />
      {broken && (
        <g stroke="#2e2733" strokeWidth="2" fill="none" strokeLinecap="round">
          <path d={`M${x + 8} ${cy - 33} l-6 12 l8 6 l-7 12`} />
          <path d={`M${x - 26} ${cy + 18} l10 -4 l4 8`} />
        </g>
      )}
      {broken && (
        <g opacity="0.55">
          <circle cx={x + 6} cy={y - 128} r="7" fill="#8a8191" />
          <circle cx={x - 4} cy={y - 140} r="5" fill="#8a8191" />
        </g>
      )}
      <rect x={x - 17} y={cy - 6} width="34" height="28" rx="4" fill="#f6eedc" stroke="#a58e5a" strokeWidth="1.5" />
      <text x={x} y={cy + 15} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="20" fill={INK}>
        {n}
      </text>
      {tag !== undefined && (
        <g opacity={tag === null && ghostTag ? 0.5 : 1}>
          <rect
            key={miss ?? 'tag'}
            className={miss ? 'cell-miss' : undefined}
            x={x - 41}
            y={y + 14}
            width="82"
            height="26"
            rx="5"
            fill={shownTag === 'z' ? '#ecc6bc' : shownTag === 'u' ? '#d3e6c6' : 'rgba(74,66,88,.06)'}
            stroke={shownTag === 'z' ? '#a8453a' : shownTag === 'u' ? '#4f7f4a' : '#b9ab8a'}
            strokeWidth="1.5"
            strokeDasharray={shownTag ? undefined : '4 4'}
          />
          <text x={x} y={y + 31.5} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="11" fill={shownTag === 'z' ? '#7d3128' : shownTag === 'u' ? '#2f5a2c' : '#a99c80'}>
            {shownTag === 'z' ? 'annihilates' : shownTag === 'u' ? 'stable' : 'tag?'}
          </text>
        </g>
      )}
    </g>
  );
}

function Hall() {
  return (
    <g>
      <defs>
        <pattern id="rh-tiles" width="80" height="80" patternUnits="userSpaceOnUse">
          <rect width="80" height="80" fill="#b3ad93" />
          <path d="M0 0 H80 V80 M40 0 V80 M0 40 H80" stroke="#9f987c" strokeWidth="2.5" fill="none" />
        </pattern>
      </defs>
      <rect x="-400" y="-300" width="1800" height="1240" fill="url(#rh-tiles)" />
    </g>
  );
}

function Cabinet({ n, focus }: { n: number; focus: boolean }) {
  return (
    <g>
      {focus && <rect x={SHELF_X - 12} y={SHELF_Y - 12} width={SHELF_W + 24} height={SHELF_H + 24} rx="16" className="focus-place" />}
      <rect x={SHELF_X} y={SHELF_Y + 8} width={SHELF_W} height={SHELF_H} rx="10" fill={INK} opacity="0.25" />
      <rect x={SHELF_X} y={SHELF_Y} width={SHELF_W} height={SHELF_H} rx="10" fill="#6f5338" />
      <rect x={SHELF_X + 14} y={SHELF_Y + 50} width={SHELF_W - 28} height={SHELF_H - 64} rx="4" fill="#4b3826" />
      <text x={SHELF_X + SHELF_W / 2} y={SHELF_Y + 34} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="18" fill="#f3e3c0">
        {n === HALL ? 'The hall’s flasks · counted in twelves' : 'The ten-measure shelf'}
      </text>
      {ROW_BASE.map((y) => (
        <g key={y}>
          <rect x={SHELF_X + 8} y={y + 2} width={SHELF_W - 16} height="10" rx="2" fill="#a07a4a" />
          <rect x={SHELF_X + 8} y={y + 10} width={SHELF_W - 16} height="4" fill="#7a5a36" />
        </g>
      ))}
    </g>
  );
}

const card = (title: string, sub: string, focus: boolean) => (
  <g>
    {focus && <rect x={CARD_X - 12} y={CARD_Y - 12} width={CARD_W + 24} height={CARD_H + 24} rx="14" className="focus-place" />}
    <rect x={CARD_X} y={CARD_Y} width={CARD_W} height={CARD_H} rx="8" fill="#f3e8d0" stroke="#a58e5a" strokeWidth="2" />
    <rect x={CARD_X + 8} y={CARD_Y + 8} width={CARD_W - 16} height={CARD_H - 16} rx="5" fill="none" stroke="#d6c39c" />
    <text x={CARD_X + CARD_W / 2} y={CARD_Y + 44} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="22" fill={INK}>
      {title}
    </text>
    <text x={CARD_X + CARD_W / 2} y={CARD_Y + 68} textAnchor="middle" fontFamily="Cinzel" fontSize="14" fill="#7a6648">
      {sub}
    </text>
  </g>
);

interface Mix {
  a: number;
  b: number;
  /** Bumped on every mix, to replay the puff. */
  k: number;
}

function Bench({ picks, mix, found, focus }: { picks: number[]; mix: Mix | null; found: number[]; focus: boolean }) {
  const product = mix ? mix.a * mix.b : null;
  const left = mix ? mul(mix.a, mix.b, HALL) : null;
  const slot = (s: { x: number; y: number }, v: number | undefined) => (
    <g>
      <circle cx={s.x} cy={s.y} r="38" fill={v !== undefined ? '#fbf6ea' : 'rgba(74,66,88,.08)'} stroke={v !== undefined ? '#c69b52' : '#cbbd9c'} strokeWidth={v !== undefined ? 3 : 1.5} />
      {v !== undefined && <circle cx={s.x} cy={s.y} r="26" fill={LIQUID[(v - 1) % LIQUID.length]} />}
      <text x={s.x} y={s.y + 10} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="28" fill={v !== undefined ? INK : '#a99c80'}>
        {v ?? '?'}
      </text>
    </g>
  );
  return (
    <g>
      {card('The Mixing Bench', 'mixing multiplies, in twelves', focus)}
      {slot(SLOT_A, picks[0])}
      <text x={BASIN.x} y={SLOT_A.y + 12} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="34" fill={INK}>
        ×
      </text>
      {slot(SLOT_B, picks[1])}
      <path
        d={`M${SLOT_A.x + 20} ${SLOT_A.y + 40} Q${BASIN.x} ${SLOT_A.y + 70} ${BASIN.x - 10} ${BASIN.y - 40} M${SLOT_B.x - 20} ${SLOT_B.y + 40} Q${BASIN.x} ${SLOT_B.y + 70} ${BASIN.x + 10} ${BASIN.y - 40}`}
        stroke="#c9b48a"
        strokeWidth="3"
        strokeDasharray="5 6"
        fill="none"
      />
      <ellipse cx={BASIN.x} cy={BASIN.y + 6} rx="78" ry="36" fill={INK} opacity="0.25" />
      <ellipse cx={BASIN.x} cy={BASIN.y} rx="78" ry="34" fill="#5a524b" />
      <ellipse cx={BASIN.x} cy={BASIN.y - 2} rx="66" ry="26" fill={left === 0 ? '#3a3340' : mix ? '#7fc4a6' : '#2f4d44'} />
      {mix && (
        <text x={BASIN.x} y={BASIN.y + 10} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="32" fill="#f6eedc" stroke="#2f4d44" strokeWidth="5" paintOrder="stroke">
          {left}
        </text>
      )}
      {mix && left === 0 && (
        <g key={mix.k} className="overflow-splash">
          {[-30, -14, 2, 18, 34].map((dx, i) => (
            <circle key={dx} cx={BASIN.x + dx} cy={BASIN.y - 40 - (i % 2) * 10} r="7" fill="#8a8191" />
          ))}
        </g>
      )}
      <text x={BASIN.x} y={BASIN.y + 76} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="19" fill={left === 0 ? '#7d3128' : INK}>
        {mix ? `${mix.a} × ${mix.b} = ${product}${product! >= HALL ? ` → ${left}` : ''}${left === 0 ? ': annihilated!' : ''}` : 'press two flasks to mix them'}
      </text>
      <text x={BASIN.x} y={CARD_Y + 402} textAnchor="middle" fontFamily="Cinzel" fontSize="14" fill="#7a6648">
        annihilating flasks found · {found.length} of {ANNIHILATING.length}
      </text>
      {ANNIHILATING.map((_, i) => {
        const x = CARD_X + 26 + i * 42;
        const v = found[i];
        return (
          <g key={i}>
            <rect x={x} y={CARD_Y + 416} width="36" height="36" rx="5" fill={v !== undefined ? '#ecc6bc' : 'rgba(74,66,88,.08)'} stroke={v !== undefined ? '#a8453a' : '#cbbd9c'} strokeWidth="1.5" />
            <text x={x + 18} y={CARD_Y + 441} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="19" fill={v !== undefined ? '#7d3128' : '#a99c80'}>
              {v ?? '·'}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function SortCard({ tagged, focus }: { tagged: number; focus: boolean }) {
  const line = (y: number, text: string, size = 16, fill = INK) => (
    <text x={CARD_X + 30} y={y} fontFamily="Cinzel" fontSize={size} fill={fill}>
      {text}
    </text>
  );
  const sample = (y: number, tag: Tag, text: string) => (
    <g>
      <rect x={CARD_X + 30} y={y - 18} width="86" height="26" rx="5" fill={tag === 'z' ? '#ecc6bc' : '#d3e6c6'} stroke={tag === 'z' ? '#a8453a' : '#4f7f4a'} strokeWidth="1.5" />
      <text x={CARD_X + 73} y={y} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="12.5" fill={tag === 'z' ? '#7d3128' : '#2f5a2c'}>
        {tag === 'z' ? 'annihilates' : 'stable'}
      </text>
      <text x={CARD_X + 130} y={y} fontFamily="Cinzel" fontSize="14" fill={INK}>
        {text}
      </text>
    </g>
  );
  return (
    <g>
      {card('The Ten-Measure Shelf', 'sort it without mixing a drop', focus)}
      {line(CARD_Y + 120, 'These flasks count in tens.')}
      {line(CARD_Y + 146, 'Tag each one before you seal')}
      {line(CARD_Y + 172, 'the shelf. Press a flask to')}
      {line(CARD_Y + 198, 'change its tag.')}
      {sample(CARD_Y + 254, 'z', 'some mix empties it')}
      {sample(CARD_Y + 300, 'u', 'no mix ever empties it')}
      <text x={CARD_X + CARD_W / 2} y={CARD_Y + 410} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="18" fill={INK}>
        tagged {tagged} of {SHELF - 1}
      </text>
    </g>
  );
}

interface BoardProps {
  stage: 'hall' | 'shelf';
  picks: number[];
  mix: Mix | null;
  found: number[];
  tags: Record<number, Tag | null>;
  misses: { ids: number[]; n: number } | null;
  reveal: boolean;
  onFlask: (a: number) => void;
}

function FlasksBoard(p: BoardProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const narrow = useNarrow();
  const { focus } = useContext(BoardOverlayContext);
  const focused = new Set(focus?.vertices ?? []);
  const n = p.stage === 'hall' ? HALL : SHELF;
  const anchors: Record<string, { x: number; y: number }> = {
    shelf: { x: SHELF_X + SHELF_W / 2, y: SHELF_Y + 20 },
    bench: { x: CARD_X + CARD_W / 2, y: CARD_Y + 40 },
    basin: { x: BASIN.x, y: BASIN.y - 30 },
  };
  flasksOf(n).forEach((a) => {
    const { x, y } = flaskAt(a, n);
    anchors[`f${a}`] = { x, y: y - 118 };
  });
  const tagged = Object.values(p.tags).filter(Boolean).length;
  const label = (a: number) => {
    if (p.stage === 'shelf') {
      const t = p.tags[a];
      return `Flask ${a}, tagged ${t === 'z' ? 'annihilates' : t === 'u' ? 'stable' : 'nothing yet'}: press to change the tag`;
    }
    return `Flask ${a}${p.found.includes(a) ? ', annihilates' : ''}: press to pour it on the bench`;
  };

  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? PHONE_VIEW : '0 0 1000 640'} preserveAspectRatio="xMidYMid meet" role="group" aria-label="The Hall of Flasks and the mixing bench">
        <ArtDefs />
        <Hall />
        <Cabinet n={n} focus={focused.has('shelf')} />
        {flasksOf(n).map((a) => {
          const { x, y } = flaskAt(a, n);
          const shelf = p.stage === 'shelf';
          return (
            <Flask
              key={`${n}-${a}`}
              n={a}
              x={x}
              y={y}
              broken={!shelf && p.found.includes(a)}
              selected={!shelf && p.picks.includes(a)}
              ghost={!shelf && p.reveal && !p.found.includes(a) && isZeroDivisor(a, HALL)}
              tag={shelf ? (p.tags[a] ?? null) : undefined}
              ghostTag={shelf && p.reveal && !p.tags[a] ? (isZeroDivisor(a, SHELF) ? 'z' : 'u') : null}
              miss={p.misses?.ids.includes(a) ? `${a}#${p.misses.n}` : null}
              focus={focused.has(`f${a}`)}
              label={label(a)}
              onPress={() => p.onFlask(a)}
            />
          );
        })}
        {p.stage === 'hall' ? <Bench picks={p.picks} mix={p.mix} found={p.found} focus={focused.has('bench')} /> : <SortCard tagged={tagged} focus={focused.has('bench')} />}
        <rect x="-500" y="-300" width="2000" height="1240" fill="url(#vignette)" pointerEvents="none" />
      </svg>
      <BoardNote svgRef={svgRef} anchors={anchors} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The experiment                                                      */
/* ------------------------------------------------------------------ */

const MIX_MS = 550;

function Experiment({ api }: { api: ExperimentApi }) {
  const { state } = useGame();
  const [picks, setPicks] = useState<number[]>([]);
  const [mix, setMix] = useState<Mix | null>(null);
  const [found, setFound] = useState<number[]>([]);
  const [mixes, setMixes] = useState(0);
  const [dry, setDry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [shelfOpen, setShelfOpen] = useState(false);
  const [tags, setTags] = useState<Record<number, Tag | null>>({});
  const [misses, setMisses] = useState<{ ids: number[]; n: number } | null>(null);
  const [sealSlips, setSealSlips] = useState(0);
  const [riddle, setRiddle] = useState<string | null>(null);
  const [riddleShown, setRiddleShown] = useState(false);
  const timer = useRef<number | null>(null);
  const live = api.active && !api.done;
  const hallDone = found.length === ANNIHILATING.length;
  const stage: 'hall' | 'shelf' = hallDone && shelfOpen && api.phase === 'experiment' ? 'shelf' : 'hall';
  const tagged = flasksOf(SHELF).filter((a) => tags[a]).length;

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  useEffect(() => {
    if (api.phase === 'experiment' && live && !mixes) {
      api.setFeedback({
        tone: 'info',
        at: 'bench',
        title: 'Find the annihilating flasks',
        body: 'Press two flasks to pour them on the bench; the same flask twice is allowed. The bench multiplies their measures, counting in twelves. If a mix comes to exactly 0, both flasks annihilate. Find all seven.',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.phase, live]);

  const pour = (a: number) => {
    const next = picks.length >= 2 ? [a] : [...picks, a];
    setPicks(next);
    if (next.length < 2) {
      if (picks.length >= 2) setMix(null);
      return;
    }
    const [x, y] = next;
    setBusy(true);
    timer.current = window.setTimeout(() => {
      setBusy(false);
      const m = mixes + 1;
      setMixes(m);
      setMix({ a: x, b: y, k: m });
      const left = mul(x, y, HALL);
      if (left !== 0) {
        const d = dry + 1;
        setDry(d);
        if (d >= 3)
          api.setFeedback({ tone: 'info', at: 'basin', title: `${x} × ${y} leaves ${left}`, body: 'To empty the bench, a mix must come to a whole number of overflows: 12, 24, 36 or more. Which pairs of flasks multiply to one of those?' });
        else api.setFeedback(null);
        return;
      }
      setDry(0);
      const fresh = [x, y].filter((v, i, all) => !found.includes(v) && all.indexOf(v) === i);
      const f = [...found, ...fresh].sort((p, q) => p - q);
      setFound(f);
      if (f.length === ANNIHILATING.length) {
        if (m <= FEW_MIXES) api.addBonus({ id: 'few-mixes', label: `Bonus: found them all in ${FEW_MIXES} mixes or fewer`, knowledge: 12 });
        api.setFeedback({
          tone: 'success',
          at: 'bench',
          title: 'Every annihilating flask found',
          body: '2, 3, 4, 6, 8, 9 and 10 each annihilate with some flask. 1, 5, 7 and 11 never do: whatever you mix them with, something is left. Now sort a ten-measure shelf without mixing a drop: press Sort the shelf.',
        });
      } else if (fresh.length)
        api.setFeedback({
          tone: 'success',
          at: 'basin',
          title: 'They annihilate!',
          body: `${x} × ${y} = ${x * y}: exactly ${(x * y) / HALL} whole overflow${x * y > HALL ? 's' : ''} of twelve, so nothing is left. ${fresh.join(' and ')} ${fresh.length > 1 ? 'are' : 'is'} marked. ${ANNIHILATING.length - f.length} still to find.`,
        });
      else
        api.setFeedback({
          tone: 'info',
          at: 'basin',
          title: 'Annihilated again',
          body: `${x} × ${y} = ${x * y} empties the bench, but ${x === y ? `flask ${x} was` : 'both flasks were'} already marked. ${ANNIHILATING.length - f.length} still to find.`,
        });
    }, MIX_MS);
  };

  const onFlask = (a: number) => {
    if (!live || busy) return;
    if (stage === 'hall') {
      if (!hallDone) pour(a);
      return;
    }
    setTags((t) => ({ ...t, [a]: !t[a] ? 'z' : t[a] === 'z' ? 'u' : null }));
    setMisses(null);
  };

  const seal = () => {
    if (!live || stage !== 'shelf' || tagged < SHELF - 1) return;
    const wrong = flasksOf(SHELF).filter((a) => (tags[a] === 'z') !== isZeroDivisor(a, SHELF));
    if (wrong.length) {
      api.attempt();
      setSealSlips((s) => s + 1);
      setMisses({ ids: wrong, n: (misses?.n ?? 0) + 1 });
      const a = wrong[0];
      const b = partnerOf(a, SHELF);
      const more = wrong.length > 1 ? ` ${wrong.length - 1} other tag${wrong.length > 2 ? 's are' : ' is'} wrong too.` : '';
      api.setFeedback({
        tone: 'warn',
        at: `f${a}`,
        title: `Flask ${a} ${b ? 'annihilates' : 'is stable'}`,
        body:
          b !== null
            ? `${a} × ${b} = ${a * b}, which counts in tens to 0. ${a} shares the factor ${gcd(a, SHELF)} with 10.${more}`
            : `${a} shares no factor with 10, so no mix can empty it. Mixed with ${inverseOf(a, SHELF)} it even gives ${a * inverseOf(a, SHELF)!}, which counts in tens to 1.${more}`,
      });
      return;
    }
    if (!sealSlips) api.addBonus({ id: 'first-seal', label: 'Bonus: sorted the shelf at the first try', knowledge: 10 });
    api.complete({});
    api.setFeedback({
      tone: 'success',
      at: 'bench',
      title: 'The shelf is sealed',
      body: '2, 4, 5, 6 and 8 share a factor with 10, and annihilate. 1, 3, 7 and 9 share none, and are stable. The Hall of Flasks is restored.',
    });
  };

  // Keyboard: S seals the shelf, Escape clears the bench.
  useEffect(() => {
    if (!live) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      if (stage === 'shelf' && e.key.toLowerCase() === 's') seal();
      if (stage === 'hall' && e.key === 'Escape' && !busy) setPicks([]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const RIDDLE = [
    { id: '0', text: 'None of them' },
    { id: '3', text: 'Three of them' },
    { id: '6', text: 'All six' },
  ];
  const side = api.side
    ? createPortal(
        <div>
          {api.done && (
            <section className="scholar">
              <h3>Optional: the apprentice’s riddle</h3>
              <p className="lead">
                A small shelf in the corner counts in <b>sevens</b>. Of its flasks 1 to 6, how many annihilate?
              </p>
              {!riddleShown && (
                <>
                  {RIDDLE.map((o) => (
                    <button key={o.id} className={`choice ${riddle === o.id ? 'sel' : ''}`} onClick={() => setRiddle(o.id)}>
                      {o.text}
                    </button>
                  ))}
                  <button
                    className="btn small ghost"
                    style={{ marginTop: 10 }}
                    disabled={!riddle}
                    onClick={() => {
                      setRiddleShown(true);
                      if (riddle === '0') api.addBonus({ id: 'riddle', label: "Bonus: solved the apprentice's riddle", knowledge: 10 });
                    }}
                  >
                    Answer the riddle
                  </button>
                </>
              )}
              {riddleShown && (
                <p>
                  <b>{riddle === '0' ? 'The apprentice grins.' : 'Not quite.'}</b> 7 is prime, so none of 1 to 6 shares a factor with it, and no two flasks multiply to a multiple of 7. <b>None</b> of them annihilate. The Pure Crucible is
                  built on shelves like this.
                </p>
              )}
            </section>
          )}
          {state.levels['r2-flasks'] && !api.done && (
            <p className="muted" style={{ marginTop: 8 }}>
              You have restored the hall before. Try to find every annihilating flask in four mixes.
            </p>
          )}
        </div>,
        api.side,
      )
    : null;

  const shownFound = api.phase === 'discover' ? ANNIHILATING : found;

  return (
    <>
      <FlasksBoard stage={stage} picks={api.phase === 'experiment' ? picks : []} mix={api.phase === 'experiment' ? mix : null} found={shownFound} tags={tags} misses={misses} reveal={api.revealed && !api.done} onFlask={onFlask} />
      {api.phase === 'experiment' && (
        <div className="board-status forest-panel seal-bar">
          {busy ? (
            <span>The bench is mixing…</span>
          ) : stage === 'hall' && hallDone && api.phase === 'experiment' ? (
            <button className="btn small ghost" onClick={() => (setShelfOpen(true), api.setFeedback(null))} disabled={!live}>
              ⚗ Sort the shelf
            </button>
          ) : stage === 'hall' ? (
            <>
              <span>
                <span className="wide-only">{picks.length === 1 ? `Flask ${picks[0]} is on the bench: press a second flask` : 'Press two flasks to mix them'}</span>
                <span className="phone-only">{picks.length === 1 ? 'Press a second flask' : 'Press two flasks'}</span>
              </span>
              <span>
                <span className="wide-only">Found </span>
                <b>{found.length}</b> / {ANNIHILATING.length}
                <span className="wide-only"> · {mixes} mixes</span>
              </span>
            </>
          ) : (
            <>
              <button className="btn small ghost" onClick={seal} disabled={!live || tagged < SHELF - 1} aria-keyshortcuts="S">
                ⚗ Seal the shelf
              </button>
              <span>
                <span className="wide-only">Press a flask to change its tag · </span>
                <b>{tagged}</b> / {SHELF - 1}
              </span>
            </>
          )}
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {mix ? `${mix.a} times ${mix.b} leaves ${mul(mix.a, mix.b, HALL)}.` : ''}
      </p>
      {side}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The challenge                                                       */
/* ------------------------------------------------------------------ */

export const flasks: LevelConfig = {
  id: 'r2-flasks',
  story: [
    {
      text: 'In the Hall of Flasks the alchemists mix their reagents. Mixing two flasks multiplies their measures, and the hall counts in twelves: past twelve it wraps round, like the Great Cauldron.',
      at: 'shelf',
      focus: { vertices: ['shelf'] },
    },
    {
      text: 'Some mixes leave nothing at all. 3 × 4 is 12, exactly one whole overflow, and the bench is empty. The alchemists call such flasks annihilating, and keep them apart.',
      at: 'bench',
      focus: { vertices: ['bench'] },
    },
    {
      text: 'The Chaos smashed the labels saying which flasks are dangerous. Mix them on the bench to find every flask that can annihilate, then sort a second shelf by reasoning alone.',
      at: 'shelf',
    },
  ],
  objective: 'Find every flask in the hall that can annihilate, then sort the ten-measure shelf without mixing.',
  predict: {
    kind: 'count',
    prompt: 'The hall counts in twelves. Of its flasks 1 to 11, how many can annihilate: mix with some flask to leave exactly 0?',
    max: HALL - 1,
    unit: ['flask', 'flasks'],
    token: 'candle',
    correct: (n) => n === PREDICTED,
    explain: (
      <>
        <b>Seven</b>: 2, 3, 4, 6, 8, 9 and 10. Each shares a factor with 12, so some mix makes a whole number of twelves. 1, 5, 7 and 11 share none, and never annihilate.
      </>
    ),
  },
  hints: [
    'A mix leaves 0 exactly when the product is a whole number of twelves: 12, 24, 36 and so on.',
    'Try 2 × 6, 3 × 4 and 4 × 9. A flask annihilates when it shares a factor with 12; on the second shelf, with 10.',
    'In twelves, 2, 3, 4, 6, 8, 9 and 10 annihilate. On the ten-measure shelf, 2, 4, 5, 6 and 8 annihilate, and 1, 3, 7 and 9 are stable.',
  ],
  exam: {
    prompt: 'A hall counts in fifteens. Which of its flasks annihilates?',
    options: [
      { id: '6', text: '6: it shares the factor 3 with 15' },
      { id: '7', text: '7: mixed with 8 it makes 15, exactly one overflow' },
      { id: 'none', text: 'None: 15 is odd, and only even halls have annihilating flasks' },
    ],
    correct: '6',
    explain: (
      <>
        6 shares the factor 3 with 15, so 6 × 5 = 30, two whole fifteens, leaves <b>0</b>. 7 + 8 makes 15, but mixing multiplies: 7 × 8 = 56 leaves 11. 7 shares no factor with 15 and is stable. Odd halls have annihilating flasks too: all it
        takes is a count that is not prime.
      </>
    ),
  },
  Experiment,
  discover: () => ({
    title: 'Zero divisors: products that vanish',
    steps: [
      {
        text: (
          <>
            3 × 4 = 0 in ℤ₁₂, though neither 3 nor 4 is 0. A non-zero element a with a × b = 0 for some non-zero b is a <b>zero divisor</b>. In ℤ₁₂ they are 2, 3, 4, 6, 8, 9 and 10.
          </>
        ),
        focus: { vertices: ['f3', 'f4'] },
      },
      {
        text: (
          <>
            Each shares a factor with 12. If a and 12 share the factor d, then a × (12 ÷ d) is a whole number of twelves: 8 shares 4, and 8 × 3 = 24 leaves <b>0</b>.
          </>
        ),
        focus: { vertices: ['f8', 'f3'] },
      },
      {
        text: (
          <>
            The stable flasks 1, 5, 7 and 11 share no factor with 12, and no mix empties them. Each even has a partner that brings it back to 1: 5 × 5 = 25 leaves <b>1</b>. These are the <b>units</b>, and the Key Forge is built on them.
          </>
        ),
        focus: { vertices: ['f1', 'f5', 'f7', 'f11'] },
      },
      {
        text: (
          <>
            Zero divisors break a habit: 4 × 3 = 0 and 4 × 6 = 0, yet 3 ≠ 6. With a zero divisor you <b>cannot cancel</b>: a × b = a × c does not mean b = c.
          </>
        ),
        focus: { vertices: ['f4', 'f3', 'f6'] },
      },
      {
        text: <>Every non-zero element of ℤₙ is exactly one of the two: a zero divisor if it shares a factor with n, a unit if it does not. When n is prime, every flask is stable.</>,
        focus: { vertices: ['shelf'] },
      },
    ],
  }),
};
