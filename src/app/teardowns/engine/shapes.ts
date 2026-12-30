import type { Point, Shape, Vec3 } from '../../teardown/model/teardown';
import {
  RAD,
  along,
  arc,
  block,
  circle,
  hex,
  hull,
  layer,
  post,
  rod,
  roundedRect,
  shift,
  toothed,
} from '../shapes';

export const DECK = 196;
const GASKET = 1.2;
export const CYLINDERS = [127.5, 42.5, -42.5, -127.5];
export const MAINS = [-170, -85, 0, 85, 170];
/** Valves lean outwards by this angle. */
export const TILT = 16;
/** A point on a valve's axis, `d` mm above its seat. `s` is 1 for the front row, -1 for the rear one. */
export const onValve = (s: number, d: number): Point => [
  s * (16.5 + d * Math.sin(TILT * RAD)),
  203 + d * Math.cos(TILT * RAD),
];
/** Axis of the front camshaft, in line with its valves. */
export const CAM = onValve(1, 118);

/** Upright bolt: six-sided head on top of a round shank that reaches `length` below it. */
const bolt = (
  material: 'dark-metal' | 'light-metal',
  [x, y, z]: Vec3,
  r: number,
  length: number,
): Shape[] => [
  layer(material, hex(r * 1.7, x, z), y, y + r * 1.3),
  sided(post(material, [x, y - length / 2, z], r, length), 16),
];
/** Bolt head seen from the pulley end. */
const headZ = (
  material: 'dark-metal' | 'light-metal',
  x: number,
  y: number,
  z1: number,
  z2: number,
  r: number,
): Shape => along(material, hex(r, x, y), z1, z2);

/** With one flat facet along its edges, as if machined. Its large faces are then lit evenly. */
export const crisp = (shape: Shape): Shape =>
  shape.kind === 'profile' ? { ...shape, chamfer: true } : shape;
/** Fewer sides for a small round part. */
export const sided = (shape: Shape, sides: number): Shape =>
  shape.kind === 'cylinder' ? { ...shape, sides } : shape;

// ---- Timing drive. Chain plane z = 192, pitch 8. 15 and 30 teeth: the camshafts turn at half the speed.
const CHAIN_Z = 192;
const R_CRANK = 19.24;
const R_CAM = 38.27;
const path = (d: number): Point[] =>
  hull([
    [0, 0, R_CRANK + d],
    [CAM[0], CAM[1], R_CAM + d],
    [-CAM[0], CAM[1], R_CAM + d],
  ]);
/** Evenly spaced points on a closed line, each with its outward direction. */
const spaced = (line: readonly Point[], count: number): { p: Point; n: Point }[] => {
  const closed = [...line, line[0]];
  const steps = line.map((a, i) => Math.hypot(closed[i + 1][0] - a[0], closed[i + 1][1] - a[1]));
  const total = steps.reduce((a, b) => a + b, 0);
  let i = 0;
  let before = 0;
  return Array.from({ length: count }, (_, k) => {
    const at = (k * total) / count;
    while (at > before + steps[i]) before += steps[i++];
    const [a, b] = [closed[i], closed[i + 1]];
    const t = (at - before) / steps[i];
    const n: Point = [(b[1] - a[1]) / steps[i], (a[0] - b[0]) / steps[i]];
    return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], n };
  });
};
const length = (line: readonly Point[]): number =>
  line.reduce((s, a, i) => {
    const b = line[(i + 1) % line.length];
    return s + Math.hypot(b[0] - a[0], b[1] - a[1]);
  }, 0);
