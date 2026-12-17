import * as THREE from 'three';
import { ScenarioTheme, SeededRNG, SimulationConfig } from './types';

interface ThemePalette {
  darkSteel: number;
  brushedAlloy: number;
  deckBg: string;
  deckGrid: string;
  trim: number;
  trimEmissive: number;
  gold: number;
  goldEmissive: number;
  monolith: number;
  beacon: number;
  cloud: number;
  cloudEmissive: number;
  cloudOpacity: number;
  abyssFloor: number;
  trampPad1: number;
  trampPad2: number;
  trampLight: number;
  portalColor: number;
  portalEmissive: number;
  isLightDeck?: boolean;
}

const THEME_PALETTES: Record<ScenarioTheme, ThemePalette> = {
  kpop: {
    darkSteel: 0x2a0f3b,
    brushedAlloy: 0x86198f,
    deckBg: '#230b36',
    deckGrid: 'rgba(244, 114, 182, 0.28)',
    trim: 0xf472b6,
    trimEmissive: 0xdb2777,
    gold: 0x38bdf8,
    goldEmissive: 0x0284c7,
    monolith: 0x3b0764,
    beacon: 0xf472b6,
    cloud: 0x581c87,
    cloudEmissive: 0x701a75,
    cloudOpacity: 0.56,
    abyssFloor: 0x160524,
    trampPad1: 0xec4899,
    trampPad2: 0x38bdf8,
    trampLight: 0xf472b6,
    portalColor: 0xf472b6,
    portalEmissive: 0xdb2777,
  },
  natal: {
    darkSteel: 0x16324f,
    brushedAlloy: 0x94a3b8,
    deckBg: '#122940',
    deckGrid: 'rgba(186, 230, 253, 0.28)',
    trim: 0x38bdf8,
    trimEmissive: 0x0284c7,
    gold: 0xef4444,
    goldEmissive: 0xb91c1c,
    monolith: 0x166534,
    beacon: 0xfde047,
    cloud: 0xf1f5f9,
    cloudEmissive: 0xbae6fd,
    cloudOpacity: 0.78,
    abyssFloor: 0x0b1f33,
    trampPad1: 0xdc2626,
    trampPad2: 0x16a34a,
    trampLight: 0x7dd3fc,
    portalColor: 0x7dd3fc,
    portalEmissive: 0x0284c7,
  },
  papel: {
    darkSteel: 0xfef3c7,
    brushedAlloy: 0xd97706,
    deckBg: '#fffbeb',
    deckGrid: 'rgba(16, 185, 129, 0.24)',
    trim: 0x10b981,
    trimEmissive: 0x059669,
    gold: 0xf59e0b,
    goldEmissive: 0xd97706,
    monolith: 0xfde68a,
    beacon: 0xf97316,
    cloud: 0xffffff,
    cloudEmissive: 0xfef3c7,
    cloudOpacity: 0.85,
    abyssFloor: 0x0d9488,
    trampPad1: 0x10b981,
    trampPad2: 0xf97316,
    trampLight: 0x34d399,
    portalColor: 0x34d399,
    portalEmissive: 0x059669,
    isLightDeck: true,
  },
  fundo_mar: {
    darkSteel: 0x0c4a6e,
    brushedAlloy: 0x0284c7,
    deckBg: '#083344',
    deckGrid: 'rgba(34, 211, 238, 0.24)',
    trim: 0x22d3ee,
    trimEmissive: 0x0891b2,
    gold: 0xfbbf24,
    goldEmissive: 0xd97706,
    monolith: 0x0e7490,
    beacon: 0x22d3ee,
    cloud: 0x155e75,
    cloudEmissive: 0x0891b2,
    cloudOpacity: 0.45,
    abyssFloor: 0x042f40,
    trampPad1: 0x06b6d4,
    trampPad2: 0xfbbf24,
    trampLight: 0x22d3ee,
    portalColor: 0x22d3ee,
    portalEmissive: 0x0891b2,
  },
  doces: {
    darkSteel: 0xfdf2f8,
    brushedAlloy: 0xf9a8d4,
    deckBg: '#fff1f2',
    deckGrid: 'rgba(244, 114, 182, 0.26)',
    trim: 0xf472b6,
    trimEmissive: 0xdb2777,
    gold: 0x34d399,
    goldEmissive: 0x059669,
    monolith: 0xfde68a,
    beacon: 0xf472b6,
    cloud: 0xffffff,
    cloudEmissive: 0xfce7f3,
    cloudOpacity: 0.88,
    abyssFloor: 0x7dd3fc,
    trampPad1: 0xec4899,
    trampPad2: 0x34d399,
    trampLight: 0xf9a8d4,
    portalColor: 0xf472b6,
    portalEmissive: 0xdb2777,
    isLightDeck: true,
  },
  espaco: {
    darkSteel: 0x111827,
    brushedAlloy: 0x64748b,
    deckBg: '#0f172a',
    deckGrid: 'rgba(129, 140, 248, 0.22)',
    trim: 0x818cf8,
    trimEmissive: 0x4f46e5,
    gold: 0xfde047,
    goldEmissive: 0xd97706,
    monolith: 0x1e1b4b,
    beacon: 0x38bdf8,
    cloud: 0x1e1b4b,
    cloudEmissive: 0x312e81,
    cloudOpacity: 0.45,
    abyssFloor: 0x020617,
    trampPad1: 0x4f46e5,
    trampPad2: 0x06b6d4,
    trampLight: 0x818cf8,
    portalColor: 0x818cf8,
    portalEmissive: 0x4f46e5,
  },
  princesas: {
    darkSteel: 0xf5d0fe,
    brushedAlloy: 0xc084fc,
    deckBg: '#faf5ff',
    deckGrid: 'rgba(217, 70, 239, 0.22)',
    trim: 0xe879f9,
    trimEmissive: 0xc026d3,
    gold: 0xfbbf24,
    goldEmissive: 0xd97706,
    monolith: 0xe9d5ff,
    beacon: 0xfbbf24,
    cloud: 0xffffff,
    cloudEmissive: 0xf5d0fe,
    cloudOpacity: 0.85,
    abyssFloor: 0x9333ea,
    trampPad1: 0xd946ef,
    trampPad2: 0xfbbf24,
    trampLight: 0xf0abfc,
    portalColor: 0xe879f9,
    portalEmissive: 0xc026d3,
    isLightDeck: true,
  },
  dinossauros: {
    darkSteel: 0x1c3119,
    brushedAlloy: 0x65a30d,
    deckBg: '#1a2e16',
    deckGrid: 'rgba(74, 222, 128, 0.22)',
    trim: 0x4ade80,
    trimEmissive: 0x16a34a,
    gold: 0xfacc15,
    goldEmissive: 0xca8a04,
    monolith: 0x365314,
    beacon: 0xfacc15,
    cloud: 0xfef9c3,
    cloudEmissive: 0xd9f99d,
    cloudOpacity: 0.62,
    abyssFloor: 0x14532d,
    trampPad1: 0x16a34a,
    trampPad2: 0xf59e0b,
    trampLight: 0x4ade80,
    portalColor: 0x4ade80,
    portalEmissive: 0x16a34a,
  },
  cyber_abyss: {
    darkSteel: 0x1a2436,
    brushedAlloy: 0x475569,
    deckBg: '#182234',
    deckGrid: 'rgba(56, 189, 248, 0.14)',
    trim: 0x38bdf8,
    trimEmissive: 0x0ea5e9,
    gold: 0xfbbf24,
    goldEmissive: 0xd97706,
    monolith: 0x0f172a,
    beacon: 0x0ea5e9,
    cloud: 0x1e293b,
    cloudEmissive: 0x0c192c,
    cloudOpacity: 0.62,
    abyssFloor: 0x060b16,
    trampPad1: 0x0284c7,
    trampPad2: 0xf59e0b,
    trampLight: 0x38bdf8,
    portalColor: 0x38bdf8,
    portalEmissive: 0x0284c7,
  },
};

