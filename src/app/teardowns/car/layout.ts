import { defineLayout } from '../../teardown/model/teardown';
import type { Destination, Piece, Pose, Shape, Vec3 } from '../../teardown/model/teardown';
import { add, resize, rod } from '../shapes';
import { across, box, curve, from } from './outlines';
import { BLOCK, COVER, HEAD } from '../engine/layout';
import { FLYWHEEL, FRONT_COVER, PULLEY, SUMP, WATER_PUMP } from '../engine/shapes';
import { BELL, CASE, CLUTCH_COVER, CLUTCH_DISC } from '../gearbox/shapes';
import { mirrorShape } from '../../teardown/model/timeline';
import { FRONT, HUB, REAR } from './body';
import {
  bonnet,
  frontBumper,
  frontDoor,
  headlight,
  rearBumper,
  rearDoor,
  shellMiddle,
  shellSide,
  tailgate,
} from './panels';
import {
  ARM,
  CAGE,
  CATALYST,
  CUP,
  END,
  FAN,
  MIDDLE,
  boot,
  caliper,
  disc,
  hub,
  pad,
  plain,
  seat,
  wheel,
} from './shapes';

type Step =
  | 'whole-car'
  | 'body'
  | 'interior'
  | 'engine'
  | 'gearbox'
  | 'suspension'
  | 'exhaust'
  | 'wheels'
  | 'finale';
/** In the suspension step the whole car rises by this much; struts, springs and steering rack stay down. */
const LIFT = 0.9;
const up = (p: Vec3): Vec3 => add(p, [0, LIFT, 0]);
/** Everything that rises with the car. */
const rising = (
  centre: Vec3,
  shapes: readonly Shape[],
  end: Destination,
  { rotation, alsoMoves = [], ...rest }: Partial<Piece<Step>> & { readonly rotation?: Vec3 } = {},
): Piece<Step> => ({
  shapes: from(centre, shapes),
  start: { position: centre, ...(rotation && { rotation }) },
  end,
  alsoMoves: [...alsoMoves, { step: 'suspension', position: up(end.position) }],
  ...rest,
});
/** Slides out to the side, on both sides, after rising with the car. */
function goesOut(
  centre: Vec3,
  shapes: readonly Shape[],
  position: Vec3,
  during: readonly [number, number],
  via?: Pose,
): Piece<Step> {
  return {
    shapes: from(centre, shapes),
    start: { position: centre },
    end: { position, during, ...(via && { via }) },
    alsoMoves: [{ step: 'suspension', position: up(centre) }],
    mirrored: true,
  };
}

/** The real parts of the Engine and Gearbox pages, written in millimetres. */
const inCar = (shapes: readonly Shape[], at: Vec3): Shape[] =>
  shapes.map((s) => {
    const small = plain(resize(s, 0.001));
    const tiny =
      (small.kind === 'cylinder' && small.radius < 0.007) ||
      (small.kind === 'profile' &&
        small.outline.every(
          ([x, y]) => Math.hypot(x - small.outline[0][0], y - small.outline[0][1]) < 0.03,
        ));
    return {
      ...small,
      ...(tiny && { only: 'high' as const }),
      position: add(small.position ?? [0, 0, 0], at),
    };
  });

/** Bar with a pleated cover at each end, from the gearbox to the wheel. */
const shaftShapes = (inner: number, outer: number): Shape[] => {
  const s = Math.sign(outer);
  return [
    rod('light-metal', [FRONT, HUB, (inner + outer) / 2], 0.013, Math.abs(outer - inner)),
    ...[
      ...boot(outer - s * 0.02, outer - s * 0.1, 0.042, 0.02),
      ...boot(inner + s * 0.02, inner + s * 0.1, 0.042, 0.02),
    ].map((b) => ({ ...b, position: add(b.position ?? [0, 0, 0], [FRONT, HUB, 0]) })),
    rod('dark-metal', [FRONT, HUB, inner], 0.044, 0.05),
  ];
};
const jointPieces = (s: 1 | -1): Piece<Step>[] =>
  (
    [
      [CUP, 0.6, 0.92],
      [CAGE, 0.585, 0.78],
    ] as const
  ).map(([shapes, z, out]) => ({
    ...rising(
      [FRONT, HUB, s * z],
      [],
      {
        position: [2.25, 0.66, s * out],
        via: { position: [1.85, 0.33, s * (z - 0.12)] }, // inwards first, out of the wheel
        during: [0, 0.9],
      },
      s < 0 ? { rotation: [180, 0, 0] } : {},
    ),
    shapes,
  }));

