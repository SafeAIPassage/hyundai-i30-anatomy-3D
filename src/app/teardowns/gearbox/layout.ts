import { defineLayout } from '../../teardown/model/teardown';
import type { Piece, Point, Shape, Vec3 } from '../../teardown/model/teardown';
import { add, along, circle, enlarge, rod, toothed } from '../shapes';
import {
  BELL,
  CASE,
  CENTRES,
  CLUTCH_COVER,
  CLUTCH_DISC,
  D,
  FINAL_CENTRES,
  FORKS_OUT,
  I,
  IDLER,
  J,
  O,
  RELEASE_BEARING,
  RODS,
  TO_DIFF,
  TO_OUTPUT,
  ballBearing,
  differential,
  dogTeeth,
  helical,
  selector,
  straight,
  synchroniser,
} from './shapes';

// Millimetres. Shafts lie along Z: +Z is the engine end, +X the front of the car. y = 0 is halfway up, the floor is at -FLOOR.
// The tooth counts are ours. They follow the ratios Hyundai published for the three-door, which no text may state for this car.

type Step =
  | 'whole-gearbox'
  | 'clutch'
  | 'casing'
  | 'differential'
  | 'selectors'
  | 'shafts'
  | 'gears'
  | 'finale';

/** Teeth on the input and output gear, and the place along the shaft. */
const PAIRS = [
  { teeth: [13, 49], z: 90 }, // 1st, 3.769
  { teeth: [22, 45], z: 46 }, // 2nd, 2.045
  { teeth: [27, 37], z: 8 }, // 3rd, 1.370
  { teeth: [28, 29], z: -36 }, // 4th, 1.036
  { teeth: [28, 25], z: -72 }, // 5th, 0.893
  { teeth: [31, 24], z: -116 }, // 6th, 0.774
] as const;
const FINAL = [15, 66] as const; // 4.400

/** Both gears of a pair: a tooth of the first meets a gap of the second. `hand` is the slant of the first. */
const mesh = (
  [a, b]: readonly [number, number],
  centres: number,
  direction: number,
  hand: 1 | -1,
) => {
  const r1 = (centres * a) / (a + b);
  const r2 = centres - r1;
  return {
    r1,
    r2,
    first: (z1: number, z2: number, bore: number) => helical(a, r1, direction, z1, z2, hand, bore),
    second: (z1: number, z2: number, bore: number) =>
      helical(b, r2, direction + 180 + 180 / b, z1, z2, hand > 0 ? -1 : 1, bore),
  };
};
const pairs = PAIRS.map(({ teeth, z }) => ({ ...mesh(teeth, CENTRES, TO_OUTPUT, 1), teeth, z }));
// Same slant as the other gears on the output shaft, so that their sideways pushes partly cancel
const final = mesh(FINAL, FINAL_CENTRES, TO_DIFF, -1);

/**
 * A gear with rim, thinner web and hub. `dog` is the side of its synchroniser: 1 is +Z.
 * Without a synchroniser beside it, a gear is fixed to its shaft and needs none.
 */
const gear = (
  teethAt: (z1: number, z2: number, bore: number) => Shape[],
  r: number,
  teeth: number,
  bore: number,
  dog?: 1 | -1,
  width = 16,
): Shape[] => {
  const root = r - (1.15 * 2 * r) / teeth;
  const inner = root - 5;
  const h = width / 2;
  const deep = inner > bore + 14;
  return [
    ...teethAt(-h, h, deep ? inner : bore),
    ...(deep
      ? [
          along('dark-metal', circle(inner + 0.5), -h + 4, h - 4, 0, [circle(bore)]),
          along('light-metal', circle(bore + 7), -h, h, 0, [circle(bore)]),
        ]
      : []),
    ...(dog ? dogTeeth(bore, dog, h) : []),
  ];
};

