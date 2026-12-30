import type { MaterialName, Point, Shape, Vec3 } from '../../teardown/model/teardown';
import { mirrorShape } from '../../teardown/model/timeline';
import { arc, circle, RAD } from '../shapes';
import {
  atZ,
  body,
  beltY,
  BONNET_CREASE,
  bonnetAlong,
  cabin,
  CLIMB,
  edgeOf,
  FRONT,
  HOLLOW,
  HUB,
  NOSE_CREASES,
  NOSE_END,
  offset,
  panel,
  railY,
  REAR,
  rearWindow,
  rearWindowEdge,
  roofTop,
  SHOULDER,
  soft,
  type Surface,
  TAIL_CREASES,
  TAIL_END,
  toBonnet,
  windscreen,
  windscreenEdge,
} from './body';
import { box } from './outlines';

// Everything a visitor sees of the closed car, cut out of the surfaces in body.ts.
// Outlines beside the doors read like a side view: [x, height]. On nose and tail the first value
// goes on along the bumper.

const ARCH = 0.352; // wheel opening
const GAP = 0.0045; // half the gap between two panels
const DOOR = { front: 0.87, middle: -0.22, rear: -1.13, low: 0.285 };

const line = (from: number, to: number, parts: number): number[] =>
  Array.from({ length: parts + 1 }, (_, i) => from + ((to - from) * i) / parts);
/** Along the upper edge of the body, into the turned-in lip. */
const lip = (from: number, to: number, past = 0, parts = 14): Point[] =>
  line(from, to, parts).map((u) => [u, edgeOf(u, past)]);
/** Both halves of something on the nose or tail, written for the right half from the side to the centre. */
const both = (centre: number, half: readonly Point[]): Point[] => [
  ...half,
  ...[...half]
    .reverse()
    .filter(([u]) => Math.abs(u - centre) > 1e-6)
    .map(([u, v]): Point => [2 * centre - u, v]),
];
/** The same outline with softly rounded corners. */
const rounded = (points: readonly Point[], radius: number): Point[] =>
  points.flatMap((p, i): Point[] => {
    const towards = (q: Point): Point => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const t = Math.min(radius, l * 0.45) / l;
      return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    };
    const a = towards(points[(i + points.length - 1) % points.length]);
    const b = towards(points[(i + 1) % points.length]);
    return [0, 0.25, 0.5, 0.75, 1].map((t): Point => {
      const [x, y, z] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
      return [a[0] * x + p[0] * y + b[0] * z, a[1] * x + p[1] * y + b[1] * z];
    });
  });
const nose = (z: number): number => atZ(1, z);
const rear = (z: number): number => atZ(-1, z);

// Every panel of a side has its lines on the same creases, so they run on across the gaps
const SIDE = {
  grid: [0.12, 0.035] as Point,
  creases: [[], [HOLLOW, SHOULDER]] as const,
  climb: CLIMB,
  dense: [0.93, 1.045] as Point, // the rounded upper edge
};
const WHEEL_SIDE = { ...SIDE, grid: [0.05, 0.035] as Point }; // where the wheel arches swell
const ON_NOSE = { grid: [0.05, 0.035] as Point, creases: [[], NOSE_CREASES] as const };
const ON_TAIL = { grid: [0.05, 0.035] as Point, creases: [[], TAIL_CREASES] as const };
/** How far the dark seals lie behind the paint: close, so that a gap stays dark when seen from the side. */
const SEAL = { out: -0.0015, depth: 0 };

// ---- Lines shared by neighbours
/** Lower edge of the headlight, from its tip on the wing to its inner corner. */
const LAMP_LOW: Point[] = [
  [1.47, edgeOf(1.47) - 0.01],
  [1.56, 0.79],
  [1.66, 0.735],
  [1.78, 0.69],
  [nose(0.72), 0.662],
  [nose(0.6), 0.65],
  [nose(0.51), 0.654],
  [nose(0.45), 0.671],
  [nose(0.4), 0.7],
  [nose(0.36), 0.738], // the tip runs into the grille
];
const LAMP_TOP: Point[] = line(nose(0.45), 1.47, 12).map((u) => [u, edgeOf(u) - 0.003]);
const down = (points: readonly Point[], d: number): Point[] => points.map(([u, v]) => [u, v - d]);
/** Where the front bumper ends, from the wheel arch up to the headlight. */
const FRONT_CUT: Point[] = [
  [FRONT + ARCH * Math.cos(24 * RAD), HUB + ARCH * Math.sin(24 * RAD)],
  [1.68, 0.6],
  [1.71, 0.7],
];
/** The rear door's rear edge, from the belt to the sill. */
const REAR_CUT: Point[] = [
  [DOOR.rear, edgeOf(DOOR.rear)],
  [DOOR.rear + 0.004, 0.75],
  ...arc(REAR, HUB, 0.396, 58, 14, 10),
  [-0.93, 0.36],
  [-0.925, DOOR.low],
];
const shifted = (points: readonly Point[], dx: number): Point[] =>
  points.map(([x, y]) => [x + dx, y]);
