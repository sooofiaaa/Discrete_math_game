import { useContext, useEffect, useRef, useState } from 'react';
import { ArtDefs, House, Tree } from '../art/sprites';
import { BoardOverlayContext } from '../components/boardNote';
import type { ExperimentApi, LevelConfig } from '../components/ChallengeShell';
import { BoardNote } from '../components/MapNote';
import { useNarrow } from '../components/useNarrow';
import { augmentingPath, hallViolator, makeGraph, maximumMatching, neighbourhood, type Graph, type Matching } from '../math/graph';
import { BLUE, CARD, Card, GOLD, GREEN, INK, PHONE_VIEW, SOFT_INK, SidePanel, WAX } from './arcanum/scenery';
import { pressable } from './pressable';

/* ------------------------------------------------------------------ */
/* The fairs                                                            */
/* ------------------------------------------------------------------ */

export const GUILDS: Record<string, { name: string; crest: string }> = {
  S: { name: 'Smiths', crest: '#5b5f6b' },
  W: { name: 'Weavers', crest: '#8a5aa0' },
  B: { name: 'Bakers', crest: '#c69b52' },
  M: { name: 'Masons', crest: '#8b7d6b' },
  T: { name: 'Tanners', crest: '#8b5a3c' },
  D: { name: 'Dyers', crest: '#3f6f8a' },
};
export const SHOPS: Record<string, string> = {
  f: 'Forge',
  l: 'Loom House',
  o: 'Oven',
  q: 'Stone Yard',
  m: 'Mill',
  w: 'Well House',
};

export interface Fair {
  guilds: string[];
  shops: string[];
  /** The workshops each guild will accept. */
  accepts: Record<string, string[]>;
}

/**
 * Three fairs: the first can house everyone, but a greedy start gets stuck; in the second every guild accepts two
 * workshops, yet four of them share only three; the third looks as crowded as the second and can house everyone.
 */
export const FAIRS: Fair[] = [
  {
    guilds: ['S', 'W', 'B', 'M', 'T'],
    shops: ['f', 'l', 'o', 'q', 'm'],
    accepts: { S: ['f', 'o', 'm'], W: ['f', 'l'], B: ['o'], M: ['q', 'm'], T: ['l'] },
  },
  {
    guilds: ['S', 'W', 'B', 'M', 'T', 'D'],
    shops: ['f', 'o', 'q', 'l', 'w', 'm'],
    accepts: { S: ['f', 'o'], W: ['l', 'w'], B: ['m', 'l'], M: ['o', 'q'], T: ['w', 'm'], D: ['l', 'm'] },
  },
  {
    guilds: ['S', 'W', 'B', 'M', 'T', 'D'],
    shops: ['f', 'l', 'o', 'q', 'm', 'w'],
    accepts: { S: ['f', 'q'], W: ['l', 'o'], B: ['o'], M: ['q', 'm'], T: ['w', 'l'], D: ['m', 'w', 'f'] },
  },
];

export const graphOf = (f: Fair): Graph =>
  makeGraph(
    [...f.guilds, ...f.shops],
    f.guilds.flatMap((g) => f.accepts[g].map((s) => [g, s] as [string, string])),
  );
/** The most guilds each fair can house. */
export const mostHoused = (f: Fair) => Object.keys(maximumMatching(graphOf(f), f.guilds)).length;
/** The prediction: how many of the first fair's five guilds can be housed at once. */
export const PREDICTED = mostHoused(FAIRS[0]);
/** The crowded group of the second fair. */
export const CROWDED = hallViolator(graphOf(FAIRS[1]), FAIRS[1].guilds)!;
/** The greedy start the story warns about, and the swap chain that rescues it. */
export const GREEDY: Matching = { S: 'f', W: 'l', B: 'o', M: 'q' };
export const RESCUE = augmentingPath(graphOf(FAIRS[0]), GREEDY, 'T')!;

const names = (ids: string[]) => {
  const n = ids.map((g) => `the ${GUILDS[g].name}`);
  return n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`;
};
const shopList = (ids: string[]) => {
  const n = ids.map((s) => `the ${SHOPS[s]}`);
  return n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`;
};
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const NUMBER = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];

/* ------------------------------------------------------------------ */
/* The board                                                            */
/* ------------------------------------------------------------------ */

