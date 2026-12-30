import type { MaterialName, Point, Shape, Vec3 } from '../../teardown/model/teardown';
import {
  RAD,
  along,
  arc,
  block,
  circle,
  hex,
  hull,
  post,
  rod,
  roundedRect,
  toothed,
} from '../shapes';

export const CENTRES = 78; // input to output shaft, the same for every pair
export const FINAL_CENTRES = 97.2; // output shaft to differential
export const TO_OUTPUT = 200; // direction in degrees, seen from the engine end
export const TO_DIFF = 240;
export const towards = ([x, y]: Point, degrees: number, distance: number): Point => [
  x + distance * Math.cos(degrees * RAD),
  y + distance * Math.sin(degrees * RAD),
];
/** Where the shafts pass: input, output and differential. */
export const I: Point = [60, 60];
export const O = towards(I, TO_OUTPUT, CENTRES);
export const D = towards(O, TO_DIFF, FINAL_CENTRES);
/** Reverse: its small gear lies between the shafts, so that the output shaft turns the other way. */
export const J: Point = [54.6, 18.3];

/** Flat facets keep a wide face beside a round edge evenly lit. */
const faceted = (shape: Shape): Shape =>
  shape.kind === 'profile' ? { ...shape, chamfer: true } : shape;
const polar = (r: number, a: number, centre: Point = [0, 0]): Point => towards(centre, a, r);

/** Phones get fewer points for each tooth. */
const forBothQualities = (shape: (fine: boolean) => Shape): Shape[] => [
  { ...shape(true), only: 'high' },
  { ...shape(false), only: 'low' },
];
const HELIX = 25;
/** Slanted teeth. `hand` is 1 on one shaft and -1 on the other, or two gears could not mesh. */
export const helical = (
  teeth: number,
  r: number,
  turn: number,
  z1: number,
  z2: number,
  hand: 1 | -1,
  bore: number,
): Shape[] => {
  const twist = (hand * (z2 - z1) * Math.tan(HELIX * RAD)) / r / RAD;
  return forBothQualities((fine) => ({
    ...along('light-metal', toothed(teeth, r, turn, fine), z1, z2, 0, [circle(bore)]),
    twist,
  }));
};
/** Straight teeth, for reverse. */
export const straight = (
  teeth: number,
  r: number,
  z1: number,
  z2: number,
  hole: number,
  turn = 0,
): Shape[] =>
  forBothQualities((fine) =>
    along('light-metal', toothed(teeth, r, turn, fine), z1, z2, 0, [circle(hole)]),
  );

/** Two rings with balls between them, centred on z = 0. */
export const ballBearing = (bore: number, outer: number, width = 13, balls = 9): Shape[] => {
  const middle = (bore + outer) / 2;
  const wall = (outer - bore) / 2;
  const h = width / 2;
  return [
    along('light-metal', circle(outer, 48), -h, h, 0.8, [circle(outer - wall * 0.66, 48)]),
    along('light-metal', circle(bore + wall * 0.66, 40), -h, h, 0.8, [circle(bore, 40)]),
    along('dark-metal', circle(middle + 0.7, 40), -1, 1, 0, [circle(middle - 0.7, 40)]),
    ...Array.from({ length: balls }, (_, i): Shape => ({
      kind: 'ball',
      material: 'light-metal',
      radius: wall * 0.6,
      position: [...polar(middle, (i * 360) / balls), 0],
    })),
  ];
};

/**
 * Three selector rods above the shafts, what each fork reaches for, and the place of its sleeve.
 * Each web passes clear of the next rod.
 */
export const RODS: readonly { readonly at: Point; readonly to: Point; readonly z: number }[] = [
  { at: [6, 108], to: O, z: 68 },
  { at: [20, 104], to: I, z: -14 },
  { at: [36, 113], to: I, z: -94 },
];
/** Bores for the rod ends, in the bell wall and in the end cover. */
const ROD_BORES = RODS.map(({ at }) => circle(5.3, 20, ...at));