const FLOOR = 148; // lifts the whole gearbox onto the floor
const LIFT = 215; // rises when the casing opens
const start = ([x, y]: Point, z: number): Vec3 => [x, y + FLOOR, z];
const risen = (p: Vec3): Vec3 => add(p, [0, LIFT, 0]);
const INPUT_UP: Vec3 = [0, 42, 0];
const OUTPUT_DOWN: Vec3 = [0, -34, 0];
/** Straight away from each other first, until the teeth are out of mesh. Only then up and down. */
const unmesh = (axis: Point): Vec3 => (axis === I ? [16, 9, 0] : [-16, -9, 0]);

/** For the last picture, shafts and casing come down, so that everything can be shown larger. */
const GATHER_SHAFTS: Vec3 = [0, -75, 0];
const GATHER_CASING: Vec3 = [0, -85, 0];

const INPUT_SHIFT = 60;
const OUTPUT_SHIFT = 172;
/** Where the loose gears and synchronisers come to rest. Pairs 3 to 6 stay opposite each other. */
const ROW = {
  g1: -35,
  s12: -68,
  g2: -101,
  g3: -143,
  s34: -176,
  g4: -209,
  g5: -251,
  s56: -284,
  g6: -317,
} as const;

/** Rides on a shaft while the shafts part, then slides off its far end. */
const onShaft = (
  shapes: readonly Shape[],
  axis: Point,
  z: number,
  away: Vec3,
  end: { readonly z: number; readonly during?: readonly [number, number] },
): Piece<Step> => {
  const p = start(axis, z);
  const parted = add(risen(p), away);
  const rest: Vec3 = [parted[0], parted[1], end.z];
  return {
    shapes,
    start: { position: p },
    end: { position: rest, ...(end.during && { during: end.during }) },
    alsoMoves: [
      { step: 'casing', position: risen(p), during: [0, 0.5] },
      { step: 'shafts', position: parted, via: { position: add(risen(p), unmesh(axis)) } },
      { step: 'finale', position: add(rest, GATHER_SHAFTS) },
    ],
  };
};
const onInput = (
  shapes: readonly Shape[],
  z: number,
  to: number,
  during?: readonly [number, number],
): Piece<Step> => onShaft(shapes, I, z, INPUT_UP, { z: to, during });
const onOutput = (
  shapes: readonly Shape[],
  z: number,
  to: number,
  during?: readonly [number, number],
): Piece<Step> => onShaft(shapes, O, z, OUTPUT_DOWN, { z: to, during });

const splines = (r: number, z1: number, z2: number): Shape =>
  along('light-metal', toothed(20, r, 0), z1, z2);
const INPUT_SHAFT: Shape[] = [
  rod('light-metal', [0, 0, 122], 14, 60),
  rod('light-metal', [0, 0, -22.25], 12, 248.5),
  ...straight(13, 15.6, 56, 66, 11.9), // reverse
  rod('light-metal', [0, 0, 185], 13, 72),
  splines(12, 220, 254),
  rod('light-metal', [0, 0, 259], 7, 12),
];
const OUTPUT_SHAFT: Shape[] = [
  rod('light-metal', [0, 0, 0], 15, 292),
  ...final.first(104, 130, 14.9),
];

/**
 * Slides off the input shaft, sinks to the floor, and later makes room below the shafts.
 * `aside` keeps a small part from hiding behind a larger one.
 */
const clutchPiece = (
  shapes: readonly Shape[],
  z: number,
  out: number,
  during: readonly [number, number],
  aside = 0,
): Piece<Step> => ({
  shapes,
  start: { position: start(I, z) },
  end: { position: [I[0] + aside, 112 - aside / 3, out], via: { position: start(I, out) }, during },
  alsoMoves: [
    { step: 'casing', position: [I[0] + aside, 112 - aside / 3, out - 130], during: [0.5, 1] },
  ],
});

const DIFFERENTIAL: Shape[] = differential(final.second(-12, 12, 62));