const ROW_Y = (i: number, n: number) => 168 + i * 72 + (6 - n) * 36;
const GUILD_X = CARD.x + 40;
const SHOP_X = CARD.x + CARD.w - 220;
const BOX_W = 180;
const BOX_H = 50;

/** The meadow below Castle Discreta, with the Guild Hall at the left of the board. */
function Backdrop({ lit, focus }: { lit: boolean; focus: boolean }) {
  return (
    <g>
      <defs>
        <linearGradient id="guild-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#cfe0e4" />
          <stop offset="0.5" stopColor="#b9d1c8" />
          <stop offset="1" stopColor="#9ab889" />
        </linearGradient>
      </defs>
      <rect x="-400" y="-300" width="1800" height="1240" fill="url(#guild-sky)" />
      <path d="M-400 400 Q -100 360 120 388 Q 400 350 1400 392 V 940 H -400Z" fill="#7d9558" />
      <path d="M-400 470 Q 0 440 240 462 Q 600 440 1400 470 V 940 H -400Z" fill="#6f874c" />
      <Tree x={30} y={470} s={1.1} hue={2} />
      <Tree x={190} y={500} s={0.9} hue={4} />
      <g transform="translate(110 470)">
        {focus && <rect x="-90" y="-150" width="180" height="170" rx="14" className="focus-place" />}
        {lit && <circle cy="-50" r="80" fill="url(#gold-glow)" className="anim-pulse" />}
        <House x={0} y={0} s={3.2} roof="#8a5aa0" ruined={!lit} smoke={lit} />
      </g>
    </g>
  );
}

interface BoardProps {
  fair: Fair;
  housed: Matching;
  picked: string | null;
  group: string[] | null;
  chain: string[];
  miss: string | null;
  lit: boolean;
  onGuild?: (g: string) => void;
  onShop?: (s: string) => void;
}