interface CloudDriftItem {
  baseX: number;
  baseY: number;
  baseZ: number;
  speed: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  phase: number;
}

export class BridgeGenerator {
  private scene: THREE.Scene;
  private maxAnisotropy: number;
  private rootGroup: THREE.Group;
  private portalRingOuter: THREE.Mesh | null = null;
  private portalRingInner: THREE.Mesh | null = null;
  private portalCore: THREE.Mesh | null = null;
  private portalLight: THREE.PointLight | null = null;
  private cloudMesh: THREE.InstancedMesh | null = null;
  private cloudItems: CloudDriftItem[] = [];
  private dummy = new THREE.Object3D();
  private textures: THREE.Texture[] = [];
  private finishZ = -60;
  private trampolineY = -22;
  private trampolineWidth = 13.0;
  private standTier1X = 8.25;
  private standTier2X = 10.05;
  private standTier1Y = -21.72;
  private standTier2Y = -21.08;
  private trampolineMatMesh: THREE.Mesh | null = null;
  private trampolineBounceY = 0;
  private trampolineBounceVel = 0;
  private portalIntensity = 1.0;

  constructor(scene: THREE.Scene, maxAnisotropy = 4) {
    this.scene = scene;
    this.maxAnisotropy = maxAnisotropy;
    this.rootGroup = new THREE.Group();
    this.rootGroup.name = 'CrystalBridgeEnvironment';
    this.scene.add(this.rootGroup);
  }

  public getFinishZ(): number {
    return this.finishZ;
  }

  public getTrampolineY(): number {
    return this.trampolineY;
  }

  public getTrampolineWidth(): number {
    return this.trampolineWidth;
  }

  public getStandMetrics(): {
    tier1X: number;
    tier2X: number;
    tier1Y: number;
    tier2Y: number;
  } {
    return {
      tier1X: this.standTier1X,
      tier2X: this.standTier2X,
      tier1Y: this.standTier1Y,
      tier2Y: this.standTier2Y,
    };
  }

  public triggerTrampolineBounce(strength = 1.0): void {
    this.trampolineBounceVel = Math.min(-7.5, -11.5 * strength);
  }

  public getLaneOffset(config: SimulationConfig): number {
    return config.bridgeWidth * 0.265;
  }

  public getStepZ(stepIndex: number, config: SimulationConfig): number {
    return -((stepIndex + 1) * config.stepDistance);
  }

