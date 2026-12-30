import type { Localized } from '../../language/language';

/** Metres, Y up, floor at y = 0, front of the car towards +X, its right side towards +Z. */
export type Vec3 = readonly [number, number, number];
export type Point = readonly [number, number];

/** Rotation: degrees around X, Y, Z. If left out, it stays as it was (zero at the start). */
export interface Pose {
  readonly position: Vec3;
  readonly rotation?: Vec3;
}

/** `via`: a stop on the way, to go around something. `during`: share of the separate phase, default [0, 1]. */
export interface Destination extends Pose {
  readonly via?: Pose;
  readonly during?: readonly [number, number];
}

export type MaterialName =
  | 'car-white'
  | 'glass'
  | 'black'
  | 'rubber'
  | 'light-metal'
  | 'dark-metal'
  | 'bearing-metal'
  | 'ceramic'
  | 'trim'
  | 'lamp'
  | 'tail-lamp';

export interface SkinNet {
  /** Where the lines of the net run, in both directions. Closer together where the panel bends. */
  readonly lines: readonly [us: readonly number[], vs: readonly number[]];
  /** The lines phones keep. Neighbours must keep the same ones, or they would cut into each other. */
  readonly coarse: readonly [us: readonly number[], vs: readonly number[]];
  /** One row for each u. */
  readonly rows: readonly (readonly Vec3[])[];
}

/** Every kind is symmetric along its own Z, apart from `skin`, `twist` and `ends`. `mirrorShape` turns those around. */
export type Shape = Partial<Pose> & {
  readonly material: MaterialName;
  /** Drawn at this quality only. Leave it out for both. */
  readonly only?: 'high' | 'low';
} & (
    | { readonly kind: 'ball'; readonly radius: number }
    /**
     * A thin curved panel, `depth` thick. `net` is a grid of points on its outer surface.
     * `outline` and `holes` are cut out in the coordinates of the grid, one cell or more inside
     * its edge. Without depth only the outer side is drawn, for what nobody sees from behind.
     */
    | {
        readonly kind: 'skin';
        readonly net: SkinNet;
        readonly outline: readonly Point[];
        readonly holes?: readonly (readonly Point[])[];
        readonly depth: number;
        /** The outer side is the other one, seen along u and v. */
        readonly flip?: boolean;
      }
    | { readonly kind: 'box'; readonly size: Vec3; readonly radius?: number }
    /** Stands along Y. `topRadius` makes a cone. */
    | {
        readonly kind: 'cylinder';
        readonly radius: number;
        readonly topRadius?: number;
        readonly length: number;
        /** Fewer for small round parts. */
        readonly sides?: number;
      }
    /** Lies in the XY plane, like a wheel seen from the side. `radius` is to the middle of the tube. */
    | { readonly kind: 'ring'; readonly radius: number; readonly thickness: number }
    /** Stands along Y. `radius` is to the middle of the wire. */
    | {
        readonly kind: 'coil';
        readonly radius: number;
        readonly thickness: number;
        readonly length: number;
        readonly turns: number;
        /** Around the wire. Fewer for small springs. */
        readonly sides?: number;
      }
    /**
     * A side outline in XY, given depth along Z, centred on z = 0.
     * `widths`: pairs of x and share of the depth, to make it narrower along its length.
     */
    | {
        readonly kind: 'profile';
        readonly outline: readonly Point[];
        /** Turns the outline by this many degrees from the back to the front, for slanted teeth. */
        readonly twist?: number;
        /** Size of the back and the front face as shares of the outline, for cones and bevel gears. */
        readonly ends?: readonly [number, number];
        readonly holes?: readonly (readonly Point[])[];
        readonly depth: number;
        readonly bevel?: number;
        /** One flat facet instead of a rounded edge, so that a large face next to it is lit evenly. */
        readonly chamfer?: boolean;
        readonly widths?: readonly Point[];
      }
  );

/** One rigid object. Its shapes are placed relative to its own pose. */
export interface Piece<S extends string = string> {
  readonly shapes: readonly Shape[];
  readonly start: Pose;
  /** Reached in the part's own step. */
  readonly end: Destination;
  /** Moves in other steps, for something that first travels along with its neighbour. */
  readonly alsoMoves?: readonly (Destination & { readonly step: S })[];
  /** Adds the matching piece at -z. */
  readonly mirrored?: boolean;
}

/** One popup and one hover target, however many pieces. `opens`: page behind "Look inside", such as '/engine'. */
export interface PartLayout<S extends string = string> {
  readonly step: S;
  readonly pieces: readonly Piece<S>[];
  readonly opens?: `/${string}`;
  /** Direction in degrees from which "Look inside" arrives, when something blocks the straight way. */
  readonly approach?: number;
  /** Picture for the card that leads to `opens`. */
  readonly picture?: string;
}

/** min/max: box that must stay in view. Degrees as in SceneView, never wrapped: 350 to 370 is a short turn. */
export interface CameraView {
  readonly min: Vec3;
  readonly max: Vec3;
  readonly azimuth: number;
  readonly elevation: number;
}

/** `length`: scroll length in screen heights. `turn`: degrees the view turns while the pieces travel. */
export interface StepLayout {
  readonly length: number;
  readonly turn?: number;
  readonly view: CameraView;
}

/** Steps and parts keep the order in which they are written. */
export interface TeardownLayout<S extends string = string, P extends string = string> {
  readonly steps: { readonly [K in S]: StepLayout };
  readonly parts: { readonly [K in P]: PartLayout<NoInfer<S>> };
}

/** `where`: web address, or the page of a printed document. */
export interface Source {
  readonly title: string;
  readonly where: string;
}

export interface StepText {
  readonly title: string;
  readonly sentence: string;
}

export interface PartText {
  readonly name: string;
  readonly sentence: string;
  readonly fact: string;
  /** Needed whenever the fact states a figure or specification. */
  readonly factSource?: Source;
  readonly technical?: readonly { readonly text: string; readonly source: Source }[];
}

export interface TeardownTexts<S extends string = string, P extends string = string> {
  /** Describes the picture to people who cannot see it. */
  readonly sceneLabel: string;
  readonly steps: { readonly [K in S]: StepText };
  readonly parts: { readonly [K in P]: PartText };
}

export interface Teardown {
  readonly id: string;
  readonly layout: TeardownLayout;
  readonly texts: Localized<TeardownTexts>;
}

export type TextsFor<L> = L extends TeardownLayout<infer S, infer P> ? TeardownTexts<S, P> : never;

/** Returns its input. It makes TypeScript check that every part uses an existing step. */
export const defineLayout = <S extends string, P extends string>(
  layout: TeardownLayout<S, P>,
): TeardownLayout<S, P> => layout;
