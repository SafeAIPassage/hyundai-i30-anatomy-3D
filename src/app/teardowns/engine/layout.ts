import { defineLayout } from '../../teardown/model/teardown';
import type { Destination, Piece, Point, Shape, Vec3 } from '../../teardown/model/teardown';
import {
  BLOCK_END,
  BOLTS,
  END_Z,
  HEAD_END,
  CAM,
  CAP_LINE,
  CYLINDERS,
  DECK,
  MAINS,
  TAPPET,
  caseHalf,
  sided,
  CON_ROD,
  COVER_FRONT,
  FLYWHEEL,
  FRONT_COVER,
  HEAD_BOLTS,
  HEAD_GASKET,
  LADDER_FRAME,
  LOWER_MAIN_SHELLS,
  OIL_PUMP,
  OIL_RING,
  PIN,
  PISTON,
  PULLEY,
  ROD,
  ROD_CAP,
  SECOND_RING,
  SLOTS,
  SPARK_PLUG,
  STRAINER,
  SUMP,
  TILT,
  TIMING,
  TOP_RING,
  UPPER_MAIN_SHELLS,
  WATER_PUMP,
  flatted,
  oilHole,
  onValve,
  rodShells,
} from './shapes';
import {
  hex,
  RAD,
  add,
  along,
  arc,
  block,
  circle,
  enlarge,
  layer,
  post,
  rod,
  roundedRect,
} from '../shapes';

// Millimetres. x = 0 and y = 0 on the crankshaft axis, +X the front of the car, +Z the pulley end, -Z the gearbox end.
// Published: bore 77.0, stroke 74.99, 4 cylinders, 16 valves, two overhead camshafts. All other sizes are typical, not the i30's.

type Step =
  | 'whole-engine'
  | 'timing'
  | 'piston-parts'
  | 'camshafts'
  | 'cylinder-head'
  | 'valves'
  | 'sump'
  | 'pistons'
  | 'crankshaft'
  | 'finale';

const THROW = 74.99 / 2;
/** 1 and 4 are at the top while 2 and 3 are at the bottom. */
const throwOf = (cylinder: number): number => (cylinder === 0 || cylinder === 3 ? THROW : -THROW);
const [CAM_X, CAM_Y] = CAM;

const FLOOR = 170; // height of the crankshaft while the engine stands on its sump
const LIFT = 272; // the block rises by this much and leaves the sump behind
const ASIDE: Vec3 = [330, 40, -275]; // the cylinder head and everything above it stand beside the block
const at = (x: number, y: number, z: number): Vec3 => [x, y + FLOOR, z];

/** Belongs to the lower half: rises with the block. */
const lower = (
  shapes: readonly Shape[],
  position: Vec3,
  end: Destination,
  rides?: number | 'caps',
): Piece<Step> => ({
  shapes,
  start: { position },
  end,
  alsoMoves: [
    { step: 'sump', position: add(position, [0, LIFT, 0]) },
    ...(rides === 'caps'
      ? [
          {
            step: 'pistons' as const,
            position: [0, CAPS_END, 0] as Vec3,
            during: [0, 0.6] as const,
          },
        ]
      : rides
        ? [
            {
              step: 'pistons' as const,
              position: add(position, [0, LIFT + rides, 0]),
              during: [0.1, 0.9] as const,
            },
          ]
        : []),
  ],
});
/** Moves aside together with the cylinder head, once `rise` has already lifted it. */
const aside = (position: Vec3, rise = 0) => ({
  step: 'cylinder-head' as const,
  position: add(position, add(ASIDE, [0, rise, 0])),
  via: { position: add(position, [0, rise + 130, 0]) },
});