const LINKS = 2 * Math.round(length(path(0)) / 16);
/** Side plates: a band that is widest at every pin, as chain plates are. */
const plates = (z1: number, z2: number): Shape => {
  const points = spaced(path(0), LINKS * 4);
  const line = (side: number): Point[] =>
    points.map(({ p, n }, i) => {
      const w = side * [3.6, 3, 2.5, 3][i % 4];
      return [p[0] + n[0] * w, p[1] + n[1] * w];
    });
  return along('light-metal', line(1), z1, z2, 0, [line(-1)]);
};
/** A point beside a straight run of the chain, `d` from its middle. `side` 1 is +X, `t` the share of the run. */
const beside = (side: 1 | -1, t: number, d: number): Point => {
  // Tangent points of the run: same direction on both circles
  const reach = Math.hypot(CAM[0], CAM[1]);
  const turn = Math.atan2(CAM[1], CAM[0]) - Math.acos((R_CRANK - R_CAM) / reach);
  const r = R_CRANK + (R_CAM - R_CRANK) * t + d;
  return [side * (CAM[0] * t + Math.cos(turn) * r), CAM[1] * t + Math.sin(turn) * r];
};
/** Where the bolts of the guide and of the tensioner's arm stand, as shares of the chain's straight run. */
const GUIDE_BOLTS = [0.24, 0.78];
const ARM_BOLT = 0.84;
const BOLT_OFF = 12; // from the middle of the chain
/** Rail that the chain slides along, thicker in the middle by `bulge`, with bolts through it at `bolts`. */
const rail = (
  side: 1 | -1,
  from: number,
  to: number,
  bulge: number,
  bolts: readonly number[],
): Shape[] => [
  along(
    'trim',
    [
      beside(side, from, 3.9),
      ...Array.from({ length: 13 }, (_, i): Point => {
        const u = i / 12;
        return beside(
          side,
          from + 0.01 + (to - from - 0.02) * u,
          8 + bulge * Math.sin(u * Math.PI),
        );
      }),
      beside(side, to, 3.9),
    ],
    187.5,
    196.5,
  ),
  ...bolts.flatMap((t) => [
    along('trim', circle(7.5, 24, ...beside(side, t, BOLT_OFF)), 187.5, 197),
    headZ('light-metal', ...beside(side, t, BOLT_OFF), 197, 200, 5),
  ]),
];
const sprocket = (teeth: number, r: number, [x, y]: Point, bore: number): Shape =>
  along('dark-metal', shift(toothed(teeth, r, 90, false), x, y), CHAIN_Z - 2.4, CHAIN_Z + 2.4, 0, [
    circle(bore, 32, x, y),
  ]);
export const TIMING: Shape[] = [
  { ...plates(CHAIN_Z - 4.1, CHAIN_Z - 2.6), only: 'high' },
  { ...plates(CHAIN_Z + 2.6, CHAIN_Z + 4.1), only: 'high' },
  { ...along('light-metal', path(3.2), CHAIN_Z - 4.1, CHAIN_Z + 4.1, 0, [path(-3)]), only: 'low' },
  ...spaced(path(0), LINKS).map(({ p }): Shape => ({
    ...along('dark-metal', circle(2.3, 8, ...p), CHAIN_Z - 2.7, CHAIN_Z + 2.7),
    only: 'high',
  })),
  sprocket(15, R_CRANK, [0, 0], 14.2),
  along('dark-metal', circle(17, 32), 184, 189.7, 0, [circle(14.2, 32)]),
  ...[1, -1].flatMap((s): Shape[] => [
    sprocket(30, R_CAM, [s * CAM[0], CAM[1]], 11.4),
    // Hub, bolted to the end of the camshaft
    along('dark-metal', circle(16, 32, s * CAM[0], CAM[1]), 187.2, s > 0 ? 194.3 : 196.5),
    // Only the inlet camshaft carries the thick adjuster that turns it against its sprocket
    ...(s > 0
      ? [
          crisp(along('light-metal', circle(27, 40, CAM[0], CAM[1]), 194.3, 202, 1)),
          ...Array.from({ length: 6 }, (_, i) =>
            headZ('dark-metal', ...arc(CAM[0], CAM[1], 20, i * 60, i * 60, 1)[0], 202, 203.4, 3),
          ),
        ]
      : []),
    s > 0
      ? headZ('dark-metal', CAM[0], CAM[1], 201, 206.5, 9)
      : headZ('light-metal', -CAM[0], CAM[1], 196, 201, 9),
  ]),
  // Fixed guide on the side the crankshaft pulls. On the slack side an arm that swings around its upper bolt, and the plunger that presses it.
  ...rail(1, 0.16, 0.86, 1, GUIDE_BOLTS),
  ...rail(-1, 0.14, 0.88, 6, [ARM_BOLT]),
  along('dark-metal', shift(roundedRect(9, 17, 3), -69, 96), 182.6, 198, 1),
  {
    kind: 'cylinder',
    material: 'light-metal',
    position: [-58, 98, 192],
    radius: 3.6,
    length: 12,
    rotation: [0, 0, 90],
    sides: 16,
  },
];

// ---- Front cover with seal and oil pump, water pump and pulley
const caseLine = (d: number): Point[] =>
  hull([
    [CAM[0], CAM[1], 47.5 + d],
    [-CAM[0], CAM[1], 47.5 + d],
    [0, 0, 47.5 + d],
    [72, -75, 9.5 + d],
    [-72, -75, 9.5 + d],
  ]);