  public build(config: SimulationConfig): void {
    this.clear();

    const palette = THEME_PALETTES[config.scenario ?? 'kpop'] ?? THEME_PALETTES.kpop;
    const rng = new SeededRNG(config.seed + 77);
    const { steps, bridgeWidth, bridgeHeight, stepDistance } = config;
    const bridgeLength = (steps + 1) * stepDistance;
    this.finishZ = -bridgeLength;
    this.trampolineY = -Math.max(12, Math.min(26, bridgeHeight * 0.34));
    this.trampolineWidth = Math.max(12.2, bridgeWidth * 2.1);
    const standInnerX = this.trampolineWidth * 0.5 + 0.85;
    this.standTier1X = standInnerX + 0.9;
    this.standTier2X = standInnerX + 2.7;
    this.standTier1Y = this.trampolineY + 0.28;
    this.standTier2Y = this.trampolineY + 0.92;
    this.trampolineBounceY = 0;
    this.trampolineBounceVel = 0;

    const railX = bridgeWidth * 0.56;
    const laneOffset = this.getLaneOffset(config);
    const isLight = Boolean(palette.isLightDeck);

    const deckTexture = this.createDeckGridTexture(palette.deckBg, palette.deckGrid);
    const darkSteelMat = new THREE.MeshStandardMaterial({
      color: palette.darkSteel,
      metalness: isLight ? 0.22 : 0.78,
      roughness: isLight ? 0.45 : 0.34,
    });
    const brushedAlloyMat = new THREE.MeshStandardMaterial({
      color: palette.brushedAlloy,
      metalness: isLight ? 0.32 : 0.85,
      roughness: isLight ? 0.35 : 0.22,
    });
    const deckFloorMat = new THREE.MeshStandardMaterial({
      color: isLight ? 0xffffff : 0x1e293b,
      map: deckTexture,
      metalness: 0.22,
      roughness: 0.62,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: palette.trim,
      emissive: palette.trimEmissive,
      emissiveIntensity: 0.5,
      roughness: 0.28,
      metalness: 0.3,
    });
    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: palette.gold,
      emissive: palette.goldEmissive,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.65,
    });

    // 1. START PLATFORM
    const startDeckWidth = bridgeWidth + 3.6;
    const startDeckLen = 12.5;
    const startGroup = new THREE.Group();
    startGroup.position.set(0, 0, startDeckLen * 0.5);

    const startSlab = new THREE.Mesh(
      new THREE.BoxGeometry(startDeckWidth, 0.9, startDeckLen),
      deckFloorMat
    );
    startSlab.position.y = -0.45;
    startSlab.receiveShadow = true;
    startGroup.add(startSlab);

    const startSubframe = new THREE.Mesh(
      new THREE.BoxGeometry(startDeckWidth - 0.6, 1.4, startDeckLen - 0.6),
      darkSteelMat
    );
    startSubframe.position.y = -1.6;
    startGroup.add(startSubframe);

    const startEdge = new THREE.Mesh(
      new THREE.BoxGeometry(startDeckWidth, 0.14, 0.35),
      trimMat
    );
    startEdge.position.set(0, -0.02, -startDeckLen * 0.5 + 0.18);
    startGroup.add(startEdge);

    [-laneOffset, laneOffset].forEach((lx) => {
      const laneStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.04, 6.2),
        trimMat
      );
      laneStrip.position.set(lx, 0.015, -startDeckLen * 0.5 + 3.2);
      startGroup.add(laneStrip);
    });

    [-startDeckWidth * 0.5 + 0.15, startDeckWidth * 0.5 - 0.15].forEach((rx) => {
      const railTop = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.1, startDeckLen),
        brushedAlloyMat
      );
      railTop.position.set(rx, 1.05, 0);
      startGroup.add(railTop);
      for (let pz = -startDeckLen * 0.45; pz <= startDeckLen * 0.45; pz += 2.4) {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.07, 1.05, 8),
          darkSteelMat
        );
        post.position.set(rx, 0.52, pz);
        startGroup.add(post);
      }
    });

    this.rootGroup.add(startGroup);

    // 2. SIDE STRUCTURAL METALLIC GIRDERS & SUSPENSION RAILS
    const girderGeo = new THREE.BoxGeometry(0.45, 0.72, bridgeLength + 2.0);
    [-railX, railX].forEach((gx) => {
      const girder = new THREE.Mesh(girderGeo, darkSteelMat);
      girder.position.set(gx, -0.42, -bridgeLength * 0.5);
      girder.castShadow = true;
      girder.receiveShadow = true;
      this.rootGroup.add(girder);

      const lowerFlange = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.18, bridgeLength + 2.0),
        brushedAlloyMat
      );
      lowerFlange.position.set(gx, -0.85, -bridgeLength * 0.5);
      this.rootGroup.add(lowerFlange);

      const glowStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.1, bridgeLength + 1.5),
        trimMat
      );
      glowStrip.position.set(gx > 0 ? gx - 0.24 : gx + 0.24, -0.22, -bridgeLength * 0.5);
      this.rootGroup.add(glowStrip);
    });

    const strutCount = steps + 1;
    const strutGeo = new THREE.BoxGeometry(railX * 2 + 0.4, 0.22, 0.26);
    const strutInst = new THREE.InstancedMesh(strutGeo, darkSteelMat, strutCount);
    const hangerGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 8);
    const hangerInst = new THREE.InstancedMesh(hangerGeo, brushedAlloyMat, strutCount * 2);
    const markerGeo = new THREE.BoxGeometry(0.16, 0.42, 0.16);
    const markerInst = new THREE.InstancedMesh(markerGeo, trimMat, strutCount * 2);

    const towerHeight = Math.max(14, Math.min(28, bridgeLength * 0.26));
    let hIdx = 0;

    for (let i = 0; i < strutCount; i++) {
      const z = -((i + 0.5) * stepDistance);
      this.dummy.position.set(0, -0.78, z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      strutInst.setMatrixAt(i, this.dummy.matrix);

      const tNorm = Math.min(1, Math.max(0, -z / bridgeLength));
      const sag = 4 * tNorm * (1 - tNorm);
      const cableY = towerHeight * (1 - 0.72 * sag) + 1.2;

      [-railX, railX].forEach((gx) => {
        const hangerLen = Math.max(0.5, cableY + 0.3);
        this.dummy.position.set(gx, hangerLen * 0.5 - 0.3, z);
        this.dummy.scale.set(1, hangerLen, 1);
        this.dummy.updateMatrix();
        hangerInst.setMatrixAt(hIdx, this.dummy.matrix);

        this.dummy.position.set(gx, 0.1, z);
        this.dummy.scale.set(1, 1, 1);
        this.dummy.updateMatrix();
        markerInst.setMatrixAt(hIdx, this.dummy.matrix);
        hIdx++;
      });
    }
    strutInst.instanceMatrix.needsUpdate = true;
    hangerInst.instanceMatrix.needsUpdate = true;
    markerInst.instanceMatrix.needsUpdate = true;
    strutInst.computeBoundingSphere();
    hangerInst.computeBoundingSphere();
    markerInst.computeBoundingSphere();
    this.rootGroup.add(strutInst, hangerInst, markerInst);

    // 3. SUSPENSION PYLON TOWERS & CATENARY CABLES
    const towerZs = [0.2, this.finishZ - 0.2];
    towerZs.forEach((tz) => {
      const towerGroup = new THREE.Group();
      towerGroup.position.set(0, 0, tz);

      [-railX, railX].forEach((tx) => {
        const leg = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, towerHeight + bridgeHeight * 0.65, 0.95),
          darkSteelMat
        );
        leg.position.set(tx, (towerHeight - bridgeHeight * 0.65) * 0.5, 0);
        leg.castShadow = true;
        towerGroup.add(leg);

        const cap = new THREE.Mesh(
          new THREE.BoxGeometry(1.25, 0.7, 1.25),
          brushedAlloyMat
        );
        cap.position.set(tx, towerHeight + 0.3, 0);
        towerGroup.add(cap);

        const beacon = new THREE.Mesh(
          new THREE.SphereGeometry(0.28, 12, 12),
          trimMat
        );
        beacon.position.set(tx, towerHeight + 0.85, 0);
        towerGroup.add(beacon);
      });

      const crossArch = new THREE.Mesh(
        new THREE.BoxGeometry(railX * 2 + 1.0, 0.85, 0.8),
        brushedAlloyMat
      );
      crossArch.position.set(0, towerHeight - 1.0, 0);
      towerGroup.add(crossArch);

      this.rootGroup.add(towerGroup);
    });

    [-railX, railX].forEach((cx) => {
      const curvePoints: THREE.Vector3[] = [];
      const segments = 24;
      for (let s = 0; s <= segments; s++) {
        const tNorm = s / segments;
        const z = -tNorm * bridgeLength;
        const sag = 4 * tNorm * (1 - tNorm);
        const y = towerHeight * (1 - 0.72 * sag) + 1.2;
        curvePoints.push(new THREE.Vector3(cx, y, z));
      }
      const curve = new THREE.CatmullRomCurve3(curvePoints);
      const cableGeo = new THREE.TubeGeometry(curve, 36, 0.14, 8, false);
      const cableMesh = new THREE.Mesh(cableGeo, brushedAlloyMat);
      this.rootGroup.add(cableMesh);
    });

    // 4. FINISH DECK & LUMINOUS VICTORY PORTAL
    const finishDeckLen = 10.5;
    const finishGroup = new THREE.Group();
    finishGroup.position.set(0, 0, this.finishZ - finishDeckLen * 0.5 + 0.5);

    const finishSlab = new THREE.Mesh(
      new THREE.BoxGeometry(startDeckWidth, 0.95, finishDeckLen),
      deckFloorMat
    );
    finishSlab.position.y = -0.47;
    finishSlab.receiveShadow = true;
    finishGroup.add(finishSlab);

    const finishEdge = new THREE.Mesh(
      new THREE.BoxGeometry(startDeckWidth, 0.16, 0.4),
      goldTrimMat
    );
    finishEdge.position.set(0, -0.02, finishDeckLen * 0.5 - 0.2);
    finishGroup.add(finishEdge);

    const portalGroup = new THREE.Group();
    portalGroup.position.set(0, 0, -0.4);

    const pedestalGeo = new THREE.CylinderGeometry(3.2, 3.6, 0.22, 32);
    const pedestal = new THREE.Mesh(pedestalGeo, darkSteelMat);
    pedestal.position.y = 0.11;
    pedestal.receiveShadow = true;
    portalGroup.add(pedestal);

    const pedestalRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.15, 0.08, 12, 48),
      goldTrimMat
    );
    pedestalRing.rotation.x = Math.PI / 2;
    pedestalRing.position.y = 0.23;
    portalGroup.add(pedestalRing);

    const portalMatOuter = new THREE.MeshStandardMaterial({
      color: palette.portalColor,
      emissive: palette.portalEmissive,
      emissiveIntensity: 0.95,
      metalness: 0.65,
      roughness: 0.22,
    });
    this.portalRingOuter = new THREE.Mesh(
      new THREE.TorusGeometry(3.25, 0.22, 16, 64),
      portalMatOuter
    );
    this.portalRingOuter.position.y = 3.55;
    portalGroup.add(this.portalRingOuter);

    const portalMatInner = new THREE.MeshStandardMaterial({
      color: palette.gold,
      emissive: palette.goldEmissive,
      emissiveIntensity: 1.05,
      metalness: 0.6,
      roughness: 0.2,
    });
    this.portalRingInner = new THREE.Mesh(
      new THREE.TorusGeometry(2.68, 0.11, 14, 56),
      portalMatInner
    );
    this.portalRingInner.position.y = 3.55;
    portalGroup.add(this.portalRingInner);

    const coreMat = new THREE.MeshBasicMaterial({
      color: palette.portalColor,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.portalCore = new THREE.Mesh(new THREE.CircleGeometry(2.58, 48), coreMat);
    this.portalCore.position.y = 3.55;
    portalGroup.add(this.portalCore);

    this.portalLight = new THREE.PointLight(palette.portalColor, 2.0, 22, 1.5);
    this.portalLight.position.set(0, 3.6, 1.2);
    portalGroup.add(this.portalLight);

    finishGroup.add(portalGroup);
    this.rootGroup.add(finishGroup);

    // 5. SCENARIO-SPECIFIC DISTANT ARCHITECTURE & PROPS
    this.buildScenarioArchitecture(
      config.scenario,
      palette,
      bridgeWidth,
      bridgeHeight,
      bridgeLength,
      rng
    );

    // 6. DRIFTING CLOUDS / BUBBLES / NEBULA
    const cloudCount = 68;
    this.cloudItems = [];
    const cloudGeo =
      config.scenario === 'fundo_mar'
        ? new THREE.SphereGeometry(0.45, 14, 12)
        : new THREE.DodecahedronGeometry(1, 1);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: palette.cloud,
      emissive: palette.cloudEmissive,
      emissiveIntensity: isLight ? 0.22 : 0.4,
      roughness: config.scenario === 'fundo_mar' ? 0.2 : 0.95,
      metalness: 0.0,
      transparent: true,
      opacity: palette.cloudOpacity,
      depthWrite: false,
    });
    this.cloudMesh = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);
    this.cloudMesh.frustumCulled = false;

    for (let i = 0; i < cloudCount; i++) {
      const isBubble = config.scenario === 'fundo_mar';
      const item: CloudDriftItem = {
        baseX: rng.range(-120, 120),
        baseY: rng.range(-bridgeHeight * 1.1, isBubble ? 24 : -bridgeHeight * 0.35),
        baseZ: rng.range(35, -(bridgeLength + 50)),
        speed: rng.range(0.8, 2.4) * (rng.next() > 0.5 ? 1 : -1),
        scaleX: isBubble ? rng.range(1.2, 3.4) : rng.range(10, 26),
        scaleY: isBubble ? rng.range(1.2, 3.4) : rng.range(3.2, 7.5),
        scaleZ: isBubble ? rng.range(1.2, 3.4) : rng.range(8, 22),
        phase: rng.range(0, Math.PI * 2),
      };
      this.cloudItems.push(item);
      this.dummy.position.set(item.baseX, item.baseY, item.baseZ);
      this.dummy.rotation.set(0, item.phase, 0);
      this.dummy.scale.set(item.scaleX, item.scaleY, item.scaleZ);
      this.dummy.updateMatrix();
      this.cloudMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.cloudMesh.instanceMatrix.needsUpdate = true;
    this.rootGroup.add(this.cloudMesh);

    // 7. SAFETY TRAMPOLINE ("CAMA ELÁSTICA") + TWO SIDE VIEWING PLATFORMS FOR CROWD
    this.buildTrampoline(
      bridgeHeight,
      darkSteelMat,
      brushedAlloyMat,
      deckFloorMat,
      trimMat,
      palette
    );

    const mistPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(460, bridgeLength + 260),
      new THREE.MeshBasicMaterial({
        color: palette.abyssFloor,
        side: THREE.DoubleSide,
      })
    );
    mistPlane.rotation.x = -Math.PI / 2;
    mistPlane.position.set(0, -bridgeHeight * 1.35, -bridgeLength * 0.5);
    this.rootGroup.add(mistPlane);
  }

  private buildScenarioArchitecture(
    scenario: ScenarioTheme,
    palette: ThemePalette,
    bridgeWidth: number,
    bridgeHeight: number,
    bridgeLength: number,
    rng: SeededRNG
  ): void {
    const count = 34;

    if (scenario === 'kpop') {
      // K-Pop concert stage light towers & glowing heart-orb lightsticks
      const towerGeo = new THREE.BoxGeometry(1, 1, 1);
      const towerMat = new THREE.MeshStandardMaterial({
        color: 0x3b0764,
        metalness: 0.45,
        roughness: 0.4,
      });
      const orbGeo = new THREE.SphereGeometry(1, 16, 14);
      const orbMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xf472b6,
        emissiveIntensity: 0.75,
        roughness: 0.2,
      });
      const towerInst = new THREE.InstancedMesh(towerGeo, towerMat, count);
      const orbInst = new THREE.InstancedMesh(orbGeo, orbMat, count);
      const kpopColors = [0xf472b6, 0x38bdf8, 0xc084fc, 0xfde047];
      const col = new THREE.Color();

      for (let i = 0; i < count; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const distX = side * rng.range(bridgeWidth * 2.8, 78);
        const distZ = rng.range(25, -(bridgeLength + 45));
        const h = rng.range(bridgeHeight * 0.85, bridgeHeight * 1.75);
        const w = rng.range(2.6, 5.2);
        const topY = rng.range(-bridgeHeight * 0.15, 22);

        this.dummy.position.set(distX, topY - h * 0.5, distZ);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.set(w, h, w);
        this.dummy.updateMatrix();
        towerInst.setMatrixAt(i, this.dummy.matrix);

        const r = w * 0.85;
        this.dummy.position.set(distX, topY + r * 0.8, distZ);
        this.dummy.scale.set(r, r, r);
        this.dummy.updateMatrix();
        orbInst.setMatrixAt(i, this.dummy.matrix);
        col.setHex(kpopColors[i % kpopColors.length]);
        orbInst.setColorAt(i, col);
      }
      towerInst.instanceMatrix.needsUpdate = true;
      orbInst.instanceMatrix.needsUpdate = true;
      if (orbInst.instanceColor) orbInst.instanceColor.needsUpdate = true;
      this.rootGroup.add(towerInst, orbInst);
      return;
    }

    if (scenario === 'natal') {
      // Giant snowy Christmas pine trees & gift pillars
      const trunkGeo = new THREE.CylinderGeometry(0.9, 1.1, 1, 10);
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
      const pineGeo = new THREE.ConeGeometry(1, 1, 8);
      const pineMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 });
      const starGeo = new THREE.OctahedronGeometry(1.1, 0);
      const starMat = new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xd97706,
        emissiveIntensity: 0.7,
      });

      const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
      const pineInst1 = new THREE.InstancedMesh(pineGeo, pineMat, count);
      const pineInst2 = new THREE.InstancedMesh(pineGeo, pineMat, count);
      const starInst = new THREE.InstancedMesh(starGeo, starMat, count);

      for (let i = 0; i < count; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const distX = side * rng.range(bridgeWidth * 2.8, 82);
        const distZ = rng.range(25, -(bridgeLength + 45));
        const h = rng.range(bridgeHeight * 0.8, bridgeHeight * 1.6);
        const topY = rng.range(-bridgeHeight * 0.1, 20);
        const rad = rng.range(4.2, 8.2);

        this.dummy.position.set(distX, topY - h * 0.5, distZ);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.set(1.2, h, 1.2);
        this.dummy.updateMatrix();
        trunkInst.setMatrixAt(i, this.dummy.matrix);

        this.dummy.position.set(distX, topY + 2.0, distZ);
        this.dummy.scale.set(rad, rad * 1.5, rad);
        this.dummy.updateMatrix();
        pineInst1.setMatrixAt(i, this.dummy.matrix);

        this.dummy.position.set(distX, topY + rad * 0.9 + 2.0, distZ);
        this.dummy.scale.set(rad * 0.72, rad * 1.25, rad * 0.72);
        this.dummy.updateMatrix();
        pineInst2.setMatrixAt(i, this.dummy.matrix);

        this.dummy.position.set(distX, topY + rad * 1.55 + 2.6, distZ);
        this.dummy.scale.set(1.2, 1.2, 1.2);
        this.dummy.updateMatrix();
        starInst.setMatrixAt(i, this.dummy.matrix);
      }
      trunkInst.instanceMatrix.needsUpdate = true;
      pineInst1.instanceMatrix.needsUpdate = true;
      pineInst2.instanceMatrix.needsUpdate = true;
      starInst.instanceMatrix.needsUpdate = true;
      this.rootGroup.add(trunkInst, pineInst1, pineInst2, starInst);
      return;
    }

    if (scenario === 'papel') {
      // Origami folded geometric animal-ears & paper craft pyramids
      const bodyGeo = new THREE.ConeGeometry(1, 1.4, 4);
      const bodyMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.78,
        flatShading: true,
      });
      const bodyInst = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
      const earGeo = new THREE.ConeGeometry(0.45, 1.1, 3);
      const earInst = new THREE.InstancedMesh(earGeo, bodyMat, count * 2);
      const paperCols = [0xfb923c, 0x34d399, 0xfbbf24, 0xf472b6, 0x38bdf8, 0xf8fafc];
      const col = new THREE.Color();

      for (let i = 0; i < count; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const distX = side * rng.range(bridgeWidth * 2.8, 82);
        const distZ = rng.range(25, -(bridgeLength + 45));
        const r = rng.range(4.2, 8.6);
        const topY = rng.range(-bridgeHeight * 0.25, 18);
        const yaw = rng.range(-0.6, 0.6);

        this.dummy.position.set(distX, topY, distZ);
        this.dummy.rotation.set(0, yaw, 0);
        this.dummy.scale.set(r, r * 1.4, r);
        this.dummy.updateMatrix();
        bodyInst.setMatrixAt(i, this.dummy.matrix);
        col.setHex(paperCols[i % paperCols.length]);
        bodyInst.setColorAt(i, col);

        [-0.45, 0.45].forEach((ex, eIdx) => {
          this.dummy.position.set(distX + ex * r, topY + r * 0.85, distZ);
          this.dummy.rotation.set(0, yaw, ex * -0.25);
          this.dummy.scale.set(r * 0.55, r * 0.8, r * 0.55);
          this.dummy.updateMatrix();
          earInst.setMatrixAt(i * 2 + eIdx, this.dummy.matrix);
          earInst.setColorAt(i * 2 + eIdx, col);
        });
      }
      bodyInst.instanceMatrix.needsUpdate = true;
      earInst.instanceMatrix.needsUpdate = true;
      if (bodyInst.instanceColor) bodyInst.instanceColor.needsUpdate = true;
      if (earInst.instanceColor) earInst.instanceColor.needsUpdate = true;
      this.rootGroup.add(bodyInst, earInst);
      return;
    }

    if (scenario === 'fundo_mar') {
      // Vibrant underwater coral spires & pearl orbs
      const coralGeo = new THREE.CylinderGeometry(0.45, 1.0, 1, 9);
      const coralMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
      const coralInst = new THREE.InstancedMesh(coralGeo, coralMat, count);
      const coralCols = [0xf472b6, 0xfb923c, 0x22d3ee, 0xfde047, 0xc084fc];
      const col = new THREE.Color();

      for (let i = 0; i < count; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const distX = side * rng.range(bridgeWidth * 2.8, 84);
        const distZ = rng.range(25, -(bridgeLength + 45));
        const h = rng.range(bridgeHeight * 0.7, bridgeHeight * 1.65);
        const rad = rng.range(2.2, 5.4);
        const topY = rng.range(-bridgeHeight * 0.2, 16);

        this.dummy.position.set(distX, topY - h * 0.5, distZ);
        this.dummy.rotation.set(rng.range(-0.12, 0.12), 0, rng.range(-0.14, 0.14));
        this.dummy.scale.set(rad, h, rad);
        this.dummy.updateMatrix();
        coralInst.setMatrixAt(i, this.dummy.matrix);
        col.setHex(coralCols[i % coralCols.length]);
        coralInst.setColorAt(i, col);
      }
      coralInst.instanceMatrix.needsUpdate = true;
      if (coralInst.instanceColor) coralInst.instanceColor.needsUpdate = true;
      this.rootGroup.add(coralInst);
      return;
    }

    if (scenario === 'doces') {
      // Pastel candy pillars & giant lollipops
      const stickGeo = new THREE.CylinderGeometry(0.55, 0.65, 1, 12);
      const stickMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
      const stickInst = new THREE.InstancedMesh(stickGeo, stickMat, count);
      const candyGeo = new THREE.SphereGeometry(1, 18, 16);
      const candyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
      const candyInst = new THREE.InstancedMesh(candyGeo, candyMat, count);
      const candyPalette = [0xf472b6, 0x34d399, 0xfbbf24, 0xa855f7, 0x38bdf8, 0xfb7185];
      const cCol = new THREE.Color();

      for (let i = 0; i < count; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const distX = side * rng.range(bridgeWidth * 2.7, 82);
        const distZ = rng.range(25, -(bridgeLength + 45));
        const h = rng.range(bridgeHeight * 0.85, bridgeHeight * 1.8);
        const topY = rng.range(-bridgeHeight * 0.2, 20);
        const radius = rng.range(2.6, 5.8);

        this.dummy.position.set(distX, topY - h * 0.5, distZ);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.set(1.1, h, 1.1);
        this.dummy.updateMatrix();
        stickInst.setMatrixAt(i, this.dummy.matrix);

        this.dummy.position.set(distX, topY + radius * 0.65, distZ);
        this.dummy.scale.set(radius, radius, radius);
        this.dummy.updateMatrix();
        candyInst.setMatrixAt(i, this.dummy.matrix);
        cCol.setHex(candyPalette[i % candyPalette.length]);
        candyInst.setColorAt(i, cCol);
      }
      stickInst.instanceMatrix.needsUpdate = true;
      candyInst.instanceMatrix.needsUpdate = true;
      if (candyInst.instanceColor) candyInst.instanceColor.needsUpdate = true;
      this.rootGroup.add(stickInst, candyInst);
      return;
    }

    if (scenario === 'espaco') {
      const starCount = 320;
      const starGeo = new THREE.OctahedronGeometry(0.45, 0);
      const starMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const starInst = new THREE.InstancedMesh(starGeo, starMat, starCount);
      const starColors = [0xffffff, 0xbae6fd, 0xfef08a, 0xc4b5fd];
      const sCol = new THREE.Color();
      for (let i = 0; i < starCount; i++) {
        const angle = rng.range(0, Math.PI * 2);
        const rad = rng.range(48, 175);
        this.dummy.position.set(
          Math.cos(angle) * rad,
          rng.range(-bridgeHeight * 0.7, 90),
          rng.range(45, -(bridgeLength + 120))
        );
        const sc = rng.range(0.45, 1.45);
        this.dummy.scale.set(sc, sc, sc);
        this.dummy.updateMatrix();
        starInst.setMatrixAt(i, this.dummy.matrix);
        sCol.setHex(starColors[i % starColors.length]);
        starInst.setColorAt(i, sCol);
      }
      starInst.instanceMatrix.needsUpdate = true;
      if (starInst.instanceColor) starInst.instanceColor.needsUpdate = true;
      this.rootGroup.add(starInst);

      const planets = [
        { x: -56, y: 18, z: -bridgeLength * 0.25, r: 9.5, color: 0x818cf8, ring: 0x38bdf8 },
        { x: 64, y: 26, z: -bridgeLength * 0.55, r: 12.0, color: 0xf472b6, ring: 0xfde047 },
        { x: -62, y: 10, z: -bridgeLength * 0.85, r: 8.2, color: 0x34d399, ring: 0xbae6fd },
        { x: 48, y: -14, z: -bridgeLength * 0.15, r: 7.0, color: 0xfbbf24, ring: 0xfb7185 },
      ];
      planets.forEach((p) => {
        const pGroup = new THREE.Group();
        pGroup.position.set(p.x, p.y, p.z);
        const sphere = new THREE.Mesh(
          new THREE.SphereGeometry(p.r, 24, 20),
          new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.55, metalness: 0.1 })
        );
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(p.r * 1.65, p.r * 0.14, 10, 48),
          new THREE.MeshStandardMaterial({
            color: p.ring,
            emissive: p.ring,
            emissiveIntensity: 0.35,
            roughness: 0.4,
          })
        );
        ring.rotation.x = Math.PI * 0.38;
        ring.rotation.y = 0.25;
        pGroup.add(sphere, ring);
        this.rootGroup.add(pGroup);
      });
      return;
    }

    if (scenario === 'princesas') {
      // Pastel fairy-tale castle towers with pointed magenta/gold spires
      const towerGeo = new THREE.CylinderGeometry(1, 1.12, 1, 12);
      const towerMat = new THREE.MeshStandardMaterial({ color: 0xfef3ff, roughness: 0.45 });
      const spireGeo = new THREE.ConeGeometry(1.25, 1.5, 12);
      const spireMat = new THREE.MeshStandardMaterial({
        color: 0xe879f9,
        emissive: 0xc026d3,
        emissiveIntensity: 0.2,
        roughness: 0.3,
      });
      const towerInst = new THREE.InstancedMesh(towerGeo, towerMat, count);
      const spireInst = new THREE.InstancedMesh(spireGeo, spireMat, count);

      for (let i = 0; i < count; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const distX = side * rng.range(bridgeWidth * 2.8, 82);
        const distZ = rng.range(25, -(bridgeLength + 45));
        const h = rng.range(bridgeHeight * 0.9, bridgeHeight * 1.75);
        const rad = rng.range(2.8, 5.5);
        const topY = rng.range(-bridgeHeight * 0.15, 22);

        this.dummy.position.set(distX, topY - h * 0.5, distZ);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.set(rad, h, rad);
        this.dummy.updateMatrix();
        towerInst.setMatrixAt(i, this.dummy.matrix);

        this.dummy.position.set(distX, topY + rad * 1.4, distZ);
        this.dummy.scale.set(rad, rad * 1.9, rad);
        this.dummy.updateMatrix();
        spireInst.setMatrixAt(i, this.dummy.matrix);
      }
      towerInst.instanceMatrix.needsUpdate = true;
      spireInst.instanceMatrix.needsUpdate = true;
      this.rootGroup.add(towerInst, spireInst);
      return;
    }

    if (scenario === 'dinossauros') {
      // Prehistoric rocky cliffs & giant jungle palm foliage crowns
      const cliffGeo = new THREE.CylinderGeometry(0.8, 1.35, 1, 7);
      const cliffMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.88 });
      const leafGeo = new THREE.DodecahedronGeometry(1, 0);
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 });
      const cliffInst = new THREE.InstancedMesh(cliffGeo, cliffMat, count);
      const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, count);

      for (let i = 0; i < count; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const distX = side * rng.range(bridgeWidth * 2.8, 84);
        const distZ = rng.range(25, -(bridgeLength + 45));
        const h = rng.range(bridgeHeight * 0.85, bridgeHeight * 1.85);
        const rad = rng.range(3.5, 7.5);
        const topY = rng.range(-bridgeHeight * 0.15, 20);

        this.dummy.position.set(distX, topY - h * 0.5, distZ);
        this.dummy.rotation.set(0, rng.range(0, Math.PI), 0);
        this.dummy.scale.set(rad, h, rad);
        this.dummy.updateMatrix();
        cliffInst.setMatrixAt(i, this.dummy.matrix);

        this.dummy.position.set(distX, topY + rad * 0.55, distZ);
        this.dummy.scale.set(rad * 1.25, rad * 0.65, rad * 1.25);
        this.dummy.updateMatrix();
        leafInst.setMatrixAt(i, this.dummy.matrix);
      }
      cliffInst.instanceMatrix.needsUpdate = true;
      leafInst.instanceMatrix.needsUpdate = true;
      this.rootGroup.add(cliffInst, leafInst);
      return;
    }

    // Default Cyber Abyss monoliths
    const monolithGeo = new THREE.BoxGeometry(1, 1, 1);
    const monolithMat = new THREE.MeshStandardMaterial({
      color: palette.monolith,
      metalness: 0.55,
      roughness: 0.65,
    });
    const monolithInst = new THREE.InstancedMesh(monolithGeo, monolithMat, count);
    const beaconSlitMat = new THREE.MeshStandardMaterial({
      color: palette.beacon,
      emissive: palette.beacon,
      emissiveIntensity: 0.45,
      roughness: 0.35,
    });
    const slitInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.18, 0.6, 0.18),
      beaconSlitMat,
      count
    );

    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const distX = side * rng.range(bridgeWidth * 2.6, 85);
      const distZ = rng.range(25, -(bridgeLength + 45));
      const h = rng.range(bridgeHeight * 0.9, bridgeHeight * 2.1);
      const w = rng.range(4.5, 14);
      const d = rng.range(4.5, 14);
      const topY = rng.range(-bridgeHeight * 0.22, 22);

      this.dummy.position.set(distX, topY - h * 0.5, distZ);
      this.dummy.rotation.set(0, rng.range(-0.35, 0.35), 0);
      this.dummy.scale.set(w, h, d);
      this.dummy.updateMatrix();
      monolithInst.setMatrixAt(i, this.dummy.matrix);

      this.dummy.position.set(distX, topY + 0.5, distZ);
      this.dummy.scale.set(w * 0.72, 0.4, d * 0.72);
      this.dummy.updateMatrix();
      slitInst.setMatrixAt(i, this.dummy.matrix);
    }
    monolithInst.instanceMatrix.needsUpdate = true;
    slitInst.instanceMatrix.needsUpdate = true;
    this.rootGroup.add(monolithInst, slitInst);
  }

  private buildTrampoline(
    bridgeHeight: number,
    darkSteelMat: THREE.MeshStandardMaterial,
    brushedAlloyMat: THREE.MeshStandardMaterial,
    deckFloorMat: THREE.MeshStandardMaterial,
    trimMat: THREE.MeshStandardMaterial,
    palette: ThemePalette
  ): void {
    const trampGroup = new THREE.Group();
    const trampZStart = 3.5;
    const trampZEnd = this.finishZ - 2.5;
    const trampLen = trampZStart - trampZEnd;
    const trampCenterZ = (trampZStart + trampZEnd) * 0.5;
    const trampW = this.trampolineWidth;
    const padWidth = 1.05;
    const matW = trampW - padWidth * 2;
    const matLen = trampLen - padWidth * 2;
    const ty = this.trampolineY;

    trampGroup.position.set(0, ty, trampCenterZ);

    const matTex = this.createTrampolineMatTexture();
    const matGeo = new THREE.BoxGeometry(matW, 0.16, matLen);
    const matMaterial = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      map: matTex,
      roughness: 0.78,
      metalness: 0.08,
    });
    this.trampolineMatMesh = new THREE.Mesh(matGeo, matMaterial);
    this.trampolineMatMesh.position.y = -0.08;
    this.trampolineMatMesh.receiveShadow = true;
    trampGroup.add(this.trampolineMatMesh);

    const padBlueMat = new THREE.MeshStandardMaterial({
      color: palette.trampPad1,
      emissive: palette.trampPad1,
      emissiveIntensity: 0.14,
      roughness: 0.55,
      metalness: 0.08,
    });
    const padAccentMat = new THREE.MeshStandardMaterial({
      color: palette.trampPad2,
      emissive: palette.trampPad2,
      emissiveIntensity: 0.14,
      roughness: 0.52,
      metalness: 0.12,
    });

    [-1, 1].forEach((side) => {
      const sidePad = new THREE.Mesh(
        new THREE.BoxGeometry(padWidth, 0.34, trampLen),
        padBlueMat
      );
      sidePad.position.set(side * (trampW * 0.5 - padWidth * 0.5), 0.02, 0);
      sidePad.receiveShadow = true;
      trampGroup.add(sidePad);

      const rail = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, trampLen + 0.4, 12),
        brushedAlloyMat
      );
      rail.rotation.x = Math.PI / 2;
      rail.position.set(side * (trampW * 0.5 + 0.12), -0.1, 0);
      trampGroup.add(rail);
    });

    [-1, 1].forEach((endSide) => {
      const endPad = new THREE.Mesh(
        new THREE.BoxGeometry(trampW, 0.34, padWidth),
        padAccentMat
      );
      endPad.position.set(0, 0.04, endSide * (trampLen * 0.5 - padWidth * 0.5));
      trampGroup.add(endPad);
    });

    const springRows = Math.max(12, Math.floor(matLen / 1.4));
    const springGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.62, 8);
    springGeo.rotateZ(Math.PI / 2);
    const springInst = new THREE.InstancedMesh(springGeo, brushedAlloyMat, springRows * 2);
    let sIdx = 0;
    for (let i = 0; i < springRows; i++) {
      const sz = -matLen * 0.48 + (i / (springRows - 1)) * (matLen * 0.96);
      [-1, 1].forEach((side) => {
        this.dummy.position.set(side * (matW * 0.5 + 0.28), -0.05, sz);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.set(1, 1, 1);
        this.dummy.updateMatrix();
        springInst.setMatrixAt(sIdx++, this.dummy.matrix);
      });
    }
    springInst.instanceMatrix.needsUpdate = true;
    springInst.computeBoundingSphere();
    trampGroup.add(springInst);

    const legDepth = Math.max(30, bridgeHeight * 1.1);
    const legGeo = new THREE.CylinderGeometry(0.24, 0.3, legDepth, 10);
    const legCountZ = Math.max(4, Math.floor(trampLen / 14));
    const legInst = new THREE.InstancedMesh(legGeo, darkSteelMat, legCountZ * 2);
    let lIdx = 0;
    for (let i = 0; i < legCountZ; i++) {
      const lz = -trampLen * 0.45 + (i / (legCountZ - 1)) * (trampLen * 0.9);
      [-1, 1].forEach((side) => {
        this.dummy.position.set(side * (trampW * 0.5 + 0.1), -legDepth * 0.5 - 0.1, lz);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.set(1, 1, 1);
        this.dummy.updateMatrix();
        legInst.setMatrixAt(lIdx++, this.dummy.matrix);
      });
    }
    legInst.instanceMatrix.needsUpdate = true;
    legInst.computeBoundingSphere();
    trampGroup.add(legInst);

    // TWO SIDE VIEWING PLATFORMS ("Plataformas Laterais da Torcida") flanking the trampoline
    const standInnerX = trampW * 0.5 + 0.85;
    const tierW = 1.8;
    const totalStandW = tierW * 2;
    const postCountZ = Math.max(6, Math.floor(trampLen / 4.0));
    const postGeo = new THREE.CylinderGeometry(0.055, 0.065, 0.92, 8);
    const postInst = new THREE.InstancedMesh(postGeo, darkSteelMat, postCountZ * 4);
    const standLegGeo = new THREE.BoxGeometry(0.55, legDepth, 0.55);
    const standLegInst = new THREE.InstancedMesh(standLegGeo, darkSteelMat, legCountZ * 4);
    let pIdx = 0;
    let slIdx = 0;

    [-1, 1].forEach((side) => {
      // Tier 1 (Front row deck at y = +0.28 relative to trampolineY)
      const tier1Slab = new THREE.Mesh(
        new THREE.BoxGeometry(tierW, 0.56, trampLen),
        deckFloorMat
      );
      tier1Slab.position.set(side * (standInnerX + tierW * 0.5), 0.0, 0);
      tier1Slab.receiveShadow = true;
      trampGroup.add(tier1Slab);

      // Tier 2 (Elevated second row deck at y = +0.92 relative to trampolineY)
      const tier2Slab = new THREE.Mesh(
        new THREE.BoxGeometry(tierW, 1.2, trampLen),
        deckFloorMat
      );
      tier2Slab.position.set(side * (standInnerX + tierW * 1.5), 0.32, 0);
      tier2Slab.receiveShadow = true;
      trampGroup.add(tier2Slab);

      // Dark steel structural under-chassis uniting both tiers
      const subChassis = new THREE.Mesh(
        new THREE.BoxGeometry(totalStandW - 0.16, 0.72, trampLen - 0.2),
        darkSteelMat
      );
      subChassis.position.set(side * (standInnerX + totalStandW * 0.5), -0.62, 0);
      trampGroup.add(subChassis);

      // Luminous inner curb trim facing the trampoline
      const innerCurb = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.16, trampLen),
        trimMat
      );
      innerCurb.position.set(side * (standInnerX + 0.06), 0.28, 0);
      trampGroup.add(innerCurb);

      // Front & Back Safety Handrail Top Bars
      const frontRailX = side * (standInnerX + 0.12);
      const backRailX = side * (standInnerX + totalStandW - 0.12);

      const frontRail = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.09, trampLen),
        brushedAlloyMat
      );
      frontRail.position.set(frontRailX, 1.16, 0);
      trampGroup.add(frontRail);

      const backRail = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.09, trampLen),
        brushedAlloyMat
      );
      backRail.position.set(backRailX, 1.80, 0);
      trampGroup.add(backRail);

      for (let i = 0; i < postCountZ; i++) {
        const pz = -trampLen * 0.48 + (i / (postCountZ - 1)) * (trampLen * 0.96);
        this.dummy.position.set(frontRailX, 0.72, pz);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.set(1, 1, 1);
        this.dummy.updateMatrix();
        postInst.setMatrixAt(pIdx++, this.dummy.matrix);

        this.dummy.position.set(backRailX, 1.36, pz);
        this.dummy.updateMatrix();
        postInst.setMatrixAt(pIdx++, this.dummy.matrix);
      }

      for (let i = 0; i < legCountZ; i++) {
        const lz = -trampLen * 0.45 + (i / (legCountZ - 1)) * (trampLen * 0.9);
        [standInnerX + 0.55, standInnerX + totalStandW - 0.55].forEach((lx) => {
          this.dummy.position.set(side * lx, -legDepth * 0.5 - 0.9, lz);
          this.dummy.rotation.set(0, 0, 0);
          this.dummy.scale.set(1, 1, 1);
          this.dummy.updateMatrix();
          standLegInst.setMatrixAt(slIdx++, this.dummy.matrix);
        });
      }
    });

    postInst.instanceMatrix.needsUpdate = true;
    standLegInst.instanceMatrix.needsUpdate = true;
    postInst.computeBoundingSphere();
    standLegInst.computeBoundingSphere();
    trampGroup.add(postInst, standLegInst);

    const trampLight = new THREE.PointLight(palette.trampLight, 1.4, trampLen * 0.9, 1.4);
    trampLight.position.set(0, 6.5, 0);
    trampGroup.add(trampLight);

    this.rootGroup.add(trampGroup);
  }

  private createTrampolineMatTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#0d1526';
    ctx.fillRect(0, 0, 512, 1024);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= 512; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 1024);
      ctx.stroke();
    }
    for (let y = 0; y <= 1024; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 10;
    ctx.strokeRect(24, 24, 464, 976);

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.42)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(256, 36);
    ctx.lineTo(256, 988);
    ctx.stroke();

    for (let cy = 128; cy < 1024; cy += 256) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(256, cy, 82, 0, Math.PI * 2);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAnisotropy;
    this.textures.push(tex);
    return tex;
  }

  public setVictoryBoost(active: boolean): void {
    this.portalIntensity = active ? 1.55 : 1.0;
  }

  public update(elapsed: number, dt = 0.016): void {
    if (this.trampolineMatMesh) {
      const k = 150;
      const damp = 9.5;
      const force = -k * this.trampolineBounceY - damp * this.trampolineBounceVel;
      this.trampolineBounceVel += force * dt;
      this.trampolineBounceY += this.trampolineBounceVel * dt;
      this.trampolineMatMesh.position.y = -0.08 + this.trampolineBounceY;
    }

    if (this.portalRingOuter && this.portalRingInner && this.portalCore) {
      this.portalRingOuter.rotation.z = elapsed * 0.45 * this.portalIntensity;
      this.portalRingInner.rotation.z = -elapsed * 0.85 * this.portalIntensity;
      const pulse = 0.16 + 0.05 * Math.sin(elapsed * 3.0);
      (this.portalCore.material as THREE.MeshBasicMaterial).opacity =
        this.portalIntensity > 1.2 ? 0.34 : pulse;
    }
    if (this.portalLight) {
      this.portalLight.intensity =
        (2.0 + 0.5 * Math.sin(elapsed * 2.5)) * this.portalIntensity;
    }

    if (this.cloudMesh && this.cloudItems.length > 0) {
      for (let i = 0; i < this.cloudItems.length; i++) {
        const c = this.cloudItems[i];
        let x = c.baseX + Math.sin(elapsed * 0.04 + c.phase) * 14 + elapsed * c.speed * 0.25;
        if (x > 130) x = -130 + ((x + 130) % 260);
        if (x < -130) x = 130 - ((-130 - x) % 260);
        const y = c.baseY + Math.sin(elapsed * 0.35 + c.phase) * 0.8;
        this.dummy.position.set(x, y, c.baseZ);
        this.dummy.rotation.set(0, c.phase + elapsed * 0.015, 0);
        this.dummy.scale.set(c.scaleX, c.scaleY, c.scaleZ);
        this.dummy.updateMatrix();
        this.cloudMesh.setMatrixAt(i, this.dummy.matrix);
      }
      this.cloudMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private createDeckGridTexture(
    bgHex = '#182234',
    gridStroke = 'rgba(56, 189, 248, 0.14)'
  ): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = gridStroke;
    ctx.lineWidth = 2;
    const step = 64;
    for (let i = 0; i <= 512; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
    for (let x = 0; x < 512; x += step) {
      for (let y = 0; y < 512; y += step) {
        if (((x + y) / step) % 2 === 0) {
          ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.anisotropy = this.maxAnisotropy;
    this.textures.push(tex);
    return tex;
  }

  public clear(): void {
    this.cloudMesh = null;
    this.cloudItems = [];
    this.trampolineMatMesh = null;
    this.portalRingOuter = null;
    this.portalRingInner = null;
    this.portalCore = null;
    this.portalLight = null;

    this.rootGroup.traverse((obj) => {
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
    this.textures.forEach((t) => t.dispose());
    this.textures = [];

    while (this.rootGroup.children.length > 0) {
      this.rootGroup.remove(this.rootGroup.children[0]);
    }
  }

  public dispose(): void {
    this.clear();
    this.scene.remove(this.rootGroup);
  }
}
