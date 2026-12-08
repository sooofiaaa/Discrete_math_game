import { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { ExperimentApi } from '../../components/ChallengeShell';
import { useGame } from '../../game/store';
import type { LevelId } from '../../game/content';

/* Shared look of Arcanum's boards: a dusky sea, the keep's wall, and a parchment card. */

export const INK = '#3e3022';
export const SOFT_INK = '#7a6648';
export const GOLD = '#c69b52';
export const LAMP = '#f3d27a';
export const WAX = '#a4493d';
export const GREEN = '#2f5a2c';
export const BLUE = '#1f4a5a';
export const CARD = { x: 228, y: 30, w: 744, h: 584 };
export const PHONE_VIEW = '214 20 772 600';

/** The sea and the keep's wall at the left of every Arcanum board, its keyhole lit once the challenge is won. */
export function Backdrop({ lit, focus }: { lit: boolean; focus: boolean }) {
  return (
    <g>
      <defs>
        <linearGradient id="arc-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c8c2d0" />
          <stop offset="0.55" stopColor="#9aa3b6" />
          <stop offset="1" stopColor="#7d8ca0" />
        </linearGradient>
      </defs>
      <rect x="-400" y="-300" width="1800" height="1240" fill="url(#arc-sky)" />
      <path d="M-400 430 Q 0 410 220 424 Q 600 404 1400 430 V 940 H -400Z" fill="#6f8297" />
      {Array.from({ length: 10 }, (_, i) => (
        <path key={i} d={`M${-60 + i * 34} ${470 + (i % 3) * 40} q8 -5 16 0 t16 0`} stroke="#d6e0e8" strokeWidth="2" fill="none" opacity="0.55" className="anim-shimmer" style={{ animationDelay: `${i * 0.3}s` }} />
      ))}
      <g transform="translate(110 470)">
        {focus && <rect x="-80" y="-330" width="160" height="350" rx="14" className="focus-place" />}
        <ellipse cx="-6" cy="6" rx="92" ry="18" fill="#8f8672" />
        <path d="M-60 0 V-250 h12 v-14 h14 v14 h14 v-14 h14 v14 h14 v-14 h14 v14 h14 v-14 h14 v14 h10 V0Z" fill="#c9bfa8" stroke="#6e5f48" strokeWidth="2" />
        {lit && <circle cy="-170" r="60" fill="url(#gold-glow)" className="anim-pulse" />}
        <circle cy="-180" r="13" fill={lit ? LAMP : '#6a6070'} />
        <path d="M-8 -172 L8 -172 L12 -140 H-12Z" fill={lit ? LAMP : '#6a6070'} />
        <path d="M-22 0 V-50 a22 22 0 0 1 44 0 V0Z" fill="#4a4252" />
      </g>
    </g>
  );
}

/** The parchment card the challenge is played on. */
export function Card({ title, sub, focus }: { title: ReactNode; sub: ReactNode; focus: boolean }) {
  return (
    <g>
      {focus && <rect x={CARD.x - 12} y={CARD.y - 12} width={CARD.w + 24} height={CARD.h + 24} rx="14" className="focus-place" />}
      <rect x={CARD.x} y={CARD.y} width={CARD.w} height={CARD.h} rx="8" fill="#f3e8d0" stroke="#a58e5a" strokeWidth="2" />
      <rect x={CARD.x + 8} y={CARD.y + 8} width={CARD.w - 16} height={CARD.h - 16} rx="5" fill="none" stroke="#d6c39c" />
      <text x={CARD.x + 30} y={CARD.y + 46} fontFamily="Cinzel" fontWeight="700" fontSize="22" fill={INK}>
        {title}
      </text>
      <text x={CARD.x + 30} y={CARD.y + 72} fontFamily="Cinzel" fontSize="13" fill={SOFT_INK}>
        {sub}
      </text>
    </g>
  );
}

/** A button drawn on the board. */
export function BoardButton({
  x,
  y,
  w,
  h = 40,
  label,
  text,
  on = false,
  dim = false,
  onPress,
  sub,
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  label: string;
  text: ReactNode;
  on?: boolean;
  dim?: boolean;
  onPress?: () => void;
  sub?: ReactNode;
}) {
  const body = (
    <g opacity={dim ? 0.5 : 1}>
      <rect x={x} y={y} width={w} height={h} rx="8" fill={on ? '#f6deb0' : '#fbf3e1'} stroke={on ? GOLD : '#b9a57c'} strokeWidth={on ? 2.5 : 1.5} />
      <text x={x + w / 2} y={y + (sub ? h / 2 - 2 : h / 2 + 6)} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="17" fill={INK}>
        {text}
      </text>
      {sub && (
        <text x={x + w / 2} y={y + h / 2 + 14} textAnchor="middle" fontFamily="Cinzel" fontSize="11" fill={SOFT_INK}>
          {sub}
        </text>
      )}
    </g>
  );
  return onPress ? (
    <g role="button" tabIndex={0} aria-label={label} onClick={onPress} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onPress())} style={{ cursor: 'pointer' }}>
      {body}
    </g>
  ) : (
    <g aria-label={label}>{body}</g>
  );
}

