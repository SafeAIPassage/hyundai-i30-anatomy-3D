import type { MaterialName, Point, Shape, Vec3 } from '../../teardown/model/teardown';
import {
  RAD,
  add,
  along,
  arc,
  circle,
  hull,
  layer,
  post,
  rod,
  roundedRect,
  simpler,
  toothed,
} from '../shapes';
import { HUB } from './body';
import { box } from './outlines';

export const seat = (x: number, width: number, z: number): Shape[] => [
  box('trim', [x, 0.42, z], [0.48, 0.15, width], 0.06, [0, 0, 5]),
  box('trim', [x - 0.255, 0.72, z], [0.13, 0.62, width - 0.02], 0.055, [0, 0, 10]),
  box('trim', [x - 0.325, 1.1, z], [0.09, 0.16, 0.26], 0.04, [0, 0, 8]),
  box('dark-metal', [x, 0.335, z], [0.4, 0.05, width - 0.1]),
];
const BOLTS = [0, 72, 144, 216, 288].map((a) => a + 90);
/** Five double spokes: a wide opening between the pairs and a slit inside each. */
const spokes = Array.from({ length: 5 }, (_, i): Point[][] => {
  const a = i * 72 + 90;
  return [
    [...arc(0, 0, 0.195, a + 15, a + 57, 10), ...arc(0, 0, 0.078, a + 47, a + 25, 4)],
    [...arc(0, 0, 0.192, a - 6, a + 6, 4), ...arc(0, 0, 0.1, a + 3.5, a - 3.5, 2)],
  ];
}).flat();
export const wheel = (x: number): Shape[] => [
  {
    kind: 'profile',
    material: 'rubber',
    position: [x, HUB, 0.775],
    outline: circle(HUB),
    holes: [circle(0.22)],
    depth: 0.195,
    bevel: 0.022,
  },
  {
    kind: 'profile',
    material: 'light-metal',
    position: [x, HUB, 0.775],
    outline: circle(0.224),
    holes: [circle(0.211)],
    depth: 0.18,
    bevel: 0.003,
  },
  {
    kind: 'profile',
    material: 'light-metal',
    position: [x, HUB, 0.838],
    outline: circle(0.214),
    holes: spokes,
    depth: 0.03,
    bevel: 0.004,
  },
  rod('black', [x, HUB, 0.755], 0.211, 0.02),
  rod('light-metal', [x, HUB, 0.85], 0.03, 0.03),
  ...BOLTS.map((a) =>
    along(
      'light-metal',
      circle(0.0085, 6, x + 0.052 * Math.cos(a * RAD), HUB + 0.052 * Math.sin(a * RAD)),
      0.848,
      0.858,
    ),
  ),
  // Grooves of the tread
  ...[-0.045, -0.015, 0.015, 0.045].map(
    (z) =>
      ({
        ...along('black', circle(HUB + 0.0006, 72, x, HUB), 0.7725 + z, 0.7775 + z, 0, [
          circle(HUB - 0.01, 24, x, HUB),
        ]),
        only: 'high',
      }) as Shape,
  ),
];
/** Seen from a car's length away: fewer points, and no soft edges on small things. */
export const plain = (s: Shape): Shape => {
  if (s.kind === 'cylinder') return { ...s, sides: s.sides ?? 24 };
  if (s.kind === 'box') return { ...s, radius: (s.radius ?? 0) > 0.004 ? s.radius : 0 };
  if (s.kind !== 'profile') return s;
  return {
    ...s,
    outline: simpler(s.outline, 0.0006),
    holes: s.holes?.map((hole) => simpler(hole, 0.0006)),
    bevel: (s.bevel ?? 0) > 0.0025 ? s.bevel : 0,
  };
};
const polar = (r: number, a: number): Point => [r * Math.cos(a * RAD), r * Math.sin(a * RAD)];
const at = (x: number, z: number, shapes: readonly Shape[]): Shape[] =>
  shapes.map(plain).map((s) => ({ ...s, position: add(s.position ?? [0, 0, 0], [x, HUB, z]) }));
