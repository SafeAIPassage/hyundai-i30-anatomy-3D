import {
  Color,
  DataTexture,
  DirectionalLight,
  DoubleSide,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShadowMaterial,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from 'three';

import type { Quality } from './scene-types';

/** Same as --color-stage, so the canvas and the page are one surface. */
export const STAGE_COLOR = 0x0b0b0d;
/** Same as --color-accent. Lights up the part a visitor points at. */
export const ACCENT_COLOR = 0xef9f27;

interface Panel {
  readonly size: readonly [number, number];
  readonly position: readonly [number, number, number];
  readonly intensity: number;
}

/** What shiny surfaces reflect. The dim walls and floor keep dark metal readable. */
const PANELS: readonly Panel[] = [
  { size: [8, 2], position: [0, 5, 0.5], intensity: 2.1 }, // large softbox above
  { size: [12, 5], position: [0, -0.6, 6], intensity: 0.95 }, // front wall
  { size: [7, 1], position: [-1, 2.6, 5.8], intensity: 2.2 }, // front strip
  { size: [5, 5], position: [7, -0.4, 0], intensity: 0.55 }, // right wall
  { size: [1.2, 3], position: [6.8, 2, 1.5], intensity: 2 }, // right strip
  { size: [5, 5], position: [-7, -0.4, 0], intensity: 0.4 }, // left wall
  { size: [1.2, 3], position: [-6.8, 2, 1.5], intensity: 1.4 }, // left strip
  { size: [12, 5], position: [0, -0.4, -6.2], intensity: 0.3 }, // back wall
  { size: [9, 1], position: [0, 2.6, -6], intensity: 3 }, // back strip
  { size: [12, 10], position: [0, -4, 0], intensity: 0.16 }, // floor glow
];

const POOL_TEXTURE_SIZE = 256;

/** Adds environment, lights and floor to the scene. */
export function createStudioLighting(
  renderer: WebGLRenderer,
  scene: Scene,
  quality: Quality,
): { dispose(): void } {
  const environment = createEnvironment(renderer);
  scene.environment = environment.texture;

  const lights = [
    createKeyLight(quality),
    createEdgeLight(2.2, [-5, 3, -5]),
    createEdgeLight(1.4, [5, 2.5, -5]),
  ];
  const floor = createFloor();
  scene.add(...lights, ...floor.meshes);

  return {
    dispose() {
      scene.environment = null;
      scene.remove(...lights, ...floor.meshes);
      environment.dispose();
      lights.forEach((light) => light.dispose());
      floor.dispose();
    },
  };
}

function createEnvironment(renderer: WebGLRenderer): WebGLRenderTarget {
  const room = new Scene();
  room.background = new Color(0.1, 0.1, 0.105);
  const panels = PANELS.map(({ size, position, intensity }) => {
    const material = new MeshBasicMaterial({ side: DoubleSide });
    material.color.setRGB(intensity, intensity, intensity);
    const panel = new Mesh(new PlaneGeometry(...size), material);
    panel.position.set(...position);
    panel.lookAt(0, 0, 0);
    return panel;
  });
  room.add(...panels);

  const generator = new PMREMGenerator(renderer);
  const target = generator.fromScene(room, 0.03, 0.1, 30);
  generator.dispose();
  for (const panel of panels) {
    panel.geometry.dispose();
    panel.material.dispose();
  }
  return target;
}

/** The only light that casts shadows. */
function createKeyLight(quality: Quality): DirectionalLight {
  const light = new DirectionalLight(0xffffff, 1.4);
  light.position.set(3, 7, 4);
  light.castShadow = true;

  const { shadow } = light;
  const reach = 5;
  shadow.camera.left = -reach;
  shadow.camera.right = reach;
  shadow.camera.top = reach;
  shadow.camera.bottom = -reach;
  shadow.camera.near = 1;
  shadow.camera.far = 18;
  shadow.bias = -0.0005;
  shadow.normalBias = 0.03;
  shadow.mapSize.setScalar(quality === 'high' ? 2048 : 1024);
  shadow.radius = quality === 'high' ? 12 : 5;
  return light;
}

/** Comes from behind and draws a bright outline against the dark stage. */
function createEdgeLight(
  intensity: number,
  position: readonly [number, number, number],
): DirectionalLight {
  const light = new DirectionalLight(0xf2f5ff, intensity);
  light.position.set(...position);
  return light;
}

/** A soft pool of light and the shadow on it. The floor itself has no visible edge. */
function createFloor(): { readonly meshes: readonly Mesh[]; dispose(): void } {
  const geometry = new PlaneGeometry(13, 9).rotateX(-Math.PI / 2);
  const alphaMap = createPoolTexture();
  const poolMaterial = new MeshBasicMaterial({
    color: 0x2c2c31,
    alphaMap,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    dithering: true,
  });
  // In stage colour, so a shadow is never darker than the background
  const shadowMaterial = new ShadowMaterial({
    color: STAGE_COLOR,
    opacity: 0.9,
    depthWrite: false,
    toneMapped: false,
  });

  const pool = new Mesh(geometry, poolMaterial);
  pool.renderOrder = -2;
  const shadow = new Mesh(geometry, shadowMaterial);
  shadow.position.y = 0.002;
  shadow.renderOrder = -1;
  shadow.receiveShadow = true;

  return {
    meshes: [pool, shadow],
    dispose() {
      geometry.dispose();
      alphaMap.dispose();
      poolMaterial.dispose();
      shadowMaterial.dispose();
    },
  };
}

function createPoolTexture(): DataTexture {
  const size = POOL_TEXTURE_SIZE;
  const data = new Uint8Array(size * size * 4);
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const x = ((column + 0.5) / size) * 2 - 1;
      const y = ((row + 0.5) / size) * 2 - 1;
      const strength = Math.max(0, 1 - (x * x + y * y)) ** 2;
      const index = (row * size + column) * 4;
      data.fill(Math.round(strength * 255), index, index + 3);
      data[index + 3] = 255;
    }
  }
  const texture = new DataTexture(data, size, size);
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
