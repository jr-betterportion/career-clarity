// The artwork as data (docs/DESIGN_GUIDE.md "Artwork"): one bold-shapes tile composition and one pen line per role.
// No React here. `Art.tsx` draws these; `roleArt.test.ts` fails if a role in the catalog has no entry.

/** Art inks. Keys, not colours, so the palette lives in one place (`art.css`). `y` is marigold: decoration only. */
export type Ink = 'n' | 'b' | 's' | 't' | 'y' | 'c' | 'p' | 'l';

/**
 * One square tile on a loose grid: [column, row, kind, ink, rotation in degrees, background ink, motion].
 * Kinds: `q` quarter disc, `h` half disc, `c` disc, `o` small disc, `r` ring, `d` nine dots, `s` four stripes,
 * `b` bar, `a` bent bar, `f` solid square, `m` moon, `open` a dashed empty square.
 * Motion: `sun` turns in last, `odd` arrives a beat late, `tilt` sits a little off the grid, `drop` falls in.
 */
export type Tile = readonly [col: number, row: number, kind: TileKind, ink: Ink, rot?: number, bg?: Ink | '', motion?: 'sun' | 'odd' | 'tilt' | 'drop' | ''];
export type TileKind = 'q' | 'h' | 'c' | 'o' | 'r' | 'd' | 's' | 'b' | 'a' | 'f' | 'm' | 'open';

/**
 * One pen line drawn in a 320 by 120 box, starting at x 0 and ending near x 320, plus the one dot that marks what
 * matters. `Art.tsx` runs the line on from the left and right edges so it reads as one thread across the screen.
 */
export interface Line {
  d: string;
  dot?: readonly [cx: number, cy: number, r: number];
  /** Seconds to draw the motif. */
  t?: number;
}

export interface RoleArt {
  /** Eight columns by three rows of 40-unit tiles (a 320 by 120 box). */
  tiles: readonly Tile[];
  line: Line;
}

// Reused pen loops: each advances to the right and returns to its own height.
const loop = 'c 7.2 0 16.2 -7.2 14.4 -16.2 c -0.9 -8.1 -11.7 -7.2 -10.8 3.6 c 0.9 9 9 12.6 18 12.6'; // 21.6 wide
const bigLoop = 'c 10.8 0 24.3 -10.8 21.6 -24.3 c -1.4 -12.2 -17.6 -10.8 -16.2 5.4 c 1.4 13.5 13.5 18.9 27 18.9'; // 32.4 wide
const tinyLoop = 'c 4.3 0 9.7 -4.3 8.6 -9.7 c -0.5 -4.9 -7 -4.3 -6.5 2.2 c 0.5 5.4 5.4 7.5 10.8 7.5'; // 12.9 wide
const rep = (part: string, n: number, gap = '') => Array.from({ length: n }, () => part).join(` ${gap} `);