/** Where the cover on top of the engine takes over, and the lower end, level with the ladder frame. */
const SPLIT = 312;
const FRAME_BOTTOM = -66;
/** The part of a convex outline between two heights. */
const between = (outline: readonly Point[], y1: number, y2: number): Point[] => {
  const clip = (points: readonly Point[], y: number, side: 1 | -1): Point[] =>
    points.flatMap((a, i): Point[] => {
      const b = points[(i + 1) % points.length];
      const [ina, inb] = [(a[1] - y) * side >= 0, (b[1] - y) * side >= 0];
      const cross: Point = [a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]), y];
      return [...(ina ? [a] : []), ...(ina !== inb ? [cross] : [])];
    });
  return clip(clip(outline, y1, 1), y2, -1);
};
/** One side of the chain case, open at both cuts, from `outer` to `inner` beside `caseLine`. `side` 1 is +X. */
const sideOf = (side: 1 | -1, y1: number, y2: number, outer = 4.5, inner = 0): Point[] => {
  const edge = (d: number): Point[] =>
    between(caseLine(d), y1, y2)
      .filter(([x]) => x * side > 0)
      .sort((a, b) => a[1] - b[1]);
  return [...edge(outer), ...edge(inner).reverse()];
};
/** The outline above the split, from the cut at +X over the top to the one at -X. */
const overTop = (d: number): Point[] => {
  const line = between(caseLine(d), SPLIT, 400);
  const first = line.findIndex(([, y], i) => y === SPLIT && line[(i + 1) % line.length][1] > SPLIT);
  return [...line.slice(first), ...line.slice(0, first)];
};
/** Half the width of the chain case at a height below its widest place. */
export const caseHalf = (y: number): number =>
  Math.max(...between(caseLine(4.5), y, SPLIT).map(([x, at]) => (at === y ? x : 0)));
/** A plate with the outline of the chain case above the split, and round seats for both camshafts. */
const CASE_TOP: Point[] = [
  ...overTop(4.5),
  ...[-1, 1].flatMap((s): Point[] => arc(s * CAM[0], CAM[1], 13, 199, -19, 16)),
];
const PUMP: Point = [-36, 128];
const face = between(caseLine(4.5), FRAME_BOTTOM, SPLIT);
const edgeBolts = spaced(between(caseLine(-1.5), FRAME_BOTTOM, SPLIT), 18).filter(
  ({ p }) => p[1] < SPLIT - 12 && p[1] > FRAME_BOTTOM + 4,
);

// Oil pump: a rotor with 8 lobes drives a ring with 9 hollows. Their axes lie E apart, so the chambers grow and shrink.
const E = 2.6;
const ROTOR = 24;
const lobes = (count: number, radius: number, swing: number, x = 0): Point[] =>
  Array.from({ length: count * 12 }, (_, i): Point => {
    const a = (i * 30) / count;
    const r = radius + swing * Math.cos(count * a * RAD);
    return [x + r * Math.cos(a * RAD), r * Math.sin(a * RAD)];
  });
/** The crankshaft nose is flat on two sides where it drives the pump. */
export const flatted = (r: number, flat: number): Point[] =>
  circle(r, 48).map(([x, y]) => [Math.max(-flat, Math.min(flat, x)), y]);