/** Way out of the sleeves. All forks open the opposite way, so that they can hold nearly half and still leave together. */
export const FORKS_OUT: Vec3 = [-20, 60, 0];
/** Rod, hub, web and fork. Origin on the rod, `to` is the shaft it reaches for, `z` the sleeve. */
export const selector = (to: Point, z: number): Shape[] => {
  const a = Math.atan2(-to[1], -to[0]) / RAD;
  const near = polar(40, a, to);
  const middle = Math.atan2(FORKS_OUT[1], FORKS_OUT[0]) / RAD;
  const across = (p: Point, w: number): Point => polar(w, a + 90, p);
  return [
    rod('light-metal', [0, 0, -3], 5, 287),
    // Notches that hold the rod in place
    ...[-134, -126, -118].map((g): Shape => ({
      kind: 'cylinder',
      material: 'dark-metal',
      position: [0, 0, g],
      rotation: [90, 0, 0],
      radius: 5.15,
      length: 2.4,
      sides: 24,
    })),
    along('dark-metal', circle(8, 32), z - 12, z + 12, 0.8, [circle(5, 32)]),
    along(
      'dark-metal',
      [across([0, 0], 7), across(near, 13), across(near, -13), across([0, 0], -7)],
      z - 3.4,
      z + 3.4,
      0.6,
    ),
    along(
      'dark-metal',
      [
        ...arc(...to, 43.5, middle - 80, middle + 80, 32),
        ...arc(...to, 35, middle + 80, middle - 80, 32),
      ],
      z - 3.4,
      z + 3.4,
      0.6,
    ),
    // Shoes at both tips and in the middle, where the fork touches the turning sleeve
    ...[-72, 0, 72]
      .map((d) => middle + d)
      .map((d) =>
        along(
          'bearing-metal',
          [...arc(...to, 40, d - 8, d + 8, 4), ...arc(...to, 34.4, d + 8, d - 8, 4)],
          z - 3.8,
          z + 3.8,
        ),
      ),
  ];
};

const FOOT_REACH = 24.3;
const FOOT_ROUND = 6.4;
/** Foot of the holder: it reaches the wall of the casing and is bolted to a boss there. */
const footAt = (distance: number, centre?: Point): Point => polar(distance, -41, centre);
const FOOT = footAt(FOOT_REACH);
export const IDLER: Shape[] = [
  ...straight(22, 26.4, 68.5, 80.5, 12, 180 / 22),
  along('bearing-metal', circle(12.1, 32), 67, 82, 0, [circle(8.2, 32)]),
  rod('light-metal', [0, 0, 52], 8, 60),
  along(
    'dark-metal',
    hull([
      [0, 0, 13],
      [...FOOT, FOOT_ROUND],
    ]),
    20,
    29,
    1,
    [circle(3.2, 16, ...FOOT)],
  ),
  along('light-metal', circle(3, 16, ...FOOT), 10, 30),
  along('light-metal', hex(5.2, ...FOOT), 29, 33.5),
];

/** Splines of hub, sleeve, friction ring and dog teeth: all alike, so that the sleeve can slide over them. */
const SPLINES = 36;
const spline = (r: number): Point[] => toothed(SPLINES, r, 0, false);
/** Hub, sleeve with the groove for its fork, and a friction ring on either side. `reverse` adds straight teeth outside. */
export const synchroniser = (bore: number, reverse = false): Shape[] => {
  const inside = spline(28);
  return [
    along('dark-metal', spline(27.6), -8, 8, 0, [circle(bore)]),
    along('light-metal', circle(34, 64), -8.2, 8.2, 0, [inside]),
    faceted(along('light-metal', circle(38, 64), 4, 8.2, 0.8, [circle(33, 40)])),
    ...(reverse
      ? straight(36, 43.2, -8.2, -4, 33)
      : [faceted(along('light-metal', circle(38, 64), -8.2, -4, 0.8, [circle(33, 40)]))]),
    ...[1, -1].map((s) =>
      along('bearing-metal', spline(27.4), s > 0 ? 8.4 : -10.4, s > 0 ? 10.4 : -8.4, 0, [
        circle(24.8),
      ]),
    ),
  ];
};
/** What the sleeve grips on a gear: dog teeth and a cone for the friction ring. `side` 1 is +Z, `face` the gear's own face. */
export const dogTeeth = (bore: number, side: 1 | -1, face: number): Shape[] => {
  const [back, front] = side > 0 ? [face, face + 2.5] : [-face - 2.5, -face];
  return [
    along('dark-metal', spline(27.4), back, front, 0, [circle(bore)]),
    {
      kind: 'profile',
      material: 'dark-metal',
      outline: circle(24.4, 40),
      holes: [circle(bore)],
      position: [0, 0, side * (face + 3.7)],
      depth: 2.6,
      ends: side > 0 ? [1, 0.95] : [0.95, 1],
    },
  ];
};