export const ROLE_ART: Record<string, RoleArt> = {
  // A row of the same disc with one quarter turned: the pattern that explains the problem.
  quality_engineer: {
    tiles: [[1, 0, 'd', 's'], [6, 0, 's', 'c'], [1, 1, 'c', 's'], [2, 1, 'c', 's'], [3, 1, 'c', 's'], [4, 1, 'q', 't', 0, '', 'odd'], [5, 1, 'c', 's'], [6, 1, 'c', 's'], [0, 2, 'h', 'n'], [7, 2, 'q', 'n', 270]],
    line: { d: 'M0 84 H70 q11 -18 22 0 q11 -18 22 0 q11 -18 22 0 q11 -44 22 0 q11 -18 22 0 q11 -18 22 0 q11 -18 22 0 H320', dot: [147, 30, 5] },
  },
  // Ledger rows, read back and forth, with one figure marked.
  bookkeeping: {
    tiles: [[2, 0, 's', 's'], [3, 0, 's', 's'], [4, 0, 's', 's'], [0, 1, 'o', 'b'], [2, 1, 'd', 'n'], [3, 1, 'd', 'n'], [4, 1, 'd', 'n', 0, 'y'], [5, 1, 'd', 'n'], [6, 0, 'c', 't'], [1, 2, 'f', 'c'], [6, 2, 'h', 'c'], [7, 2, 'h', 'n']],
    line: { d: 'M0 96 H64 V36 H236 V56 H64 V76 H236 V96 H320', dot: [198, 66, 5], t: 2.6 },
  },
  // Two voices make one circle; the queue waits beside it.
  customer_support: {
    tiles: [[0, 0, 's', 'c'], [1, 0, 'q', 'b', 180], [2, 0, 'q', 't', 270], [1, 1, 'q', 't', 90], [2, 1, 'q', 'b', 0], [4, 0, 'd', 'c'], [4, 1, 'o', 's'], [5, 1, 'o', 's'], [6, 1, 'o', 's'], [7, 1, 'c', 'n'], [0, 2, 'h', 'n'], [2, 2, 'h', 'c'], [3, 2, 'h', 't']],
    line: { d: 'M0 96 H40 q18 -34 36 0 q24 -52 48 0 H160 q18 -34 36 0 q24 -52 48 0 H320', dot: [100, 40, 5] },
  },
  // Wires, a block and the glow it powers.
  electrical_apprentice: {
    tiles: [[1, 0, 's', 'n', 90], [2, 0, 's', 'n', 90], [3, 0, 'q', 'y', 180, '', 'sun'], [4, 0, 'q', 'y', 270, '', 'sun'], [3, 1, 'f', 'n'], [4, 1, 'f', 'n'], [6, 1, 'r', 'b'], [7, 0, 'o', 't'], [0, 2, 'h', 's'], [1, 2, 'd', 'b'], [5, 2, 'h', 'c'], [7, 2, 'h', 'b']],
    line: { d: `M0 96 H64 V60 H96 ${rep(loop, 3)} H204 V96 H320`, dot: [226, 44, 5], t: 2.6 },
  },
  // Separate pieces strung on one line.
  project_coordinator: {
    tiles: [[0, 1, 'c', 'b'], [1, 1, 'b', 'c'], [2, 1, 'c', 't'], [3, 1, 'b', 'c'], [4, 1, 'c', 'y'], [5, 1, 'b', 'c'], [6, 1, 'c', 'n'], [2, 0, 'd', 's'], [5, 0, 's', 's'], [1, 2, 'h', 'c'], [3, 2, 'h', 's'], [7, 2, 'q', 'n', 270]],
    line: { d: 'M0 96 H40 C 70 96, 70 52, 96 52 a8 8 0 1 1 0.1 0 C 130 52, 130 84, 160 84 a8 8 0 1 1 0.1 0 C 196 84, 196 40, 226 40 a8 8 0 1 1 0.1 0 C 262 40, 262 96, 320 96', dot: [226, 22, 5] },
  },
  // A frame, a circle and a second draft, slightly off the grid.
  graphic_designer: {
    tiles: [[1, 0, 'q', 't', 0, 'n'], [2, 0, 'c', 'y'], [5, 0, 'd', 'b'], [2, 1, 'h', 'p', 0, 'b', 'tilt'], [3, 1, 's', 'c'], [4, 1, 'h', 't', 270], [6, 1, 'r', 'n'], [1, 2, 's', 'n', 90], [4, 2, 'q', 's', 90, 'c'], [5, 2, 'c', 't']],
    line: { d: 'M0 92 H38 L36 32 L132 28 L136 92 L46 94 C 30 96, 28 110, 58 108 C 110 104, 160 96, 190 88 A28 28 0 0 1 190 32 A28 28 0 0 1 190 88 C 206 88, 226 96, 240 94 L 242 44 L 292 42 L 290 92 L 248 94 C 268 106, 300 102, 320 102', dot: [190, 60, 5], t: 2.6 },
  },
  // Three samples, the same each time; the record sits under the last.
  chemical_technician: {
    tiles: [[2, 0, 'f', 'l'], [2, 1, 'f', 'b'], [2, 2, 'h', 'b', 180], [4, 0, 'f', 'l'], [4, 1, 'f', 't'], [4, 2, 'h', 't', 180], [6, 0, 'f', 'l'], [6, 1, 'f', 's'], [6, 2, 'h', 's', 180], [0, 0, 'd', 's'], [7, 0, 'o', 'y'], [0, 2, 'q', 'n', 270]],
    line: { d: 'M0 60 H64 v30 a9 9 0 0 0 18 0 v-30 H124 v30 a9 9 0 0 0 18 0 v-30 H184 v30 a9 9 0 0 0 18 0 v-30 H320', dot: [193, 82, 4.5] },
  },
  // Hills of a neighbourhood with a ring where people are linked up.
  community_health_worker: {
    tiles: [[1, 2, 'h', 'b'], [2, 2, 'h', 't'], [3, 2, 'h', 's'], [5, 2, 'h', 'c'], [6, 2, 'h', 'b'], [4, 1, 'r', 'n'], [6, 0, 'c', 'y'], [1, 0, 'd', 'c'], [3, 0, 's', 't'], [0, 2, 'f', 'c'], [7, 1, 'q', 'n', 90]],
    line: { d: 'M0 96 H70 C 70 44, 150 44, 150 96 H186 C 186 70, 226 70, 226 96 H320', dot: [256, 90, 5] },
  },
  // The same quarter swinging through its range.
  physical_therapist_assistant: {
    tiles: [[1, 1, 'q', 'b', 0], [2, 1, 'q', 'b', 45], [3, 1, 'q', 'b', 90], [5, 1, 'o', 'y'], [6, 0, 'c', 't'], [0, 0, 's', 'c'], [6, 2, 'd', 's'], [1, 2, 'h', 'c'], [7, 2, 'h', 'n']],
    line: { d: `M0 96 H56 ${rep('a14 14 0 0 1 28 0', 6, 'h6')} H320`, dot: [149, 70, 5] },
  },
  // A grid of small signals and the one ring worth asking about.
  it_support: {
    tiles: [[1, 0, 'd', 's'], [2, 0, 'd', 's'], [1, 1, 'd', 's'], [2, 1, 'd', 's', 0, 'y'], [4, 1, 'r', 'b'], [5, 1, 'q', 'n'], [6, 0, 's', 'c'], [3, 2, 'o', 'n'], [5, 2, 'f', 'c'], [0, 2, 'h', 'b'], [7, 2, 'h', 't']],
    line: { d: 'M0 96 H52 V34 H164 V96 H190 v-16 h22 v16 H320', dot: [201, 66, 5] },
  },
  // Two halves that meet, among the calls of the day.
  sales_representative: {
    tiles: [[0, 0, 'q', 'c'], [1, 0, 'd', 'b'], [3, 1, 'h', 'b', 270], [4, 1, 'h', 't', 90], [6, 0, 'c', 'y'], [7, 0, 's', 's'], [6, 1, 'r', 'n'], [1, 2, 'h', 'n'], [2, 2, 'h', 's'], [5, 2, 's', 'c'], [7, 2, 'q', 'n', 270]],
    line: { d: 'M0 96 H40 C 90 96, 110 30, 150 40 C 190 50, 170 100, 140 90 C 110 80, 150 20, 210 40 C 250 54, 250 96, 320 96', dot: [150, 30, 5], t: 2.4 },
  },
  // Boxes and tape, one label marked.
  shipping_inventory_clerk: {
    tiles: [[1, 2, 'f', 'c'], [2, 2, 's', 'n', 90, 'c'], [1, 1, 's', 't', 0, 'c'], [3, 2, 'f', 't'], [5, 1, 'f', 'b'], [5, 2, 'f', 'n'], [6, 2, 'd', 'c', 0, 'b'], [6, 0, 'o', 'y'], [0, 0, 'd', 's'], [3, 0, 'q', 's', 180]],
    line: { d: `M0 96 H40 ${rep('v-24 h24 v24', 4, 'h18')} H320`, dot: [157, 60, 5] },
  },
  // The same lesson, landing four different ways.
  k12_teacher: {
    tiles: [[1, 1, 'q', 'b', 0], [2, 1, 'q', 'b', 90], [3, 1, 'q', 'b', 180], [4, 1, 'q', 'b', 270], [6, 0, 'c', 'y'], [0, 0, 's', 'c'], [6, 1, 'd', 'n'], [1, 2, 'f', 'n'], [2, 2, 's', 'c'], [5, 2, 'o', 't'], [7, 2, 'q', 's', 270]],
    line: { d: `M0 96 H40 ${rep('q10 -30 20 0 q10 -30 20 0', 4, 'h18')} H320`, dot: [261, 52, 5] },
  },
  // Many small calls, then one that answers.
  fundraiser: {
    tiles: [[0, 1, 'o', 's'], [1, 1, 'o', 's'], [2, 1, 'o', 's'], [3, 1, 'o', 's'], [5, 0, 'q', 't', 180, '', 'sun'], [6, 0, 'q', 't', 270, '', 'sun'], [5, 1, 'q', 't', 90, '', 'sun'], [6, 1, 'q', 't', 0, '', 'sun'], [0, 0, 's', 'c'], [4, 2, 'h', 'n'], [5, 2, 'h', 'c'], [7, 2, 'd', 'b'], [7, 0, 'o', 'y']],
    line: { d: `M0 96 H40 ${rep('q6 -10 12 0', 6, 'h6')} H170 c 17.3 0 38.9 -17.3 34.6 -38.9 c -2.2 -19.5 -28.2 -17.3 -25.9 8.6 c 2.2 21.6 21.6 30.2 43.2 30.2 H320`, dot: [196, 60, 6] },
  },
  // Small loops, then a wide one round a warm centre, and an evening moon.
  campus_minister: {
    tiles: [[1, 0, 'd', 'c'], [6, 0, 'm', 'p', 0, 'n'], [2, 1, 'h', 'n', 270], [3, 1, 'h', 't', 90], [4, 1, 'h', 'b', 270], [5, 1, 'h', 'y', 90], [1, 2, 's', 's'], [3, 2, 'o', 'y'], [4, 2, 'o', 't'], [7, 2, 'h', 'c']],
    line: { d: 'M0 92 H44 c 7.2 0 16.2 -7.2 14.4 -16.2 c -0.9 -8.1 -11.7 -7.2 -10.8 3.6 c 0.9 9 9 12.6 18 12.6 H96 c 8.8 0 19.8 -8.8 17.6 -19.8 c -1.1 -9.9 -14.3 -8.8 -13.2 4.4 c 1.1 11 11 15.4 22 15.4 H140 c 17.6 0 39.6 -17.6 35.2 -39.6 c -2.2 -19.8 -28.6 -17.6 -26.4 8.8 c 2.2 22 22 30.8 44 30.8 H236 c 7.2 0 16.2 -7.2 14.4 -16.2 c -0.9 -8.1 -11.7 -7.2 -10.8 3.6 c 0.9 9 9 12.6 18 12.6 H320', dot: [161, 58, 6], t: 2.6 },
  },
  // Rounds, the last two marked: checked twice.
  registered_nurse: {
    tiles: [[0, 0, 's', 's'], [1, 0, 's', 's'], [2, 0, 's', 's'], [1, 1, 'r', 'n'], [2, 1, 'r', 'n'], [3, 1, 'r', 'n'], [4, 1, 'r', 'n'], [5, 1, 'r', 'n', 0, 'y'], [6, 1, 'r', 'n', 0, 'y'], [7, 2, 'd', 't'], [0, 2, 'h', 't']],
    line: { d: `M0 84 H52 ${rep(bigLoop, 4)} h22 ${rep(bigLoop, 2)} H320`, dot: [242, 40, 5] },
  },
  // A doorway, a smaller one, and the paperwork for both.
  social_worker: {
    tiles: [[1, 1, 'q', 'n', 180], [2, 1, 'q', 'n', 270], [1, 2, 'f', 'n'], [2, 2, 'f', 'n'], [4, 2, 'h', 't'], [6, 0, 's', 's'], [6, 1, 's', 's'], [7, 1, 's', 'c'], [0, 0, 'd', 'c'], [4, 0, 'o', 'y'], [7, 2, 'f', 'c']],
    line: { d: `M0 96 H36 l22 -36 l22 36 H104 l16 -26 l16 26 H170 ${rep('q5 -10 10 0 q5 10 10 0', 5)} H320`, dot: [58, 46, 5] },
  },
  // Two drafts side by side, a ring of feedback.
  marketing_coordinator: {
    tiles: [[1, 0, 's', 't'], [2, 1, 'c', 'b'], [3, 1, 'c', 't', 0, 'l'], [4, 1, 'r', 'n'], [5, 0, 'd', 's'], [6, 1, 'q', 'y', 0], [6, 2, 'q', 'n', 90], [0, 2, 'h', 'c'], [1, 2, 'h', 's'], [7, 0, 'o', 'n']],
    line: { d: `M0 96 H48 c 15.1 0 34 -15.1 30.2 -34 c -2 -17.1 -24.6 -15.1 -22.7 7.6 c 2 18.9 18.9 26.4 37.8 26.4 ${loop} H160 c 13 0 29.2 -13 25.9 -29.2 c -1.7 -14.6 -21.1 -13 -19.4 6.5 c 1.7 16.2 16.2 22.7 32.4 22.7 ${loop} H320`, dot: [216, 54, 4.5], t: 2.4 },
  },
  // A pipe run that turns down, and a drop.
  plumber: {
    tiles: [[0, 0, 'b', 'b'], [1, 0, 'b', 'b'], [2, 0, 'b', 'b'], [3, 0, 'a', 'b', 270], [3, 1, 'b', 'b', 90], [3, 2, 'a', 'b', 90], [4, 2, 'b', 'b'], [5, 2, 'b', 'b'], [6, 2, 'o', 't', 0, '', 'drop'], [6, 0, 'q', 'l', 180], [7, 0, 'c', 'n', 0, 'l'], [0, 2, 'd', 'c']],
    line: { d: 'M0 30 H130 q16 0 16 16 v10 q0 16 16 16 H240 q14 0 14 14 v4', dot: [254, 102, 5.5] },
  },
  // Wheels and belts; one part marked for the fix.
  industrial_machinery_mechanic: {
    tiles: [[1, 1, 'r', 'n'], [2, 1, 'b', 'c'], [3, 1, 'c', 'b'], [4, 2, 'o', 't'], [0, 0, 's', 's'], [5, 1, 'c', 'b', 0, 'c'], [6, 1, 'd', 'n'], [5, 0, 'o', 'y'], [6, 2, 'h', 't'], [7, 2, 'h', 'n'], [0, 2, 'q', 's', 270]],
    line: { d: 'M0 96 H124 a30 30 0 1 0 0 -60 a30 30 0 1 0 0 60 H206 a16 16 0 1 0 0 -32 a16 16 0 1 0 0 32 H320', dot: [94, 66, 5], t: 2.4 },
  },
  // Many small, careful, repeated motions.
  dental_hygienist: {
    tiles: [[1, 0, 'd', 's'], [2, 0, 'd', 's'], [3, 0, 'd', 's'], [1, 1, 'd', 's'], [2, 1, 'd', 's'], [3, 1, 'd', 's'], [5, 1, 'c', 't', 0, 'l'], [6, 1, 'q', 'b'], [0, 2, 'h', 'c'], [4, 2, 's', 'c'], [7, 0, 'o', 'y'], [7, 2, 'h', 'n']],
    line: { d: `M0 96 H52 ${rep(tinyLoop, 8, 'h6')} H320`, dot: [248, 72, 4.5] },
  },
  // Moving forward, then the long road.
  paramedic: {
    tiles: [[1, 1, 'h', 't', 90], [2, 1, 'h', 't', 90], [3, 1, 'h', 't', 90], [5, 1, 'c', 'y'], [0, 0, 's', 's'], [6, 0, 'd', 'n'], [0, 2, 'b', 'n'], [1, 2, 'b', 'n'], [2, 2, 'b', 'n'], [3, 2, 'b', 'n'], [4, 2, 'b', 'n'], [7, 2, 'q', 's', 270]],
    line: { d: 'M0 96 H180 a16 16 0 0 0 0 -32 H112 a14 14 0 0 1 0 -28 H320', dot: [196, 80, 5] },
  },
  // Stripes and steps climbing, with rings for the alarms.
  firefighter: {
    tiles: [[3, 0, 'q', 'y', 270], [5, 0, 'r', 't'], [6, 0, 'r', 't'], [2, 1, 'f', 'b'], [3, 1, 'f', 'n'], [6, 1, 'd', 's'], [0, 2, 's', 'c'], [1, 2, 'f', 'n'], [2, 2, 'f', 'n'], [3, 2, 's', 'n', 90, 'c'], [5, 2, 'h', 's'], [6, 2, 'h', 's'], [7, 2, 'h', 's']],
    line: { d: 'M0 100 H48 v-12 h14 v-12 h14 v-12 h14 v-12 h14 v-12 h14 H138 C 186 40, 206 100, 262 100 H320', dot: [126, 24, 5] },
  },
  // A calm clinic morning, a divide, then careful stitches.
  physician_assistant: {
    tiles: [[1, 1, 'c', 's'], [2, 1, 'c', 's', 0, 'l'], [4, 0, 'f', 'n'], [4, 1, 'f', 'n'], [4, 2, 's', 'c', 90, 'n'], [5, 1, 's', 't'], [6, 1, 's', 't', 90], [7, 0, 'o', 'y'], [0, 0, 'd', 'c'], [0, 2, 'h', 'b'], [7, 2, 'h', 'c'], [3, 2, 'o', 't']],
    line: { d: `M0 96 H30 ${rep('q12 -22 24 0', 4)} H160 ${rep('l5 -12 l5 12', 10)} H320`, dot: [146, 72, 5] },
  },
};