/** A clock face of n marks, numbered 0 … n − 1, with its hand on `hand`. */
export function Dial({
  cx,
  cy,
  r,
  n,
  hand,
  label,
  mark = null,
  skipZero = false,
  glow = false,
}: {
  cx: number;
  cy: number;
  r: number;
  n: number;
  hand: number | null;
  label: string;
  mark?: number | null;
  skipZero?: boolean;
  glow?: boolean;
}) {
  const ang = (k: number) => (2 * Math.PI * k) / n - Math.PI / 2;
  return (
    <g aria-label={label}>
      {glow && <circle cx={cx} cy={cy} r={r + 18} fill="url(#gold-glow)" />}
      <circle cx={cx} cy={cy} r={r} fill="#fbf3e1" stroke="#8f6a2c" strokeWidth="3" />
      <circle cx={cx} cy={cy} r={r - 8} fill="none" stroke="#d6c39c" />
      {Array.from({ length: n }, (_, k) => {
        const on = hand === k;
        const x = cx + (r - 22) * Math.cos(ang(k));
        const y = cy + (r - 22) * Math.sin(ang(k));
        return (
          <g key={k} opacity={skipZero && k === 0 ? 0.35 : 1}>
            {mark === k && <circle cx={x} cy={y} r="16" fill="none" stroke={GREEN} strokeWidth="2.5" strokeDasharray="4 3" />}
            {on && <circle cx={x} cy={y} r="13" fill={LAMP} stroke={GOLD} strokeWidth="2" />}
            <text x={x} y={y + 5} textAnchor="middle" fontFamily="Cinzel" fontWeight={on ? 700 : 400} fontSize="14" fill={INK}>
              {k}
            </text>
          </g>
        );
      })}
      {hand !== null && <line x1={cx} y1={cy} x2={cx + (r - 40) * Math.cos(ang(hand))} y2={cy + (r - 40) * Math.sin(ang(hand))} stroke={WAX} strokeWidth="4" strokeLinecap="round" />}
      <circle cx={cx} cy={cy} r="6" fill={WAX} />
    </g>
  );
}

/** The optional riddle in the side panel once a challenge is won, plus the replay nudge. */
export function SidePanel({
  api,
  levelId,
  question,
  options,
  answer,
  explain,
  replay,
}: {
  api: ExperimentApi;
  levelId: LevelId;
  question: ReactNode;
  options: { id: string; text: string }[];
  answer: string;
  explain: ReactNode;
  replay: string;
}) {
  const { state } = useGame();
  const [pick, setPick] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  if (!api.side) return null;
  return createPortal(
    <div>
      {api.done && (
        <section className="scholar">
          <h3>Optional: the keeper’s riddle</h3>
          <p className="lead">{question}</p>
          {!shown && (
            <>
              {options.map((o) => (
                <button key={o.id} className={`choice ${pick === o.id ? 'sel' : ''}`} onClick={() => setPick(o.id)}>
                  {o.text}
                </button>
              ))}
              <button
                className="btn small ghost"
                style={{ marginTop: 10 }}
                disabled={!pick}
                onClick={() => {
                  setShown(true);
                  if (pick === answer) api.addBonus({ id: 'riddle', label: "Bonus: solved the keeper's riddle", knowledge: 10 });
                }}
              >
                Answer the riddle
              </button>
            </>
          )}
          {shown && (
            <p>
              <b>{pick === answer ? 'The keeper nods.' : 'Not quite.'}</b> {explain}
            </p>
          )}
        </section>
      )}
      {state.levels[levelId] && !api.done && (
        <p className="muted" style={{ marginTop: 8 }}>
          {replay}
        </p>
      )}
    </div>,
    api.side,
  );
}