const CASING_Y = FLOOR + 535;
/** Clears the shafts along Z before it rises, and closes the gap one step later, high above them. */
const casingPiece = (shapes: readonly Shape[], out: number, rest: number): Piece<Step> => ({
  shapes,
  start: { position: [0, FLOOR, 0] },
  end: { position: [0, CASING_Y, out], via: { position: [0, FLOOR + LIFT, out] } },
  alsoMoves: [
    { step: 'differential', position: [0, CASING_Y, rest] },
    { step: 'finale', position: add([0, CASING_Y, rest], GATHER_CASING) },
  ],
});
/** The three leave together, as a mechanic takes them out: up from the sleeves, then behind the shafts, later to the floor. */
const forkPiece = (i: number, floorX: number): Piece<Step> => {
  const { at, to, z } = RODS[i];
  const up = risen(start(at, 0));
  return {
    shapes: selector([to[0] - at[0], to[1] - at[1]], z),
    start: { position: start(at, 0) },
    end: { position: add(up, [-150 + i * 12, 25, 0]), via: { position: add(up, FORKS_OUT) } },
    alsoMoves: [
      { step: 'casing', position: up, during: [0, 0.5] },
      {
        step: 'shafts',
        position: [floorX, 100, -12],
        via: { position: [floorX - 110, at[1] + 46, -12] },
      },
    ],
  };
};
const bearing = (
  bore: number,
  outer: number,
  axis: Point,
  z: number,
  away: Vec3,
  to: number,
): Piece<Step> => onShaft(ballBearing(bore, outer), axis, z, away, { z: to });