export const layout = defineLayout({
  steps: {
    'whole-car': {
      length: 1,
      turn: 14,
      view: { min: [-1.82, -0.08, -0.99], max: [2.12, 1.26, 0.91], azimuth: 56, elevation: 8 },
    },
    body: {
      length: 1.8,
      view: { min: [-2.11, -0.03, -1.5], max: [2.77, 1.62, 1.24], azimuth: 48, elevation: 15 },
    },
    interior: {
      length: 1.8,
      view: { min: [-1.2, 0.35, -1.0], max: [1.85, 1.6, 2.2], azimuth: -24, elevation: 14 },
    },
    engine: {
      length: 1.8,
      view: { min: [1.3, 0.55, -1.05], max: [2.42, 1.85, 0.5], azimuth: 56, elevation: 16 },
    },
    gearbox: {
      length: 1.8,
      view: { min: [1.35, 0.5, -1.4], max: [2.4, 1.6, 1.0], azimuth: 58, elevation: 17 },
    },
    suspension: {
      length: 1.8,
      view: { min: [0.85, 0.02, -0.75], max: [1.6, 1.05, 0.75], azimuth: 52, elevation: 8 },
    },
    exhaust: {
      length: 1.4,
      view: { min: [-1.95, 0.1, -0.35], max: [1.1, 0.75, 0.4], azimuth: 40, elevation: 14 },
    },
    wheels: {
      length: 1.8,
      view: { min: [0.7, 0.8, 0.35], max: [1.65, 1.75, 1.95], azimuth: 62, elevation: 9 },
    },
    finale: {
      length: 1.4,
      view: { min: [-1.86, 0.37, -1.52], max: [2.53, 2.61, 1.56], azimuth: 50, elevation: 19 },
    },
  },
  parts: {
    shell: {
      step: 'body',
      pieces: [
        // One piece: it never comes apart, and it draws faster that way
        rising([0, 0.8, 0], [...shellMiddle, ...shellSide, ...shellSide.map(mirrorShape)], {
          position: [0, 0.8, 0],
        }),
      ],
    },
    doors: {
      step: 'body',
      pieces: [
        rising(
          [0.35, 0.8, 0.85],
          frontDoor,
          {
            position: [0.42, 1.92, 1.32],
            rotation: [-52, 0, 0],
            via: { position: [0.42, 1.0, 1.5] },
          },
          { mirrored: true },
        ),
        rising(
          [-0.69, 0.8, 0.85],
          rearDoor,
          {
            position: [-0.86, 1.92, 1.32],
            rotation: [-52, 0, 0],
            via: { position: [-0.86, 1.0, 1.5] },
          },
          { mirrored: true },
        ),
      ],
    },
    bonnet: {
      step: 'body',
      pieces: [
        rising([1.5, 0.9, 0], bonnet, {
          position: [2.3, 2.35, 0],
          rotation: [0, 0, 16],
          via: { position: [1.75, 1.7, 0], rotation: [0, 0, 8] },
        }),
      ],
    },
    tailgate: {
      step: 'body',
      pieces: [
        rising([-1.88, 1.0, 0], tailgate, {
          position: [-2.6, 1.75, 0],
          rotation: [0, 0, -28],
          via: { position: [-2.12, 1.38, 0], rotation: [0, 0, -8] },
        }),
      ],
    },
    bumpers: {
      step: 'body',
      pieces: [
        rising([2.0, 0.42, 0], frontBumper, { position: [2.9, 0.42, 0] }),
        rising([-1.9, 0.42, 0], rearBumper, { position: [-2.8, 0.42, 0] }),
      ],
    },
    headlights: {
      step: 'body',
      pieces: [
        rising(
          [1.95, 0.76, 0.7],
          headlight,
          { position: [2.55, 0.85, 1.1], via: { position: [2.1, 0.98, 0.72] } },
          { mirrored: true },
        ),
      ],
    },
    seats: {
      step: 'interior',
      pieces: [
        rising(
          [0.22, 0.6, 0.37],
          seat(0.22, 0.5, 0.37),
          { position: [0.12, 0.72, 1.5], via: { position: [0.3, 0.63, 1.2] }, during: [0, 0.7] },
          { mirrored: true },
        ),
        rising(
          [-0.66, 0.6, 0.335],
          seat(-0.64, 0.64, 0.335),
          { position: [-0.72, 0.72, 1.5], via: { position: [-0.5, 0.64, 1.25] }, during: [0, 0.7] },
          { mirrored: true },
        ),
      ],
    },
    dashboard: {
      step: 'interior',
      pieces: [
        rising(
          [0.72, 0.82, 0],
          [
            across(
              'trim',
              curve(
                [
                  [0.86, 0.96],
                  [0.72, 0.965],
                  [0.6, 0.93],
                  [0.56, 0.86],
                  [0.6, 0.74],
                  [0.7, 0.66],
                ],
                4,
              ).concat([[0.86, 0.66]]),
              1.42,
              0.02,
            ),
            box('trim', [0.6, 0.945, -0.37], [0.14, 0.07, 0.34], 0.03),
            box('glass', [0.565, 0.88, 0], [0.03, 0.13, 0.24], 0.008),
            box('trim', [0.66, 0.6, 0], [0.18, 0.24, 0.22], 0.03),
            box('light-metal', [0.563, 0.87, 0.42], [0.02, 0.035, 0.3], 0.008),
          ],
          {
            position: [1.15, 1.16, 1.62],
            rotation: [0, 90, 0],
            via: { position: [0.6, 0.7, 1.62] },
            during: [0.35, 1],
          },
        ),
      ],
    },
    'steering-wheel': {
      step: 'interior',
      pieces: [
        rising(
          [0.44, 0.88, -0.37],
          [],
          {
            position: [0.78, 1.26, 2.12],
            rotation: [0, 90, 0],
            via: { position: [0.24, 0.84, 1.5] },
            during: [0.35, 1],
          },
          {
            rotation: [90, 65, 0],
            shapes: [
              { kind: 'ring', material: 'rubber', radius: 0.17, thickness: 0.032 },
              rod('trim', [0, 0, 0.015], 0.06, 0.05),
              box('light-metal', [0, 0, 0.01], [0.035, 0.33, 0.016], 0.006),
              box('light-metal', [-0.09, 0, 0.01], [0.16, 0.04, 0.016], 0.006),
            ],
          },
        ),
      ],
    },
    engine: {
      step: 'engine',
      opens: '/engine',
      picture: 'cards/engine.webp',
      pieces: [
        rising(
          [1.52, 0.54, 0.17],
          [
            ...inCar(
              [
                ...BLOCK,
                ...HEAD,
                ...COVER,
                ...SUMP,
                ...FRONT_COVER,
                ...PULLEY,
                ...WATER_PUMP,
                ...FLYWHEEL,
              ],
              [1.475, 0.428, 0.2],
            ),
          ],
          { position: [1.52, 1.55, 0.17], during: [0.3, 1] },
        ),
      ],
    },
    radiator: {
      step: 'engine',
      pieces: [
        rising(
          [1.92, 0.5, 0],
          [
            box('light-metal', [1.92, 0.5, 0], [0.03, 0.4, 0.6], 0),
            ...Array.from({ length: 9 }, (_, i) =>
              box('dark-metal', [1.937, 0.34 + i * 0.04, 0], [0.006, 0.01, 0.58], 0),
            ),
            box('trim', [1.92, 0.5, 0.325], [0.05, 0.42, 0.05], 0.012),
            box('trim', [1.92, 0.5, -0.325], [0.05, 0.42, 0.05], 0.012),
          ],
          { position: [2.4, 0.95, 0], during: [0, 0.7] },
        ),
      ],
    },
    'cooling-fan': {
      step: 'engine',
      pieces: [
        rising(
          [1.855, 0.5, 0],
          FAN.map(plain).map((s) => ({
            ...s,
            position: add(s.position ?? [0, 0, 0], [1.855, 0.5, 0]),
          })),
          { position: [2.05, 0.92, 0.62], via: { position: [1.98, 0.9, 0.1] }, during: [0.1, 0.9] },
        ),
      ],
    },
    battery: {
      step: 'engine',
      pieces: [
        rising(
          [1.5, 0.74, -0.33],
          [
            box('trim', [1.5, 0.735, -0.33], [0.17, 0.17, 0.23], 0.012),
            box('trim', [1.5, 0.822, -0.33], [0.172, 0.015, 0.232], 0.006),
            {
              kind: 'cylinder',
              material: 'light-metal',
              position: [1.46, 0.836, -0.26],
              radius: 0.01,
              length: 0.02,
            },
            {
              kind: 'cylinder',
              material: 'light-metal',
              position: [1.46, 0.836, -0.4],
              radius: 0.01,
              length: 0.02,
            },
          ],
          { position: [2.05, 1.05, -1.0], via: { position: [1.7, 1.35, -0.55] }, during: [0, 0.6] },
        ),
      ],
    },
    gearbox: {
      step: 'gearbox',
      opens: '/gearbox',
      approach: 90, // from the front: the bonnet hangs in the straight way
      picture: 'cards/gearbox.webp',
      pieces: [
        rising(
          [1.48, 0.44, -0.25],
          [...inCar([...BELL, ...CASE], [1.415, 0.368, -0.236])],
          { position: [1.48, 1.45, -1.2] },
          { alsoMoves: [{ step: 'engine', position: [1.48, 1.45, -0.25], during: [0.3, 1] }] },
        ),
      ],
    },
    clutch: {
      step: 'gearbox',
      pieces: [
        rising(
          [1.52, 0.43, -0.12],
          [
            ...inCar(
              [
                ...CLUTCH_COVER,
                ...CLUTCH_DISC.filter((s) => s.kind !== 'coil').map((s) => ({
                  ...s,
                  position: add(s.position ?? [0, 0, 0], [0, 0, 28]),
                })),
              ],
              [1.475, 0.428, -0.029],
            ),
          ],
          { position: [1.52, 1.44, -0.55], during: [0.25, 1] },
          { alsoMoves: [{ step: 'engine', position: [1.52, 1.44, -0.12], during: [0.3, 1] }] },
        ),
      ],
    },
    'cv-joints': { step: 'gearbox', pieces: [...jointPieces(1), ...jointPieces(-1)] },
    driveshafts: {
      step: 'gearbox',
      pieces: [
        rising([FRONT, HUB, 0.33], [...shaftShapes(0.02, 0.565)], {
          position: [2.25, 0.66, 0.31],
          via: { position: [1.85, 0.33, 0.21] },
          during: [0, 0.8],
        }),
        rising([FRONT, HUB, -0.47], [...shaftShapes(-0.24, -0.565)], {
          position: [2.25, 0.66, -0.45],
          via: { position: [1.85, 0.33, -0.35] },
          during: [0, 0.8],
        }),
      ],
    },
    struts: {
      step: 'suspension',
      pieces: [
        {
          shapes: [
            {
              kind: 'cylinder',
              material: 'dark-metal',
              position: [0, -0.11, 0],
              radius: 0.028,
              length: 0.24,
            },
            {
              kind: 'cylinder',
              material: 'light-metal',
              position: [0, 0.1, 0],
              radius: 0.012,
              length: 0.26,
            },
            {
              kind: 'cylinder',
              material: 'dark-metal',
              position: [0, -0.01, 0],
              radius: 0.062,
              length: 0.012,
            },
            box('dark-metal', [0, -0.2, 0.025], [0.05, 0.08, 0.05]),
          ],
          start: { position: [FRONT, 0.63, 0.585] },
          end: { position: [FRONT, 0.28, 0.585] },
          mirrored: true,
        },
      ],
    },
    springs: {
      step: 'suspension',
      pieces: [
        {
          shapes: [
            {
              kind: 'coil',
              material: 'light-metal',
              radius: 0.058,
              thickness: 0.013,
              length: 0.2,
              turns: 5,
            },
            {
              kind: 'cylinder',
              material: 'rubber',
              position: [0, 0.112, 0],
              radius: 0.066,
              length: 0.02,
            },
          ],
          start: { position: [FRONT, 0.735, 0.585] },
          end: { position: [FRONT, 0.8, 0.585] },
          mirrored: true,
        },
      ],
    },
    'control-arms': {
      step: 'suspension',
      pieces: [
        {
          shapes: from([1.2, 0.205, 0.48], ARM.map(plain)),
          start: { position: [1.2, 0.205, 0.48] },
          end: { position: [1.2, 0.1, 0.34] },
          mirrored: true,
        },
      ],
    },
    'catalytic-converter': {
      step: 'exhaust',
      pieces: [
        {
          shapes: from([0.81, 0.142, 0], CATALYST.map(plain)),
          start: { position: [0.81, 0.142, 0] },
          end: { position: [0.74, 0.42, 0] },
        },
      ],
    },
    exhaust: {
      step: 'exhaust',
      pieces: [
        {
          shapes: from([-0.07, 0.142, 0], MIDDLE.map(plain)),
          start: { position: [-0.07, 0.142, 0] },
          end: { position: [-0.3, 0.42, 0] },
        },
        {
          shapes: from([-1.3, 0.2, 0.08], END.map(plain)),
          start: { position: [-1.3, 0.2, 0.08] },
          end: { position: [-1.68, 0.465, 0.08] },
        },
      ],
    },
    'steering-rack': {
      step: 'suspension',
      pieces: [
        {
          shapes: [
            rod('light-metal', [0, 0, 0], 0.028, 0.62),
            rod('dark-metal', [0, 0, 0], 0.013, 1.24),
            rod('rubber', [0, 0, 0.37], 0.018, 0.13, 0.032),
            rod('rubber', [0, 0, -0.37], 0.032, 0.13, 0.018),
            {
              kind: 'cylinder',
              material: 'light-metal',
              position: [-0.02, 0.05, -0.22],
              radius: 0.025,
              length: 0.12,
            },
          ],
          start: { position: [1.08, 0.31, 0] },
          end: { position: [1.08, 0.42, 0] },
        },
      ],
    },
    wheels: {
      step: 'wheels',
      pieces: [FRONT, REAR].map((x) =>
        goesOut([x, HUB, 0.775], wheel(x), [x, up([0, HUB, 0])[1], 1.75], [0, 0.75]),
      ),
    },
    discs: {
      step: 'wheels',
      pieces: [FRONT, REAR].map((x) =>
        goesOut([x, HUB, 0.715], disc(x), [x, up([0, HUB, 0])[1], 1.25], [0.5, 1]),
      ),
    },
    'brake-pads': {
      step: 'wheels',
      pieces: [FRONT].flatMap((x) =>
        ([1, -1] as const).map((s) =>
          goesOut(
            [x - 0.1, HUB + 0.05, 0.715],
            pad(x, s),
            [x - 0.36, up([0, HUB + 0.2, 0])[1], 1.07 + s * 0.055],
            [0.55, 1],
            { position: [x - 0.24, up([0, HUB + 0.12, 0])[1], 0.715] },
          ),
        ),
      ),
    },
    hubs: {
      step: 'wheels',
      pieces: [FRONT, REAR].map((x) =>
        goesOut([x, HUB, 0.715], hub(x), [x, up([0, HUB, 0])[1], 0.98], [0.55, 1]),
      ),
    },
    calipers: {
      step: 'wheels',
      pieces: [FRONT, REAR].map((x) =>
        goesOut(
          [x - 0.12, HUB + 0.06, 0.715],
          caliper(x),
          [x - 0.24, up([0, HUB + 0.16, 0])[1], 1.12],
          [0.2, 0.8],
          { position: [x - 0.195, up([0, HUB + 0.095, 0])[1], 0.715] },
        ),
      ),
    },
  },
});
