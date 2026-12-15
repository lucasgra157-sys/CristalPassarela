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
}

const THEME_PALETTES: Record<ScenarioTheme, ThemePalette> = {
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
  candy_sky: {
    darkSteel: 0xf8fafc,
    brushedAlloy: 0xcbd5e1,
    deckBg: '#f1f5f9',
    deckGrid: 'rgba(244, 114, 182, 0.25)',
    trim: 0xf472b6,
    trimEmissive: 0xdb2777,
    gold: 0xfbbf24,
    goldEmissive: 0xf59e0b,
    monolith: 0xfde68a,
    beacon: 0xf472b6,
    cloud: 0xffffff,
    cloudEmissive: 0xe0f2fe,
    cloudOpacity: 0.88,
    abyssFloor: 0x38bdf8,
    trampPad1: 0xec4899,
    trampPad2: 0x34d399,
    trampLight: 0xf9a8d4,
    portalColor: 0xf472b6,
    portalEmissive: 0xdb2777,
  },
  lava_volcano: {
    darkSteel: 0x1c1917,
    brushedAlloy: 0x44403c,
    deckBg: '#1c1512',
    deckGrid: 'rgba(249, 115, 22, 0.22)',
    trim: 0xf97316,
    trimEmissive: 0xea580c,
    gold: 0xfacc15,
    goldEmissive: 0xca8a04,
    monolith: 0x292524,
    beacon: 0xef4444,
    cloud: 0x451a03,
    cloudEmissive: 0x7c2d12,
    cloudOpacity: 0.56,
    abyssFloor: 0x9a3412,
    trampPad1: 0xdc2626,
    trampPad2: 0xf59e0b,
    trampLight: 0xf97316,
    portalColor: 0xfb923c,
    portalEmissive: 0xea580c,
  },
  neon_arcade: {
    darkSteel: 0x1e1b4b,
    brushedAlloy: 0x4338ca,
    deckBg: '#16113a',
    deckGrid: 'rgba(232, 121, 249, 0.25)',
    trim: 0xe879f9,
    trimEmissive: 0xc026d3,
    gold: 0x22d3ee,
    goldEmissive: 0x0891b2,
    monolith: 0x171036,
    beacon: 0x22d3ee,
    cloud: 0x2e1065,
    cloudEmissive: 0x4c1d95,
    cloudOpacity: 0.58,
    abyssFloor: 0x0d061f,
    trampPad1: 0xc026d3,
    trampPad2: 0x06b6d4,
    trampLight: 0xe879f9,
    portalColor: 0xe879f9,
    portalEmissive: 0xa21caf,
  },
  space_galaxy: {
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

    const palette = THEME_PALETTES[config.scenario ?? 'cyber_abyss'];
    const rng = new SeededRNG(config.seed + 77);
    const { steps, bridgeWidth, bridgeHeight, stepDistance } = config;
    const bridgeLength = (steps + 1) * stepDistance;
    this.finishZ = -bridgeLength;
    this.trampolineY = -Math.max(12, Math.min(26, bridgeHeight * 0.34));
    this.trampolineBounceY = 0;
    this.trampolineBounceVel = 0;

    const railX = bridgeWidth * 0.56;
    const laneOffset = this.getLaneOffset(config);

    // Materials (varied roughness/metalness for architectural realism)
    const deckTexture = this.createDeckGridTexture(palette.deckBg, palette.deckGrid);
    const darkSteelMat = new THREE.MeshStandardMaterial({
      color: palette.darkSteel,
      metalness: config.scenario === 'candy_sky' ? 0.25 : 0.85,
      roughness: config.scenario === 'candy_sky' ? 0.45 : 0.32,
    });
    const brushedAlloyMat = new THREE.MeshStandardMaterial({
      color: palette.brushedAlloy,
      metalness: config.scenario === 'candy_sky' ? 0.35 : 0.9,
      roughness: config.scenario === 'candy_sky' ? 0.35 : 0.2,
    });
    const deckFloorMat = new THREE.MeshStandardMaterial({
      color: config.scenario === 'candy_sky' ? 0xffffff : 0x1e293b,
      map: deckTexture,
      metalness: 0.25,
      roughness: 0.62,
    });
    const cyanTrimMat = new THREE.MeshStandardMaterial({
      color: palette.trim,
      emissive: palette.trimEmissive,
      emissiveIntensity: 0.55,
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

    // 1. START PLATFORM (Monumental launch deck z = 0 .. +12)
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

    // Subtle start edge curb and lane guide strips
    const startEdge = new THREE.Mesh(
      new THREE.BoxGeometry(startDeckWidth, 0.14, 0.35),
      cyanTrimMat
    );
    startEdge.position.set(0, -0.02, -startDeckLen * 0.5 + 0.18);
    startGroup.add(startEdge);

    [-laneOffset, laneOffset].forEach((lx) => {
      const laneStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.04, 6.2),
        cyanTrimMat
      );
      laneStrip.position.set(lx, 0.015, -startDeckLen * 0.5 + 3.2);
      startGroup.add(laneStrip);
    });

    // Start deck side safety rails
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
        cyanTrimMat
      );
      glowStrip.position.set(gx > 0 ? gx - 0.24 : gx + 0.24, -0.22, -bridgeLength * 0.5);
      this.rootGroup.add(glowStrip);
    });

    // Instanced transverse struts and vertical cable hangers
    const strutCount = steps + 1;
    const strutGeo = new THREE.BoxGeometry(railX * 2 + 0.4, 0.22, 0.26);
    const strutInst = new THREE.InstancedMesh(strutGeo, darkSteelMat, strutCount);
    const hangerGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 8);
    const hangerInst = new THREE.InstancedMesh(hangerGeo, brushedAlloyMat, strutCount * 2);
    const markerGeo = new THREE.BoxGeometry(0.16, 0.42, 0.16);
    const markerInst = new THREE.InstancedMesh(markerGeo, cyanTrimMat, strutCount * 2);

    const towerHeight = Math.max(14, Math.min(28, bridgeLength * 0.26));
    let hIdx = 0;

    for (let i = 0; i < strutCount; i++) {
      const z = -((i + 0.5) * stepDistance);
      this.dummy.position.set(0, -0.78, z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      strutInst.setMatrixAt(i, this.dummy.matrix);

      // Compute catenary cable height at z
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
          cyanTrimMat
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

    // Catenary main suspension cables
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

    // Victory Portal Arch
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
      emissiveIntensity: 1.05,
      metalness: 0.7,
      roughness: 0.2,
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
      emissiveIntensity: 1.25,
      metalness: 0.6,
      roughness: 0.18,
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
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.portalCore = new THREE.Mesh(new THREE.CircleGeometry(2.58, 48), coreMat);
    this.portalCore.position.y = 3.55;
    portalGroup.add(this.portalCore);

    this.portalLight = new THREE.PointLight(palette.portalColor, 2.4, 22, 1.5);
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

    // 6. DEEP ABYSS VOLUMETRIC-STYLE DRIFTING CLOUDS (InstancedMesh)
    const cloudCount = 72;
    this.cloudItems = [];
    const cloudGeo = new THREE.DodecahedronGeometry(1, 1);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: palette.cloud,
      emissive: palette.cloudEmissive,
      emissiveIntensity: config.scenario === 'candy_sky' ? 0.25 : 0.45,
      roughness: 0.95,
      metalness: 0.0,
      transparent: true,
      opacity: palette.cloudOpacity,
      depthWrite: false,
    });
    this.cloudMesh = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);
    this.cloudMesh.frustumCulled = false;

    for (let i = 0; i < cloudCount; i++) {
      const item: CloudDriftItem = {
        baseX: rng.range(-120, 120),
        baseY: rng.range(-bridgeHeight * 1.1, -bridgeHeight * 0.35),
        baseZ: rng.range(35, -(bridgeLength + 50)),
        speed: rng.range(0.8, 2.4) * (rng.next() > 0.5 ? 1 : -1),
        scaleX: rng.range(10, 26),
        scaleY: rng.range(3.2, 7.5),
        scaleZ: rng.range(8, 22),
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

    // 7. GIANT SAFETY TRAMPOLINE ("CAMA ELÁSTICA") BELOW THE BRIDGE
    this.buildTrampoline(
      bridgeWidth,
      bridgeLength,
      bridgeHeight,
      darkSteelMat,
      brushedAlloyMat,
      palette
    );

    // Abyss bottom mist/lava/sky floor plane below the trampoline
    const mistPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(460, bridgeLength + 260),
      config.scenario === 'lava_volcano'
        ? new THREE.MeshStandardMaterial({
            color: 0xea580c,
            emissive: 0xc2410c,
            emissiveIntensity: 0.85,
            roughness: 0.45,
            side: THREE.DoubleSide,
          })
        : new THREE.MeshBasicMaterial({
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
    const monolithCount = 34;

    if (scenario === 'lava_volcano') {
      // Jagged volcanic basalt cones & glowing magma veins
      const coneGeo = new THREE.ConeGeometry(1, 1, 6);
      const coneMat = new THREE.MeshStandardMaterial({
        color: 0x292524,
        roughness: 0.85,
        metalness: 0.15,
      });
      const coneInst = new THREE.InstancedMesh(coneGeo, coneMat, monolithCount);
      const magmaCapGeo = new THREE.CylinderGeometry(0.35, 0.65, 0.5, 6);
      const magmaCapMat = new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 1.0,
        roughness: 0.35,
      });
      const capInst = new THREE.InstancedMesh(magmaCapGeo, magmaCapMat, monolithCount);

      for (let i = 0; i < monolithCount; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const distX = side * rng.range(bridgeWidth * 2.8, 88);
        const distZ = rng.range(25, -(bridgeLength + 45));
        const h = rng.range(bridgeHeight * 0.9, bridgeHeight * 2.0);
        const r = rng.range(5, 13);
        const topY = rng.range(-bridgeHeight * 0.18, 18);

        this.dummy.position.set(distX, topY - h * 0.5, distZ);
        this.dummy.rotation.set(0, rng.range(0, Math.PI), 0);
        this.dummy.scale.set(r, h, r);
        this.dummy.updateMatrix();
        coneInst.setMatrixAt(i, this.dummy.matrix);

        this.dummy.position.set(distX, topY - 0.8, distZ);
        this.dummy.scale.set(r * 0.45, 1.2, r * 0.45);
        this.dummy.updateMatrix();
        capInst.setMatrixAt(i, this.dummy.matrix);
      }
      coneInst.instanceMatrix.needsUpdate = true;
      capInst.instanceMatrix.needsUpdate = true;
      coneInst.computeBoundingSphere();
      capInst.computeBoundingSphere();
      this.rootGroup.add(coneInst, capInst);
      return;
    }

    if (scenario === 'candy_sky') {
      // Cheerful pastel candy pillars & giant floating lollipop spheres
      const stickGeo = new THREE.CylinderGeometry(0.55, 0.65, 1, 12);
      const stickMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.35,
      });
      const stickInst = new THREE.InstancedMesh(stickGeo, stickMat, monolithCount);
      const candyGeo = new THREE.SphereGeometry(1, 18, 16);
      const candyMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.25,
        metalness: 0.05,
      });
      const candyInst = new THREE.InstancedMesh(candyGeo, candyMat, monolithCount);
      const candyPalette = [0xf472b6, 0x34d399, 0xfbbf24, 0xa855f7, 0x38bdf8, 0xfb7185];
      const cCol = new THREE.Color();

      for (let i = 0; i < monolithCount; i++) {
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
      stickInst.computeBoundingSphere();
      candyInst.computeBoundingSphere();
      this.rootGroup.add(stickInst, candyInst);
      return;
    }

    if (scenario === 'space_galaxy') {
      // Twinkling starfield + floating ringed planets in space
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

    // Default Cyber Abyss & Neon Arcade monoliths
    const monolithGeo = new THREE.BoxGeometry(1, 1, 1);
    const monolithMat = new THREE.MeshStandardMaterial({
      color: palette.monolith,
      metalness: 0.55,
      roughness: 0.65,
    });
    const monolithInst = new THREE.InstancedMesh(monolithGeo, monolithMat, monolithCount);
    const beaconSlitMat = new THREE.MeshStandardMaterial({
      color: palette.beacon,
      emissive: palette.beacon,
      emissiveIntensity: scenario === 'neon_arcade' ? 0.95 : 0.45,
      roughness: 0.35,
    });
    const slitInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.18, 0.6, 0.18),
      beaconSlitMat,
      monolithCount
    );

    for (let i = 0; i < monolithCount; i++) {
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
      this.dummy.scale.set(w * 0.72, scenario === 'neon_arcade' ? 1.1 : 0.4, d * 0.72);
      this.dummy.updateMatrix();
      slitInst.setMatrixAt(i, this.dummy.matrix);
    }
    monolithInst.instanceMatrix.needsUpdate = true;
    slitInst.instanceMatrix.needsUpdate = true;
    monolithInst.computeBoundingSphere();
    slitInst.computeBoundingSphere();
    this.rootGroup.add(monolithInst, slitInst);
  }

  private buildTrampoline(
    bridgeWidth: number,
    bridgeLength: number,
    bridgeHeight: number,
    darkSteelMat: THREE.MeshStandardMaterial,
    brushedAlloyMat: THREE.MeshStandardMaterial,
    palette: ThemePalette
  ): void {
    const trampGroup = new THREE.Group();
    const trampZStart = 3.5;
    const trampZEnd = this.finishZ - 2.5;
    const trampLen = trampZStart - trampZEnd;
    const trampCenterZ = (trampZStart + trampZEnd) * 0.5;
    const trampW = Math.max(13, bridgeWidth * 2.5);
    const padWidth = 1.05;
    const matW = trampW - padWidth * 2;
    const matLen = trampLen - padWidth * 2;
    const ty = this.trampolineY;

    trampGroup.position.set(0, ty, trampCenterZ);

    // Elastic woven bounce mat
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

    // Vibrant scenario-themed safety pad perimeter cushions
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

    // Left & Right pads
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

    // Front & Back pads
    [-1, 1].forEach((endSide) => {
      const endPad = new THREE.Mesh(
        new THREE.BoxGeometry(trampW, 0.34, padWidth),
        padAccentMat
      );
      endPad.position.set(0, 0.04, endSide * (trampLen * 0.5 - padWidth * 0.5));
      trampGroup.add(endPad);
    });

    // Instanced metallic springs along the left & right edges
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

    // Structural support legs descending into the abyss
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

    // Subtle upward bounce illumination on trampoline surface
    const trampLight = new THREE.PointLight(palette.trampLight, 1.6, trampLen * 0.9, 1.4);
    trampLight.position.set(0, 6.5, 0);
    trampGroup.add(trampLight);

    this.rootGroup.add(trampGroup);
  }

  private createTrampolineMatTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d')!;

    // Dark elastic woven trampoline canvas
    ctx.fillStyle = '#0d1526';
    ctx.fillRect(0, 0, 512, 1024);

    // Woven grid texture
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

    // Bright center bounce lane stripes & safety circles
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 10;
    ctx.strokeRect(24, 24, 464, 976);

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(256, 36);
    ctx.lineTo(256, 988);
    ctx.stroke();

    for (let cy = 128; cy < 1024; cy += 256) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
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
      // Elastic trampoline mat spring oscillation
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
        this.portalIntensity > 1.2 ? 0.36 : pulse;
    }
    if (this.portalLight) {
      this.portalLight.intensity =
        (2.4 + 0.6 * Math.sin(elapsed * 2.5)) * this.portalIntensity;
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

  private createDeckGridTexture(bgHex = '#182234', gridStroke = 'rgba(56, 189, 248, 0.14)'): THREE.CanvasTexture {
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