/**
 * Explore's opening poster, sixteen columns of 45-unit tiles (a 720 by 135 box). The centre eight columns carry it
 * on a phone; the outer columns fill a wider screen. The four marigold quarters make one sun.
 */
export const HERO_TILES: readonly Tile[] = [
  [0, 0, 's', 'c'], [2, 0, 'c', 'b'], [1, 1, 'd', 's'], [3, 1, 'q', 't', 90], [0, 2, 'h', 'c'], [1, 2, 'h', 's'], [2, 2, 'f', 'n'], [3, 2, 'h', 't'],
  [4, 0, 'q', 'n', 0, 'c'], [6, 0, 'd', 'b'], [7, 0, 'h', 'p', 0, 's'], [9, 0, 'q', 'y', 180, '', 'sun'], [10, 0, 'q', 'y', 270, '', 'sun'], [11, 0, 's', 't'],
  [4, 1, 'c', 't', 0, 'n'], [6, 1, 'r', 's'], [9, 1, 'q', 'y', 90, '', 'sun'], [10, 1, 'q', 'y', 0, '', 'sun'], [11, 1, 'q', 'n', 270],
  [5, 2, 'h', 'n'], [6, 2, 's', 'b'], [7, 2, 'q', 'n', 180, 't'], [8, 2, 'h', 's'], [9, 2, 'd', 'n', 0, 'c'], [10, 2, 'h', 't'], [11, 2, 'c', 'b'],
  [12, 0, 'd', 'n'], [14, 0, 'q', 't', 90], [13, 1, 'r', 'n'], [15, 1, 'c', 's'], [12, 2, 'h', 'c'], [13, 2, 'q', 'n', 90], [14, 2, 's', 's'], [15, 2, 'q', 'n', 270],
];

