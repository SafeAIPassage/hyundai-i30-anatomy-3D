import { BufferAttribute, BufferGeometry, Matrix3, type Matrix4 } from 'three';

export interface PlacedShape {
  readonly geometry: BufferGeometry;
  readonly matrix: Matrix4;
}

/**
 * Joins shapes of one material into a single geometry, so that they cost one draw call instead of many.
 * Always a new geometry. The caller frees it.
 */
export function mergeShapes(shapes: readonly PlacedShape[]): BufferGeometry {
  const total = (count: (geometry: BufferGeometry) => number): number =>
    shapes.reduce((sum, { geometry }) => sum + count(geometry), 0);
  const positions = new Float32Array(3 * total(vertexCount));
  const normals = new Float32Array(positions.length);
  const indices = new Uint32Array(total(indexCount));

  let vertex = 0;
  let next = 0;
  for (const { geometry, matrix } of shapes) {
    const from = 3 * vertex;
    const to = from + 3 * vertexCount(geometry);
    positions.set(geometry.getAttribute('position').array, from);
    normals.set(geometry.getAttribute('normal').array, from);
    // Both work on the big arrays themselves
    new BufferAttribute(positions.subarray(from, to), 3).applyMatrix4(matrix);
    new BufferAttribute(normals.subarray(from, to), 3).applyNormalMatrix(
      new Matrix3().getNormalMatrix(matrix),
    );

    const { index } = geometry;
    const count = indexCount(geometry);
    for (let i = 0; i < count; i++) {
      indices[next++] = vertex + (index ? index.getX(i) : i);
    }
    vertex += vertexCount(geometry);
  }

  return new BufferGeometry()
    .setAttribute('position', new BufferAttribute(positions, 3))
    .setAttribute('normal', new BufferAttribute(normals, 3))
    .setIndex(new BufferAttribute(indices, 1));
}

function vertexCount(geometry: BufferGeometry): number {
  return geometry.getAttribute('position').count;
}

function indexCount(geometry: BufferGeometry): number {
  return geometry.index?.count ?? vertexCount(geometry);
}
