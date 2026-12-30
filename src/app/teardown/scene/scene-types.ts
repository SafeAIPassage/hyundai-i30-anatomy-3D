import type { Box3, Object3D } from 'three';

export type Quality = 'high' | 'low';
export type SceneState = 'loading' | 'ready' | 'unsupported' | 'failed';

/** Meshes on this layer are never drawn. They only tell what is at a point of the picture. */
export const PICK_LAYER = 1;

/** Units are metres, Y is up, the floor is y = 0, the car's front points to +X. */
export interface SceneContent {
  readonly root: Object3D;
  /** Frees the geometries, materials and textures it created. */
  dispose(): void;
}

/** Must return fresh content each time: it runs again after a lost WebGL context. */
export type ContentLoader = (quality: Quality) => Promise<SceneContent>;

export interface SceneView {
  /** What must stay in view. */
  readonly box: Box3;
  /** Degrees: 0 looks from +Z, 90 from +X. */
  readonly azimuth: number;
  /** Degrees above the floor. */
  readonly elevation: number;
}

/** CSS pixels. `safe` is the part of the canvas that text and dock leave free. */
export interface Viewport {
  readonly width: number;
  readonly height: number;
  readonly pixelRatio: number;
  readonly safe: {
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
  };
}