/** Front: two rings with cooling vanes between them. Rear: one plain ring. */
export const disc = (x: number): Shape[] =>
  at(
    x,
    0.715,
    x > 0
      ? [
          along('light-metal', circle(0.142, 64), 0.004, 0.0115, 0.001, [circle(0.076, 48)]),
          along('light-metal', circle(0.142, 64), -0.0115, -0.004, 0.001, [circle(0.076, 48)]),
          ...Array.from({ length: 30 }, (_, i) =>
            box('dark-metal', [...polar(0.11, i * 12), 0], [0.056, 0.005, 0.009], 0, [
              0,
              0,
              i * 12,
            ]),
          ),
          ...HAT,
        ]
      : [
          along('light-metal', circle(0.134, 64), -0.005, 0.005, 0.001, [circle(0.072, 48)]),
          ...HAT,
        ],
  );
const HAT: Shape[] = [
  along('dark-metal', circle(0.078, 40), -0.004, 0.03, 0.002, [circle(0.069, 48)]),
  along('dark-metal', circle(0.077, 48), 0.024, 0.031, 0.002, [
    circle(0.031, 32),
    ...BOLTS.map((a) => circle(0.0065, 12, ...polar(0.052, a))),
  ]),
];
/** Everything that grips the disc sits behind the axle, around this direction. */
const GRIP = 153;
const block = (r1: number, r2: number, half: number): Point[] => [
  ...arc(0, 0, r2, GRIP - half, GRIP + half, 10),
  ...arc(0, 0, r1, GRIP + half, GRIP - half, 10),
];
export const caliper = (x: number): Shape[] => [
  ...(x > 0 ? [] : [...pad(x, 1), ...pad(x, -1)]),
  ...at(x, 0.715, [
    along('light-metal', block(0.1, 0.157, 24), 0.0235, 0.036, 0.004, [
      circle(0.012, 16, ...polar(0.126, GRIP - 9)),
      circle(0.012, 16, ...polar(0.126, GRIP + 9)),
    ]),
    along('light-metal', block(0.147, 0.16, 22), -0.03, 0.03, 0.003),
    along('light-metal', block(0.098, 0.157, 24), -0.05, -0.031, 0.004),
    rod('light-metal', [...polar(0.118, GRIP), -0.047], 0.029, 0.034),
    rod('dark-metal', [...polar(0.118, GRIP), -0.029], 0.022, 0.006),
    // Carrier with the two pins the caliper slides on
    along('dark-metal', block(0.088, 0.152, 37), -0.031, -0.0235, 0.002, [block(0.08, 0.16, 27)]),
    ...[-32, 32].flatMap((d) => [
      {
        ...rod('light-metal', [...polar(0.135, GRIP + d), -0.05], 0.0055, 0.05),
        sides: 16,
      } as Shape,
      {
        ...rod('dark-metal', [...polar(0.135, GRIP + d), -0.04], 0.0085, 0.016),
        sides: 24,
      } as Shape,
    ]),
  ]),
];
/** `side` 1 is the outer pad. */
export const pad = (x: number, side: 1 | -1): Shape[] =>
  at(x, 0.715, [
    along(
      'rubber',
      block(0.09, 0.139, 21),
      Math.min(side * 0.0125, side * 0.0195),
      Math.max(side * 0.0125, side * 0.0195),
      0.001,
    ),
    along(
      'dark-metal',
      block(0.087, 0.143, 24),
      Math.min(side * 0.0195, side * 0.0232),
      Math.max(side * 0.0195, side * 0.0232),
      0.0008,
    ),
  ]);
