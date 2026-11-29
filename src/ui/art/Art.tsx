import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { EMPTY_TILES, HERO_LINE, HERO_TILES, REST_LINE, ROLE_ART, type Line, type Tile } from './roleArt';

// Decoration only (docs/DESIGN_GUIDE.md "Artwork"): every piece is aria-hidden, holds no text and sits in its own band.
// Two registers: bold tiles where a person arrives (`Tiles`), one pen line while they read and answer (`PenLine`).

const vars = (values: Record<string, string>) => values as CSSProperties;

/** One tile's shape, drawn in a `u` by `u` square. */
function shape(kind: Tile[2], u: number, ink: string, bg: string): ReactNode {
  const k = `k-${ink}`;
  const ks = `ks-${ink}`;
  switch (kind) {
    case 'q':
      return <path className={k} d={`M0 0 H${u} A${u} ${u} 0 0 1 0 ${u} Z`} />;
    case 'h':
      return <path className={k} d={`M0 ${u} A${u / 2} ${u / 2} 0 0 1 ${u} ${u} Z`} />;
    case 'c':
      return <circle className={k} cx={u / 2} cy={u / 2} r={u * 0.4} />;
    case 'o':
      return <circle className={k} cx={u / 2} cy={u / 2} r={u * 0.2} />;
    case 'r':
      return <circle className={ks} cx={u / 2} cy={u / 2} r={u * 0.28} strokeWidth={u * 0.13} />;
    case 'd':
      return [0.2, 0.5, 0.8].flatMap((x) => [0.2, 0.5, 0.8].map((y) => <circle key={`${x}${y}`} className={k} cx={u * x} cy={u * y} r={u / 14} />));
    case 's':
      return [1, 3, 5, 7].map((n) => <rect key={n} className={k} y={(u / 9) * n} width={u} height={u / 9} />);
    case 'b':
      return <rect className={k} y={u * 0.38} width={u} height={u * 0.24} />;
    case 'a':
      return <path className={ks} d={`M${u / 2} 0 A${u / 2} ${u / 2} 0 0 1 0 ${u / 2}`} strokeWidth={u * 0.24} />;
    case 'f':
      return <rect className={k} width={u} height={u} />;
    case 'm':
      return (
        <>
          <circle className={k} cx={u / 2} cy={u / 2} r={u * 0.3} />
          <circle className={`k-${bg || 'p'}`} cx={u * 0.63} cy={u * 0.4} r={u * 0.25} />
        </>
      );
    case 'open':
      return <rect className={`${ks} tile-open`} x={u * 0.1} y={u * 0.1} width={u * 0.8} height={u * 0.8} rx={u * 0.04} />;
  }
}

/** A tile poster. Tiles turn in once from the top-left corner when `play` is set; the library draws them still. */
function Tiles({ tiles, unit, viewBox, slice }: { tiles: readonly Tile[]; unit: number; viewBox: string; slice?: boolean }) {
  return (
    <svg viewBox={viewBox} preserveAspectRatio={slice ? 'xMidYMid slice' : undefined} focusable="false">
      {tiles.map(([col, row, kind, ink, rot = 0, bg = '', motion = ''], index) => (
        <g key={index} transform={`translate(${col * unit} ${row * unit})`}>
          <g className={`tl${motion ? ` tl--${motion}` : ''}`} style={vars({ '--d': `${((col + row) * 0.06).toFixed(2)}s` })}>
            {bg && <rect className={`k-${bg}`} width={unit} height={unit} />}
            <g transform={rot ? `rotate(${rot} ${unit / 2} ${unit / 2})` : undefined}>{shape(kind, unit, ink, bg)}</g>
          </g>
        </g>
      ))}
    </svg>
  );
}

/** A pen line and its dot. `pathLength` 1 lets one CSS rule draw any line, whatever its real length. */
function Pen({ line, d, delay = 0, className }: { line: Line; d: string; delay?: number; className?: string }) {
  const t = line.t ?? 2.2;
  return (
    <g className={className}>
      <path className="ln" pathLength={1} d={d} style={vars({ '--t': `${t + 0.3}s`, '--d': `${delay}s` })} />
      {line.dot && <circle className="dot" cx={line.dot[0]} cy={line.dot[1]} r={line.dot[2]} style={vars({ '--d': `${delay + t}s` })} />}
    </g>
  );
}