const TAIL_CUT = 0.645; // upper edge of the rear bumper
const GATE = 0.6; // half the width of the tailgate at the lamps
const REAR_LAMP = { low: 0.79, high: 0.972, front: -1.66 };

/** A dark line inside a rear lamp, and two raised ribs that catch the light. */
const lens = (outline: readonly Point[]): Shape[] => {
  const range = (axis: 0 | 1): Point => {
    const all = outline.map((p) => p[axis]);
    return [Math.min(...all), Math.max(...all)];
  };
  const [us, vs] = [range(0), range(1)];
  const inside = (inset: number, squeeze = 1, shift = 0): Point[] =>
    outline.map(([u, v]) => {
      const [cu, cv] = [(us[0] + us[1]) / 2, (vs[0] + vs[1]) / 2];
      return [
        cu + (u - cu) * (1 - (2 * inset) / (us[1] - us[0])),
        cv + shift + (v - cv) * (1 - (2 * inset) / (vs[1] - vs[0])) * squeeze,
      ];
    });
  return [
    panel(body, 'black', inside(0.013), {
      ...ON_TAIL,
      holes: [inside(0.021)],
      out: 0.0035,
      depth: 0,
    }),
    ...[-0.024, 0.024].map((shift) =>
      panel(body, 'tail-lamp', inside(0.034, 0.16, shift), {
        ...ON_TAIL,
        out: 0.007,
        depth: 0.007,
      }),
    ),
  ];
};

// ---- Shell
const DLO_LOW = (x: number): number => beltY(x) + 0.02;
const dloTop = (from: number, to: number, drop = 0.05, parts = 12): Point[] =>
  line(from, to, parts).map((x) => [x, railY(x) - drop]);
/** The small window behind the rear door. */
const QUARTER: Point[] = [
  [DOOR.rear - 0.034, DLO_LOW(DOOR.rear)],
  ...dloTop(DOOR.rear - 0.034, -1.3, 0.052, 5),
  [-1.39, 1.26],
  [-1.45, 1.2],
  [-1.465, 1.155],
  [-1.39, DLO_LOW(-1.39)],
];

