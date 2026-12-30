import { MathUtils, Vector3 } from 'three';

import type { SceneView, Viewport } from './scene-types';

/** Below this the safe area is unusable, and the distance would grow without limit. */
const MIN_SAFE_SIZE = 40;

export interface Framing {
  readonly position: Vector3;
  readonly target: Vector3;
  /** Moves the picture into the safe area without distorting it, in CSS pixels. */
  readonly offset: { readonly x: number; readonly y: number };
}

/** Places the camera as close as possible while the whole box stays in the safe area. */
export function frameBox(view: SceneView, fov: number, viewport: Viewport): Framing {
  const { box } = view;
  const { width, height, safe } = viewport;
  const azimuth = MathUtils.degToRad(view.azimuth);
  const elevation = MathUtils.degToRad(view.elevation);

  // Camera axes: right, up, and backwards from the target to the camera
  const back = new Vector3(
    Math.sin(azimuth) * Math.cos(elevation),
    Math.sin(elevation),
    Math.cos(azimuth) * Math.cos(elevation),
  );
  const right = new Vector3(Math.cos(azimuth), 0, -Math.sin(azimuth));
  const up = new Vector3().crossVectors(back, right);

  const halfHeight = Math.tan(MathUtils.degToRad(fov) / 2);
  const tanY = (halfHeight * Math.max(safe.height, MIN_SAFE_SIZE)) / height;
  const tanX = (halfHeight * Math.max(safe.width, MIN_SAFE_SIZE)) / height;

  const target = box.getCenter(new Vector3());
  const corner = new Vector3();
  let distance = 0;
  for (const x of [box.min.x, box.max.x]) {
    for (const y of [box.min.y, box.max.y]) {
      for (const z of [box.min.z, box.max.z]) {
        corner.set(x, y, z).sub(target);
        const depth = corner.dot(back);
        distance = Math.max(
          distance,
          Math.abs(corner.dot(right)) / tanX + depth,
          Math.abs(corner.dot(up)) / tanY + depth,
        );
      }
    }
  }

  return {
    position: back.multiplyScalar(distance).add(target),
    target,
    offset: {
      x: width / 2 - (safe.left + safe.width / 2),
      y: height / 2 - (safe.top + safe.height / 2),
    },
  };
}