const HUMPS: Point[] = [
  [-86, 312],
  ...arc(-CAM_X, 317, 35, 165, 40, 10),
  [-14, 330],
  [14, 330],
  ...arc(CAM_X, 317, 35, 140, 15, 10),
  [86, 312],
];
const HUMPS_IN: Point[] = [
  [-80, 312],
  ...arc(-CAM_X, 317, 30.5, 165, 40, 10),
  [-14, 325],
  [14, 325],
  ...arc(CAM_X, 317, 30.5, 140, 15, 10),
  [80, 312],
];
export const COVER: Shape[] = [
  along('trim', [...HUMPS, ...[...HUMPS_IN].reverse()], -178, 178),
  ...COVER_FRONT,
  along('trim', HUMPS, -180, -172, 2),
  layer(
    'trim',
    [
      [88, 172],
      [88, -161],
      ...arc(66, -161, 22, 0, -90, 6),
      ...arc(-66, -161, 22, -90, -180, 6),
      [-88, 172],
      [-78, 172],
      [-78, -171],
      [78, -171],
      [78, 172],
    ],
    312,
    318,
  ),
  ...MAINS.flatMap((z) =>
    [1, -1].map((s) => layer('light-metal', hex(5.2, s * 83, z * 0.96), 317.5, 322)),
  ),
  ...CYLINDERS.flatMap((z) => [
    post('dark-metal', [0, 334, z], 13, 14),
    block('rubber', [0, 347, z], [26, 16, 40], 4),
    block('trim', [20, 345, z], [18, 11, 18], 3),
    layer('light-metal', hex(4.5, 0, z - 15), 354, 358),
  ]),
  post('rubber', [CAM_X, 358, 85], 20, 14),
  block('rubber', [CAM_X, 367, 85], [34, 8, 9], 3),
];

/**
 * Lobe directions follow the firing order 1-3-4-2: a quarter turn apart. Inlet lobes come a quarter turn after exhaust lobes.
 * They point at least 45 degrees away from their valves, where this slim nose just clears the spring caps.
 */
const LOBE_TURN = [0, 270, 90, 180];
const BASE = 16;
const NOSE = { height: 17, radius: 4.5 };
/** Where the straight flanks touch both circles, in degrees. */
const FLANK = 90 - Math.acos((BASE - NOSE.radius) / NOSE.height) / RAD;
const lobe: Point[] = [
  ...arc(0, 0, BASE, 180 - FLANK, 360 + FLANK, 22),
  ...arc(0, NOSE.height, NOSE.radius, FLANK, 180 - FLANK, 10),
];
const camshaft = (s: number): Shape[] => [
  rod('light-metal', [0, 0, 8], 11, 358),
  ...CYLINDERS.map((z) => rod('light-metal', [0, 0, z], 13, 15)),
  ...CYLINDERS.flatMap((z, i) =>
    [15.5, -15.5].map((dz): Shape => ({
      kind: 'profile',
      material: 'dark-metal',
      outline: lobe,
      depth: 13,
      bevel: 1,
      position: [0, 0, z + dz],
      rotation: [0, 0, LOBE_TURN[i] + s * 45 - s * TILT],
    })),
  ),
];
const CAPS: Shape[] = CYLINDERS.flatMap((z) =>
  [1, -1].flatMap((s) => [
    along('light-metal', CAP_LINE(s * CAM_X), z - 7.5, z + 7.5, 0.8),
    ...[23, -23].map((dx) =>
      layer('dark-metal', hex(4.6, s * CAM_X + dx, z), CAM_Y + 8, CAM_Y + 12),
    ),
  ]),
);