/** A role's line, run on past both edges of its 320-wide box so it can cross a band of any width. */
const throughLine = (d: string) => `${d.replace(/^M0 (\S+)/, 'M-160 $1 H0')} H480`;

/** The bold-shapes tile for a library card. Still: forty-eight cards turning at once would be busy. */
export function RoleTiles({ roleId }: { roleId: string }) {
  const art = ROLE_ART[roleId];
  if (!art) return null;
  return (
    <div className="art art--c card-art" aria-hidden="true">
      <Tiles tiles={art.tiles} unit={40} viewBox="0 0 320 120" />
    </div>
  );
}

/** Explore's opening band: the poster, with the pen line that runs on into every story already passing through it. */
export function HeroArt() {
  return (
    <div className="art art--c art--play art-band art-hero" aria-hidden="true">
      <svg viewBox="0 0 720 135" preserveAspectRatio="xMidYMid slice" focusable="false">
        <Tiles tiles={HERO_TILES} unit={45} viewBox="0 0 720 135" />
        <g className="thread">
          <path className="ln ln--halo" pathLength={1} d={HERO_LINE.d} style={vars({ '--t': '2.6s', '--d': '0.7s' })} />
          <path className="ln" pathLength={1} d={HERO_LINE.d} style={vars({ '--t': '2.6s', '--d': '0.7s' })} />
        </g>
      </svg>
    </div>
  );
}

/** A small poster over a first-visit empty state, with one tile left open. */
export function EmptyArt({ kind }: { kind: keyof typeof EMPTY_TILES }) {
  return (
    <div className="art art--c art--play art-empty" aria-hidden="true">
      <Tiles tiles={EMPTY_TILES[kind]} unit={40} viewBox="0 0 200 80" />
    </div>
  );
}

/**
 * The story line on screen now (or that left it a moment ago), so the next one can pull the same thread through.
 * The next story renders while this one is still mounted, so it is recorded on mount. Kept for this visit only.
 */
let lastStory: { storyId: string; roleId: string; live: boolean; at: number } | undefined;

/**
 * The pen line at the top of a story. It draws itself once; arriving straight from another story, that story's line
 * first pulls on through to the right while this one draws in from the left, so the set reads as one thread.
 */
export function StoryLine({ roleId, storyId }: { roleId: string; storyId: string }) {
  const [from] = useState(() => (lastStory && lastStory.storyId !== storyId && (lastStory.live || performance.now() - lastStory.at < 1500) ? ROLE_ART[lastStory.roleId]?.line : undefined));
  useEffect(() => {
    const mine = { storyId, roleId, live: true, at: 0 };
    lastStory = mine;
    return () => {
      mine.live = false;
      mine.at = performance.now();
    };
  }, [storyId, roleId]);
  const art = ROLE_ART[roleId];
  if (!art) return null;
  return (
    <div className="art art--b art--play art-band art-story" aria-hidden="true">
      <svg viewBox="0 14 320 100" focusable="false">
        {from && <Pen line={{ ...from, dot: undefined }} d={throughLine(from.d)} className="leave" />}
        <Pen line={art.line} d={throughLine(art.line.d)} delay={from ? 0.05 : 0} className={from ? 'follow' : undefined} />
      </svg>
    </div>
  );
}

/** The reflection and the end of a set: the line comes in from the left and comes to rest. */
export function RestLine() {
  return (
    <div className="art art--b art--play art-band art-rest" aria-hidden="true">
      <svg viewBox="0 16 360 64" focusable="false">
        <Pen line={REST_LINE} d={REST_LINE.d.replace(/^M0 (\S+)/, 'M-160 $1 H0')} />
      </svg>
    </div>
  );
}

/** The same pen underlining a chosen answer. Identical for every answer: it marks the choice, never its value. */
export function AnswerPen() {
  return (
    <svg className="answer-pen" viewBox="0 0 60 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path pathLength={1} d="M2 5 C 14 2, 30 7, 58 3" />
    </svg>
  );
}