const bevel = (teeth: number, r: number, depth: number, small: number): Shape => ({
  kind: 'profile',
  material: 'light-metal',
  outline: toothed(teeth, r, 0, false),
  depth,
  ends: [1, small],
});
const moved = (shapes: readonly Shape[], dz: number): Shape[] =>
  shapes.map((s) => {
    const [x, y, z] = s.position ?? [0, 0, 0];
    return { ...s, position: [x, y, z + dz] };
  });
/** Open cage: the small bevel gears inside are what makes a differential work. Centre of the gears at z = 26. */
export const differential = (ring: readonly Shape[]): Shape[] => [
  ...ring,
  along('dark-metal', circle(63, 64), -5, 6, 1, [circle(14, 40)]),
  ...[90, 270].map((a) =>
    along(
      'dark-metal',
      [...arc(0, 0, 40, a - 38, a + 38, 14), ...arc(0, 0, 33, a + 38, a - 38, 14)],
      5,
      47,
    ),
  ),
  along('dark-metal', circle(44, 56), 5, 10, 1.5, [circle(31, 48)]),
  along('dark-metal', circle(40, 56), 45, 53, 2, [circle(14, 40)]),
  rod('dark-metal', [0, 0, -14], 30, 20, 40),
  // Inner edge of the toothed ring, bolted to the cage from behind
  along('light-metal', circle(62.5, 64), -11.5, -5, 0, [circle(46, 48)]),
  ...Array.from({ length: 10 }, (_, i) =>
    along('light-metal', hex(6, ...polar(54, i * 36)), -16, -11.4),
  ),
  {
    kind: 'cylinder',
    material: 'light-metal',
    position: [0, 0, 26],
    radius: 7,
    length: 83,
    sides: 32,
  },
  { ...bevel(10, 17, 14, 0.46), position: [0, 19, 26], rotation: [90, 0, 0] },
  { ...bevel(10, 17, 14, 0.46), position: [0, -19, 26], rotation: [-90, 0, 0] },
  { ...bevel(16, 26, 10, 0.45), position: [0, 0, 14] },
  { ...bevel(16, 26, 10, 0.45), position: [0, 0, 38], rotation: [0, 180, 0] },
  ...moved(ballBearing(19, 32, 11, 11), 59),
  ...moved(ballBearing(19, 32, 11, 11), -30),
  // One hollow end for each driveshaft. Between them the bevel gears stay in sight
  along('dark-metal', circle(19, 40), -38, 5, 0, [circle(13, 40)]),
  along('dark-metal', circle(19, 40), 47, 66, 0, [circle(13, 40)]),
];

const WINDOWS = [30, 90, 150, 210, 270, 330];
const windowAt = (a: number): Point[] => {
  const [c, s] = [Math.cos(a * RAD), Math.sin(a * RAD)];
  return roundedRect(7.4, 12.5, 3).map(([x, y]): Point => [
    (42 + x) * c - y * s,
    (42 + x) * s + y * c,
  ]);
};
export const CLUTCH_DISC: Shape[] = [
  // Friction lining in twelve pads with grooves between them
  ...Array.from({ length: 12 }, (_, i) =>
    along(
      'rubber',
      [
        ...arc(0, 0, 100, i * 30 + 1, i * 30 + 29, 6),
        ...arc(0, 0, 68, i * 30 + 28.6, i * 30 + 1.4, 5),
      ],
      -4,
      4,
      0.6,
    ),
  ),
  along('dark-metal', circle(96, 64), -1, 1, 0, [circle(66, 48)]),
  along('light-metal', circle(70, 64), -4.4, -2.4, 0, [...WINDOWS.map(windowAt), circle(18, 40)]),
  along('light-metal', circle(58, 56), 2.4, 4.4, 0, [...WINDOWS.map(windowAt), circle(18, 40)]),
  ...WINDOWS.map((a): Shape => ({
    kind: 'coil',
    material: 'dark-metal',
    radius: 5.4,
    thickness: 2.6,
    length: 21,
    turns: 4.5,
    sides: 8,
    position: [...polar(42, a), 0],
    rotation: [0, 0, a],
  })),
  along('dark-metal', circle(24, 40), -11, 11, 1, [circle(13.6, 40)]),
  ...Array.from({ length: 12 }, (_, i) =>
    along('light-metal', circle(2.6, 12, ...polar(84, i * 30 + 15)), -4.3, 4.3),
  ),
];
/** Flat springs that carry the pressure plate. */
const LEAVES: Shape[] = [0, 120, 240].map((a) =>
  block('light-metal', [...polar(101, a), 6.5], [9, 30, 1.6], 0, [0, 0, a]),
);