export const layout = enlarge(
  defineLayout({
    // The first and last view are tighter than the object itself: its corners are empty, so it fills the stage and still fits
    steps: {
      'whole-gearbox': {
        length: 1,
        turn: 16,
        view: { min: [-160, 63, -133], max: [165, 258, 218], azimuth: 52, elevation: 14 },
      },
      clutch: {
        length: 1.8,
        view: { min: [-155, 0, -130], max: [195, 330, 470], azimuth: 56, elevation: 12 },
      },
      casing: {
        length: 1.8,
        view: { min: [-150, 180, -440], max: [195, 830, 385], azimuth: 62, elevation: 12 },
      },
      differential: {
        length: 1.8,
        view: { min: [-140, 140, -75], max: [65, 395, 190], azimuth: 60, elevation: 12 },
      },
      selectors: {
        length: 1.8,
        view: { min: [-150, 285, -150], max: [150, 545, 200], azimuth: 60, elevation: 14 },
      },
      shafts: {
        length: 1.8,
        view: { min: [-80, 270, -160], max: [110, 520, 292], azimuth: 72, elevation: 9 },
      },
      gears: {
        length: 1.8,
        view: { min: [-80, 270, -362], max: [110, 520, 355], azimuth: 72, elevation: 9 },
      },
      finale: {
        length: 1.4,
        view: { min: [-161, 11, -275], max: [197, 738, 303], azimuth: 60, elevation: 11 },
      },
    },
    parts: {
      clutch: {
        step: 'clutch',
        pieces: [
          clutchPiece(CLUTCH_DISC, 239, 455, [0, 0.8]),
          clutchPiece(CLUTCH_COVER, 211, 368, [0.1, 0.9]),
        ],
      },
      'release-bearing': {
        step: 'clutch',
        pieces: [clutchPiece(RELEASE_BEARING, 186, 320, [0.2, 1], 75)],
      },
      casing: {
        step: 'casing',
        pieces: [casingPiece(BELL, 135, 72), casingPiece(CASE, -292, -150)],
      },
      differential: {
        step: 'differential',
        pieces: [
          {
            shapes: DIFFERENTIAL,
            start: { position: start(D, 117) },
            // Rests below the shafts, where the view finds it from the start, and sinks to the floor a step later.
            // Turned a little, so that the window with the bevel gears faces the viewer
            end: {
              position: [-20, 222, 20],
              rotation: [0, -18, 0],
              via: { position: [D[0] - 130, 230, 117] },
            },
            alsoMoves: [
              { step: 'casing', position: risen(start(D, 117)), during: [0, 0.5] },
              {
                step: 'selectors',
                position: [-20, 82, -238],
                rotation: [0, -18, 0],
                during: [0, 0.7],
              },
            ],
          },
        ],
      },
      'selector-forks': {
        step: 'selectors',
        pieces: [forkPiece(0, -145), forkPiece(1, -100), forkPiece(2, -32)],
      },
      'reverse-gear': {
        step: 'selectors',
        pieces: [
          {
            shapes: IDLER,
            start: { position: start(J, 0) },
            end: { position: add(risen(start(J, 0)), [100, -50, 0]) },
            alsoMoves: [
              { step: 'casing', position: risen(start(J, 0)), during: [0, 0.5] },
              { step: 'shafts', position: [60, 190, 60] },
            ],
          },
        ],
      },
      shafts: {
        step: 'shafts',
        pieces: [
          {
            ...onInput(INPUT_SHAFT, 0, 0),
            end: {
              position: add(risen(start(I, 0)), INPUT_UP),
              via: { position: add(risen(start(I, 0)), unmesh(I)) },
            },
            alsoMoves: [
              { step: 'casing', position: risen(start(I, 0)), during: [0, 0.5] },
              { step: 'gears', position: add(risen(start(I, INPUT_SHIFT)), INPUT_UP) },
              {
                step: 'finale',
                position: add(add(risen(start(I, INPUT_SHIFT)), INPUT_UP), GATHER_SHAFTS),
              },
            ],
          },
          {
            ...onOutput(OUTPUT_SHAFT, 0, 0),
            end: {
              position: add(risen(start(O, 0)), OUTPUT_DOWN),
              via: { position: add(risen(start(O, 0)), unmesh(O)) },
            },
            alsoMoves: [
              { step: 'casing', position: risen(start(O, 0)), during: [0, 0.5] },
              { step: 'gears', position: add(risen(start(O, OUTPUT_SHIFT)), OUTPUT_DOWN) },
              {
                step: 'finale',
                position: add(add(risen(start(O, OUTPUT_SHIFT)), OUTPUT_DOWN), GATHER_SHAFTS),
              },
            ],
          },
        ],
      },
      gears: {
        step: 'gears',
        pieces: [
          // 1st and 2nd are cut into the input shaft and stay on it
          ...pairs
            .slice(0, 2)
            .map(({ first, z }) => onInput(first(-8, 8, 11.5), z, z + INPUT_SHIFT)),
          ...pairs
            .slice(2)
            .map(({ first, r1, teeth, z }, i) =>
              onInput(
                gear(first, r1, teeth[0], 12.4, i % 2 ? 1 : -1),
                z,
                [ROW.g3, ROW.g4, ROW.g5, ROW.g6][i],
              ),
            ),
          // Only 1st and 2nd have their synchroniser on the output shaft
          ...pairs.map(({ second, r2, teeth, z }, i) =>
            onOutput(
              gear(second, r2, teeth[1], i < 2 ? 15.4 : 15.1, ([-1, 1] as const)[i]),
              z,
              [ROW.g1, ROW.g2, ROW.g3, ROW.g4, ROW.g5, ROW.g6][i],
            ),
          ),
        ],
      },
      synchronisers: {
        step: 'gears',
        pieces: [
          onOutput(synchroniser(15.1, true), RODS[0].z, ROW.s12),
          onInput(synchroniser(12.1), RODS[1].z, ROW.s34),
          onInput(synchroniser(12.1), RODS[2].z, ROW.s56),
        ],
      },
      bearings: {
        step: 'gears',
        pieces: [
          // Those at the closed end are larger: they also take the sideways push of the slanted teeth
          bearing(14.1, 26, I, 142, INPUT_UP, 236),
          bearing(15.1, 26.5, O, 139, OUTPUT_DOWN, 347),
          bearing(12.1, 29, I, -140, INPUT_UP, -350),
          bearing(15.1, 31, O, -139, OUTPUT_DOWN, -350),
        ],
      },
    },
  }),
  0.005,
);