function GuildBoard(p: BoardProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const narrow = useNarrow();
  const { focus } = useContext(BoardOverlayContext);
  const focused = new Set(focus?.vertices ?? []);
  const { fair } = p;
  const gy = (g: string) => ROW_Y(fair.guilds.indexOf(g), fair.guilds.length);
  const sy = (s: string) => ROW_Y(fair.shops.indexOf(s), fair.shops.length);
  const owner = new Map(Object.entries(p.housed).map(([g, s]) => [s, g]));
  const groupShops = new Set(p.group ? neighbourhood(graphOf(fair), p.group) : []);
  const chainLinks = new Set(p.chain.slice(1).map((x, i) => [p.chain[i], x].sort().join('-')));
  const anchors: Record<string, { x: number; y: number; below?: boolean }> = {
    hall: { x: 110, y: 330 },
    card: { x: CARD.x + CARD.w / 2, y: CARD.y + 40 },
    start: narrow ? { x: CARD.x + CARD.w / 2, y: CARD.y + 40 } : { x: CARD.x + CARD.w / 2, y: 120 },
  };
  for (const g of fair.guilds) anchors[`g-${g}`] = { x: GUILD_X + BOX_W / 2, y: gy(g) - 4 };
  for (const s of fair.shops) anchors[`s-${s}`] = { x: SHOP_X + BOX_W / 2, y: sy(s) - 4 };

  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? PHONE_VIEW : '0 0 1000 640'} preserveAspectRatio="xMidYMid meet" role="group" aria-label="The Guild Fair">
        <ArtDefs />
        <Backdrop lit={p.lit} focus={focused.has('hall')} />
        <Card title="The Guild Fair" sub="one workshop for each guild · a guild works only in the workshops joined to it" focus={focused.has('card')} />
        <text x={GUILD_X} y={136} fontFamily="Cinzel" fontSize="13" fill={SOFT_INK}>
          guilds
        </text>
        <text x={SHOP_X + BOX_W} y={136} textAnchor="end" fontFamily="Cinzel" fontSize="13" fill={SOFT_INK}>
          workshops
        </text>
        {/* The links: which workshops each guild accepts */}
        <g>
          {fair.guilds.flatMap((g) =>
            fair.accepts[g].map((s) => {
              const housed = p.housed[g] === s;
              const inChain = chainLinks.has([g, s].sort().join('-'));
              const crowd = !!p.group?.includes(g);
              const mine = p.picked === g;
              const focusLink = focused.has(`g-${g}`) && focused.has(`s-${s}`);
              const stroke = housed ? GOLD : inChain ? GREEN : crowd ? WAX : mine ? BLUE : '#b9a57c';
              return (
                <g key={g + s}>
                  {focusLink && <line x1={GUILD_X + BOX_W} y1={gy(g)} x2={SHOP_X} y2={sy(s)} stroke="#f2b441" strokeWidth="12" strokeLinecap="round" opacity="0.5" />}
                  <line
                    x1={GUILD_X + BOX_W}
                    y1={gy(g)}
                    x2={SHOP_X}
                    y2={sy(s)}
                    stroke={stroke}
                    strokeWidth={housed ? 5 : inChain || crowd || mine ? 3 : 1.8}
                    strokeDasharray={housed || inChain ? undefined : '6 5'}
                    strokeLinecap="round"
                  />
                </g>
              );
            }),
          )}
        </g>
        <g key={p.miss ?? 'fair'} className={p.miss ? 'cell-miss' : undefined}>
          {fair.guilds.map((g) => {
            const y = gy(g);
            const home = p.housed[g];
            const on = p.picked === g;
            const crowd = !!p.group?.includes(g);
            const body = (
              <>
                {focused.has(`g-${g}`) && <rect x={GUILD_X - 8} y={y - BOX_H / 2 - 8} width={BOX_W + 16} height={BOX_H + 16} rx="12" className="focus-place" />}
                <rect x={GUILD_X} y={y - BOX_H / 2} width={BOX_W} height={BOX_H} rx="8" fill={crowd ? '#f3d9cf' : on ? '#f6deb0' : '#fbf3e1'} stroke={crowd ? WAX : on ? GOLD : '#b9a57c'} strokeWidth={on || crowd ? 2.5 : 1.2} />
                <circle cx={GUILD_X + 24} cy={y} r="12" fill={GUILDS[g].crest} stroke="#fbf3e1" strokeWidth="2" />
                <text x={GUILD_X + 44} y={y - 3} fontFamily="Cinzel" fontWeight="700" fontSize="15" fill={INK}>
                  {GUILDS[g].name}
                </text>
                <text x={GUILD_X + 44} y={y + 14} fontFamily="Cinzel" fontSize="10.5" fill={home ? GREEN : SOFT_INK}>
                  {home ? `in the ${SHOPS[home]}` : 'waiting'}
                </text>
              </>
            );
            const label = `${GUILDS[g].name}, ${home ? `in the ${SHOPS[home]}` : 'waiting'}, accepts ${fair.accepts[g].map((s) => SHOPS[s]).join(', ')}`;
            return p.onGuild ? (
              <g key={g} {...pressable(label, () => p.onGuild!(g))}>
                {body}
              </g>
            ) : (
              <g key={g} aria-label={label}>
                {body}
              </g>
            );
          })}
          {fair.shops.map((s) => {
            const y = sy(s);
            const who = owner.get(s);
            const crowd = groupShops.has(s);
            const body = (
              <>
                {focused.has(`s-${s}`) && <rect x={SHOP_X - 8} y={y - BOX_H / 2 - 8} width={BOX_W + 16} height={BOX_H + 16} rx="12" className="focus-place" />}
                <rect x={SHOP_X} y={y - BOX_H / 2} width={BOX_W} height={BOX_H} rx="8" fill={crowd ? '#f3d9cf' : who ? '#efe2c2' : '#fbf3e1'} stroke={crowd ? WAX : who ? GOLD : '#b9a57c'} strokeWidth={crowd ? 2.5 : 1.2} />
                <House x={SHOP_X + BOX_W - 26} y={y + 12} s={0.85} roof={who ? GUILDS[who].crest : '#a58e5a'} />
                <text x={SHOP_X + 14} y={y - 3} fontFamily="Cinzel" fontWeight="700" fontSize="15" fill={INK}>
                  {SHOPS[s]}
                </text>
                <text x={SHOP_X + 14} y={y + 14} fontFamily="Cinzel" fontSize="10.5" fill={who ? GREEN : SOFT_INK}>
                  {who ? `the ${GUILDS[who].name}` : 'free'}
                </text>
              </>
            );
            const label = `${SHOPS[s]}, ${who ? `taken by the ${GUILDS[who].name}` : 'free'}`;
            return p.onShop ? (
              <g key={s} {...pressable(label, () => p.onShop!(s))}>
                {body}
              </g>
            ) : (
              <g key={s} aria-label={label}>
                {body}
              </g>
            );
          })}
        </g>
        <rect x="-500" y="-300" width="2000" height="1240" fill="url(#vignette)" pointerEvents="none" />
      </svg>
      <BoardNote svgRef={svgRef} anchors={anchors} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The experiment                                                       */