/**
 * The thread on Explore, in the hero's 720 by 135 box: it enters from the left, loops once beside the sun and leaves
 * on the right, where each story's line picks it up.
 */
export const HERO_LINE: Line = {
  d: 'M-20 102 C 80 102, 160 94, 240 98 C 300 101, 318 110, 338 98 C 358 86, 360 64, 344 62 C 328 60, 326 84, 346 88 C 388 96, 420 116, 480 117 C 560 118, 640 114, 740 114',
};

/** The reflection and the end of a set, in a 360 by 92 box: the line carries a few marks and comes to rest at its dot. */
export const REST_LINE: Line = {
  d: 'M0 60 H40 c 7.2 0 16.2 -7.2 14.4 -16.2 c -0.9 -8.1 -11.7 -7.2 -10.8 3.6 c 0.9 9 9 12.6 18 12.6 c 7.2 0 16.2 -7.2 14.4 -16.2 c -0.9 -8.1 -11.7 -7.2 -10.8 3.6 c 0.9 9 9 12.6 18 12.6 H104 q10 0 10 -10 v-6 q0 -10 10 -10 H140 q10 0 10 10 v6 q0 10 10 10 H184 c 12.8 0 28.8 -12.8 25.6 -28.8 c -1.6 -14.4 -20.8 -12.8 -19.2 6.4 c 1.6 16 16 22.4 32 22.4 H262',
  dot: [278, 60, 6],
  t: 3,
};

/** Small posters for first-visit empty states, in five columns by two rows of 40-unit tiles. One tile is left open. */
export const EMPTY_TILES: Record<'clues' | 'compare', readonly Tile[]> = {
  clues: [[0, 1, 'h', 'b'], [1, 1, 'h', 't'], [1, 0, 'd', 's'], [2, 0, 'q', 'y', 180, '', 'sun'], [3, 0, 'q', 'y', 270, '', 'sun'], [2, 1, 'q', 'y', 90, '', 'sun'], [3, 1, 'q', 'y', 0, '', 'sun'], [4, 1, 'open', 'n']],
  compare: [[0, 0, 'd', 's'], [0, 1, 'f', 'n'], [1, 1, 'c', 't'], [2, 0, 's', 'c'], [3, 1, 'open', 'n'], [4, 0, 'o', 'y']],
};