const boltHoles = (
  outline: readonly Point[],
  count: number,
  z: number,
  material: MaterialName = 'dark-metal',
  length = 8,
): Shape[] => {
  const steps = outline.map((p, i) => {
    const q = outline[(i + 1) % outline.length];
    return Math.hypot(q[0] - p[0], q[1] - p[1]);
  });
  const total = steps.reduce((a, b) => a + b, 0);
  return Array.from({ length: count }, (_, n): Shape => {
    let rest = ((n + 0.5) * total) / count;
    let i = 0;
    while (rest > steps[i]) rest -= steps[i++];
    const [a, b] = [outline[i], outline[(i + 1) % outline.length]];
    const t = rest / steps[i];
    return along(
      material,
      hex(5.4, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t),
      z - length / 2,
      z + length / 2,
    );
  });
};
const around = (i: number, o: number, d?: number): Point[] =>
  hull([
    [...I, i],
    [...O, o],
    [20, 104, i - 26],
    [...J, i - 19],
    ...(d === undefined ? [] : [[...D, d] as Vec3]),
  ]);

export const BELL: Shape[] = [
  faceted(
    along('light-metal', around(62, 80, 97), 134, 142, 1.5, [
      circle(26.3, 40, ...I),
      circle(26.8, 40, ...O),
      circle(51, 48, ...D),
      ...ROD_BORES,
    ]),
  ),
  faceted(
    along(
      'light-metal',
      hull([
        [...I, 118],
        [...O, 78],
        [...D, 60],
      ]),
      141,
      156,
      3,
      [circle(26.3, 40, ...I), circle(26.8, 40, ...O), circle(51, 48, ...D)],
    ),
  ),
  // Tube around the input shaft, on which the release bearing slides
  along('light-metal', circle(34, 48, ...I), 155.8, 159, 0.6, [circle(13.7, 40, ...I)]),
  along('light-metal', circle(15.7, 40, ...I), 158, 196, 0, [circle(13.7, 40, ...I)]),
  ...[90, 210, 330].map((a) => along('dark-metal', hex(4, ...polar(29.5, a, I)), 158.9, 162)),
  along('light-metal', circle(124, 72, ...I), 154, 250, 2, [circle(116, 72, ...I)]),
  along('light-metal', circle(58, 56, ...D), 154, 184, 2, [circle(51, 56, ...D)]),
  along('light-metal', circle(58, 56, ...D), 182, 190, 2, [circle(20, 40, ...D)]),
  along('rubber', circle(24, 40, ...D), 189, 193, 0, [circle(14, 40, ...D)]),
  // A hair wider inside than the wall it overlaps, so the two never flicker
  along('light-metal', circle(134, 72, ...I), 242, 252, 2, [circle(116.2, 72, ...I)]),
  ...[20, 65, 110, 155, 290, 335].map((a) => {
    const [x, y] = towards(I, a, 133);
    return rod('light-metal', [x, y, 247], 12, 10);
  }),
  ...[20, 65, 110, 155, 290, 335].map((a) => {
    const [x, y] = towards(I, a, 136);
    return rod('rubber', [x, y, 247], 5, 11);
  }),
  ...[0, 45, 90, 135, 315].map((a) => {
    const [x, y] = towards(I, a, 124);
    return block('light-metal', [x, y, 200], [14, 5, 90], 2, [0, 0, a]);
  }),
  ...boltHoles(around(58, 76, 93), 12, 132, 'dark-metal', 4),
];
/** The inner edge of a rib lies inside the wall, so half the points are enough. */
const HIDDEN_RIB = around(55, 73).filter((_, i) => i % 2 === 0);
export const CASE: Shape[] = [
  along('light-metal', around(62, 80, 97), 126, 134, 1.5, [around(50, 68, 85)]),
  along('light-metal', around(56, 74, 91), 72, 127, 2, [around(50, 68, 85)]),
  along('light-metal', around(56, 74, 91), 66, 73, 2, [around(49, 67)]),
  along('light-metal', circle(40, 48, ...D), 48, 68, 3, [circle(20, 40, ...D)]),
  along('rubber', circle(24, 40, ...D), 46, 50, 0, [circle(14, 40, ...D)]),
  along('light-metal', around(56, 74), -132, 68, 2, [around(50, 68)]),
  ...[40, 0, -40, -80].map((z) =>
    along('light-metal', around(59, 77), z - 2.5, z + 2.5, 0, [HIDDEN_RIB]),
  ),
  along('light-metal', around(61, 79), -138, -128, 1.5, [around(49, 67)]),
  along('light-metal', around(58, 76), -154, -147, 3),
  // Seats for the two rear shaft bearings and the rods
  along('light-metal', around(51, 69), -147.5, -137, 0, [
    circle(29.3, 40, ...I),
    circle(31.3, 40, ...O),
    ...ROD_BORES,
  ]),
  ...boltHoles(around(55, 73), 10, -155, 'dark-metal', 6),
  along('light-metal', circle(24, 40, ...I), -158, -153, 2),
  // Boss for the holder of the reverse gear, grown out of the wall
  along(
    'light-metal',
    hull([
      [...footAt(FOOT_REACH, J), FOOT_ROUND],
      [...footAt(29.5, J), FOOT_ROUND],
    ]),
    6,
    19.9,
    0,
    [circle(3.2, 16, ...footAt(FOOT_REACH, J))],
  ),
  // Selector housing on top
  post('light-metal', [22, 138, -20], 24, 16),
  post('dark-metal', [22, 150, -20], 18, 10),
  post('light-metal', [22, 162, -20], 7, 24),
  block('dark-metal', [40, 172, -20], [52, 6, 14], 2.5),
];