/** The pressed lip around a wheel opening: a narrow flat band with a crisp outer edge. */
const archLip = (axle: number, from: number, to: number): Shape => {
  const lip: Surface = (turn, r) => {
    const [x, y] = [axle + r * Math.cos(-turn * RAD), HUB + r * Math.sin(-turn * RAD)];
    const past = Math.min(1, Math.max(0, (r - ARCH - 0.017) / 0.009));
    return offset(body, 0.0075 - 0.0095 * past)(x, y);
  };
  return panel(
    lip,
    'car-white',
    [
      [-to, ARCH - 0.001],
      [-from, ARCH - 0.001],
      [-from, ARCH + 0.026],
      [-to, ARCH + 0.026],
    ],
    { grid: [6, 0.009], depth: 0.014 },
  );
};
/** Dark, so that the gap around the tyre stays quiet. */
const housing = (axle: number): Shape[] => {
  const lining: Surface = (deg, t) => {
    const [x, y] = [
      axle + (ARCH + 0.006) * Math.cos(deg * RAD),
      HUB + (ARCH + 0.006) * Math.sin(deg * RAD),
    ];
    const outside = body(x, y)[2] - 0.006;
    return [x, y, outside + (0.668 - outside) * t];
  };
  const [from, to] = axle > 0 ? [-10, 199] : [-19, 191];
  return [
    panel(
      lining,
      'black',
      [
        [from, 0],
        [to, 0],
        [to, 1],
        [from, 1],
      ],
      { grid: [9, 0.5], depth: 0.004 },
    ),
    {
      kind: 'profile',
      material: 'black',
      position: [axle, HUB, 0.661],
      depth: 0.01,
      outline: [...arc(0, 0, ARCH + 0.008, from, to, 24), ...arc(0, 0, 0.24, to, from, 16)],
    },
  ];
};
const SIDE_LAMP: Point[] = rounded(
  [
    [rear(GATE) + 0.003, REAR_LAMP.low],
    [-1.78, REAR_LAMP.low + 0.014],
    [REAR_LAMP.front - 0.034, REAR_LAMP.low + 0.054],
    [REAR_LAMP.front - 0.004, REAR_LAMP.high - 0.045],
    [REAR_LAMP.front - 0.024, REAR_LAMP.high - 0.004],
    [rear(GATE) + 0.003, REAR_LAMP.high],
  ],
  0.02,
);
export const shellSide: Shape[] = [
  // Wing
  panel(
    body,
    'car-white',
    [
      [DOOR.front + GAP, DOOR.low - 0.006],
      ...arc(FRONT, HUB, ARCH, 186, 24, 24),
      ...FRONT_CUT.slice(1),
      ...[...LAMP_LOW]
        .filter(([u]) => u < 1.7)
        .reverse()
        .map(([u, v]): Point => [u, v - 0.004]),
      [1.462, edgeOf(1.462) - 0.012],
      [1.462, edgeOf(1.462)],
      ...lip(1.45, DOOR.front + GAP),
    ],
    WHEEL_SIDE,
  ),
  archLip(FRONT, 24.6, 184),
  archLip(REAR, -4, 155.4),
  // Rear side, around the lamp
  panel(
    body,
    'car-white',
    [
      ...shifted(REAR_CUT, -2 * GAP).slice(0, -2),
      [-0.937, 0.36],
      [-0.932, DOOR.low - 0.006],
      ...arc(REAR, HUB, ARCH, -6, 156, 24),
      [-1.72, 0.585],
      [-1.79, TAIL_CUT],
      [rear(GATE), TAIL_CUT],
      ...rounded(
        [
          [rear(GATE), REAR_LAMP.low - 0.004],
          [-1.78, REAR_LAMP.low + 0.01],
          [REAR_LAMP.front - 0.03, REAR_LAMP.low + 0.05],
          [REAR_LAMP.front, REAR_LAMP.high - 0.045],
          [REAR_LAMP.front - 0.02, REAR_LAMP.high],
          [rear(GATE), REAR_LAMP.high + 0.004],
        ],
        0.02,
      ),
      ...lip(rear(GATE), DOOR.rear - 2 * GAP, 0.055),
    ],
    WHEEL_SIDE,
  ),
  // Sill
  panel(
    body,
    'car-white',
    [
      [-0.995, 0.17],
      [0.995, 0.17],
      [0.976, DOOR.low - 0.011],
      [-0.976, DOOR.low - 0.011],
    ],
    SIDE,
  ),
  panel(
    body,
    'black',
    [
      [-1.0, 0.16],
      [1.0, 0.16],
      [0.989, 0.215],
      [-0.989, 0.215],
    ],
    { out: 0.003, depth: 0.02 },
  ),
  // Pillars and the frame above the windows
  panel(
    cabin,
    'car-white',
    [
      [0.94, 0.975],
      ...line(0.9, -1.625, 40).map((x): Point => [x, railY(x) - 0.002]),
      [-1.905, 1.05],
      [-1.6, 1.05],
      [DOOR.rear - 0.004, 1.025],
      // The door opening: the frames of the door windows leave with the doors
      ...dloTop(DOOR.rear - 0.004, 0.7, 0.05, 24),
      [0.84, 1.0],
      [0.865, 0.968],
    ],
    { holes: [rounded(QUARTER, 0.03)], grid: [0.08, 0.03] },
  ),
  panel(
    cabin,
    'glass',
    rounded(
      [
        [DOOR.rear - 0.012, DLO_LOW(DOOR.rear) + 0.006],
        ...dloTop(DOOR.rear - 0.012, -1.3, 0.058, 4),
        [-1.387, 1.254],
        [-1.444, 1.197],
        [-1.457, 1.156],
        [-1.387, DLO_LOW(-1.387) + 0.006],
      ],
      0.03,
    ),
    { out: -0.004, depth: 0.01 },
  ),
  // The pillar between this window and the rear door is black as well
  panel(
    cabin,
    'black',
    [
      [DOOR.rear - 0.0005, DLO_LOW(DOOR.rear)],
      [DOOR.rear - 0.0005, railY(DOOR.rear) - 0.052],
      [DOOR.rear - 0.06, railY(DOOR.rear - 0.06) - 0.052],
      [DOOR.rear - 0.06, DLO_LOW(DOOR.rear - 0.06)],
    ],
    { out: 0.0015, depth: 0.02 },
  ),
  // Dark pillars behind the gaps between the windows
  ...[DOOR.middle, DOOR.rear - 0.006].map((x) =>
    panel(
      cabin,
      'black',
      [
        [x + 0.04, 0.93],
        [x + 0.04, railY(x) - 0.03],
        [x - 0.04, railY(x) - 0.03],
        [x - 0.04, 0.93],
      ],
      { out: -0.012, depth: 0.012 },
    ),
  ),
  // Rubber seals around the doors: dark behind every gap
  panel(
    body,
    'black',
    [
      [DOOR.front + 0.02, DOOR.low - 0.02],
      ...lip(DOOR.front + 0.02, DOOR.front - 0.02, -0.012, 1),
      [DOOR.front - 0.02, DOOR.low + 0.02],
      [DOOR.middle + 0.04, DOOR.low + 0.02],
      ...lip(DOOR.middle + 0.04, DOOR.middle - 0.04, -0.012, 1),
      [DOOR.middle - 0.04, DOOR.low + 0.02],
      [-0.895, DOOR.low + 0.02],
      ...shifted(REAR_CUT, 0.03).slice(1, -1).reverse(),
      ...lip(DOOR.rear + 0.03, DOOR.rear - 0.02, -0.012, 1),
      ...shifted(REAR_CUT, -0.02).slice(1, -2),
      [-0.95, DOOR.low - 0.02],
    ],
    { ...SIDE, ...SEAL },
  ),
  // The same behind the joint between wing and front bumper
  panel(body, 'black', [...shifted(FRONT_CUT, 0.025), ...shifted(FRONT_CUT, -0.02).reverse()], {
    ...WHEEL_SIDE,
    ...SEAL,
  }),
  ...housing(FRONT),
  ...housing(REAR),
  panel(body, 'tail-lamp', SIDE_LAMP, { ...ON_TAIL, depth: 0 }),
  // Dark from behind, where it can be seen through the open doors
  panel(body, 'black', SIDE_LAMP, { grid: [0.1, 0.1], out: -0.02, depth: 0.003 }),
  ...lens(SIDE_LAMP),
];
/** The outline of a window across the car, from `low` to its upper edge. */
const across = (edge: (t: number) => Vec3, low: number): Point[] => [
  ...line(low, 1, 8).map((t): Point => [edge(t)[2], t]),
  ...line(1, low, 8).map((t): Point => [-edge(t)[2], t]),
];
const roofEdge = (x: number): number => cabin(x, railY(x))[2] - 0.003;
export const shellMiddle: Shape[] = [
  panel(
    roofTop,
    'car-white',
    [
      ...line(0.175, -1.56, 24).map((x): Point => [roofEdge(x), x]),
      ...line(-1.56, 0.175, 24).map((x): Point => [-roofEdge(x), x]),
      [-0.3, 0.206],
      [0, 0.214],
      [0.3, 0.206],
    ],
    { grid: [0.07, 0.09] },
  ),
  panel(windscreen, 'glass', across(windscreenEdge, 0), { grid: [0.08, 0.09], depth: 0.008 }),
  // Dark behind the gaps around tailgate and rear lamps
  panel(
    body,
    'black',
    both(TAIL_END, [
      [-1.665, 0.5],
      [REAR_LAMP.front - 0.05, REAR_LAMP.high - 0.03],
      [-1.76, REAR_LAMP.high + 0.02],
      [TAIL_END, REAR_LAMP.high + 0.02],
    ]).concat([[TAIL_END, 0.62]]),
    {
      ...ON_TAIL,
      out: -0.006,
      depth: 0,
      holes: [
        both(TAIL_END, [
          [rear(GATE - 0.03), TAIL_CUT + 0.03],
          [rear(GATE - 0.03), REAR_LAMP.high - 0.005],
          [TAIL_END, REAR_LAMP.high - 0.005],
        ]).concat([[TAIL_END, TAIL_CUT + 0.03]]),
      ],
    },
  ),
  // Cowl below the windscreen
  panel(
    windscreen,
    'black',
    [
      [-0.78, -0.14],
      [0.78, -0.14],
      [0.76, 0.03],
      [-0.76, 0.03],
    ],
    { out: -0.012, depth: 0.01, grid: [0.1, 0.06] },
  ),
  // Floor and bulkheads
  box('car-white', [-0.02, 0.23, 0], [1.88, 0.05, 1.5], 0.02),
  box('car-white', [-1.42, 0.36, 0], [0.98, 0.05, 0.98], 0.02),
  box('car-white', [0.9, 0.59, 0], [0.03, 0.7, 1.5]),
  box('car-white', [-1.9, 0.44, 0], [0.04, 0.4, 1.3]),
  box('car-white', [0.3, 0.29, 0], [1.2, 0.09, 0.2], 0.03),
];