/* ------------------------------------------------------------------ */

function Experiment({ api }: { api: ExperimentApi }) {
  const [round, setRound] = useState(0);
  const [housed, setHoused] = useState<Matching>({});
  const [picked, setPicked] = useState<string | null>(null);
  const [group, setGroup] = useState<string[] | null>(null);
  const [solved, setSolved] = useState(false);
  const [slips, setSlips] = useState(0);
  const live = api.active && !api.done;
  const fair = FAIRS[round];
  const g = graphOf(fair);
  const most = mostHoused(fair);
  const count = Object.keys(housed).length;
  const owner = new Map(Object.entries(housed).map(([k, s]) => [s, k]));

  useEffect(() => {
    if (api.phase === 'experiment' && live && round === 0 && count === 0) {
      api.setFeedback({
        tone: 'info',
        at: 'start',
        title: 'House the guilds',
        body: 'Press a guild, then a workshop joined to it. Each workshop takes one guild. Give a guild a workshop that is already taken and the guild there moves out to find another.',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.phase, live]);

  const slip = (title: string, body: string) => {
    api.attempt();
    setSlips((n) => n + 1);
    api.setFeedback({ tone: 'warn', at: 'start', title, body });
  };

  const win = (title: string, body: string) => {
    setSolved(true);
    setPicked(null);
    if (round < FAIRS.length - 1) {
      api.setFeedback({ tone: 'success', at: 'start', title, body });
      return;
    }
    if (!slips) api.addBonus({ id: 'no-slips', label: 'Bonus: every fair settled without a slip', knowledge: 12 });
    api.complete({});
    api.setFeedback({ tone: 'success', at: 'start', title, body: `${body} The Guild Hall is restored.` });
  };

  const settle = (next: Matching) => {
    setHoused(next);
    const n = Object.keys(next).length;
    if (n === fair.guilds.length) {
      win(
        `All ${NUMBER[n]} guilds housed`,
        round === 0
          ? 'Every guild has a workshop it accepts, and no workshop holds two.'
          : 'This fair looked as crowded as the last, but no group of guilds was short of workshops, so a plan existed.',
      );
      return;
    }
    if (n === most && round === 1) {
      const out = fair.guilds.filter((x) => next[x] === undefined);
      api.setFeedback({
        tone: 'info',
        at: 'start',
        title: `${capital(NUMBER[n])} of ${NUMBER[fair.guilds.length]} housed`,
        body: `${capital(names(out))} still wait. If you think no plan can house everyone, name the crowded group: the guilds with fewer workshops between them than members.`,
      });
      return;
    }
    api.setFeedback(null);
  };

  const pickGuild = (x: string) => {
    if (!live || solved) return;
    if (group) {
      setGroup(group.includes(x) ? group.filter((y) => y !== x) : [...group, x]);
      api.setFeedback(null);
      return;
    }
    setPicked(picked === x ? null : x);
  };

  const pickShop = (s: string) => {
    if (!live || solved || group) return;
    const who = owner.get(s);
    if (!picked) {
      if (who) setPicked(who);
      else api.setFeedback({ tone: 'info', at: 'start', title: 'Choose a guild first', body: `Press a guild, then the ${SHOPS[s]}, to move it in.` });
      return;
    }
    if (housed[picked] === s) {
      // Pressing a guild's own workshop sends it out again.
      settle(Object.fromEntries(Object.entries(housed).filter(([x]) => x !== picked)));
      return;
    }
    if (!fair.accepts[picked].includes(s)) {
      api.setFeedback({ tone: 'warn', at: 'start', title: `The ${GUILDS[picked].name} cannot use the ${SHOPS[s]}`, body: `They accept only ${shopList(fair.accepts[picked])}.` });
      return;
    }
    const next: Matching = { ...housed, [picked]: s };
    if (who) {
      delete next[who];
      setPicked(who);
      setHoused(next);
      api.setFeedback({ tone: 'info', at: 'start', title: `The ${GUILDS[who].name} move out`, body: `The ${GUILDS[picked].name} take the ${SHOPS[s]}. Find the ${GUILDS[who].name} another workshop: they accept ${shopList(fair.accepts[who])}.` });
      return;
    }
    setPicked(null);
    settle(next);
  };

  const accuse = () => {
    if (!live || solved || !group?.length) return;
    const shops = neighbourhood(g, group);
    if (shops.length >= group.length) {
      slip(
        `${capital(NUMBER[group.length])} ${group.length === 1 ? 'guild' : 'guilds'}, ${NUMBER[shops.length]} ${shops.length === 1 ? 'workshop' : 'workshops'}`,
        `${capital(names(group))} accept ${shopList(shops)} between them: room enough for each. A crowded group has fewer workshops than guilds.`,
      );
      return;
    }
    win(
      `${capital(NUMBER[group.length])} guilds, ${NUMBER[shops.length]} ${shops.length === 1 ? 'workshop' : 'workshops'}`,
      `${capital(names(group))} accept only ${shopList(shops)} between them. However the workshops are shared out, one of them is left without: no plan can house every guild.`,
    );
  };

  const next = () => {
    if (!live || !solved || round >= FAIRS.length - 1) return;
    setRound(round + 1);
    setHoused({});
    setPicked(null);
    setGroup(null);
    setSolved(false);
    api.setFeedback(null);
  };

  const finished = api.phase === 'discover';
  // In Discover a step may ask for a fair by focusing 'fair-0', 'fair-1' or 'fair-2'.
  const { focus } = useContext(BoardOverlayContext);
  const asked = (focus?.vertices ?? []).find((v) => v.startsWith('fair-'));
  const showRound = finished ? (asked ? Number(asked.slice(5)) : 1) : round;
  const shown = FAIRS[showRound];
  const showHoused = finished ? (showRound === 0 && asked && focus?.vertices?.includes('greedy') ? GREEDY : maximumMatching(graphOf(shown), shown.guilds)) : housed;
  const showGroup = finished ? (showRound === 1 ? CROWDED : null) : group;
  const showChain = finished && showRound === 0 && focus?.vertices?.includes('greedy') ? RESCUE : [];

  return (
    <>
      <GuildBoard
        fair={shown}
        housed={showHoused}
        picked={finished ? null : picked}
        group={showGroup}
        chain={showChain}
        miss={slips ? `s${slips}` : null}
        lit={finished || api.done}
        onGuild={live && !solved ? pickGuild : undefined}
        onShop={live && !solved && !group ? pickShop : undefined}
      />
      {api.phase === 'experiment' && (
        <div className="board-status forest-panel seal-bar">
          {live && !solved && !group ? (
            <>
              <span>{`${count} of ${fair.guilds.length} housed`}</span>
              <button className="btn small ghost" onClick={() => settle({})} disabled={!count}>
                Clear
              </button>
              <button
                className="btn small ghost"
                onClick={() => {
                  setPicked(null);
                  setGroup([]);
                  api.setFeedback({ tone: 'info', at: 'start', title: 'Name a crowded group', body: 'Press the guilds you think are short of workshops. The workshops they accept between them light up.' });
                }}
              >
                Name a crowded group
              </button>
            </>
          ) : live && !solved && group ? (
            <>
              <span>{`${group.length} ${group.length === 1 ? 'guild' : 'guilds'} · ${neighbourhood(g, group).length} workshops`}</span>
              <button className="btn small ghost" onClick={accuse} disabled={!group.length}>
                Too few workshops
              </button>
              <button
                className="btn small ghost"
                onClick={() => {
                  setGroup(null);
                  api.setFeedback(null);
                }}
              >
                Back to housing
              </button>
            </>
          ) : live ? (
            <button className="btn small ghost" onClick={next}>
              Next fair
            </button>
          ) : (
            <span>{api.done ? 'Every guild has its answer' : 'Watch the fair'}</span>
          )}
        </div>
      )}
      <SidePanel
        api={api}
        levelId="g5-guilds"
        question="At a great fair, every guild accepts exactly three workshops, and every workshop is accepted by exactly three guilds. Can every guild be housed?"
        options={[
          { id: 'always', text: 'Always' },
          { id: 'depends', text: 'It depends on who accepts what' },
          { id: 'never', text: 'Never: three is too many to share' },
        ]}
        answer="always"
        explain={
          <>
            <b>Always.</b> Any k guilds send out 3k links, and each workshop receives only three, so those links land in at least k workshops. No group is ever crowded, and Hall’s theorem does the rest.
          </>
        }
        replay="You have settled the fairs before. Try every fair without a slip."
      />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The challenge                                                        */
/* ------------------------------------------------------------------ */

export const guilds: LevelConfig = {
  id: 'g5-guilds',
  story: [
    {
      text: 'With the roads rebuilt, the guilds of Graphoria are coming back to market. The Guild Hall must give each guild a workshop of its own, but the Chaos tore up its ledgers.',
      at: 'hall',
      focus: { vertices: ['hall'] },
    },
    {
      text: 'Each guild works only where the hearths, water and light suit its craft. A dotted line joins it to every workshop it will accept, and no workshop can hold two guilds.',
      at: 'start',
      focus: { vertices: ['card'] },
    },
    {
      text: 'Three fairs are coming. House every guild at each, or, if a fair cannot be settled, show the Hall why no plan ever could.',
      at: 'start',
    },
  ],
  objective: 'At each fair, give every guild a different workshop it accepts, or name a group of guilds that accept fewer workshops between them than there are guilds in it.',
  predict: {
    kind: 'count',
    prompt: 'At the first fair, five guilds share five workshops. How many of the guilds can be housed at once, each in a different workshop it accepts?',
    max: 5,
    unit: ['guild', 'guilds'],
    correct: (k) => k === PREDICTED,
    explain: (
      <>
        <b>All five.</b> The Bakers must take the Oven and the Tanners the Loom House, so the Weavers take the Forge, the Smiths the Mill and the Masons the Stone Yard. Give the Smiths the Forge first and the Tanners are stuck, but a chain of moves still finds room.
      </>
    ),
  },
  hints: [
    'A guild that accepts only one workshop must have that one. Start with those, and work outwards.',
    'If a guild is stuck, give it a taken workshop anyway: the guild there moves out and looks for another. If no chain of moves ever reaches a free workshop, look for a group of guilds with fewer workshops between them than members.',
    'First fair: Smiths in the Mill, Weavers in the Forge. Second fair: the Weavers, Bakers, Tanners and Dyers share only the Loom House, Well House and Mill. Third fair: the Bakers take the Oven, so the Weavers take the Loom House and the Tanners the Well House.',
  ],
  exam: {
    prompt: 'At a fair of ten guilds and ten workshops, four of the guilds accept only three workshops between them, and every other group has room. How many guilds can be housed at once?',
    options: [
      { id: 'nine', text: 'Nine' },
      { id: 'seven', text: 'Seven' },
      { id: 'three', text: 'Three' },
    ],
    correct: 'nine',
    explain: (
      <>
        The four crowded guilds fill at most three workshops, so one of them is always left out: at most <b>nine</b>. And no group is short by more than one, so the same swap chains that prove Hall’s theorem house all but that one guild.
      </>
    ),
  },
  Experiment,
  discover: () => ({
    title: 'Crowds are the only obstacle',
    steps: [
      {
        text: (
          <>
            At the first fair, giving the Smiths the Forge leaves the Tanners stuck. A <b>swap chain</b> rescues them: the Tanners take the Loom House, the Weavers move to the Forge, and the Smiths to the free Mill. Each chain of this kind houses one more guild.
          </>
        ),
        focus: { vertices: ['fair-0', 'greedy', 'g-T', 'g-W', 'g-S'] },
      },
      {
        text: (
          <>
            At the second fair every guild accepted two workshops, yet {names(CROWDED)} accept only {shopList(neighbourhood(graphOf(FAIRS[1]), CROWDED))} between them. {capital(NUMBER[CROWDED.length])} guilds cannot share three workshops: no plan houses them all.
          </>
        ),
        focus: { vertices: ['fair-1', ...CROWDED.map((x) => `g-${x}`)] },
      },
      {
        text: (
          <>
            <b>Hall’s theorem</b>: every guild can be housed exactly when every group of k guilds accepts at least k workshops between them. In symbols, a bipartite graph has a matching covering X if and only if |N(S)| ≥ |S| for every S ⊆ X.
          </>
        ),
        focus: { vertices: ['fair-2', 'card'] },
      },
      {
        text: (
          <>
            Why crowds are the only obstacle: take a plan that houses as many guilds as possible, and a guild left out. The guilds that swap chains from it can reach accept only each other’s workshops, one fewer than their number. So either a chain houses one more, or it uncovers a crowded group.
          </>
        ),
        focus: { vertices: ['fair-1', 'hall'] },
      },
    ],
  }),
};