export const hub = (x: number): Shape[] =>
  at(x, 0.715, [
    along('light-metal', circle(0.0675, 48), 0.012, 0.022, 0.002, [circle(0.017, 24)]),
    rod('light-metal', [0, 0, 0.03], 0.03, 0.03),
    ...BOLTS.map(
      (a) =>
        ({ ...rod('light-metal', [...polar(0.052, a), 0.034], 0.006, 0.026), sides: 16 }) as Shape,
    ),
    ...(x > 0
      ? [
          along('dark-metal', circle(0.043, 48), -0.03, 0.009, 0.002, [circle(0.034, 40)]),
          ...Array.from({ length: 12 }, (_, i) =>
            box('light-metal', [...polar(0.0285, i * 30), 0.0085], [0.009, 0.009, 0.006], 0.003),
          ),
          along('dark-metal', circle(0.023, 32), -0.03, 0.013, 0.001, [circle(0.014, 24)]),
          // Upright that carries the bearing: up to the strut, down to the ball joint, back to the steering
          along(
            'dark-metal',
            hull([
              [0, 0, 0.053],
              [0, 0.115, 0.02],
              [-0.085, -0.02, 0.017],
              [0, -0.09, 0.02],
            ]),
            -0.034,
            -0.014,
            0.004,
            [circle(0.042, 40)],
          ),
        ]
      : [rod('dark-metal', [0, 0, -0.015], 0.036, 0.055)]),
  ]);

/** Slotted cup, cage and six balls of the joint at the wheel. Points to +Z. */
export const CUP: Shape[] = (
  [
    along('dark-metal', circle(0.043, 48), -0.026, 0.014, 0.002, [circle(0.037, 48)]),
    rod('dark-metal', [0, 0, 0.018], 0.042, 0.014, 0.026),
    rod('light-metal', [0, 0, 0.05], 0.0135, 0.056),
    along('light-metal', toothed(24, 0.0137, 0, false), 0.04, 0.068),
  ] as Shape[]
).map(plain);
export const CAGE: Shape[] = (
  [
    along('light-metal', circle(0.021, 36), -0.01, 0.01, 0.004, [circle(0.013, 24)]),
    along('dark-metal', circle(0.0305, 40), -0.0125, -0.0065, 0.001, [circle(0.026, 36)]),
    along('dark-metal', circle(0.0305, 40), 0.0065, 0.0125, 0.001, [circle(0.026, 36)]),
    ...Array.from({ length: 6 }, (_, i): Shape => ({
      kind: 'ball',
      material: 'light-metal',
      radius: 0.0085,
      position: [...polar(0.0275, i * 60), 0],
    })),
  ] as Shape[]
).map(plain);
/** Pleated cover, wide at z1. */
export const boot = (z1: number, z2: number, r1: number, r2: number): Shape[] =>
  Array.from({ length: 5 }, (_, i): Shape => {
    const [a, b] = [i / 5, (i + 1) / 5].map((t) => z1 + (z2 - z1) * t);
    const r = r1 + ((r2 - r1) * i) / 5;
    const out = z2 > z1;
    return plain(
      rod('rubber', [0, 0, (a + b) / 2], out ? r : r * 0.8, Math.abs(b - a), out ? r * 0.8 : r),
    );
  });