export const OIL_PUMP: Shape[] = [
  // Flat cover with its screws, towards the engine
  along('light-metal', circle(40.5, 56, E), 198, 200.4, 0, [circle(18, 40)]),
  ...[20, 92, 164, 236, 308].map((a) =>
    headZ('dark-metal', ...arc(E, 0, 37, a, a, 1)[0], 196.4, 198, 3),
  ),
  crisp(
    along('dark-metal', circle(33.6, 64, E), 201, 211.8, 0.6, [lobes(9, ROTOR + E + 0.4, -E, E)]),
  ),
  crisp(along('bearing-metal', lobes(8, ROTOR, E), 201, 211.8, 0.6, [flatted(14.2, 11.9)])),
];
/** Where a bracket would hold this end of the engine. */
const MOUNTS: Point[] = [
  [8, 262],
  [62, 236],
  [38, 184],
];
/** On the edge of the water pump's boss, towards `to`. Its hole stays clear. */
const pumpEdge = (to: Point): Point => {
  const [dx, dy] = [to[0] - PUMP[0], to[1] - PUMP[1]];
  const share = 33 / Math.hypot(dx, dy);
  return [PUMP[0] + dx * share, PUMP[1] + dy * share];
};
const RIBS: readonly (readonly [Point, Point])[] = [
  [MOUNTS[0], MOUNTS[1]],
  [MOUNTS[1], MOUNTS[2]],
  [MOUNTS[2], MOUNTS[0]],
  [MOUNTS[0], [0, SPLIT - 6]],
  [MOUNTS[1], [92, 280]],
  [MOUNTS[2], [16, 44]],
  [pumpEdge(MOUNTS[2]), MOUNTS[2]],
  [pumpEdge([-90, 250]), [-90, 250]],
  [pumpEdge([-88, 60]), [-88, 60]],
  [pumpEdge([-14, 44]), [-14, 44]],
  [
    [36, 30],
    [86, 100],
  ],
];
/** Raised strip between two points on the front. */
const bar = (
  material: 'light-metal' | 'trim',
  a: Point,
  b: Point,
  width: number,
  z1: number,
  z2: number,
): Shape => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const k = width / 2 / Math.hypot(dx, dy);
  const [nx, ny] = [dy * k, -dx * k];
  return crisp(
    along(
      material,
      [
        [a[0] + nx, a[1] + ny],
        [b[0] + nx, b[1] + ny],
        [b[0] - nx, b[1] - ny],
        [a[0] - nx, a[1] - ny],
      ],
      z1,
      z2,
      1,
    ),
  );
};
export const FRONT_COVER: Shape[] = [
  ...([1, -1] as const).flatMap((s) => [
    along('light-metal', sideOf(s, FRAME_BOTTOM, SPLIT), 182.3, 213),
    // Raised edge for the bolts
    crisp(along('light-metal', sideOf(s, FRAME_BOTTOM, SPLIT, 4.5, -7), 212.5, 219, 1)),
  ]),
  bar('light-metal', [-95, SPLIT - 4], [95, SPLIT - 4], 8, 213, 219),
  bar('light-metal', [-82, FRAME_BOTTOM + 4], [82, FRAME_BOTTOM + 4], 8, 213, 219),
  along('light-metal', face, 212.5, 216, 0, [circle(24, 40), circle(25, 40, ...PUMP)]),
  // Housing of the oil pump, and the channel up from the pipe in the sump
  along('light-metal', circle(40.5, 40, E), 200.6, 213, 0, [circle(34, 40, E)]),
  block('light-metal', [-26, -49.5, 206], [20, 23, 15], 2),
  // Pocket for the water pump's impeller: it keeps the coolant away from the oil around the chain
  along('light-metal', circle(28, 32, ...PUMP), 205.5, 213, 0, [circle(25, 32, ...PUMP)]),
  along('light-metal', circle(28, 32, ...PUMP), 203.5, 205.6),
  along('rubber', circle(24.2, 40), 212, 218, 0, [circle(12.4, 40)]),
  // Raised around the seal, the water pump and the three bolt holes
  crisp(along('light-metal', circle(47, 40), 215.5, 218.5, 1, [circle(24, 40)])),
  crisp(
    along(
      'light-metal',
      hull([
        [PUMP[0], PUMP[1], 36],
        [-64, 172, 15],
      ]),
      215.5,
      219,
      1,
      [circle(25, 40, ...PUMP)],
    ),
  ),
  ...MOUNTS.flatMap((at) => [
    crisp(along('light-metal', circle(11, 28, ...at), 215.5, 224, 1)),
    along('rubber', circle(5, 20, ...at), 223, 224.2),
  ]),
  ...RIBS.map(([a, b]) => bar('light-metal', a, b, 5, 215, 219)),
  ...edgeBolts.map(({ p }) => headZ('dark-metal', p[0], p[1], 218.5, 222.5, 5)),
];

/** Machined end of head and block, behind the chain. What stands out from it stays below the chain and its rails. */
export const END_Z = 182.25;
/** Raised seat for a bolt, with its threaded hole. */
const boss = (at: Point): Shape[] => [
  crisp(along('light-metal', circle(8, 16, ...at), END_Z - 0.5, 187, 1)),
  { ...along('rubber', circle(3.6, 12, ...at), 186.5, 187.15), only: 'high' },
];
const endRib = (a: Point, b: Point, width = 5): Shape =>
  bar('light-metal', a, b, width, END_Z - 0.5, 185);
/** Threaded holes for the bolts of the front cover. */
const threads = (y1: number, y2: number): Shape[] =>
  edgeBolts
    .filter(({ p }) => p[1] > y1 && p[1] < y2)
    .map(({ p }) => ({
      ...along('rubber', circle(2.6, 10, ...p), END_Z - 0.5, END_Z + 0.15),
      only: 'high',
    }));
