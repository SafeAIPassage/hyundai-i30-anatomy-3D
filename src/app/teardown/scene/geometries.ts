import {
  BoxGeometry,
  type BufferGeometry,
  Curve,
  CylinderGeometry,
  ExtrudeGeometry,
  MathUtils,
  Path,
  Shape as Outline,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

import type { Point, Shape } from '../model/teardown';
import type { Quality } from './scene-types';
import { createSkin } from './skin';

/** Edges sharper than this stay sharp, in radians. Curved outlines look smooth. */
const CREASE_ANGLE = 0.55;

type ProfileShape = Extract<Shape, { readonly kind: 'profile' }>;

/** Always a new geometry. The caller frees it. */
export function createGeometry(shape: Shape, quality: Quality): BufferGeometry {
  /** Takes the number for high quality, which must be divisible by 4. */
  const segments = (high: number): number => (quality === 'high' ? high : high / 2);

  switch (shape.kind) {
    case 'box':
      return shape.radius
        ? new RoundedBoxGeometry(...shape.size, segments(4), shape.radius)
        : new BoxGeometry(...shape.size);
    case 'cylinder':
      return new CylinderGeometry(
        shape.topRadius ?? shape.radius,
        shape.radius,
        shape.length,
        shape.sides ? Math.max(8, segments(shape.sides)) : segments(64),
      );
    case 'ball':
      return new SphereGeometry(shape.radius, segments(16), segments(12));
    case 'ring':
      return new TorusGeometry(shape.radius, shape.thickness / 2, segments(24), segments(96));
    case 'coil':
      return new TubeGeometry(
        new Helix(shape.radius, shape.length, shape.turns),
        Math.ceil(shape.turns * segments(shape.sides ? 24 : 32)),
        shape.thickness / 2,
        Math.max(6, segments(shape.sides ?? 12)),
      );
    case 'skin':
      return createSkin(shape, quality === 'low');
    case 'profile':
      return createProfile(shape, quality);
    default: {
      const unknown: never = shape;
      throw new Error(`Unknown shape: ${JSON.stringify(unknown)}`);
    }
  }
}

/** The bevel goes inwards, so the outer size is exactly the one in the data. */
function createProfile(shape: ProfileShape, quality: Quality): BufferGeometry {
  const { outline, holes = [], depth, bevel = 0, chamfer = false, widths = [] } = shape;
  const toVectors = (points: readonly Point[]): Vector2[] =>
    points.map(([x, y]) => new Vector2(x, y));

  const face = new Outline(toVectors(outline));
  face.holes.push(...holes.map((hole) => new Path(toVectors(hole))));

  const { twist = 0, ends = [1, 1] } = shape;
  const innerDepth = depth - 2 * bevel;
  const geometry = new ExtrudeGeometry(face, {
    // A slanted tooth is slightly bent. The step halfway shows it, and phones do without
    steps: twist && quality === 'high' ? 2 : 1,
    depth: innerDepth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: chamfer ? 1 : quality === 'high' ? 3 : 2,
    // The outlines already contain every point they need
    curveSegments: 1,
  }).translate(0, 0, -innerDepth / 2);
  narrow(geometry, widths);
  if (twist || ends.some((share) => share !== 1)) {
    twistAndTaper(geometry, depth, twist, ends);
  }

  geometry.deleteAttribute('uv');
  const smooth = toCreasedNormals(geometry, CREASE_ANGLE);
  if (smooth !== geometry) {
    geometry.dispose();
  }
  return smooth;
}

/** Around the middle of the outline's own coordinates. */
function twistAndTaper(
  geometry: BufferGeometry,
  depth: number,
  twist: number,
  [back, front]: readonly [number, number],
): void {
  const positions = geometry.getAttribute('position');
  for (let i = 0; i < positions.count; i++) {
    const along = positions.getZ(i) / depth;
    const angle = MathUtils.degToRad(along * twist);
    const share = back + (front - back) * (along + 0.5);
    const [x, y] = [positions.getX(i) * share, positions.getY(i) * share];
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    positions.setXY(i, x * cos - y * sin, x * sin + y * cos);
  }
}

/** Scales the depth along x. Outside the given points the nearest share applies. */
function narrow(geometry: BufferGeometry, widths: readonly Point[]): void {
  if (!widths.length) {
    return;
  }
  const sorted = [...widths].sort((a, b) => a[0] - b[0]);
  const shareAt = (x: number): number => {
    const next = sorted.findIndex(([end]) => x <= end);
    if (next === 0) {
      return sorted[0][1];
    }
    if (next < 0) {
      return sorted[sorted.length - 1][1];
    }
    const [[x0, share0], [x1, share1]] = [sorted[next - 1], sorted[next]];
    return share0 + ((share1 - share0) * (x - x0)) / (x1 - x0);
  };
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    position.setZ(i, position.getZ(i) * shareAt(position.getX(i)));
  }
}

/** Climbs along Y, centred on the origin. */
class Helix extends Curve<Vector3> {
  constructor(
    private readonly radius: number,
    private readonly length: number,
    private readonly turns: number,
  ) {
    super();
  }

  override getPoint(t: number, target = new Vector3()): Vector3 {
    const angle = t * this.turns * 2 * Math.PI;
    return target.set(
      this.radius * Math.cos(angle),
      (t - 0.5) * this.length,
      this.radius * Math.sin(angle),
    );
  }
}