const VALVE_Z = CYLINDERS.flatMap((z) => [z + 15.5, z - 15.5]);
const HEAD_BOTTOM = DECK + 1.6;
export const HEAD: Shape[] = [
  layer('light-metal', roundedRect(72, 182, 18), HEAD_BOTTOM, 209, 1, [
    ...CYLINDERS.map((z) => circle(38.5, 48, 0, z)),
  ]), // combustion chambers
  layer('light-metal', roundedRect(72, 182, 18), 208, 262, 1),
  layer('light-metal', roundedRect(82, 182, 18), 258, 301, 0, [roundedRect(75, 172, 6)]),
  layer(
    'light-metal',
    [
      [82, 172],
      [82, -164],
      ...arc(64, -164, 18, 0, -90, 6),
      ...arc(-64, -164, 18, -90, -180, 6),
      [-82, 172],
      [-75, 172],
      [-75, -172],
      [75, -172],
      [75, 172],
    ],
    300.5,
    311.8,
  ),
  // The end that closes the chain case from behind, with a seat for each camshaft
  along(
    'light-metal',
    [
      [-caseHalf(HEAD_BOTTOM), HEAD_BOTTOM],
      [caseHalf(HEAD_BOTTOM), HEAD_BOTTOM],
      [caseHalf(311.8), 311.8],
      ...[1, -1].flatMap((s): Point[] => arc(s * CAM_X, CAM_Y, 12.8, -21, -159, 12)),
      [-caseHalf(311.8), 311.8],
    ],
    172,
    END_Z,
  ),
  ...HEAD_END,
  ...VALVE_Z.flatMap((z) =>
    [1, -1].map((s): Shape => ({
      kind: 'cylinder',
      material: 'rubber',
      position: [...onValve(s, 65.5), z],
      radius: 5.4,
      length: 9,
      rotation: [0, 0, -s * TILT],
      sides: 16,
    })),
  ),
  ...HEAD_BOLTS.map(([x, z]) => layer('dark-metal', circle(9.8, 24, x, z), 261.5, 262.4)),
  ...CYLINDERS.flatMap((z) =>
    [1, -1].map((s) =>
      along(
        'light-metal',
        [
          [s * CAM_X - s * 26, 260],
          [s * CAM_X + s * 26, 260],
          [s * CAM_X + s * 26, CAM_Y],
          ...arc(s * CAM_X, CAM_Y, 13.4, s > 0 ? 0 : 180, s > 0 ? -180 : 360, 14),
          [s * CAM_X - s * 26, CAM_Y],
        ],
        z - 7.5,
        z + 7.5,
      ),
    ),
  ),
  // Ports: larger ones at the front, round ones at the rear
  ...CYLINDERS.flatMap((z): Shape[] => [
    {
      kind: 'profile',
      material: 'light-metal',
      outline: roundedRect(33, 21, 12),
      holes: [roundedRect(26, 14, 10)],
      depth: 10,
      bevel: 1,
      position: [75, 236, z],
      rotation: [0, 90, 0],
    },
    {
      kind: 'profile',
      material: 'rubber',
      outline: roundedRect(27, 15, 10),
      depth: 3,
      position: [72.5, 236, z],
      rotation: [0, 90, 0],
    },
    {
      kind: 'profile',
      material: 'light-metal',
      outline: roundedRect(28, 22, 14),
      holes: [circle(15, 32)],
      depth: 10,
      bevel: 1,
      position: [-75, 234, z],
      rotation: [0, 90, 0],
    },
    {
      kind: 'profile',
      material: 'rubber',
      outline: circle(16, 32),
      depth: 3,
      position: [-72.5, 234, z],
      rotation: [0, 90, 0],
    },
    layer('light-metal', circle(14, 24, 0, z), 257, 313, 0, [circle(10.6, 24, 0, z)]), // spark plug wells
    layer('trim', circle(10.7, 24, 0, z), 261.5, 262.6),
  ]),
];