export const BLOCK_END: Shape[] = [
  // Arch around the front bearing
  crisp(
    along(
      'light-metal',
      [...arc(0, 0, 40, 0, 180, 16), ...arc(0, 0, 27.5, 180, 0, 16)],
      END_Z - 0.5,
      185,
      1,
    ),
  ),
  // Channel that brings the oil up to the head, with the plug of its cross hole
  bar('light-metal', [0, 36], [0, DECK - 1], 15, END_Z - 0.5, 186),
  headZ('dark-metal', 0, 112, 185.5, 187.4, 5.5),
  ...[1, -1].flatMap((s) => [
    endRib([s * 27, 27], [s * 56, 178]),
    endRib([s * 7, 112], [s * 43, 112]),
    endRib([s * 7, 178], [s * 62, 178]),
  ]),
  ...boss(beside(1, GUIDE_BOLTS[0], BOLT_OFF)),
  ...threads(-44, DECK - 5),
];
export const HEAD_END: Shape[] = [
  // Seats of the camshafts
  ...[1, -1].map((s) =>
    crisp(
      along(
        'light-metal',
        [
          ...arc(s * CAM[0], CAM[1], 13, -159, -21, 10),
          ...arc(s * CAM[0], CAM[1], 21, -21, -159, 10),
        ],
        END_Z - 0.5,
        185.5,
        1,
      ),
    ),
  ),
  // Core plug, pressed into its hole
  crisp(
    along('light-metal', circle(20, 24, 0, 255), END_Z - 0.5, 185.5, 1, [circle(15.5, 24, 0, 255)]),
  ),
  along('dark-metal', circle(15.6, 24, 0, 255), END_Z - 0.5, 183.6),
  bar('light-metal', [0, DECK + 3], [0, 216.5], 15, END_Z - 0.5, 186),
  ...[1, -1].flatMap((s) => [
    endRib([s * 13, 270], [s * 36, 299]),
    endRib([s * 7, 214], [s * 66, 214]),
    endRib([s * 19, 255], [s * 70, 255]),
  ]),
  ...boss(beside(1, GUIDE_BOLTS[1], BOLT_OFF)),
  ...boss(beside(-1, ARM_BOLT, BOLT_OFF)),
  ...threads(DECK + 6, 306),
];

/** Closes the chain case above the split. Belongs to the cover on top of the engine. */
export const COVER_FRONT: Shape[] = [
  along('trim', CASE_TOP, 172, 180.4),
  along('trim', [...overTop(4.5), ...overTop(0).reverse()], 180.2, 213),
  along('trim', between(caseLine(4.5), SPLIT, 400), 212.5, 216),
  crisp(along('trim', [...overTop(4.5), ...overTop(-7).reverse()], 212.5, 219, 1)),
  bar('trim', [-95, SPLIT + 4], [95, SPLIT + 4], 8, 213, 219),
];
const vane = (a: number): Shape => ({
  kind: 'box',
  material: 'dark-metal',
  position: [PUMP[0] + 13 * Math.cos(a * RAD), PUMP[1] + 13 * Math.sin(a * RAD), 209.5],
  size: [18, 2, 5],
  rotation: [0, 0, a + 25],
});
export const WATER_PUMP: Shape[] = [
  along('light-metal', circle(29, 40, ...PUMP), 219.2, 224, 1),
  ...[45, 135, 225, 315].map((a) => {
    const [x, y] = arc(PUMP[0], PUMP[1], 25, a, a, 1)[0];
    return headZ('dark-metal', x, y, 224, 227, 4);
  }),
  rod('light-metal', [PUMP[0], PUMP[1], 230], 13, 13),
  sided(rod('light-metal', [PUMP[0], PUMP[1], 215], 5, 12), 16),
  along('dark-metal', circle(23, 40, ...PUMP), 211.6, 213),
  ...[0, 60, 120, 180, 240, 300].map(vane),
  along('dark-metal', circle(34, 48, ...PUMP), 234, 248, 1.5, [circle(28, 40, ...PUMP)]),
  along('dark-metal', circle(28.5, 40, ...PUMP), 236, 239),
  headZ('light-metal', ...PUMP, 238, 242, 8),
];
export const PULLEY: Shape[] = [
  ...[0, 1, 2, 3, 4].map((n) =>
    along('dark-metal', circle(n % 2 ? 60 : 64, 64), 220 + n * 5, 225 + n * 5, 0, [circle(48, 48)]),
  ),
  along('rubber', circle(48.2, 48), 221, 244, 0, [circle(44, 48)]),
  along('dark-metal', circle(44.2, 48), 227, 238, 0, [
    circle(14.2, 32),
    ...[0, 72, 144, 216, 288].map((a) => circle(7, 16, ...arc(0, 0, 31, a, a, 1)[0])),
  ]),
  along('light-metal', circle(20, 32), 220, 244, 1, [circle(11.9, 32)]),
  headZ('light-metal', 0, 0, 242, 251, 13),
];

