import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Amount, Icon } from '../art/icons';
import { buildingById, capitalOf } from '../game/content';
import { sumRewards } from '../game/state';
import type { Celebration, Counted } from './celebration';

/**
 * The reward moment on the region map: coins and tokens fly from the restored
 * building into the top bar, and a short scroll lists what was earned.
 */
export function RewardMoment({ c, origin, onLanded, onContinue }: { c: Celebration; origin: { x: number; y: number }; onLanded: () => void; onContinue: () => void }) {
  const layer = useRef<HTMLDivElement>(null);
  const [landed, setLanded] = useState(false);
  const total = sumRewards(c.lines);
  const b = buildingById(c.building);

  // Fly the tokens once, from the anchor to their counters in the HUD.
  useLayoutEffect(() => {
    const host = layer.current;
    if (!host) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const target = (k: Counted) => {
      const el = document.querySelector<HTMLElement>(`[data-res="${k}"]`);
      const r = el?.getBoundingClientRect();
      return r ? { x: r.left + Math.min(28, r.width / 2), y: r.top + r.height / 2 } : { x: window.innerWidth / 2, y: 20 };
    };
    const flights: { icon: TokenIcon; k: Counted; n: number }[] = [
      { icon: 'gold', k: 'gold', n: Math.min(12, Math.ceil(total.gold / 10)) },
      { icon: 'knowledge', k: 'knowledge', n: Math.min(8, Math.ceil(total.knowledge / 10)) },
      { icon: 'xp', k: 'xp', n: total.xp ? 5 : 0 },
    ];
    if (reduced) {
      setLanded(true);
      onLanded();
      return;
    }
    const anims: Animation[] = [];
    let i = 0;
    for (const f of flights) {
      const to = target(f.k);
      for (let j = 0; j < f.n; j++, i++) {
        const el = document.createElement('div');
        el.className = `flying-token token-${f.k}`;
        el.innerHTML = TOKEN_SVG[f.icon];
        host.appendChild(el);
        const sx = origin.x + (Math.random() - 0.5) * 60;
        const sy = origin.y + (Math.random() - 0.5) * 30;
        const mx = (sx + to.x) / 2 + (Math.random() - 0.5) * 120;
        const my = Math.min(sy, to.y) - 60 - Math.random() * 80;
        anims.push(
          el.animate(
            [
              { transform: `translate(${sx}px, ${sy}px) scale(0.3)`, opacity: 0 },
              { transform: `translate(${sx}px, ${sy - 30}px) scale(1.1)`, opacity: 1, offset: 0.18 },
              { transform: `translate(${mx}px, ${my}px) scale(1)`, opacity: 1, offset: 0.55 },
              { transform: `translate(${to.x}px, ${to.y}px) scale(0.6)`, opacity: 0.9 },
            ],
            { duration: 1000 + Math.random() * 250, delay: i * 55, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'forwards' },
          ),
        );
      }
    }
    Promise.all(anims.map((a) => a.finished))
      .catch(() => undefined)
      .then(() => {
        host.replaceChildren();
        setLanded(true);
        onLanded();
      });
    return () => {
      anims.forEach((a) => a.cancel());
      host.replaceChildren();
    };
    // Runs once per reward moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the scroll on screen, below the building when it sits high up, otherwise above it.
  // A long list of rewards can be taller than the room above the building, so the scroll is measured and kept inside the window.
  const below = origin.y < window.innerHeight * 0.45;
  const x = Math.max(190, Math.min(window.innerWidth - 190, origin.x));
  const scroll = useRef<HTMLElement>(null);
  const [height, setHeight] = useState(0);
  useLayoutEffect(() => setHeight(scroll.current?.offsetHeight ?? 0), [landed]);
  const wanted = below ? origin.y + 64 : origin.y - 74 - height;
  const style = { left: x, top: Math.max(12, Math.min(window.innerHeight - height - 12, wanted)), visibility: height ? undefined : ('hidden' as const) };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => landed && e.key === 'Enter' && onContinue();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [landed, onContinue]);

  return (
    <>
      <div ref={layer} className="token-layer" aria-hidden />
      <section ref={scroll} className="reward-scroll parchment" style={style} role="status" aria-live="polite">
        <h2>{c.firstTime ? `${b.name} restored` : 'Practice complete'}</h2>
        <p className="story">
          {c.firstTime ? (
            <>
              {c.title} is complete{c.castle ? `, and ${capitalOf(b.region).name.replace(/^The /, 'the ')} rises again.` : '.'}
            </>
          ) : (
            <>{c.title}, played once more.</>
          )}
        </p>
        <ul className="reward-lines">
          {c.lines.map((l, i) => (
            <li key={l.label} style={{ animationDelay: `${0.25 + i * 0.15}s` }}>
              <span>{l.label}</span>
              <span className="amounts">
                {!!l.gold && <Amount icon="gold" value={l.gold} />}
                {!!l.knowledge && <Amount icon="knowledge" value={l.knowledge} />}
                {!!l.xp && <Amount icon="xp" value={l.xp} />}
              </span>
            </li>
          ))}
        </ul>
        <button className="btn" onClick={onContinue} disabled={!landed}>
          {landed ? (
            'Continue'
          ) : (
            <>
              <Icon name="gold" size={15} /> Counting…
            </>
          )}
        </button>
      </section>
    </>
  );
}

/** Small static SVG markup for the flying tokens (created outside React for the animation). */
type TokenIcon = 'gold' | 'knowledge' | 'xp';
const TOKEN_SVG: Record<TokenIcon, string> = {
  gold: '<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="9" fill="#e2bf78" stroke="#6e5020" stroke-width="1.6"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#a87f3c" stroke-width="1.2"/></svg>',
  knowledge:
    '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 6c3-1.5 6-1.5 8 .5 2-2 5-2 8-.5v12c-3-1.5-6-1.5-8 .5-2-2-5-2-8-.5z" fill="#f3e8d0" stroke="#315c46" stroke-width="1.5" stroke-linejoin="round"/><path d="M12 6.5v12" stroke="#315c46" stroke-width="1.3"/></svg>',
  xp: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" fill="#f3dc9e" stroke="#8f6a2c" stroke-width="1"/></svg>',
};