const valveAt = (s: number, z: number): Shape[] => {
  const turn: Vec3 = [0, 0, -s * TILT];
  const r = s > 0 ? 14 : 12.5; // inlet valves are the larger ones
  const on = (d: number): Vec3 => [...onValve(s, d), z];
  return [
    sided(post('light-metal', on(0), r, 2.5, turn), 32),
    sided(post('light-metal', on(5), r - 0.5, 7.5, turn, 5), 32),
    sided(post('light-metal', on(53), 3.2, 90, turn), 16),
  ];
};
const springAt = (s: number, z: number): Shape[] => {
  const turn: Vec3 = [0, 0, -s * TILT];
  const on = (d: number): Vec3 => [...onValve(s, d), z];
  return [
    {
      kind: 'coil',
      material: 'dark-metal',
      radius: 9.5,
      thickness: 3,
      length: 30,
      turns: 4.5,
      sides: 8,
      position: on(78),
      rotation: turn,
    },
    sided(post('light-metal', on(94), 10.6, 3, turn, 9.4), 24),
    sided(post('dark-metal', on(96.4), 5, 2.6, turn, 4.4), 16),
  ];
};
/** Straight out along the stems, `d` mm downwards. */
const drawn = (s: number, d: number): Vec3 => [
  -s * d * Math.sin(TILT * RAD),
  -d * Math.cos(TILT * RAD),
  0,
];
const valveRow = (s: number): Piece<Step> => {
  const start = at(0, 0, 0);
  const there = add(start, ASIDE);
  return {
    shapes: VALVE_Z.flatMap((z) => valveAt(s, z)),
    start: { position: start },
    alsoMoves: [aside(start)],
    // One row after the other, because their paths cross below the head
    end: {
      position: add(there, [s * 32, -135, 0]),
      via: { position: add(there, drawn(s, 118)) },
      during: s > 0 ? [0, 0.6] : [0.4, 1],
    },
  };
};
/** Moves shapes that stand upright around x = 0 and z = 0, and tilts them sideways. */
const tilted = (shapes: readonly Shape[], by: Vec3, tilt: number): Shape[] =>
  shapes.map((s) => {
    const y = s.position?.[1] ?? 0;
    return {
      ...s,
      position: add(by, [-y * Math.sin(tilt * RAD), y * Math.cos(tilt * RAD), 0]),
      // Outlines made by `layer` lie down first, so the same tilt goes around their Y
      rotation: s.kind === 'profile' ? [90, tilt, 0] : [0, 0, tilt],
    };
  });
const tappetRow = (s: number): Piece<Step> => {
  const start = at(0, 0, 0);
  return {
    shapes: VALVE_Z.flatMap((z) => tilted(TAPPET, [...onValve(s, 101.2), z], -s * TILT)),
    start: { position: start },
    alsoMoves: [aside(start)],
    end: { position: add(add(start, ASIDE), drawn(s, -100)), during: [0, 0.6] },
  };
};
const springRow = (s: number): Piece<Step> => {
  const start = at(0, 0, 0);
  return {
    shapes: VALVE_Z.flatMap((z) => springAt(s, z)),
    start: { position: start },
    alsoMoves: [aside(start)],
    end: { position: add(add(start, ASIDE), drawn(s, -68)), during: [0, 0.6] },
  };
};

const web = (z: number, up: boolean): Shape => ({
  kind: 'profile',
  material: 'dark-metal',
  depth: 17,
  bevel: 2,
  position: [0, 0, z],
  rotation: [0, 0, up ? 0 : 180],
  outline: [...arc(0, THROW, 25, 0, 180, 18), [-33, 0], ...arc(0, 0, 61, 205, 335, 20), [33, 0]],
});
const CRANK: Shape[] = [
  ...MAINS.map((z) => rod('light-metal', [0, 0, z], 24.4, 23)),
  ...CYLINDERS.flatMap((z, i) => [
    rod('light-metal', [0, throwOf(i), z], 20.6, 28),
    oilHole(throwOf(i), z, 20.6),
    web(z + 22.5, throwOf(i) > 0),
    web(z - 22.5, throwOf(i) > 0),
  ]),
  ...MAINS.map((z) => oilHole(0, z, 24.4)),
  rod('light-metal', [0, 0, 190.5], 14, 19),
  along('light-metal', flatted(14, 11.7), 200, 212.4),
  rod('light-metal', [0, 0, 222], 11.6, 20),
  rod('light-metal', [0, 0, -190], 42, 16), // flange for the flywheel
];
const MAIN_CAPS: Shape[] = [
  ...MAINS.flatMap((z) => [
    along(
      'dark-metal',
      [
        [-46, 0],
        [-46, -16],
        [-30, -40],
        [30, -40],
        [46, -16],
        [46, 0],
        ...arc(0, 0, 26.4, 360, 180, 20),
      ],
      Math.max(z - 10, -171),
      Math.min(z + 10, 171),
      1,
    ),
    ...[1, -1].map((s) => layer('light-metal', hex(6.5, s * 37, z * 0.98), -31, -24)),
  ]),
  // Closes the crankcase around the rear end of the crankshaft
  along(
    'light-metal',
    [[-74, -50], [74, -50], [74, -0.5], ...arc(0, 0, 43, 0, -180, 28), [-74, -0.5]],
    -182,
    -171.5,
    0.8,
  ),
];

