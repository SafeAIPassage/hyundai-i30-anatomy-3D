import {
  Box3,
  type BufferGeometry,
  Group,
  MathUtils,
  Mesh,
  type MeshStandardMaterial,
  type Object3D,
  Vector3,
} from 'three';

import type { CameraView, MaterialName, Pose, Shape, TeardownLayout } from '../model/teardown';
import {
  createTimeline,
  expandPieces,
  frameAt,
  type SolidPose,
  type TeardownFrame,
} from '../model/timeline';
import { createGeometry } from './geometries';
import { type Adjustable, createMaterial, makeAdjustable } from './materials';
import { mergeShapes } from './merge-shapes';
import { PICK_LAYER, type Quality, type SceneContent, type SceneView } from './scene-types';

/** How far a part out of focus fades into the stage. The brighter it is, the more it has to step back. */
const FADE_WHITE = 0.8;
const FADE_METAL = 0.7;
const FADE_DARK = 0.5;

export interface BuiltPart {
  readonly id: string;
  /** In the order of `expandPieces`. Each holds one drawn mesh per material and its shapes for picking. */
  readonly pieces: readonly Group[];
  /** Used by this part only, so it can fade or light up alone. */
  readonly materials: readonly MeshStandardMaterial[];
}

export interface BuiltTeardown extends SceneContent {
  readonly parts: ReadonlyMap<string, BuiltPart>;
  /** Moves and colours the pieces. True if any of them moved. Drawing and camera are up to the caller. */
  apply(frame: TeardownFrame): boolean;
  /** Gives all pieces of a part an amber edge: 0 is the plain part, 1 fully lit. */
  highlight(id: string, amount: number): void;
  /** Looks at a part where it is now. */
  viewOf(id: string, from: Pick<CameraView, 'azimuth' | 'elevation'>): CameraView | null;
  /** What an object belongs to, such as one from `StudioStage.pick`. `piece` as in `BuiltPart.pieces`. */
  pieceOf(object: Object3D | null): { readonly id: string; readonly piece: number } | null;
}