export const ARM: Shape[] = [
  layer(
    'dark-metal',
    hull([
      [1.325, 0.6, 0.026],
      [1.27, 0.36, 0.024],
    ]),
    0.196,
    0.214,
    0.004,
  ),
  layer(
    'dark-metal',
    hull([
      [1.29, 0.42, 0.026],
      [1.09, 0.36, 0.024],
    ]),
    0.196,
    0.214,
    0.004,
  ),
  ...[
    [1.27, 0.36],
    [1.09, 0.36],
  ].flatMap(([x, z]): Shape[] => [
    {
      kind: 'cylinder',
      material: 'rubber',
      position: [x, 0.205, z],
      radius: 0.022,
      length: 0.045,
      rotation: [0, 0, 90],
    },
    {
      kind: 'cylinder',
      material: 'light-metal',
      position: [x, 0.205, z],
      radius: 0.009,
      length: 0.055,
      rotation: [0, 0, 90],
    },
  ]),
  { kind: 'ball', material: 'light-metal', radius: 0.015, position: [1.325, 0.226, 0.605] },
  post('rubber', [1.325, 0.216, 0.605], 0.021, 0.014, undefined, 0.013),
  post('light-metal', [1.325, 0.246, 0.605], 0.008, 0.034),
];
export const FAN: Shape[] = [
  {
    ...along('trim', [...roundedRect(0.27, 0.185, 0.04)], -0.012, 0.012, 0.003, [
      circle(0.158, 56),
    ]),
    rotation: [0, 90, 0],
  },
  ...[0, 60, 120].map((a) => box('trim', [0.012, 0, 0], [0.006, 0.33, 0.012], 0.002, [a, 0, 0])),
  {
    kind: 'cylinder',
    material: 'dark-metal',
    position: [0, 0, 0],
    radius: 0.045,
    length: 0.05,
    rotation: [0, 0, 90],
  },
  ...Array.from({ length: 7 }, (_, i): Shape => {
    const a = (i * 360) / 7;
    const [y, z] = polar(0.097, a);
    return box('rubber', [0, y, z], [0.004, 0.112, 0.055], 0.0015, [a, 0, 0]);
  }),
];
const pipe = (
  material: MaterialName,
  [x1, y1, z1]: Vec3,
  [x2, y2, z2]: Vec3,
  r: number,
  end = r,
): Shape => {
  const [dx, dy, dz] = [x2 - x1, y2 - y1, z2 - z1];
  const l = Math.hypot(dx, dy, dz);
  // Turns +Y onto the direction of the pipe
  return {
    kind: 'cylinder',
    material,
    sides: 32,
    position: [(x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2],
    radius: r,
    topRadius: end,
    length: l,
    rotation: [Math.atan2(dz, dy) / RAD || 0, 0, -Math.asin(dx / l) / RAD],
  };
};
const joint = (material: MaterialName, p: Vec3, r: number): Shape => ({
  kind: 'ball',
  material,
  radius: r,
  position: p,
});
const flange = (x: number, y: number, z: number): Shape => ({
  ...along(
    'dark-metal',
    hull([
      [0, 0, 0.032],
      [0, 0.04, 0.012],
      [0, -0.04, 0.012],
    ]),
    -0.005,
    0.005,
    0.001,
  ),
  position: [x, y, z],
  rotation: [0, 90, 0],
});
export const CATALYST: Shape[] = [
  pipe('light-metal', [0.98, 0.142, 0], [0.9, 0.142, 0], 0.025, 0.058),
  pipe('light-metal', [0.9, 0.142, 0], [0.72, 0.142, 0], 0.058),
  pipe('light-metal', [0.72, 0.142, 0], [0.64, 0.142, 0], 0.058, 0.023),
  ...[0.89, 0.73].map((x) =>
    pipe('dark-metal', [x + 0.005, 0.142, 0], [x - 0.005, 0.142, 0], 0.0605),
  ),
  ...[0.955, 0.665].map((x): Shape => ({
    kind: 'cylinder',
    material: 'dark-metal',
    position: [x, 0.155, 0.05],
    radius: 0.009,
    length: 0.05,
    rotation: [70, 0, 0],
  })),
  flange(0.985, 0.142, 0),
  flange(0.635, 0.142, 0),
];
export const MIDDLE: Shape[] = [
  flange(0.622, 0.142, 0),
  pipe('light-metal', [0.622, 0.142, 0], [0.0, 0.142, 0], 0.022),
  pipe('light-metal', [0.0, 0.142, 0], [-0.03, 0.142, 0], 0.022, 0.06),
  pipe('light-metal', [-0.03, 0.142, 0], [-0.34, 0.142, 0], 0.06),
  pipe('light-metal', [-0.34, 0.142, 0], [-0.37, 0.142, 0], 0.06, 0.022),
  pipe('light-metal', [-0.37, 0.142, 0], [-0.75, 0.142, 0], 0.022),
  flange(-0.75, 0.142, 0),
];
export const END: Shape[] = [
  flange(-0.763, 0.142, 0),
  pipe('light-metal', [-0.763, 0.142, 0], [-1.4, 0.142, 0.12], 0.022),
  joint('light-metal', [-1.4, 0.142, 0.12], 0.022),
  pipe('light-metal', [-1.4, 0.142, 0.12], [-1.67, 0.262, 0.16], 0.022),
  {
    ...along('light-metal', roundedRect(0.082, 0.062, 0.055), -0.2, 0.2, 0.01),
    position: [-1.745, 0.265, 0.16],
  },
  ...[-0.02, 0.34].map((z) => ({
    ...along('dark-metal', roundedRect(0.0835, 0.0635, 0.056), -0.006, 0.006),
    position: [-1.745, 0.265, z] as Vec3,
  })),
];