const BLOCK_PLAN: Point[] = roundedRect(64, 182, 18);
export const BLOCK: Shape[] = [
  layer(
    'light-metal',
    BLOCK_PLAN,
    68,
    DECK,
    1,
    CYLINDERS.map((z) => circle(39.5, 48, 0, z)),
  ),
  ...CYLINDERS.map((z): Shape => ({
    ...layer('dark-metal', circle(39.6, 48), 68, DECK + 0.4, 0, [circle(38.5, 48)]),
    position: [0, (68 + DECK) / 2, z],
  })), // liners
  ...HEAD_BOLTS.map(([x, z]) => layer('rubber', circle(5.4, 16, x, z), DECK - 1, DECK + 0.3)),
  ...SLOTS.map((slot) => layer('rubber', slot, DECK - 1, DECK + 0.3)),
  ...[1, -1].map((s) =>
    along(
      'light-metal',
      [
        [s * 60, 78],
        [s * 64, 78],
        [s * 70, 50],
        [s * 84, 12],
        [s * 84, -50],
        [s * 75, -50],
        [s * 75, 9],
        [s * 60, 48],
      ],
      -182,
      182,
      1,
    ),
  ),
  ...MAINS.map((z) =>
    along(
      'light-metal',
      [[76, 0], [76, 16], [62, 68], [-62, 68], [-76, 16], [-76, 0], ...arc(0, 0, 26.4, 180, 0, 20)],
      z === 0 ? -10 : z - (z < 0 ? 12 : 10),
      z === 0 ? 10 : z + (z > 0 ? 12 : 10),
    ),
  ),
  // Flange that closes the chain case from behind, around the front bearing
  along(
    'light-metal',
    [
      [caseHalf(-50), -50],
      [caseHalf(DECK), DECK],
      [-caseHalf(DECK), DECK],
      [-caseHalf(-50), -50],
      [-75, -50],
      [-75, 0],
      ...arc(0, 0, 27, 180, 0, 20),
      [75, 0],
      [75, -50],
    ],
    173,
    END_Z,
  ),
  ...BLOCK_END,
  // Outside: ribs, core plugs, oil filter
  ...[1, -1].flatMap((s) => [
    ...MAINS.map((z) => block('light-metal', [s * 66, 128, z * 0.95], [8, 116, 9], 2)),
    block('light-metal', [s * 66, 187, 0], [9, 14, 362], 3),
    block('light-metal', [s * 86, -45, 0], [8, 10, 364], 2),
    ...CYLINDERS.map((z): Shape => ({
      kind: 'cylinder',
      material: 'dark-metal',
      position: [s * 65, 128, z],
      radius: 15,
      length: 5,
      rotation: [0, 0, 90],
    })),
  ]),
  {
    kind: 'cylinder',
    material: 'light-metal',
    position: [90, 20, 95],
    radius: 26,
    length: 26,
    rotation: [0, 0, 90],
  },
  {
    kind: 'cylinder',
    material: 'rubber',
    position: [132, 20, 95],
    radius: 34,
    length: 62,
    rotation: [0, 0, 90],
  },
];

