import * as THREE from 'three';
import { SeededRNG, SimulationConfig, TileSide } from './types';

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
  crackOverlay: THREE.Mesh;
  basePos: THREE.Vector3;
  bounceY: number;
  bounceVel: number;
  width: number;
  depth: number;
}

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

    const tileWidth = Math.max(1.5, config.bridgeWidth * 0.38);
    const tileDepth = Math.max(1.6, Math.min(config.stepDistance * 0.68, 2.75));
    const laneOffset = config.bridgeWidth * 0.265;

    // Beveled crystal slab geometry
    const slabGeo = this.createBeveledSlabGeometry(tileWidth, tileDepth, 0.16);
    const frameGeo = this.createFrameGeometry(tileWidth + 0.08, tileDepth + 0.08, 0.14);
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
        crackGeo,
        cueGeo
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
        crackGeo,
        cueGeo
      );

      this.tiles.push({ left: leftTile, right: rightTile });
    }

    slabGeo.dispose();
    frameGeo.dispose();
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
    crackGeo: THREE.BufferGeometry,
    cueGeo: THREE.BufferGeometry
  ): PlatformTile {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    // 1. Optical Crystal Glass Slab
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xcfe8ff,
      metalness: 0.0,
      roughness: 0.14,
      transmission: this.isSoftwareGl ? 0 : 0.65,
      transparent: true,
      opacity: this.isSoftwareGl ? 0.38 : 1.0,
      ior: 1.48,
      thickness: 0.4,
      attenuationColor: new THREE.Color(0x38bdf8),
      attenuationDistance: 2.8,
      clearcoat: 0.3,
      clearcoatRoughness: 0.18,
      envMapIntensity: 0.45,
    });
    const glassMesh = new THREE.Mesh(slabGeo.clone(), glassMat);
    glassMesh.position.y = -0.09;
    glassMesh.receiveShadow = true;
    group.add(glassMesh);

    // 2. Luminous Cyan/Blue Edge Frame
    const frameMat = new THREE.MeshStandardMaterial({
      color: side === 'left' ? 0x22d3ee : 0x38bdf8,
      emissive: side === 'left' ? 0x06b6d4 : 0x0284c7,
      emissiveIntensity: 0.55,
      metalness: 0.65,
      roughness: 0.25,
    });
    const frameMesh = new THREE.Mesh(frameGeo.clone(), frameMat);
    frameMesh.position.y = -0.1;
    group.add(frameMesh);

    // 3. Underneath Metallic Mounting Brackets (4 corners)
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

    // 4. Subtle visual cue badge (inlaid corner marking)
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
    group.add(cueMesh);

    // 5. Progressive Fracture Overlay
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
    crackOverlay.position.y = 0.012;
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
    tile.crackOverlay.visible = false;
    // Leave broken frame dimmed so spectators clearly see the shattered gap
    const frameMat = tile.frameMesh.material as THREE.MeshStandardMaterial;
    frameMat.color.setHex(0x334155);
    frameMat.emissive.setHex(0x991b1b);
    frameMat.emissiveIntensity = 0.45;
  }

  public resetAllTilesForNewAttempt(): void {
    // Broken tiles stay broken (or can be marked) -> Wait: in Crystal Bridge,
    // broken glass stays missing or shattered! Wait: does the prompt say broken platforms remain broken?
    // Let's check: "O sistema registra que a esquerda já foi testada... Se um competidor conseguir atravessar uma etapa, aquela informação fica registrada permanentemente."
    // Leaving shattered glass missing (gap) makes it visually crystal clear which tiles were already broken in earlier attempts, AND intact tiles remain intact!
    // If a new round begins (after winner or manual reset), generateCourse() rebuilds all intact tiles.
  }

  public update(dt: number, elapsed: number): void {
    for (let i = 0; i < this.tiles.length; i++) {
      const pair = this.tiles[i];
      for (const tile of [pair.left, pair.right]) {
        // Subtle floating crystal oscillation
        const ambientBob =
          tile.state === 'shattered'
            ? 0
            : Math.sin(elapsed * 1.4 + i * 0.55 + (tile.side === 'left' ? 0 : 1.1)) * 0.01;

        // Spring bounce from footstep impact
        const k = 160;
        const d = 14;
        const force = -k * tile.bounceY - d * tile.bounceVel;
        tile.bounceVel += force * dt;
        tile.bounceY += tile.bounceVel * dt;

        // Subtle tremor if cracking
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
    this.scene.remove(this.rootGroup);
  }
}
