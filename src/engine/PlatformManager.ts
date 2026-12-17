import * as THREE from 'three';
import { ScenarioTheme, SeededRNG, SimulationConfig, TileSide } from './types';

export type TileVisualState = 'intact' | 'cracking' | 'shattered';

export interface PlatformTile {
  stepIndex: number;
  side: TileSide;
  isSafe: boolean;
  state: TileVisualState;
  crackStage: number; // 0..3
  group: THREE.Group;
  glassMesh: THREE.Mesh;
  frameMesh: THREE.Mesh;
  imageMesh: THREE.Mesh;
  cueMesh: THREE.Mesh;
  crackOverlay: THREE.Mesh;
  basePos: THREE.Vector3;
  bounceY: number;
  bounceVel: number;
  width: number;
  depth: number;
}

interface ScenarioGlassTheme {
  glassColor: number;
  attenuationColor: number;
  left: number;
  right: number;
  leftEmissive: number;
  rightEmissive: number;
}

const SCENARIO_CRYSTAL_THEMES: Record<ScenarioTheme, ScenarioGlassTheme> = {
  kpop: {
    glassColor: 0xfbcfe8,
    attenuationColor: 0xf472b6,
    left: 0xf472b6,
    right: 0xc084fc,
    leftEmissive: 0xdb2777,
    rightEmissive: 0x9333ea,
  },
  natal: {
    glassColor: 0xe0f2fe,
    attenuationColor: 0x38bdf8,
    left: 0x7dd3fc,
    right: 0xef4444,
    leftEmissive: 0x0284c7,
    rightEmissive: 0xb91c1c,
  },
  papel: {
    glassColor: 0xd1fae5,
    attenuationColor: 0x34d399,
    left: 0x34d399,
    right: 0xfbbf24,
    leftEmissive: 0x059669,
    rightEmissive: 0xd97706,
  },
  fundo_mar: {
    glassColor: 0xa5f3fc,
    attenuationColor: 0x06b6d4,
    left: 0x22d3ee,
    right: 0x38bdf8,
    leftEmissive: 0x0891b2,
    rightEmissive: 0x0284c7,
  },
  doces: {
    glassColor: 0xfce7f3,
    attenuationColor: 0xf472b6,
    left: 0xf472b6,
    right: 0x34d399,
    leftEmissive: 0xdb2777,
    rightEmissive: 0x059669,
  },
  espaco: {
    glassColor: 0xc7d2fe,
    attenuationColor: 0x6366f1,
    left: 0x818cf8,
    right: 0x38bdf8,
    leftEmissive: 0x4f46e5,
    rightEmissive: 0x0284c7,
  },
  princesas: {
    glassColor: 0xf5d0fe,
    attenuationColor: 0xe879f9,
    left: 0xe879f9,
    right: 0xfbbf24,
    leftEmissive: 0xc026d3,
    rightEmissive: 0xd97706,
  },
  dinossauros: {
    glassColor: 0xdcfce7,
    attenuationColor: 0x22c55e,
    left: 0x4ade80,
    right: 0xf59e0b,
    leftEmissive: 0x16a34a,
    rightEmissive: 0xd97706,
  },
  cyber_abyss: {
    glassColor: 0xcfe8ff,
    attenuationColor: 0x38bdf8,
    left: 0x22d3ee,
    right: 0x38bdf8,
    leftEmissive: 0x06b6d4,
    rightEmissive: 0x0284c7,
  },
};

export class PlatformManager {
  private scene: THREE.Scene;
  private isSoftwareGl: boolean;
  private maxAnisotropy: number;
  private rootGroup: THREE.Group;
  private tiles: { left: PlatformTile; right: PlatformTile }[] = [];
  private safeSides: TileSide[] = [];
  private crackTextures: THREE.CanvasTexture[] = [];
  private labelTextures: { left?: THREE.CanvasTexture; right?: THREE.CanvasTexture } = {};
  private sharedBracketGeo: THREE.BufferGeometry | null = null;
  private sharedBracketMat: THREE.MeshStandardMaterial | null = null;
  private customImageCache = new Map<
    string,
    { texture: THREE.Texture; ready: Promise<void> }
  >();

  constructor(scene: THREE.Scene, isSoftwareGl: boolean, maxAnisotropy = 4) {
    this.scene = scene;
    this.isSoftwareGl = isSoftwareGl;
    this.maxAnisotropy = maxAnisotropy;
    this.rootGroup = new THREE.Group();
    this.rootGroup.name = 'CrystalPlatforms';
    this.scene.add(this.rootGroup);
    this.createSharedAssets();
  }

