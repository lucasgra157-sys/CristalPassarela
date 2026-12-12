import * as THREE from 'three';
import { SeededRNG, SimulationConfig } from './types';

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
    const deckTexture = this.createDeckGridTexture();
    const darkSteelMat = new THREE.MeshStandardMaterial({
      color: 0x1a2436,
      metalness: 0.85,
      roughness: 0.32,
    });
    const brushedAlloyMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.9,
      roughness: 0.2,
    });
    const deckFloorMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      map: deckTexture,
      metalness: 0.35,
      roughness: 0.62,
    });
    const cyanTrimMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.55,
      roughness: 0.28,
      metalness: 0.3,
    });
    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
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
      color: 0x38bdf8,
      emissive: 0x0284c7,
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
      color: 0xfde047,
      emissive: 0xf59e0b,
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
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.portalCore = new THREE.Mesh(new THREE.CircleGeometry(2.58, 48), coreMat);
    this.portalCore.position.y = 3.55;
    portalGroup.add(this.portalCore);

    this.portalLight = new THREE.PointLight(0x38bdf8, 2.6, 22, 1.5);
    this.portalLight.position.set(0, 3.6, 1.2);
    portalGroup.add(this.portalLight);

    finishGroup.add(portalGroup);
    this.rootGroup.add(finishGroup);

    // 5. DISTANT ARCHITECTURAL MONOLITHS IN THE ABYSS (InstancedMesh)
    const monolithCount = 34;
    const monolithGeo = new THREE.BoxGeometry(1, 1, 1);
    const monolithMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.55,
      roughness: 0.65,
    });
    const monolithInst = new THREE.InstancedMesh(
      monolithGeo,
      monolithMat,
      monolithCount
    );
    const beaconSlitMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.45,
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
      this.dummy.scale.set(w * 0.72, 0.4, d * 0.72);
      this.dummy.updateMatrix();
      slitInst.setMatrixAt(i, this.dummy.matrix);
    }
    monolithInst.instanceMatrix.needsUpdate = true;
    slitInst.instanceMatrix.needsUpdate = true;
    monolithInst.computeBoundingSphere();
    slitInst.computeBoundingSphere();
    this.rootGroup.add(monolithInst, slitInst);

    // 6. DEEP ABYSS VOLUMETRIC-STYLE DRIFTING CLOUDS (InstancedMesh)
    const cloudCount = 72;
    this.cloudItems = [];
    const cloudGeo = new THREE.DodecahedronGeometry(1, 1);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0x0c192c,
      emissiveIntensity: 0.45,
      roughness: 0.95,
      metalness: 0.0,
      transparent: true,
      opacity: 0.62,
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
    this.buildTrampoline(bridgeWidth, bridgeLength, bridgeHeight, darkSteelMat, brushedAlloyMat);

    // Abyss bottom mist glow plane below the trampoline
    const mistPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(460, bridgeLength + 260),
      new THREE.MeshBasicMaterial({
        color: 0x060b16,
        side: THREE.DoubleSide,
      })
    );
    mistPlane.rotation.x = -Math.PI / 2;
    mistPlane.position.set(0, -bridgeHeight * 1.35, -bridgeLength * 0.5);
    this.rootGroup.add(mistPlane);
  }

  private buildTrampoline(
    bridgeWidth: number,
    bridgeLength: number,
    bridgeHeight: number,
    darkSteelMat: THREE.MeshStandardMaterial,
    brushedAlloyMat: THREE.MeshStandardMaterial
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

    // Vibrant blue & orange safety pad perimeter cushions
    const padBlueMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0369a1,
      emissiveIntensity: 0.18,
      roughness: 0.55,
      metalness: 0.08,
    });
    const padAccentMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.18,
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
    const trampLight = new THREE.PointLight(0x38bdf8, 1.8, trampLen * 0.9, 1.4);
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

  private createDeckGridTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#182234';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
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