/** Pistons and rods leave upwards, as on a real engine. Big ends are narrower than the bores. */
const OUT = 280;
const raised = (p: Vec3, dy: number): Vec3 => add(p, [0, LIFT + dy, 0]);
/** The crankshaft and every bearing cap end in rows below the block. */
const FRAME_END = 24;
const PUMP_OUT = 130;
const CRANK_END = 284;
const CAPS_END = 204;

/** From the front of the engine, straight out along the crankshaft. */
const front = (
  shapes: readonly Shape[],
  out: number,
  during: readonly [number, number],
  rest?: Vec3,
): Piece<Step> => ({
  shapes,
  start: { position: at(0, 0, 0) },
  end: rest
    ? { position: add(at(0, 0, 0), rest), via: { position: at(0, 0, out) }, during }
    : { position: at(0, 0, out), during },
});
/** Height of a piston pin above the crankshaft axis. */
const eye = (i: number): number => throwOf(i) + ROD;
const placed = (shapes: readonly Shape[], by: Vec3): Shape[] =>
  shapes.map((s) => ({ ...s, position: add(s.position ?? [0, 0, 0], by) }));
const withPiston = (
  shapes: readonly Shape[],
  rise = 0,
  during?: readonly [number, number],
): Piece<Step> => {
  const start = at(0, 0, 0);
  return {
    ...lower(shapes, start, { position: raised(start, OUT), during: [0.1, 0.9] }),
    ...(during && {
      alsoMoves: [
        { step: 'sump' as const, position: raised(start, 0) },
        { step: 'piston-parts' as const, position: raised(start, OUT + rise), during },
      ],
    }),
  };
};
/** Belongs to the pistons, and leaves cylinder 1's piston in the close-up. */
const moving = (
  shapes: readonly Shape[],
  rise: number,
  during?: readonly [number, number],
  dz = 0,
): Piece<Step> => {
  const start = at(0, 0, 0);
  return {
    shapes,
    start: { position: start },
    end: { position: add(raised(start, OUT + rise), [0, 0, dz]), ...(during && { during }) },
    alsoMoves: [
      { step: 'sump', position: raised(start, 0) },
      { step: 'pistons', position: raised(start, OUT), during: [0.1, 0.9] },
    ],
  };
};