/** Opening of the diaphragm spring: straight slots with round ends, open to the middle, leave 18 fingers. */
const FINGERS: Point[] = Array.from({ length: 18 }, (_, i) => i * 20).flatMap((a) => [
  polar(18, a - 3.8),
  ...arc(...polar(56, a), 3, a - 156, a + 156, 8),
  polar(18, a + 3.8),
  polar(18, a + 10),
]);

export const CLUTCH_COVER: Shape[] = [
  faceted(along('dark-metal', circle(108, 72), 8, 14, 1.5, [circle(80, 64)])),
  faceted(along('dark-metal', circle(97, 72), -8, 9, 3, [circle(70, 64)])),
  along('light-metal', circle(72, 72), -11, -8, 0, [FINGERS]),
  along('light-metal', circle(100, 72), 13, 22, 1, [circle(66, 64)]), // pressure plate
  ...[30, 90, 150, 210, 270, 330].map((a) =>
    along('light-metal', hex(6, ...towards([0, 0], a, 103)), 1, 9),
  ),
  ...LEAVES,
];
export const RELEASE_BEARING: Shape[] = [
  // Sleeve that slides on the tube of the bell, with two ears for the fork that pushes it
  along('dark-metal', circle(20, 40), -19, -6, 0.8, [circle(16, 40)]),
  ...[1, -1].map((s) => block('dark-metal', [s * 27, 0, -11], [18, 14, 5], 1)),
  along('light-metal', circle(30, 48), -7, 6, 1.5, [circle(16, 40)]),
  along('dark-metal', circle(24, 48), 6, 11, 1, [circle(16, 40)]),
];