// ---- Top end
export const CAP_LINE = (x: number): Point[] =>
  shift(
    [
      [28.5, 0],
      [28.5, 8],
      ...arc(0, 0, 19, 25, 155, 14),
      [-28.5, 8],
      [-28.5, 0],
      [-13.4, 0],
      ...arc(0, 0, 13.4, 180, 0, 14),
    ],
    x,
    CAM[1],
  );
export const SPARK_PLUG = (z: number): Shape[] => [
  sided(post('dark-metal', [0, 213, z], 6, 20), 16),
  sided(post('light-metal', [0, 201.5, z], 1.4, 5), 8),
  block('light-metal', [2, 198.4, z], [7, 1.2, 2.4], 0),
  block('light-metal', [5, 201, z], [1.2, 5, 2.4], 0),
  layer('light-metal', hex(9.4, 0, z), 224, 233),
  sided(post('dark-metal', [0, 223.5, z], 8, 2), 16),
  sided(post('ceramic', [0, 251, z], 5.6, 36, undefined, 4.4), 16),
  sided(post('light-metal', [0, 272, z], 3, 7), 12),
];
/** Beside the cylinders, clear of the valve springs. */
export const HEAD_BOLTS: Point[] = [-163, -85, 0, 85, 163].flatMap((z) =>
  [1, -1].map((s): Point => [s * (Math.abs(z) > 100 ? 54 : 52), z]),
);
export const BOLTS: Shape[] = HEAD_BOLTS.flatMap(([x, z]) => [
  ...bolt('dark-metal', [x, 263.6, z], 5, 150),
  layer('light-metal', circle(9.6, 24, x, z), 262, 263.6),
]);
/** Seen from above: the block, and at the pulley end as wide as the chain case. */
const GASKET_PLAN: Point[] = [
  [caseHalf(DECK), 173],
  [caseHalf(DECK), 182],
  [-caseHalf(DECK), 182],
  [-caseHalf(DECK), 173],
  [-64, 173],
  ...arc(-46, -164, 18, 180, 270, 6),
  ...arc(46, -164, 18, 270, 360, 6),
  [64, 173],
];
/** Coolant slots between block and head, on both sides of every cylinder. */
export const SLOTS: Point[][] = CYLINDERS.flatMap((z) =>
  [1, -1].map((s): Point[] =>
    shift(
      [
        ...arc(0, 0, 49, s > 0 ? -28 : 152, s > 0 ? 28 : 208, 8),
        ...arc(0, 0, 44.5, s > 0 ? 28 : 208, s > 0 ? -28 : 152, 8),
      ],
      0,
      z,
    ),
  ),
);
export const HEAD_GASKET: Shape[] = [
  layer('dark-metal', GASKET_PLAN, DECK + 0.45, DECK + GASKET, 0, [
    ...CYLINDERS.map((z) => circle(41.5, 48, 0, z)),
    ...HEAD_BOLTS.map(([x, z]) => circle(6, 16, x, z)),
    ...SLOTS,
  ]),
  ...CYLINDERS.map((z) =>
    layer('light-metal', circle(41.6, 48, 0, z), DECK + 0.45, DECK + GASKET + 0.3, 0, [
      circle(39.8, 48, 0, z),
    ]),
  ),
];

/** A cup, open below. Its top is at y = 0. */
export const TAPPET: Shape[] = [
  {
    ...layer('light-metal', circle(13.5, 24), -17.2, -2, 0, [circle(11.8, 16)]),
    position: [0, -9.6, 0],
  },
  sided(post('light-metal', [0, -1.25, 0], 13.5, 2.5), 24),
];

// ---- Piston: lands, thrust faces and pin bosses. The rings are a part of their own.
export const PISTON: Shape[] = [
  ...(
    [
      [25.25, 5.5],
      [18.75, 4.5],
      [12.5, 5],
    ] as const
  ).map(([y, h]): Shape => post('light-metal', [0, y, 0], 38, h)),
  post('dark-metal', [0, 17, 0], 34.6, 20),
  ...[0, 180].map((a) =>
    layer(
      'light-metal',
      [...arc(0, 0, 37.8, a - 52, a + 52, 16), ...arc(0, 0, 33.6, a + 52, a - 52, 16)],
      -24,
      7,
      0.8,
    ),
  ),
  ...[1, -1].map((s) =>
    along(
      'light-metal',
      [
        [-25, 7],
        [-25, -6],
        [-14, -15],
        [14, -15],
        [25, -6],
        [25, 7],
      ],
      s > 0 ? 21 : -30,
      s > 0 ? 30 : -21,
      1,
      [circle(10, 24)],
    ),
  ),
];
/** A real ring is open at one place, so that it can spring outwards. */
const ring = (
  y: number,
  h: number,
  material: 'light-metal' | 'dark-metal' = 'light-metal',
  x = 0,
  z = 0,
  r = 38.4,
): Shape =>
  layer(
    material,
    shift([...arc(0, 0, r, 40, 397, 56), ...arc(0, 0, 34.9, 397, 40, 56)], x, z),
    y - h / 2,
    y + h / 2,
  );