// ---- Doors
const doorWindow = (from: number, to: number, tip?: Point): Shape[] => {
  const frame = (inset: number): Point[] => [
    ...(tip
      ? [[tip[0] - inset * 2.4, tip[1] + inset] as Point]
      : [[from - inset, DLO_LOW(from) + inset] as Point]),
    ...dloTop(tip ? 0.655 - inset * 1.5 : from - inset, to + inset, 0.054 + inset, 14),
    [to + inset, DLO_LOW(to) + inset],
  ];
  return [
    panel(
      cabin,
      'car-white',
      [
        [tip ? 0.835 : from, DLO_LOW(from) + 0.002],
        [to, DLO_LOW(to) + 0.002],
        [to, 0.955],
        [tip ? 0.865 : from, 0.955],
      ],
      { depth: 0.008 },
    ),
    panel(cabin, 'black', frame(0), { out: -0.006, depth: 0.02 }),
    panel(cabin, 'glass', frame(0.018), { out: -0.004, depth: 0 }),
  ];
};
const handle = (x: number): Shape[] => {
  const y = SHOULDER - CLIMB * x; // on the shoulder line
  const capsule = (l: number, r: number): Point[] => [
    ...arc(x + l, y, r, -90, 90, 6),
    ...arc(x - l, y, r, 90, 270, 6),
  ];
  return [
    panel(body, 'black', capsule(0.075, 0.02), { out: 0.0012, depth: 0.004 }),
    panel(body, 'car-white', capsule(0.082, 0.0115), {
      out: 0.013,
      depth: 0.012,
      grid: [0.05, 0.02],
    }),
  ];
};
/** Rounded housing on a slim neck: rings around a line that runs outwards from the window. */
const mirror = (): Shape[] => {
  const ring = (deg: number, r: number): Point => {
    const [c, s] = [Math.cos(deg * RAD), Math.sin(deg * RAD)];
    return [Math.sign(c) * Math.abs(c) ** 0.65 * r, Math.sign(s) * Math.abs(s) ** 0.65 * r];
  };
  const housing: Surface = (deg, way) => {
    const t = 1 - (1 - way) ** 2; // finer towards the round end
    const size = Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.55) / 0.45) ** 3));
    const neck = Math.min(1, Math.max(0, (t - 0.12) / 0.3));
    const full = neck * neck * (3 - 2 * neck);
    const [a, b] = ring(deg, size * (0.36 + 0.64 * full));
    // Flat towards the back, where the glass is
    return [
      0.68 - 0.035 * t + (a > 0 ? 0.085 : 0.03) * a,
      1.012 + 0.052 * full + 0.066 * b,
      0.75 + 0.287 * t,
    ];
  };
  return [
    panel(
      housing,
      'car-white',
      [
        [0, 0],
        [360, 0],
        [360, 0.999],
        [0, 0.999],
      ],
      { grid: [15, 0.07], depth: 0 },
    ),
  ];
};
export const frontDoor: Shape[] = [
  panel(
    body,
    'car-white',
    [
      [DOOR.front - GAP, DOOR.low],
      ...lip(DOOR.front - GAP, DOOR.middle + GAP),
      [DOOR.middle + GAP, DOOR.low],
    ],
    SIDE,
  ),
  ...doorWindow(0.78, DOOR.middle + GAP, [0.785, DLO_LOW(0.785)]),
  ...handle(-0.08),
  ...mirror(),
  box('trim', [0.33, 0.62, 0.815], [0.98, 0.5, 0.03], 0.012),
];
export const rearDoor: Shape[] = [
  panel(
    body,
    'car-white',
    [[DOOR.middle - GAP, DOOR.low], ...lip(DOOR.middle - GAP, DOOR.rear), ...REAR_CUT.slice(1)],
    SIDE,
  ),
  ...doorWindow(DOOR.middle - GAP, DOOR.rear),
  ...handle(-0.98),
  box('trim', [-0.58, 0.62, 0.815], [0.6, 0.5, 0.03], 0.012),
];