/** Builds the 3D objects of any teardown, in their assembled position. */
export function buildTeardown(layout: TeardownLayout, quality: Quality): BuiltTeardown {
  const root = new Group();
  const geometries = new Map<string, BufferGeometry>();
  const parts = new Map<string, BuiltPart>();
  // Parts stay opaque while they fade or light up, so nothing sorts wrongly or needs a new shader
  const looks = new Map<string, readonly (Adjustable & { readonly strength: number })[]>();

  /** Same key, same geometry. */
  const shared = (key: unknown, create: () => BufferGeometry): BufferGeometry => {
    const name = JSON.stringify(key);
    let geometry = geometries.get(name);
    if (!geometry) {
      geometry = create();
      geometries.set(name, geometry);
    }
    return geometry;
  };
  const geometryFor = (shape: Shape): BufferGeometry => {
    const { material, only, position, rotation, ...dimensions } = shape;
    return shared(dimensions, () => createGeometry(shape, quality));
  };

  for (const [id, part] of Object.entries(layout.parts)) {
    const materials = new Map<MaterialName, MeshStandardMaterial>();
    const materialFor = (name: MaterialName): MeshStandardMaterial => {
      let material = materials.get(name);
      if (!material) {
        material = createMaterial(name);
        materials.set(name, material);
      }
      return material;
    };

    const pieces = expandPieces(part.pieces).map(({ shapes }) => {
      const piece = new Group();
      const byMaterial = new Map<MaterialName, { shapes: Shape[]; targets: Mesh[] }>();
      for (const shape of shapes.filter(({ only }) => !only || only === quality)) {
        const target = new Mesh(geometryFor(shape), materialFor(shape.material));
        target.layers.set(PICK_LAYER);
        place(target, shape);
        target.updateMatrix();
        target.matrixAutoUpdate = false;
        piece.add(target);

        const same = byMaterial.get(shape.material) ?? { shapes: [], targets: [] };
        same.shapes.push(shape);
        same.targets.push(target);
        byMaterial.set(shape.material, same);
      }
      // Drawing every shape by itself would cost hundreds of calls. Finding one is quicker shape by shape.
      for (const [name, same] of byMaterial) {
        const key = same.shapes.map(({ material, only, ...rest }) => rest);
        const mesh = new Mesh(
          shared(key, () => mergeShapes(same.targets)),
          materialFor(name),
        );
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        piece.add(mesh);
      }
      return piece;
    });

    const group = new Group();
    group.name = id;
    if (pieces.length) {
      group.add(...pieces);
    }
    root.add(group);
    parts.set(id, { id, pieces, materials: [...materials.values()] });
    const size = Math.max(0, ...pieces.map(longestSide));
    looks.set(
      id,
      [...materials].map(([name, material]) => ({
        ...makeAdjustable(material, name, size),
        strength: fadeStrength(name, material),
      })),
    );
  }

  let shown: TeardownFrame | null = null;
  const apply = (frame: TeardownFrame): boolean => {
    let moved = false;
    for (const [id, { poses, focus }] of frame.parts) {
      const before = shown?.parts.get(id);
      parts.get(id)?.pieces.forEach((piece, index) => {
        if (!before || !samePose(before.poses[index], poses[index])) {
          place(piece, poses[index]);
          moved = true;
        }
      });
      if (before?.focus !== focus) {
        for (const { fade, strength } of looks.get(id) ?? []) {
          fade((1 - focus) * strength);
        }
      }
    }
    shown = frame;
    return moved;
  };
  apply(frameAt(createTimeline(layout), 0));

  const highlight = (id: string, amount: number): void => {
    for (const { glow } of looks.get(id) ?? []) {
      glow(amount);
    }
  };

  let disposed = false;
  return {
    root,
    parts,
    apply,
    highlight,
    viewOf(id, { azimuth, elevation }) {
      const pieces = parts.get(id)?.pieces ?? [];
      if (!pieces.length) {
        return null;
      }
      const box = new Box3();
      for (const piece of pieces) {
        piece.updateWorldMatrix(true, true);
        // The box of a single shape fits closer than that of a merged mesh
        piece.children
          .filter(({ layers }) => layers.isEnabled(PICK_LAYER))
          .forEach((target) => box.expandByObject(target));
      }
      const { min, max } = box;
      return { min: min.toArray(), max: max.toArray(), azimuth, elevation };
    },
    pieceOf(object) {
      let current = object;
      while (current?.parent) {
        const part = parts.get(current.parent.name);
        const piece = part?.pieces.findIndex((group) => group === current) ?? -1;
        if (part && piece >= 0) {
          return { id: part.id, piece };
        }
        current = current.parent;
      }
      return null;
    },
    dispose() {
      if (disposed) {
        return;
      }
      disposed = true;
      geometries.forEach((geometry) => geometry.dispose());
      parts.forEach((part) => part.materials.forEach((material) => material.dispose()));
    },
  };
}

export function toSceneView({ min, max, azimuth, elevation }: CameraView): SceneView {
  return { box: new Box3(new Vector3(...min), new Vector3(...max)), azimuth, elevation };
}

function longestSide(object: Object3D): number {
  const { x, y, z } = new Box3().setFromObject(object).getSize(new Vector3());
  return Math.max(x, y, z);
}

function fadeStrength(name: MaterialName, material: MeshStandardMaterial): number {
  // Lamps are as eye-catching as the paint around them
  if (name === 'car-white' || name === 'tail-lamp' || name === 'lamp') {
    return FADE_WHITE;
  }
  return material.metalness > 0.5 ? FADE_METAL : FADE_DARK;
}

function samePose(a: SolidPose, b: SolidPose): boolean {
  return [0, 1, 2].every((i) => a.position[i] === b.position[i] && a.rotation[i] === b.rotation[i]);
}

/** The only place where the degrees of the data become radians. */
function place(object: Object3D, { position, rotation }: Partial<Pose>): void {
  const [x, y, z] = rotation ?? [0, 0, 0];
  object.position.set(...(position ?? [0, 0, 0]));
  object.rotation.set(MathUtils.degToRad(x), MathUtils.degToRad(y), MathUtils.degToRad(z), 'XYZ');
}