export const TOP_RING = (y = 0, z = 0): Shape[] => [ring(y + 21.75, 1.5, 'light-metal', 0, z)];
export const SECOND_RING = (y = 0, z = 0): Shape[] => [ring(y + 15.75, 1.5, 'light-metal', 0, z)];
export const OIL_RING = (y = 0, z = 0): Shape[] => [
  ring(y + 9.55, 0.6, 'light-metal', 0, z),
  ring(y + 8.5, 1.5, 'dark-metal', 0, z, 37.6),
  ring(y + 7.45, 0.6, 'light-metal', 0, z),
];
export const PIN = (y = 0, z = 0): Shape[] => [
  along('light-metal', circle(9.8, 32, 0, y), z - 29, z + 29, 0.8, [circle(5.6, 24, 0, y)]),
];
/** Length of a connecting rod between its two eyes. */
export const ROD = 130;
export const CON_ROD: Shape[] = [
  along(
    'dark-metal',
    [
      [35.5, 0],
      [35.5, 15],
      ...arc(0, 0, 31, 30, 150, 18),
      [-35.5, 15],
      [-35.5, 0],
      [-22.6, 0],
      ...arc(0, 0, 22.6, 180, 0, 20),
    ],
    -12,
    12,
    1,
  ),
  along(
    'dark-metal',
    [
      [-15, 27],
      [15, 27],
      [9.5, ROD - 12],
      [-9.5, ROD - 12],
    ],
    -8,
    8,
    1,
    [
      [
        [-9.5, 34],
        [9.5, 34],
        [5, ROD - 19],
        [-5, ROD - 19],
      ],
    ],
  ),
  along(
    'dark-metal',
    [
      [-11, 32],
      [11, 32],
      [6, ROD - 17],
      [-6, ROD - 17],
    ],
    -3,
    3,
  ),
  along('dark-metal', circle(15, 40, 0, ROD), -10, 10, 1, [circle(9.9, 40, 0, ROD)]),
];
export const ROD_CAP: Shape[] = [
  along(
    'dark-metal',
    [
      [-35.5, 0],
      [-35.5, -14],
      ...arc(0, 0, 31, 210, 330, 18),
      [35.5, -14],
      [35.5, 0],
      [22.6, 0],
      ...arc(0, 0, 22.6, 360, 180, 20),
    ],
    -12,
    12,
    1,
  ),
  ...[1, -1].flatMap((s) => [
    layer('light-metal', hex(6.4, s * 29.5, 0), -19, -13.5),
    sided(post('light-metal', [s * 29.5, 6, 0], 3.6, 40), 12),
  ]),
];

// ---- Plain bearings: two half shells for every journal
const SHELL_MAIN = 26.4;
const SHELL_ROD = 22.6;
const shell = (r: number, upper: boolean, y: number, z: number, half: number): Shape[] => {
  const [a, b] = upper ? [0, 180] : [180, 360];
  const line = (o: number, i: number) =>
    shift([...arc(0, 0, o, a, b, 16), ...arc(0, 0, i, b, a, 16)], 0, y);
  return upper && half > 9.4
    ? [
        along('bearing-metal', line(r, r - 1.7), z - half, z - 1.6),
        along('bearing-metal', line(r, r - 1.7), z + 1.6, z + half),
        along('dark-metal', line(r, r - 0.8), z - 1.7, z + 1.7),
      ]
    : [along('bearing-metal', line(r, r - 1.7), z - half, z + half)];
};
export const UPPER_MAIN_SHELLS: Shape[] = [
  ...MAINS.flatMap((z) => shell(SHELL_MAIN, true, 0, z, 9.5)),
  // Two half rings hold the crankshaft lengthways, at the middle bearing only
  ...[1, -1].map((s) =>
    along(
      'bearing-metal',
      [...arc(0, 0, 33, 4, 176, 24), ...arc(0, 0, 26.6, 176, 4, 24)],
      s > 0 ? 10.1 : -11.4,
      s > 0 ? 11.4 : -10.1,
    ),
  ),
];
export const LOWER_MAIN_SHELLS = MAINS.flatMap((z) => shell(SHELL_MAIN, false, 0, z, 9.4));
export const rodShells = (upper: boolean, at: readonly { y: number; z: number }[]) =>
  at.flatMap(({ y, z }) => shell(SHELL_ROD, upper, y, z, 9.4));