// ---- Front
const insert = (
  material: MaterialName,
  half: readonly Point[],
  out: number,
  depth = 0.012,
): Shape => panel(body, material, both(NOSE_END, half), { ...ON_NOSE, out, depth });
const MOUTH: Point[] = [
  [nose(0.5), 0.3],
  [nose(0.58), 0.35],
  [nose(0.5), 0.52],
  [nose(0.44), 0.548],
  [NOSE_END, 0.556],
];
const FOG: Point[] = rounded(
  [
    [nose(0.68), 0.33],
    [nose(0.79), 0.37],
    [nose(0.805), 0.47],
    [nose(0.78), 0.485],
    [nose(0.7), 0.43],
  ],
  0.025,
);
const FOG_BACK: Point[] = FOG.map(([u, v]) => [
  nose(0.745) + (u - nose(0.745)) * 1.35,
  0.41 + (v - 0.41) * 1.35,
]);
const otherSide = (points: readonly Point[]): Point[] =>
  points.map(([u, v]) => [2 * NOSE_END - u, v]);
export const frontBumper: Shape[] = [
  panel(
    body,
    'car-white',
    both(NOSE_END, [
      [1.66, 0.2],
      ...arc(FRONT, HUB, ARCH, -12, 24, 6),
      ...shifted(FRONT_CUT.slice(1), 2 * GAP),
      ...down(LAMP_LOW.slice(3, 7), 0.005),
      [nose(0.44), 0.637],
      [NOSE_END, 0.634],
    ]).concat(both(NOSE_END, [[nose(0.6), 0.19]]).reverse()),
    {
      holes: [rounded(both(NOSE_END, [[nose(0.3), 0.292], ...MOUTH]), 0.035), FOG, otherSide(FOG)],
      ...ON_NOSE,
      depth: 0.03,
    },
  ),
  archLip(FRONT, -11, 23.4),
  mirrorShape(archLip(FRONT, -11, 23.4)),
  // The strip that closes the gap below the bonnet
  panel(
    body,
    'car-white',
    [
      ...both(NOSE_END, [
        [nose(0.45) + 0.004, edgeOf(nose(0.45)) - 0.008],
        [nose(0.36) + 0.004, 0.741],
        [nose(0.25), 0.734],
        [NOSE_END, 0.73],
      ]),
      ...line(2 * NOSE_END - nose(0.45), nose(0.45), 12)
        .slice(1, -1)
        .map((u): Point => [u, edgeOf(u > NOSE_END ? 2 * NOSE_END - u : u) - 0.005]),
    ],
    { ...ON_NOSE, grid: [0.05, 0.02] },
  ),
  // Dark behind the openings, with bars across
  insert(
    'black',
    [
      [nose(0.62), 0.26],
      [nose(0.66), 0.35],
      [nose(0.56), 0.57],
      [NOSE_END, 0.59],
    ],
    -0.05,
    0.004, // it also casts the shadow of the front
  ),
  ...[
    [0.35, 0.525],
    [0.4, 0.515],
    [0.45, 0.495],
    [0.5, 0.462],
  ].map(([v, end]) =>
    insert(
      'trim',
      [
        [nose(end), v],
        [nose(end - 0.005), v + 0.012],
        [NOSE_END, v + 0.012],
      ],
      -0.018,
    ),
  ),
  panel(body, 'black', FOG_BACK, { out: -0.032, depth: 0 }),
  panel(body, 'black', otherSide(FOG_BACK), { out: -0.032, depth: 0 }),
  // Grille between the headlights, set back
  insert(
    'black',
    [
      [nose(0.5), 0.615],
      [nose(0.49), 0.645],
      [nose(0.44), 0.665],
      [nose(0.385), 0.7],
      [nose(0.35), 0.735],
      [nose(0.33), 0.76],
      [NOSE_END, 0.76],
    ],
    -0.03,
    0,
  ),
  ...[
    [0.445, 0.652],
    [0.375, 0.71],
  ].map(([z, v]) =>
    insert(
      'trim',
      [
        [nose(z), v],
        [nose(z), v + 0.008],
        [NOSE_END, v + 0.008],
      ],
      -0.014,
    ),
  ),
  insert(
    'light-metal',
    [
      [nose(0.41), 0.681],
      [nose(0.41), 0.692],
      [NOSE_END, 0.692],
    ],
    -0.003,
    0.018,
  ),
  // Dark lower lip
  insert(
    'black',
    [
      [1.7, 0.165],
      [1.7, 0.2],
      [nose(0.6), 0.2],
      [NOSE_END, 0.2],
    ],
    0.004,
  ),
];
const LAMP: Point[] = [...LAMP_LOW, ...LAMP_TOP];
/** The dark wall of the recess: along the outline, from the paint inwards. */
const lampWall: Surface = (i, d) => {
  const n = LAMP.length;
  const at = ((i % n) + n) % n;
  const [a, b] = [LAMP[Math.floor(at)], LAMP[(Math.floor(at) + 1) % n]];
  const t = at % 1;
  return offset(body, -0.001 - 0.05 * d)(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
};
const lampLow = soft(LAMP_LOW);
/** Straight from the lower to the upper edge, so it shines evenly. Deep only at the bottom. */
const lampPlane: Surface = (u, v) => {
  const at = Math.min(LAMP_LOW[LAMP_LOW.length - 1][0], Math.max(1.47, u));
  const [low, high] = [lampLow(at), edgeOf(at)];
  const [a, b] = [body(u, low), body(u, high)];
  const t = (v - low) / Math.max(0.03, high - low);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
};
const lampShell: Surface = (u, v) => {
  const near = Math.min(1, Math.max(0, 1 - (edgeOf(u) - v) / 0.12));
  // Both ends come up to the paint
  const middle = Math.min(1, Math.max(0, Math.min((u - 1.5) / 0.2, (nose(0.37) - u) / 0.12)));
  return offset(lampPlane, -0.006 - 0.016 * (1 - near) * middle)(u, v);
};
/** Two round lights: how far along, height and radius. */
const BULBS = [
  [nose(0.575), 0.733, 0.044],
  [nose(0.7), 0.757, 0.036],
] as const;
export const headlight: Shape[] = [
  panel(
    lampWall,
    'black',
    [
      [0, 0],
      [LAMP.length, 0],
      [LAMP.length, 1],
      [0, 1],
    ],
    { grid: [0.5, 1], depth: 0.002 },
  ),
  panel(lampPlane, 'black', LAMP, { ...ON_NOSE, out: -0.045, depth: 0 }),
  // A bright shell with two openings, a lens in each of them
  panel(
    lampShell,
    'dark-metal',
    [
      [1.51, 0.868],
      [1.56, 0.812],
      [1.66, 0.757],
      [1.78, 0.713],
      [nose(0.72), 0.685],
      [nose(0.6), 0.672],
      [nose(0.51), 0.676],
      [nose(0.46), 0.69],
      [nose(0.41), 0.716],
      [nose(0.375), 0.745],
      ...LAMP_TOP.slice(0, -1).map(([u, v]): Point => [u, v - 0.004]),
    ],
    { ...ON_NOSE, holes: BULBS.map(([u, v, r]) => circle(r, 20, u, v)), depth: 0.008 },
  ),
  ...BULBS.flatMap(([u, v, r]): Shape[] => [
    panel(lampShell, 'lamp', circle(r * 1.05, 20, u, v), {
      ...ON_NOSE,
      holes: [circle(r * 0.82, 20, u, v)],
      out: 0.003,
      depth: 0.012,
    }),
    {
      kind: 'ball',
      material: 'glass',
      position: offset(lampShell, -0.018)(u, v),
      radius: r * 0.8,
    },
  ]),
  // A blade of light along the lower edge, up to the grille
  panel(
    body,
    'lamp',
    [
      ...LAMP_LOW.slice(1).map(([u, v], i): Point => [u - (i > 6 ? 0.012 : 0), v + 0.007]),
      ...LAMP_LOW.slice(1, -1)
        .reverse()
        .map(([u, v], i): Point => [u - (i < 2 ? 0.014 : 0), v + 0.024]),
    ],
    { ...ON_NOSE, out: -0.007, depth: 0.016 },
  ),
];
export const bonnet: Shape[] = [
  panel(
    bonnetAlong,
    'car-white',
    ((): Point[] => {
      const half = [...line(0.97, nose(0.42), 28), ...line(nose(0.35), NOSE_END, 5)].map(
        (u): Point => {
          const [x, , z] = body(u, edgeOf(u));
          return [Math.max(0, z - 0.004), x - 0.003];
        },
      );
      return [
        ...half,
        ...[...half]
          .reverse()
          .slice(1)
          .map(([z, x]): Point => [-z, x]),
        [-0.5, 1.0],
        [0, 1.018],
        [0.5, 1.0],
      ].map(([z, x]) => toBonnet([z, x]));
    })(),
    { grid: [0.09, 0.08], creases: [[-BONNET_CREASE, BONNET_CREASE], []] },
  ),
];

// ---- Rear
const onTail = (
  material: MaterialName,
  half: readonly Point[],
  out: number,
  depth = 0.012,
): Shape => panel(body, material, both(TAIL_END, half), { ...ON_TAIL, out, depth });
export const rearBumper: Shape[] = [
  panel(
    body,
    'car-white',
    both(TAIL_END, [
      [-1.66, 0.2],
      ...arc(REAR, HUB, ARCH, 192, 156, 6),
      [-1.72 - 2 * GAP, 0.585 - GAP],
      [-1.79, TAIL_CUT - 2 * GAP],
      [TAIL_END, TAIL_CUT - 2 * GAP],
    ]).concat([
      [2 * TAIL_END + 1.75, 0.18],
      [-1.75, 0.18],
    ]),
    { ...ON_TAIL, depth: 0.03 },
  ),
  archLip(REAR, 156.6, 190),
  mirrorShape(archLip(REAR, 156.6, 190)),
  onTail(
    'black',
    [
      [rear(0.7), 0.17],
      [rear(0.62), 0.33],
      [rear(0.5), 0.352],
      [TAIL_END, 0.356],
    ],
    0.003,
    0.01,
  ),
  ...[1, -1].map((s) =>
    panel(
      body,
      'tail-lamp',
      [
        [rear(s * 0.72), 0.385],
        [rear(s * 0.72), 0.405],
        [rear(s * 0.5), 0.402],
        [rear(s * 0.5), 0.382],
      ],
      { out: 0.003, depth: 0.006 },
    ),
  ),
];
/** The lamps go on across the gap, narrower towards the middle. */
const GATE_LAMP: Point[] = rounded(
  [
    [rear(GATE - 0.009), REAR_LAMP.low + 0.002],
    [rear(GATE - 0.009), REAR_LAMP.high],
    [rear(0.4), REAR_LAMP.high - 0.012],
    [rear(0.37), REAR_LAMP.high - 0.035],
    [rear(0.43), REAR_LAMP.low + 0.03],
  ],
  0.02,
);
export const tailgate: Shape[] = [
  panel(body, 'tail-lamp', GATE_LAMP, { ...ON_TAIL, out: 0.002, depth: 0.01 }),
  panel(
    body,
    'tail-lamp',
    GATE_LAMP.map(([u, v]): Point => [2 * TAIL_END - u, v]),
    { ...ON_TAIL, out: 0.002, depth: 0.01 },
  ),
  ...lens(GATE_LAMP),
  ...lens(GATE_LAMP.map(([u, v]): Point => [2 * TAIL_END - u, v])),
  // Recess for the number plate, and a blank plate
  onTail(
    'black',
    [
      [rear(0.33), 0.672],
      [rear(0.31), 0.812],
      [TAIL_END, 0.818],
    ],
    0.005,
    0.004,
  ),
  box('car-white', [-2.066, 0.735, 0], [0.012, 0.11, 0.52], 0.004, [0, 0, -6]),
  panel(
    body,
    'car-white',
    both(TAIL_END, [
      [rear(GATE - 0.005), TAIL_CUT + GAP],
      ...lip(rear(GATE - 0.005), TAIL_END, 0.07, 8),
    ]),
    ON_TAIL,
  ),
  panel(rearWindow, 'glass', across(rearWindowEdge, -0.03), { grid: [0.08, 0.1], depth: 0.008 }),
  panel(
    roofTop,
    'car-white',
    [
      ...line(-1.565, -1.79, 4).map((x): Point => [roofEdge(x), x]),
      [0.4, -1.81],
      [0, -1.815],
      [-0.4, -1.81],
      ...line(-1.79, -1.565, 4).map((x): Point => [-roofEdge(x), x]),
    ],
    { grid: [0.07, 0.05], depth: 0.02 },
  ),
];
