import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ScenarioTheme } from './types';

export function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class SceneManager {
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly isSoftwareGl: boolean;

  private envTarget: THREE.WebGLRenderTarget | null = null;
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private container: HTMLElement | null = null;
  private width = 1280;
  private height = 720;
  private contextLost = false;
  private onContextLostCallback?: () => void;
  private onContextRestoredCallback?: () => void;

  constructor(container: HTMLElement, preserveDrawingBuffer = false) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.width = Math.max(container.clientWidth || window.innerWidth, 320);
    this.height = Math.max(container.clientHeight || window.innerHeight, 240);

    this.scene = new THREE.Scene();
    const horizonColor = new THREE.Color(0x070d1a);
    this.scene.background = horizonColor;
    this.scene.fog = new THREE.FogExp2(0x070d1a, 0.0062);

    this.camera = new THREE.PerspectiveCamera(48, this.width / this.height, 0.2, 650);
    this.camera.position.set(16, 12, 16);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);

    // Procedural Studio Environment Reflection (calibrated so glass doesn't blow out)
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envTarget.texture;
    this.scene.environmentIntensity = 0.42;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 3-Point Warm/Cool Cinematic Lighting Rig (balanced to avoid glare)
    this.hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x0f172a, 0.62);
    this.hemiLight.position.set(0, 60, 0);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1db, 1.35);
    this.keyLight.position.set(28, 46, 22);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 180;
    const d = 42;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 0.72);
    this.rimLight.position.set(-28, 22, -45);
    this.scene.add(this.rimLight);
  }

  public applyScenarioTheme(theme: ScenarioTheme): void {
    switch (theme) {
      case 'candy_sky': {
        this.scene.background = new THREE.Color(0x7dd3fc);
        this.scene.fog = new THREE.FogExp2(0xbae6fd, 0.0046);
        this.hemiLight.color.setHex(0xffffff);
        this.hemiLight.groundColor.setHex(0xf9a8d4);
        this.hemiLight.intensity = 0.82;
        this.keyLight.color.setHex(0xfffbeb);
        this.keyLight.intensity = 1.18;
        this.rimLight.color.setHex(0xf472b6);
        this.rimLight.intensity = 0.65;
        this.scene.environmentIntensity = 0.34;
        this.renderer.toneMappingExposure = 0.88;
        break;
      }
      case 'lava_volcano': {
        this.scene.background = new THREE.Color(0x1a0805);
        this.scene.fog = new THREE.FogExp2(0x280c06, 0.0068);
        this.hemiLight.color.setHex(0xfdba74);
        this.hemiLight.groundColor.setHex(0x991b1b);
        this.hemiLight.intensity = 0.68;
        this.keyLight.color.setHex(0xffedd5);
        this.keyLight.intensity = 1.28;
        this.rimLight.color.setHex(0xf97316);
        this.rimLight.intensity = 0.85;
        this.scene.environmentIntensity = 0.36;
        this.renderer.toneMappingExposure = 0.92;
        break;
      }
      case 'neon_arcade': {
        this.scene.background = new THREE.Color(0x0c061d);
        this.scene.fog = new THREE.FogExp2(0x13092b, 0.0062);
        this.hemiLight.color.setHex(0xe879f9);
        this.hemiLight.groundColor.setHex(0x1e1b4b);
        this.hemiLight.intensity = 0.66;
        this.keyLight.color.setHex(0xf5f3ff);
        this.keyLight.intensity = 1.25;
        this.rimLight.color.setHex(0x22d3ee);
        this.rimLight.intensity = 0.85;
        this.scene.environmentIntensity = 0.38;
        this.renderer.toneMappingExposure = 0.92;
        break;
      }
      case 'space_galaxy': {
        this.scene.background = new THREE.Color(0x030712);
        this.scene.fog = new THREE.FogExp2(0x050a18, 0.0042);
        this.hemiLight.color.setHex(0xa5b4fc);
        this.hemiLight.groundColor.setHex(0x0f172a);
        this.hemiLight.intensity = 0.62;
        this.keyLight.color.setHex(0xf8fafc);
        this.keyLight.intensity = 1.32;
        this.rimLight.color.setHex(0x818cf8);
        this.rimLight.intensity = 0.78;
        this.scene.environmentIntensity = 0.4;
        this.renderer.toneMappingExposure = 0.92;
        break;
      }
      case 'cyber_abyss':
      default: {
        this.scene.background = new THREE.Color(0x070d1a);
        this.scene.fog = new THREE.FogExp2(0x070d1a, 0.0062);
        this.hemiLight.color.setHex(0x7dd3fc);
        this.hemiLight.groundColor.setHex(0x0f172a);
        this.hemiLight.intensity = 0.62;
        this.keyLight.color.setHex(0xfff1db);
        this.keyLight.intensity = 1.35;
        this.rimLight.color.setHex(0x38bdf8);
        this.rimLight.intensity = 0.72;
        this.scene.environmentIntensity = 0.42;
        this.renderer.toneMappingExposure = 0.92;
        break;
      }
    }
  }

  public setContextCallbacks(onLost?: () => void, onRestored?: () => void): void {
    this.onContextLostCallback = onLost;
    this.onContextRestoredCallback = onRestored;
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    this.onContextLostCallback?.();
  };

  private handleContextRestored = (): void => {
    this.contextLost = false;
    this.onContextRestoredCallback?.();
  };

  public updateKeyLightTarget(zPos: number): void {
    this.keyLight.position.set(28, 46, zPos + 24);
    this.keyLight.target.position.set(0, 0, zPos - 8);
    this.keyLight.target.updateMatrixWorld();
  }

  public prewarmShaders(): void {
    if (!this.isSoftwareGl && !this.contextLost) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  public resize(width: number, height: number, overridePixelRatio?: number): void {
    this.width = Math.max(width, 1);
    this.height = Math.max(height, 1);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();

    if (overridePixelRatio !== undefined) {
      this.renderer.setPixelRatio(overridePixelRatio);
    } else {
      this.renderer.setPixelRatio(
        this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
      );
    }

    this.renderer.setSize(this.width, this.height, false);
  }

  public render(): void {
    if (this.contextLost) return;
    this.renderer.render(this.scene, this.camera);
  }

  /**
   * Software-WebGL friendly frame pacer using GPU fence sync (SKILL.md §2.3).
   */
  public afterDraw(cb: () => void): number {
    try {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        return window.setTimeout(cb, 80);
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (!sync) {
          cb();
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          window.setTimeout(cb, 80);
        }
      };
      return window.setTimeout(poll, 5);
    } catch {
      return window.setTimeout(cb, 80);
    }
  }

  public dispose(): void {
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });

    this.envTarget?.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container?.removeChild(canvas);
    }
  }
}