export const oilHole = (y: number, z: number, r: number): Shape => ({
  kind: 'cylinder',
  material: 'rubber',
  position: [0, y, z],
  radius: 2.6,
  length: 2 * r + 0.3,
  rotation: [0, 0, 62],
  sides: 12,
});

export const FLYWHEEL: Shape[] = [
  along('dark-metal', toothed(110, 111, 0, false), -208, -198, 0, [circle(104, 64)]),
  crisp(along('light-metal', circle(104.2, 72), -221, -197, 1.5, [circle(74, 56)])),
  along('dark-metal', circle(74.2, 56), -214, -198, 0, [circle(17, 32)]),
  ...[0, 60, 120, 180, 240, 300].map((a) => {
    const [x, y] = arc(0, 0, 32, a, a, 1)[0];
    return along('light-metal', hex(7.5, x, y), -219, -213);
  }),
  ...[30, 90, 150, 210, 270, 330].map((a) => {
    const [x, y] = arc(0, 0, 90, a, a, 1)[0];
    return along('rubber', circle(4, 12, x, y), -221.3, -220);
  }),
];

// ---- Ladder frame: two rails with a crossbar below every main bearing
export const LADDER_FRAME: Shape[] = [
  layer('light-metal', roundedRect(90, 182, 14), FRAME_BOTTOM + 0.3, -50.3, 1, [
    ...CYLINDERS.map((z) => shift(roundedRect(68, 33.5, 8), 0, z)),
  ]),
  // Webs below the crossbars
  ...[-85, 0, 85].map((z) => block('light-metal', [0, -57, z], [138, 10, 9], 1)),
];

// ---- Sump, with the pipe that leads up to the pump, and its strainer
const PIPE = -92;
export const STRAINER: Shape[] = [
  // Flange below the channel in the front cover
  layer('light-metal', shift(roundedRect(14, 7, 4), -26, 199), -64.6, -61.4),
  sided(post('light-metal', [-26, (PIPE - 62) / 2, 199], 6, -62 - PIPE), 24),
  { kind: 'ball', material: 'light-metal', position: [-26, PIPE, 199], radius: 6.1 },
  sided(rod('light-metal', [-26, PIPE, 64.5], 6, 269), 24),
  { kind: 'ball', material: 'light-metal', position: [-26, PIPE, -70], radius: 6.1 },
  sided(post('light-metal', [-26, PIPE - 28, -70], 6, 56), 24),
  post('light-metal', [-26, PIPE - 60, -70], 25, 12, undefined, 8),
  post('rubber', [-26, PIPE - 67, -70], 24, 2.5),
  block('dark-metal', [-26, PIPE + 1, 60], [16, 14, 5], 1),
];

// It also closes the chain case from below, so it reaches further forward than the block
const pan = (hx: number, back: number, front: number, r: number): Point[] =>
  shift(roundedRect(hx, (front - back) / 2, r), 0, (front + back) / 2);
const WELL = shift(roundedRect(74, 100, 14), 0, -70);
const WELL_IN = shift(roundedRect(69, 95, 10), 0, -70);
export const SUMP: Shape[] = [
  layer('light-metal', pan(90, -182, 216, 14), -74, FRAME_BOTTOM, 1, [pan(75, -168, 207, 9)]),
  layer('light-metal', pan(80, -174, 212, 12), -114, -72, 1, [pan(75, -169, 207, 9)]),
  layer('light-metal', pan(80, -174, 212, 12), -118, -112, 0, [WELL_IN]),
  layer('trim', pan(74, -168, 206, 9), -112, -111, 0, [WELL_IN]),
  layer('light-metal', WELL, -166, -116, 1, [WELL_IN]),
  layer('light-metal', WELL, -170, -165.5, 1),
  layer('trim', WELL_IN, -165.5, -164.5),
  ...[-150, -90, -30, 30, 90, 150, 200].flatMap((z) =>
    [1, -1].map((s) => layer('dark-metal', hex(6, s * 85, z), -79, -73.5)),
  ),
  {
    kind: 'cylinder',
    material: 'dark-metal',
    position: [77, -154, -70],
    radius: 9,
    length: 8,
    rotation: [0, 0, 90],
    sides: 24,
  },
  {
    kind: 'profile',
    material: 'dark-metal',
    outline: hex(8),
    depth: 6,
    position: [83, -154, -70],
    rotation: [0, 90, 0],
  },
];