export const layout = enlarge(
  defineLayout({
    // The first and last view are tighter than the object itself: its corners are empty, so it fills the stage and still fits
    steps: {
      'whole-engine': {
        length: 1,
        turn: 16,
        view: { min: [-100, 19, -142], max: [87, 520, 164], azimuth: 56, elevation: 16 },
      },
      timing: {
        length: 1.8,
        view: { min: [-300, 56, -190], max: [90, 672, 290], azimuth: 32, elevation: 14 },
      },
      camshafts: {
        length: 1.8,
        view: { min: [-95, 266, -190], max: [95, 816, 190], azimuth: 56, elevation: 20 },
      },
      'cylinder-head': {
        length: 1.8,
        view: { min: [-90, 116, -455], max: [420, 746, 200], azimuth: 40, elevation: 16 },
      },
      valves: {
        length: 1.8,
        view: { min: [235, 271, -465], max: [425, 636, -90], azimuth: 56, elevation: 5 },
      },
      sump: {
        length: 1.8,
        view: { min: [-95, 0, -195], max: [165, 520, 300], azimuth: 44, elevation: 14 },
      },
      pistons: {
        length: 1.8,
        view: { min: [-90, 188, -190], max: [90, 1023, 190], azimuth: 56, elevation: 12 },
      },
      'piston-parts': {
        length: 1.5,
        view: { min: [-45, 838, 85], max: [45, 1038, 235], azimuth: 50, elevation: 12 },
      },
      crankshaft: {
        length: 1.8,
        view: { min: [-90, 130, -200], max: [165, 658, 225], azimuth: 58, elevation: 9 },
      },
      finale: {
        length: 1.4,
        view: { min: [-290, 70, -420], max: [420, 990, 300], azimuth: 42, elevation: 11 },
      },
    },
    parts: {
      cover: {
        step: 'timing',
        pieces: [
          {
            shapes: COVER,
            start: { position: at(0, 0, 0) },
            end: { position: at(0, 150, 0), during: [0, 0.6] },
            alsoMoves: [
              { step: 'camshafts', position: at(0, 270, 0), during: [0, 0.6] },
              aside(at(0, 0, 0), 270),
            ],
          },
        ],
      },
      'front-cover': {
        step: 'timing',
        pieces: [
          front(PULLEY, 170, [0, 0.66], [-225, 0, 65]),
          front(FRONT_COVER, 90, [0.14, 0.84], [-225, 0, 10]),
        ],
      },
      'water-pump': {
        step: 'timing',
        pieces: [front(WATER_PUMP, 140, [0.06, 0.74], [-225, 0, 50])],
      },
      'timing-chain': { step: 'timing', pieces: [front(TIMING, 52, [0.74, 1])] },
      'spark-plugs': {
        step: 'camshafts',
        pieces: [
          {
            shapes: CYLINDERS.flatMap((z) => SPARK_PLUG(z)),
            start: { position: at(0, 0, 0) },
            end: { position: at(0, 150, 0), during: [0, 0.8] },
            alsoMoves: [aside(at(0, 0, 0), 150)],
          },
        ],
      },
      camshafts: {
        step: 'camshafts',
        pieces: [
          {
            shapes: CAPS,
            start: { position: at(0, 0, 0) },
            end: { position: at(0, 185, 0), during: [0.2, 0.9] },
            alsoMoves: [aside(at(0, 0, 0), 185)],
          },
          ...[1, -1].map((s): Piece<Step> => ({
            shapes: camshaft(s),
            start: { position: at(s * CAM_X, CAM_Y, 0) },
            end: { position: at(s * CAM_X, CAM_Y + 125, 0), during: [0.35, 1] },
            alsoMoves: [aside(at(s * CAM_X, CAM_Y, 0), 125)],
          })),
        ],
      },
      'cylinder-head': {
        step: 'cylinder-head',
        pieces: [
          {
            shapes: HEAD,
            start: { position: at(0, 0, 0) },
            end: { position: aside(at(0, 0, 0)).position, via: aside(at(0, 0, 0)).via },
          },
        ],
      },
      'head-gasket': {
        step: 'cylinder-head',
        pieces: [
          lower(HEAD_GASKET, at(0, 0, 0), { position: at(0, 26, 0), during: [0.4, 1] }),
          {
            shapes: BOLTS,
            start: { position: at(0, 0, 0) },
            end: {
              position: aside(at(0, 0, 0), 138).position,
              via: { position: at(0, 138 + 130, 0) },
            },
          },
        ],
      },
      valves: { step: 'valves', pieces: [valveRow(1), valveRow(-1)] },
      'valve-springs': {
        step: 'valves',
        pieces: [tappetRow(1), tappetRow(-1), springRow(1), springRow(-1)],
      },
      'oil-pump': {
        step: 'sump',
        pieces: [
          {
            // Comes off with the front cover, and later stands level with its pipe
            shapes: OIL_PUMP,
            start: { position: at(0, 0, 0) },
            end: { position: at(0, 40, PUMP_OUT), during: [0.2, 1] },
            alsoMoves: [{ step: 'timing', position: at(0, 0, PUMP_OUT), during: [0.68, 1] }],
          },
          {
            shapes: STRAINER,
            start: { position: at(0, 0, 0) },
            end: { position: at(0, 40, 0), during: [0.2, 1] },
          },
        ],
      },
      sump: {
        step: 'sump',
        pieces: [
          { shapes: SUMP, start: { position: at(0, 0, 0) }, end: { position: at(0, 0, 0) } },
        ],
      },
      pistons: {
        step: 'pistons',
        pieces: [
          withPiston([1, 2, 3].flatMap((i) => placed(PISTON, [0, eye(i), CYLINDERS[i]]))),
          withPiston(placed(PISTON, [0, eye(0), CYLINDERS[0]]), 80, [0.52, 1]),
        ],
      },
      'connecting-rods': {
        step: 'pistons',
        pieces: [
          withPiston(CYLINDERS.flatMap((z, i) => placed(CON_ROD, [0, throwOf(i), z]))),
          ...[
            [0, 3],
            [1, 2],
          ].map((pair) =>
            lower(
              pair.flatMap((i) => placed(ROD_CAP, [0, 0, CYLINDERS[i]])),
              at(0, throwOf(pair[0]), 0),
              { position: [0, CAPS_END, 0], during: [0, 0.6] },
            ),
          ),
        ],
      },
      'piston-rings': {
        step: 'piston-parts',
        pieces: [
          moving(
            [1, 2, 3]
              .flatMap((i) => [
                ...TOP_RING(eye(i), CYLINDERS[i]),
                ...SECOND_RING(eye(i), CYLINDERS[i]),
                ...OIL_RING(eye(i), CYLINDERS[i]),
              ])
              .map((s) => ({ ...s, only: 'high' as const })),
            0,
          ),
          moving(TOP_RING(eye(0), CYLINDERS[0]), 80 + 46, [0, 0.55]),
          moving(SECOND_RING(eye(0), CYLINDERS[0]), 80 + 38, [0.08, 0.63]),
          moving(OIL_RING(eye(0), CYLINDERS[0]), 80 + 31, [0.16, 0.71]),
        ],
      },
      'piston-pin': {
        step: 'piston-parts',
        pieces: [
          // One piece each, so that a popup stands beside a single pin
          ...[1, 2, 3].map((i) => moving(PIN(eye(i), CYLINDERS[i]), 0)),
          // Has left the piston before that rises
          moving(PIN(eye(0), CYLINDERS[0]), 0, [0.1, 0.56], 72),
        ],
      },
      bearings: {
        step: 'crankshaft',
        pieces: [
          lower(UPPER_MAIN_SHELLS, at(0, 0, 0), { position: [0, 358, 0], during: [0.3, 1] }),
          lower(LOWER_MAIN_SHELLS, at(0, 0, 0), { position: [0, 236, 0], during: [0.08, 0.7] }),
          lower(
            rodShells(
              true,
              CYLINDERS.map((z, i) => ({ y: throwOf(i), z })),
            ),
            at(0, 0, 0),
            { position: at(0, LIFT + OUT, 0) },
            OUT,
          ),
          ...[
            [0, 3],
            [1, 2],
          ].map((pair) =>
            lower(
              rodShells(
                false,
                pair.map((i) => ({ y: 0, z: CYLINDERS[i] })),
              ),
              at(0, throwOf(pair[0]), 0),
              { position: [0, CAPS_END, 0] },
              'caps',
            ),
          ),
        ],
      },
      flywheel: {
        step: 'crankshaft',
        pieces: [
          lower(FLYWHEEL, at(0, 0, 0), {
            position: [0, CRANK_END, -62],
            via: { position: at(0, LIFT, -62) },
          }),
        ],
      },
      crankshaft: {
        step: 'crankshaft',
        pieces: [
          lower(CRANK, at(0, 0, 0), { position: [0, CRANK_END, 0], during: [0.15, 1] }),
          lower(MAIN_CAPS, at(0, 0, 0), { position: [0, CAPS_END, 0], during: [0.08, 0.7] }),
        ],
      },
      block: {
        step: 'crankshaft',
        pieces: [
          lower(BLOCK, at(0, 0, 0), { position: at(0, LIFT, 0) }),
          // Bolted to the block, and the first to go down: the bearing caps and the crankshaft follow it
          lower(LADDER_FRAME, at(0, 0, 0), {
            position: at(0, FRAME_END, 0),
            during: [0, 0.55],
          }),
        ],
      },
    },
  }),
  0.004,
);