  private createSharedAssets(): void {
    this.crackTextures = [1, 2, 3].map((stage) => this.buildCrackTexture(stage));
    this.labelTextures.left = this.buildSideCueTexture('E', '#38bdf8');
    this.labelTextures.right = this.buildSideCueTexture('D', '#818cf8');
    this.sharedBracketGeo = new THREE.BoxGeometry(0.28, 0.16, 0.34);
    this.sharedBracketMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.9,
      roughness: 0.24,
    });
  }

  private syncCustomTextures(urls: string[]): THREE.Texture[] {
    const activeSet = new Set(urls);
    for (const [key, entry] of this.customImageCache.entries()) {
      if (!activeSet.has(key)) {
        entry.texture.dispose();
        this.customImageCache.delete(key);
      }
    }

    return urls.map((url) => {
      const cached = this.customImageCache.get(url);
      if (cached) return cached.texture;

      const img = new Image();
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = this.maxAnisotropy;

      const ready = new Promise<void>((resolve) => {
        img.onload = () => {
          tex.needsUpdate = true;
          resolve();
        };
        img.onerror = () => resolve();
      });
      img.src = url;
      if (img.complete && img.naturalWidth > 0) {
        tex.needsUpdate = true;
      }

      this.customImageCache.set(url, { texture: tex, ready });
      return tex;
    });
  }

  public async waitForAssetsReady(): Promise<void> {
    const promises = Array.from(this.customImageCache.values()).map((e) => e.ready);
    await Promise.all(promises);
  }

  private resolveTileImageTexture(
    textures: THREE.Texture[],
    stepIndex: number,
    side: TileSide,
    mode: SimulationConfig['platformImageMode']
  ): THREE.Texture | null {
    if (textures.length === 0) return null;
    if (textures.length === 1) return textures[0];
    if (mode === 'per_pair') {
      return textures[stepIndex % textures.length];
    }
    const flatIdx = stepIndex * 2 + (side === 'left' ? 0 : 1);
    return textures[flatIdx % textures.length];
  }

  public updateTileImages(config: SimulationConfig): void {
    const textures = this.syncCustomTextures(config.platformImages ?? []);
    for (let step = 0; step < this.tiles.length; step++) {
      const pair = this.tiles[step];
      for (const tile of [pair.left, pair.right]) {
        const tex = this.resolveTileImageTexture(
          textures,
          step,
          tile.side,
          config.platformImageMode
        );
        const imgMat = tile.imageMesh.material as THREE.MeshBasicMaterial;
        imgMat.map = tex;
        imgMat.needsUpdate = true;
        const hasImg = Boolean(tex);
        tile.imageMesh.visible = hasImg && tile.state !== 'shattered';
        tile.cueMesh.visible = !hasImg;
      }
    }
  }

  public generateCourse(config: SimulationConfig, reuseSequence = false): void {
    if (!reuseSequence || this.safeSides.length !== config.steps) {
      const rng = new SeededRNG(config.seed);
      this.safeSides = [];
      for (let i = 0; i < config.steps; i++) {
        this.safeSides.push(rng.next() < 0.5 ? 'left' : 'right');
      }
    }
    this.buildPlatforms(config);
  }

  public buildPlatforms(config: SimulationConfig): void {
    this.clearTiles();

    const customTextures = this.syncCustomTextures(config.platformImages ?? []);
    const crystalTheme =
      SCENARIO_CRYSTAL_THEMES[config.scenario ?? 'kpop'] ??
      SCENARIO_CRYSTAL_THEMES.kpop;
    const tileWidth = Math.max(1.5, config.bridgeWidth * 0.38);
    const tileDepth = Math.max(1.6, Math.min(config.stepDistance * 0.68, 2.75));
    const laneOffset = config.bridgeWidth * 0.265;

    const slabGeo = this.createBeveledSlabGeometry(tileWidth, tileDepth, 0.16);
    const frameGeo = this.createFrameGeometry(tileWidth + 0.08, tileDepth + 0.08, 0.14);
    const imgGeo = new THREE.PlaneGeometry(tileWidth * 0.86, tileDepth * 0.86);
    const crackGeo = new THREE.PlaneGeometry(tileWidth * 0.92, tileDepth * 0.92);
    const cueGeo = new THREE.PlaneGeometry(0.46, 0.46);

    for (let step = 0; step < config.steps; step++) {
      const z = -((step + 1) * config.stepDistance);
      const safeSide = this.safeSides[step];

      const leftTile = this.createSingleTile(
        step,
        'left',
        safeSide === 'left',
        -laneOffset,
        z,
        tileWidth,
        tileDepth,
        slabGeo,
        frameGeo,
        imgGeo,
        crackGeo,
        cueGeo,
        crystalTheme,
        this.resolveTileImageTexture(customTextures, step, 'left', config.platformImageMode)
      );

      const rightTile = this.createSingleTile(
        step,
        'right',
        safeSide === 'right',
        laneOffset,
        z,
        tileWidth,
        tileDepth,
        slabGeo,
        frameGeo,
        imgGeo,
        crackGeo,
        cueGeo,
        crystalTheme,
        this.resolveTileImageTexture(customTextures, step, 'right', config.platformImageMode)
      );

      this.tiles.push({ left: leftTile, right: rightTile });
    }

    slabGeo.dispose();
    frameGeo.dispose();
    imgGeo.dispose();
    crackGeo.dispose();
    cueGeo.dispose();
  }

  private createSingleTile(
    stepIndex: number,
    side: TileSide,
    isSafe: boolean,
    x: number,
    z: number,
    width: number,
    depth: number,
    slabGeo: THREE.BufferGeometry,
    frameGeo: THREE.BufferGeometry,
    imgGeo: THREE.BufferGeometry,
    crackGeo: THREE.BufferGeometry,
    cueGeo: THREE.BufferGeometry,
    crystalTheme: ScenarioGlassTheme,
    customTexture: THREE.Texture | null
  ): PlatformTile {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    // 1. Theme-colored Optical Crystal Glass Slab (Rosa K-Pop, Gelo Azul Natal, etc.)
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: crystalTheme.glassColor,
      metalness: 0.0,
      roughness: 0.14,
      transmission: this.isSoftwareGl ? 0 : 0.65,
      transparent: true,
      opacity: this.isSoftwareGl ? 0.44 : 1.0,
      ior: 1.48,
      thickness: 0.42,
      attenuationColor: new THREE.Color(crystalTheme.attenuationColor),
      attenuationDistance: 2.2,
      clearcoat: 0.3,
      clearcoatRoughness: 0.18,
      envMapIntensity: 0.45,
    });
    const glassMesh = new THREE.Mesh(slabGeo.clone(), glassMat);
    glassMesh.position.y = -0.09;
    glassMesh.receiveShadow = true;
    group.add(glassMesh);

    // 2. Luminous Scenario-Themed Edge Frame
    const frameMat = new THREE.MeshStandardMaterial({
      color: side === 'left' ? crystalTheme.left : crystalTheme.right,
      emissive: side === 'left' ? crystalTheme.leftEmissive : crystalTheme.rightEmissive,
      emissiveIntensity: 0.52,
      metalness: 0.65,
      roughness: 0.25,
    });
    const frameMesh = new THREE.Mesh(frameGeo.clone(), frameMat);
    frameMesh.position.y = -0.1;
    group.add(frameMesh);

    // 3. Underneath Metallic Mounting Brackets
    if (this.sharedBracketGeo && this.sharedBracketMat) {
      const bx = width * 0.42;
      const bz = depth * 0.4;
      [
        [-bx, -bz],
        [bx, -bz],
        [-bx, bz],
        [bx, bz],
      ].forEach(([cx, cz]) => {
        const bracket = new THREE.Mesh(this.sharedBracketGeo!, this.sharedBracketMat!);
        bracket.position.set(cx, -0.22, cz);
        group.add(bracket);
      });
    }

    // 4. Custom Uploaded Image Inlay
    const imageMat = new THREE.MeshBasicMaterial({
      map: customTexture,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const imageMesh = new THREE.Mesh(imgGeo.clone(), imageMat);
    imageMesh.rotation.x = -Math.PI / 2;
    imageMesh.position.y = 0.008;
    imageMesh.visible = Boolean(customTexture);
    group.add(imageMesh);

    // 5. Subtle visual cue badge
    const cueMat = new THREE.MeshBasicMaterial({
      map: side === 'left' ? this.labelTextures.left : this.labelTextures.right,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const cueMesh = new THREE.Mesh(cueGeo.clone(), cueMat);
    cueMesh.rotation.x = -Math.PI / 2;
    cueMesh.position.set(0, 0.006, depth * 0.28);
    cueMesh.visible = !customTexture;
    group.add(cueMesh);

    // 6. Progressive Fracture Overlay
    const crackMat = new THREE.MeshBasicMaterial({
      map: this.crackTextures[0],
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const crackOverlay = new THREE.Mesh(crackGeo.clone(), crackMat);
    crackOverlay.rotation.x = -Math.PI / 2;
    crackOverlay.position.y = 0.014;
    crackOverlay.visible = false;
    group.add(crackOverlay);

    this.rootGroup.add(group);

    return {
      stepIndex,
      side,
      isSafe,
      state: 'intact',
      crackStage: 0,
      group,
      glassMesh,
      frameMesh,
      imageMesh,
      cueMesh,
      crackOverlay,
      basePos: new THREE.Vector3(x, 0, z),
      bounceY: 0,
      bounceVel: 0,
      width,
      depth,
    };
  }

  public getTile(stepIndex: number, side: TileSide): PlatformTile | null {
    const pair = this.tiles[stepIndex];
    if (!pair) return null;
    return side === 'left' ? pair.left : pair.right;
  }

  public getSafeSide(stepIndex: number): TileSide {
    return this.safeSides[stepIndex] ?? 'left';
  }

  public triggerLandingImpact(tile: PlatformTile): void {
    tile.bounceVel = -1.65;
    if (tile.isSafe) {
      const frameMat = tile.frameMesh.material as THREE.MeshStandardMaterial;
      frameMat.color.setHex(0x34d399);
      frameMat.emissive.setHex(0x10b981);
      frameMat.emissiveIntensity = 0.85;
    }
  }

  public setCrackingStage(tile: PlatformTile, stage: number): void {
    tile.state = 'cracking';
    tile.crackStage = stage;
    const clamped = Math.max(1, Math.min(3, stage));
    const mat = tile.crackOverlay.material as THREE.MeshBasicMaterial;
    mat.map = this.crackTextures[clamped - 1];
    mat.opacity = 0.72 + clamped * 0.09;
    mat.needsUpdate = true;
    tile.crackOverlay.visible = true;

    const frameMat = tile.frameMesh.material as THREE.MeshStandardMaterial;
    frameMat.color.setHex(0xfb7185);
    frameMat.emissive.setHex(0xe11d48);
    frameMat.emissiveIntensity = 1.0;
  }

  public shatterTile(tile: PlatformTile): void {
    tile.state = 'shattered';
    tile.glassMesh.visible = false;
    tile.imageMesh.visible = false;
    tile.cueMesh.visible = false;
    tile.crackOverlay.visible = false;
    const frameMat = tile.frameMesh.material as THREE.MeshStandardMaterial;
    frameMat.color.setHex(0x334155);
    frameMat.emissive.setHex(0x991b1b);
    frameMat.emissiveIntensity = 0.45;
  }

  public update(dt: number, elapsed: number): void {
    for (let i = 0; i < this.tiles.length; i++) {
      const pair = this.tiles[i];
      for (const tile of [pair.left, pair.right]) {
        const ambientBob =
          tile.state === 'shattered'
            ? 0
            : Math.sin(elapsed * 1.4 + i * 0.55 + (tile.side === 'left' ? 0 : 1.1)) * 0.01;

        const k = 160;
        const d = 14;
        const force = -k * tile.bounceY - d * tile.bounceVel;
        tile.bounceVel += force * dt;
        tile.bounceY += tile.bounceVel * dt;

        let jitterX = 0;
        let jitterZ = 0;
        if (tile.state === 'cracking') {
          const amp = 0.015 * tile.crackStage;
          jitterX = Math.sin(elapsed * 58 + i) * amp;
          jitterZ = Math.cos(elapsed * 63 + i) * amp;
        }

        tile.group.position.set(
          tile.basePos.x + jitterX,
          tile.basePos.y + ambientBob + tile.bounceY,
          tile.basePos.z + jitterZ
        );
      }
    }
  }

  private createBeveledSlabGeometry(w: number, d: number, h: number): THREE.BufferGeometry {
    const hw = w * 0.5 - 0.04;
    const hd = d * 0.5 - 0.04;
    const r = 0.08;
    const shape = new THREE.Shape();
    shape.moveTo(-hw + r, -hd);
    shape.lineTo(hw - r, -hd);
    shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
    shape.lineTo(hw, hd - r);
    shape.quadraticCurveTo(hw, hd, hw - r, hd);
    shape.lineTo(-hw + r, hd);
    shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
    shape.lineTo(-hw, -hd + r);
    shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: h,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.03,
      bevelThickness: 0.03,
    });
    geo.rotateX(Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }

  private createFrameGeometry(w: number, d: number, h: number): THREE.BufferGeometry {
    const hw = w * 0.5;
    const hd = d * 0.5;
    const t = 0.065;
    const shape = new THREE.Shape();
    shape.moveTo(-hw, -hd);
    shape.lineTo(hw, -hd);
    shape.lineTo(hw, hd);
    shape.lineTo(-hw, hd);
    shape.closePath();

    const hole = new THREE.Path();
    hole.moveTo(-hw + t, -hd + t);
    hole.lineTo(hw - t, -hd + t);
    hole.lineTo(hw - t, hd - t);
    hole.lineTo(-hw + t, hd - t);
    hole.closePath();
    shape.holes.push(hole);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: h,
      bevelEnabled: false,
    });
    geo.rotateX(Math.PI / 2);
    return geo;
  }

  private buildSideCueTexture(label: string, color: string): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 128, 128);

    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(64, 64, 44, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = 'bold 48px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 64, 66);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAnisotropy;
    return tex;
  }

  private buildCrackTexture(stage: number): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 512, 512);

    const rng = new SeededRNG(stage * 991 + 17);
    const branches = 5 + stage * 5;

    ctx.strokeStyle = 'rgba(240, 249, 255, 0.92)';
    ctx.shadowColor = 'rgba(56, 189, 248, 0.9)';
    ctx.shadowBlur = 6;

    const cx = 256;
    const cy = 256;

    for (let b = 0; b < branches; b++) {
      const baseAngle = (b / branches) * Math.PI * 2 + rng.range(-0.2, 0.2);
      let x = cx;
      let y = cy;
      let angle = baseAngle;
      const segs = 4 + stage * 2;
      ctx.lineWidth = stage === 3 ? 3.2 : 2.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let s = 0; s < segs; s++) {
        const len = rng.range(24, 46);
        angle += rng.range(-0.45, 0.45);
        x += Math.cos(angle) * len;
        y += Math.sin(angle) * len;
        ctx.lineTo(x, y);

        if (stage >= 2 && rng.next() > 0.45) {
          const subAngle = angle + rng.range(-0.9, 0.9);
          ctx.moveTo(x, y);
          ctx.lineTo(
            x + Math.cos(subAngle) * rng.range(18, 42),
            y + Math.sin(subAngle) * rng.range(18, 42)
          );
          ctx.moveTo(x, y);
        }
      }
      ctx.stroke();
    }

    if (stage >= 2) {
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.65)';
      ctx.lineWidth = 1.6;
      for (let r = 1; r <= stage; r++) {
        ctx.beginPath();
        ctx.arc(cx, cy, r * 48, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAnisotropy;
    return tex;
  }

  private clearTiles(): void {
    for (const pair of this.tiles) {
      for (const tile of [pair.left, pair.right]) {
        tile.glassMesh.geometry.dispose();
        (tile.glassMesh.material as THREE.Material).dispose();
        tile.frameMesh.geometry.dispose();
        (tile.frameMesh.material as THREE.Material).dispose();
        tile.imageMesh.geometry.dispose();
        (tile.imageMesh.material as THREE.Material).dispose();
        tile.cueMesh.geometry.dispose();
        (tile.cueMesh.material as THREE.Material).dispose();
        tile.crackOverlay.geometry.dispose();
        (tile.crackOverlay.material as THREE.Material).dispose();
      }
    }
    this.tiles = [];
    while (this.rootGroup.children.length > 0) {
      this.rootGroup.remove(this.rootGroup.children[0]);
    }
  }

  public dispose(): void {
    this.clearTiles();
    this.crackTextures.forEach((t) => t.dispose());
    this.labelTextures.left?.dispose();
    this.labelTextures.right?.dispose();
    this.sharedBracketGeo?.dispose();
    this.sharedBracketMat?.dispose();
    for (const entry of this.customImageCache.values()) {
      entry.texture.dispose();
    }
    this.customImageCache.clear();
    this.scene.remove(this.rootGroup);
  }
}
