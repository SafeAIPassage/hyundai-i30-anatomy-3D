import {
  Box2,
  Box3,
  Color,
  Mesh,
  NeutralToneMapping,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';

import { frameBox } from './framing';
import {
  PICK_LAYER,
  type Quality,
  type SceneContent,
  type SceneView,
  type Viewport,
} from './scene-types';
import { createStudioLighting, STAGE_COLOR } from './studio-lighting';

const FIELD_OF_VIEW = 28;
const DEFAULT_AZIMUTH = 35;
const DEFAULT_ELEVATION = 12;
const LIMITS: Record<Quality, { readonly pixelRatio: number; readonly pixels: number }> = {
  high: { pixelRatio: 2, pixels: 5_000_000 },
  low: { pixelRatio: 1.5, pixels: 2_000_000 },
};

export interface ScreenBox {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/**
 * The dark studio: renderer, camera, light and floor around one piece of content.
 * It draws only when asked and has no clock. Movement belongs to the caller.
 */
export class StudioStage {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 100);
  private readonly raycaster = new Raycaster();
  private readonly lighting: { dispose(): void };

  private content: SceneContent | null = null;
  private view: SceneView | null = null;
  /** False until the shaders are compiled, so that no draw has to wait for them. */
  private drawable = false;
  private dirty = false;
  private frame = 0;
  private disposed = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly quality: Quality,
    private viewport: Viewport,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true });
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    // Backgrounds are not tone mapped: this matches the page exactly
    this.scene.background = new Color(STAGE_COLOR);
    this.lighting = createStudioLighting(this.renderer, this.scene, quality);
    this.raycaster.layers.set(PICK_LAYER);
    this.applySize();
    document.addEventListener('visibilitychange', this.requestFrame);
  }

  /** Takes ownership of the content and prepares it. Nothing is drawn before `show`. */
  async setContent(content: SceneContent): Promise<void> {
    if (this.disposed) {
      content.dispose();
      return;
    }
    this.releaseContent();
    this.content = content;
    this.drawable = false;
    this.scene.add(content.root);
    this.view ??= {
      box: new Box3().setFromObject(content.root),
      azimuth: DEFAULT_AZIMUTH,
      elevation: DEFAULT_ELEVATION,
    };
    this.applyView();

    await this.renderer.compileAsync(this.scene, this.camera);
  }

  /** Draws for the first time. Call it after `setContent`, once pose and view are right. */
  show(): void {
    if (this.disposed || !this.content) {
      return;
    }
    this.drawable = true;
    this.renderer.shadowMap.needsUpdate = true;
    this.draw();
  }

  resize(viewport: Viewport): void {
    if (this.disposed) {
      return;
    }
    this.viewport = viewport;
    this.applySize();
    this.applyView();
    // Resizing clears the canvas, so waiting for the next frame would flicker
    this.draw();
  }

  setView(view: SceneView): void {
    if (this.disposed) {
      return;
    }
    this.view = view;
    this.applyView();
    this.invalidate('view');
  }

  /** `content` means that parts moved, which also refreshes the shadows. */
  invalidate(what: 'view' | 'content'): void {
    if (this.disposed) {
      return;
    }
    if (what === 'content') {
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.dirty = true;
    this.requestFrame();
  }

  /** The nearest object of the content at this point of the window. Never the floor. */
  pick(clientX: number, clientY: number): Object3D | null {
    if (this.disposed || !this.content) {
      return null;
    }
    const bounds = this.canvas.getBoundingClientRect();
    const point = new Vector2(
      ((clientX - bounds.left) / bounds.width) * 2 - 1,
      1 - ((clientY - bounds.top) / bounds.height) * 2,
    );
    // Parts or camera may have moved since the last draw
    this.camera.updateMatrixWorld();
    this.content.root.updateMatrixWorld();
    this.raycaster.setFromCamera(point, this.camera);
    // Raycaster also reports what is switched off
    const hits = this.raycaster.intersectObject(this.content.root);
    return hits.find(({ object }) => isShown(object))?.object ?? null;
  }

  /** Where an object is seen, in pixels of the window. Null if it is outside the canvas. */
  screenBox(object: Object3D): ScreenBox | null {
    if (this.disposed) {
      return null;
    }
    this.camera.updateMatrixWorld();
    object.updateWorldMatrix(true, true);
    const seen = new Box2();
    const corner = new Vector3();
    object.traverse((child) => {
      if (!(child instanceof Mesh) || !child.layers.isEnabled(PICK_LAYER)) {
        return;
      }
      if (!child.geometry.boundingBox) {
        child.geometry.computeBoundingBox();
      }
      const { min, max } = child.geometry.boundingBox;
      for (const x of [min.x, max.x]) {
        for (const y of [min.y, max.y]) {
          for (const z of [min.z, max.z]) {
            corner.set(x, y, z).applyMatrix4(child.matrixWorld).project(this.camera);
            seen.expandByPoint(new Vector2(corner.x, corner.y));
          }
        }
      }
    });
    seen.intersect(new Box2(new Vector2(-1, -1), new Vector2(1, 1)));
    if (seen.isEmpty()) {
      return null;
    }
    const bounds = this.canvas.getBoundingClientRect();
    const toX = (x: number): number => bounds.left + ((x + 1) / 2) * bounds.width;
    const toY = (y: number): number => bounds.top + ((1 - y) / 2) * bounds.height;
    return {
      left: toX(seen.min.x),
      top: toY(seen.max.y),
      right: toX(seen.max.x),
      bottom: toY(seen.min.y),
    };
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    document.removeEventListener('visibilitychange', this.requestFrame);
    this.releaseContent();
    this.lighting.dispose();
    this.scene.clear();
    this.renderer.dispose();
  }

  private readonly requestFrame = (): void => {
    if (!this.dirty || this.frame || document.hidden) {
      return;
    }
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      // A resize may have drawn it already
      if (this.dirty) {
        this.draw();
      }
    });
  };

  private draw(): void {
    if (!this.drawable) {
      return;
    }
    this.dirty = false;
    this.renderer.render(this.scene, this.camera);
  }

  private applySize(): void {
    const { width, height, pixelRatio } = this.viewport;
    const limit = LIMITS[this.quality];
    this.renderer.setPixelRatio(
      Math.min(pixelRatio, limit.pixelRatio, Math.sqrt(limit.pixels / (width * height))),
    );
    this.renderer.setSize(width, height, false);
  }

  private applyView(): void {
    if (!this.view) {
      return;
    }
    const { width, height } = this.viewport;
    const { position, target, offset } = frameBox(this.view, FIELD_OF_VIEW, this.viewport);
    this.camera.position.copy(position);
    this.camera.lookAt(target);
    this.camera.setViewOffset(width, height, offset.x, offset.y, width, height);
  }

  private releaseContent(): void {
    if (this.content) {
      this.scene.remove(this.content.root);
      this.content.dispose();
      this.content = null;
    }
  }
}

function isShown(object: Object3D): boolean {
  for (let current: Object3D | null = object; current; current = current.parent) {
    if (!current.visible) {
      return false;
    }
  }
  return true;
}
