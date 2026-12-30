import {
  Color,
  type IUniform,
  LinearSRGBColorSpace,
  MeshPhysicalMaterial,
  type MeshPhysicalMaterialParameters,
  MeshStandardMaterial,
  type MeshStandardMaterialParameters,
  Vector4,
} from 'three';

import type { MaterialName } from '../model/teardown';
import { ACCENT_COLOR, STAGE_COLOR } from './studio-lighting';

const CAR_WHITE: MeshPhysicalMaterialParameters = {
  color: 0xe3e5e8,
  roughness: 0.45,
  metalness: 0,
  clearcoat: 0.6,
  clearcoatRoughness: 0.15,
};

const STANDARD: Record<Exclude<MaterialName, 'car-white'>, MeshStandardMaterialParameters> = {
  // Opaque: it hides what is behind it and never sorts wrongly
  glass: { color: 0x24272c, roughness: 0.08, metalness: 0 },
  black: { color: 0x0c0c0e, roughness: 0.6, metalness: 0 },
  rubber: { color: 0x3a3a3e, roughness: 0.85, metalness: 0 },
  'light-metal': { color: 0xc4c7cc, roughness: 0.35, metalness: 0.9 },
  'dark-metal': { color: 0x85888f, roughness: 0.42, metalness: 0.9 },
  'bearing-metal': { color: 0x9c9284, roughness: 0.4, metalness: 0.85 },
  ceramic: { color: 0xdedcd4, roughness: 0.4, metalness: 0 },
  trim: { color: 0x606068, roughness: 0.7, metalness: 0 },
  lamp: { color: 0xa9b7c6, roughness: 0.12, metalness: 0.35 },
  'tail-lamp': { color: 0x8a1f22, roughness: 0.2, metalness: 0 },
};

/**
 * How a lit material turns amber: evenly, where it turns away from the viewer, and at its creases.
 * A higher `power` makes the edge narrower.
 */
interface Glow {
  readonly base: number;
  readonly rim: number;
  readonly crease: number;
  readonly power: number;
}

/**
 * White and glass stay themselves with an amber edge. Metal and dark parts need more to be noticed.
 * Springs and valve stems are one single crease, so metal gets less there and keeps some of its colour.
 */
const GLOW: Record<MaterialName, Glow> = {
  'car-white': { base: 0.07, rim: 0.85, crease: 0.85, power: 8 },
  glass: { base: 0.13, rim: 0.9, crease: 0.9, power: 4 },
  black: { base: 0.12, rim: 0.9, crease: 0.9, power: 4 },
  lamp: { base: 0.14, rim: 0.9, crease: 0.9, power: 4 },
  'tail-lamp': { base: 0.1, rim: 0.9, crease: 0.9, power: 5 },
  'light-metal': { base: 0.14, rim: 0.9, crease: 0.6, power: 3 },
  'dark-metal': { base: 0.16, rim: 0.9, crease: 0.5, power: 3 },
  'bearing-metal': { base: 0.22, rim: 0.9, crease: 0.5, power: 3 },
  ceramic: { base: 0.1, rim: 0.85, crease: 0.85, power: 5 },
  rubber: { base: 0.15, rim: 0.9, crease: 0.9, power: 2.5 },
  trim: { base: 0.11, rim: 0.9, crease: 0.9, power: 2.5 },
};

/** Always a new material. The caller frees it. */
export function createMaterial(name: MaterialName): MeshStandardMaterial {
  return name === 'car-white'
    ? new MeshPhysicalMaterial(CAR_WHITE)
    : new MeshStandardMaterial(STANDARD[name]);
}

/** As they are on screen, not converted for lighting. */
const stageColor = screenColor(STAGE_COLOR);
const accentColor = screenColor(ACCENT_COLOR);

const SHADER_INPUTS = `
uniform float fade;
uniform vec3 stageColor;
uniform vec4 glow; // shares: even, turned away, crease; then how narrow the edge is
uniform float partSize;
uniform vec3 accentColor;
`;

/**
 * Works on the finished screen colour, so equal steps look equal. The glow comes first, so a lit
 * part still steps back. While fading, bright areas give way first.
 */
const SHADER_ADJUSTMENTS = `
// Size of a part divided by its distance. The picture is about 0.5 high in this measure.
#define TINY 0.016
#define EASY_TO_SEE 0.045
// Distance divided by the radius of a bend: from slightly rounded to a sharp edge.
#define SOFT_BEND 130.0
#define SHARP_BEND 790.0

#include <colorspace_fragment>
{
  float away = 1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0);
  // Flat panels hardly turn away, so their bevels count as an edge as well.
  // Measured against the line of sight, not in pixels, so sharp screens show the same edge.
  float bend = length(fwidth(normal)) / length(fwidth(geometryViewDir));
  float edge = max(glow.y * pow(away, glow.w), glow.z * smoothstep(SOFT_BEND, SHARP_BEND, bend));
  // A tiny part has hardly any edge to show, so it is tinted more
  float tiny = 1.0 - smoothstep(TINY, EASY_TO_SEE, partSize / length(vViewPosition));
  float even = glow.x * (1.0 + 3.0 * tiny);
  float lit = even + (1.0 - even) * edge;
  gl_FragColor.rgb = mix(gl_FragColor.rgb, accentColor, lit);
}
gl_FragColor.rgb = mix(gl_FragColor.rgb / (1.0 + 0.6 * fade * gl_FragColor.rgb), stageColor, fade);
`;

export interface Adjustable {
  /**
   * Steps back into the dark, light and reflections included: fading only the colour would leave
   * the highlights at full strength. 0 is the untouched material, 1 the plain stage colour.
   */
  fade(amount: number): void;
  /** Gains an amber edge and keeps its own colour. 0 is the untouched material, 1 fully lit. */
  glow(amount: number): void;
}

/**
 * Lets a material fade and light up by itself. All materials share the same shader text.
 * `size` is that of the part it belongs to.
 */
export function makeAdjustable(
  material: MeshStandardMaterial,
  name: MaterialName,
  size: number,
): Adjustable {
  const { base, rim, crease, power } = GLOW[name];
  const fade: IUniform<number> = { value: 0 };
  const glow: IUniform<Vector4> = { value: new Vector4(0, 0, 0, power) };
  const partSize: IUniform<number> = { value: size };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { fade, stageColor, glow, partSize, accentColor });
    shader.fragmentShader =
      SHADER_INPUTS +
      shader.fragmentShader.replace('#include <colorspace_fragment>', SHADER_ADJUSTMENTS);
  };
  return {
    fade: (amount) => {
      fade.value = amount;
    },
    glow: (amount) => {
      glow.value.set(base * amount, rim * amount, crease * amount, power);
    },
  };
}

function screenColor(hex: number): IUniform<Color> {
  return { value: new Color().setHex(hex, LinearSRGBColorSpace) };
}
