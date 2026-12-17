import * as THREE from 'three';
import { CharacterModelType, CharacterOutfitType, CompetitorRecord } from './types';

export interface CharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Mesh;
  headPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  shadowPlane: THREE.Mesh;
  signPivot: THREE.Group;
  signMesh: THREE.Mesh;
  signMat: THREE.MeshBasicMaterial;
  signTex: THREE.CanvasTexture | null;
  signNumber: string | null;
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  };
}

interface SharedCharacterGeos {
  torso: THREE.BufferGeometry;
  neckStud: THREE.BufferGeometry;
  belt: THREE.BufferGeometry;
  head: THREE.BufferGeometry;
  facePlane: THREE.BufferGeometry;
  cap: THREE.BufferGeometry;
  capBrim: THREE.BufferGeometry;
  armSleeve: THREE.BufferGeometry;
  handBlock: THREE.BufferGeometry;
  leg: THREE.BufferGeometry;
  shoe: THREE.BufferGeometry;
  frontBadgePlane: THREE.BufferGeometry;
  backBadgePlane: THREE.BufferGeometry;
  shadowPlane: THREE.BufferGeometry;
  earCone: THREE.BufferGeometry;
  earRound: THREE.BufferGeometry;
  braid: THREE.BufferGeometry;
  antennaStem: THREE.BufferGeometry;
  antennaTip: THREE.BufferGeometry;
  cape: THREE.BufferGeometry;
  jetpack: THREE.BufferGeometry;
  skirt: THREE.BufferGeometry;
  collar: THREE.BufferGeometry;
  signStick: THREE.BufferGeometry;
  signBoard: THREE.BufferGeometry;
}

function createBeveledBlockGeometry(
  w: number,
  h: number,
  d: number,
  bevel = 0.025
): THREE.BufferGeometry {
  const hw = Math.max(0.02, w * 0.5 - bevel);
  const hh = Math.max(0.02, h * 0.5 - bevel);
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, d - bevel * 2),
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createRobloxHeadGeometry(): THREE.BufferGeometry {
  const r = 0.21;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(r * 0.65, 0.0),
    new THREE.Vector2(r * 0.92, 0.03),
    new THREE.Vector2(r, 0.08),
    new THREE.Vector2(r, 0.34),
    new THREE.Vector2(r * 0.92, 0.40),
    new THREE.Vector2(r * 0.62, 0.435),
    new THREE.Vector2(0.0, 0.44),
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  geo.computeVertexNormals();
  return geo;
}

const MODEL_SKIN_COLORS: Record<CharacterModelType, number> = {
  menina_tranca: 0xfbd3b6,
  menino_bone: 0xf6c9a5,
  robozinho: 0xcbd5e1,
  gatinha: 0xffe4e6,
  ursinho: 0xb46936,
  alienigena: 0x84cc16,
  sereia: 0xfde2d2,
  pirata: 0xe8b48a,
};

export class CharacterManager {
  private scene: THREE.Scene;
  private maxAnisotropy: number;
  private rootGroup: THREE.Group;
  private sharedGeos: SharedCharacterGeos;
  private sharedPantsMat: THREE.MeshStandardMaterial;
  private sharedShoeMat: THREE.MeshStandardMaterial;
  private sharedWhiteMat: THREE.MeshStandardMaterial;
  private sharedGoldMat: THREE.MeshStandardMaterial;
  private sharedDarkMat: THREE.MeshStandardMaterial;
  private sharedFaceMat: THREE.MeshBasicMaterial;
  private sharedRobotFaceMat: THREE.MeshBasicMaterial;
  private sharedPirateFaceMat: THREE.MeshBasicMaterial;
  private sharedFaceTex: THREE.CanvasTexture;
  private sharedRobotFaceTex: THREE.CanvasTexture;
  private sharedPirateFaceTex: THREE.CanvasTexture;
  private sharedShadowMat: THREE.MeshBasicMaterial;
  private rigs = new Map<number, CharacterRig>();
  private skinMatCache = new Map<CharacterModelType, THREE.MeshStandardMaterial>();

  constructor(scene: THREE.Scene, maxAnisotropy = 4) {
    this.scene = scene;
    this.maxAnisotropy = maxAnisotropy;
    this.rootGroup = new THREE.Group();
    this.rootGroup.name = 'CompetitorsGroup';
    this.scene.add(this.rootGroup);

    this.sharedGeos = {
      torso: createBeveledBlockGeometry(0.56, 0.60, 0.30, 0.028),
      neckStud: new THREE.CylinderGeometry(0.095, 0.11, 0.08, 14),
      belt: createBeveledBlockGeometry(0.58, 0.07, 0.32, 0.012),
      head: createRobloxHeadGeometry(),
      facePlane: new THREE.PlaneGeometry(0.28, 0.24),
      cap: createBeveledBlockGeometry(0.42, 0.12, 0.42, 0.03),
      capBrim: createBeveledBlockGeometry(0.38, 0.04, 0.18, 0.015),
      armSleeve: createBeveledBlockGeometry(0.21, 0.38, 0.23, 0.022),
      handBlock: createBeveledBlockGeometry(0.19, 0.19, 0.20, 0.022),
      leg: createBeveledBlockGeometry(0.24, 0.46, 0.26, 0.022),
      shoe: createBeveledBlockGeometry(0.25, 0.11, 0.30, 0.018),
      frontBadgePlane: new THREE.PlaneGeometry(0.35, 0.31),
      backBadgePlane: new THREE.PlaneGeometry(0.56, 0.50), // Extra large back number for kids!
      shadowPlane: new THREE.CircleGeometry(0.42, 18),
      earCone: new THREE.ConeGeometry(0.09, 0.19, 8),
      earRound: new THREE.SphereGeometry(0.095, 12, 10),
      braid: new THREE.CylinderGeometry(0.055, 0.042, 0.36, 8),
      antennaStem: new THREE.CylinderGeometry(0.018, 0.018, 0.2, 6),
      antennaTip: new THREE.SphereGeometry(0.055, 10, 8),
      cape: createBeveledBlockGeometry(0.54, 0.64, 0.05, 0.015),
      jetpack: createBeveledBlockGeometry(0.42, 0.44, 0.16, 0.02),
      skirt: new THREE.CylinderGeometry(0.28, 0.42, 0.26, 12),
      collar: new THREE.TorusGeometry(0.22, 0.055, 8, 18),
      signStick: new THREE.CylinderGeometry(0.022, 0.022, 0.55, 6),
      signBoard: createBeveledBlockGeometry(0.56, 0.40, 0.04, 0.012),
    };

    this.sharedPantsMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.62,
      metalness: 0.06,
    });
    this.sharedShoeMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.78,
      metalness: 0.1,
    });
    this.sharedWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.45,
      metalness: 0.06,
    });
    this.sharedGoldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.2,
      roughness: 0.28,
      metalness: 0.65,
    });
    this.sharedDarkMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.5,
      metalness: 0.2,
    });

    this.sharedFaceTex = this.createRobloxFaceTexture('classic');
    this.sharedRobotFaceTex = this.createRobloxFaceTexture('robot');
    this.sharedPirateFaceTex = this.createRobloxFaceTexture('pirate');

    this.sharedFaceMat = new THREE.MeshBasicMaterial({
      map: this.sharedFaceTex,
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.sharedRobotFaceMat = new THREE.MeshBasicMaterial({
      map: this.sharedRobotFaceTex,
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.sharedPirateFaceMat = new THREE.MeshBasicMaterial({
      map: this.sharedPirateFaceTex,
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    this.sharedShadowMat = new THREE.MeshBasicMaterial({
      color: 0x020617,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
  }

  private getSkinMaterial(model: CharacterModelType): THREE.MeshStandardMaterial {
    const existing = this.skinMatCache.get(model);
    if (existing) return existing;
    const mat = new THREE.MeshStandardMaterial({
      color: MODEL_SKIN_COLORS[model] ?? 0xf7cf46,
      roughness: model === 'robozinho' ? 0.28 : 0.4,
      metalness: model === 'robozinho' ? 0.55 : 0.04,
    });
    this.skinMatCache.set(model, mat);
    return mat;
  }

  public syncRoster(competitors: CompetitorRecord[], activeId: number | null): void {
    this.clearRigs();
    const visibleWaiting = competitors
      .filter((c) => c.state === 'waiting' || c.id === activeId)
      .slice(0, 25);

    for (const comp of visibleWaiting) {
      this.ensureRig(comp);
    }
    this.layoutWaitingQueue(competitors, activeId);
  }

  public ensureRig(comp: CompetitorRecord): CharacterRig {
    const existing = this.rigs.get(comp.id);
    if (existing) return existing;

    const rig = this.createCharacterRig(comp, true);
    this.rigs.set(comp.id, rig);
    this.rootGroup.add(rig.root);
    return rig;
  }

  public createStandaloneRig(comp: CompetitorRecord, showBackNumber = false): CharacterRig {
    return this.createCharacterRig(comp, showBackNumber);
  }

  public getRig(id: number): CharacterRig | undefined {
    return this.rigs.get(id);
  }

  public detachRig(id: number): CharacterRig | null {
    const rig = this.rigs.get(id);
    if (!rig) return null;
    this.rootGroup.remove(rig.root);
    this.rigs.delete(id);
    return rig;
  }

  public removeRig(id: number): void {
    const rig = this.rigs.get(id);
    if (!rig) return;
    this.rootGroup.remove(rig.root);
    this.disposeRig(rig);
    this.rigs.delete(id);
  }

  public disposeRig(rig: CharacterRig): void {
    rig.disposables.geometries.forEach((g) => g.dispose());
    rig.disposables.materials.forEach((m) => m.dispose());
    rig.disposables.textures.forEach((t) => t.dispose());
    rig.signTex?.dispose();
    rig.signMat.dispose();
  }

  public setRigSign(rig: CharacterRig, favoriteNumber: string | null): void {
    if (!favoriteNumber) {
      rig.signPivot.visible = false;
      return;
    }
    rig.signPivot.visible = true;
    if (rig.signNumber === favoriteNumber) return;
    rig.signNumber = favoriteNumber;
    rig.signTex?.dispose();
    rig.signTex = this.createCheeringSignTexture(favoriteNumber);
    rig.signMat.map = rig.signTex;
    rig.signMat.needsUpdate = true;
  }

  public layoutWaitingQueue(competitors: CompetitorRecord[], activeId: number | null): void {
    const waiting = competitors.filter(
      (c) => c.state === 'waiting' && c.id !== activeId
    );
    const cols = 5;
    const spacingX = 1.02;
    const spacingZ = 1.12;

    for (let i = 0; i < waiting.length; i++) {
      const comp = waiting[i];
      if (i >= 24) {
        this.removeRig(comp.id);
        continue;
      }
      const rig = this.ensureRig(comp);
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = (col - (cols - 1) * 0.5) * spacingX;
      const z = 3.2 + row * spacingZ;
      rig.root.visible = true;
      rig.root.position.set(x, 0, z);
      rig.root.rotation.set(0, Math.PI, 0);
      rig.bodyPivot.rotation.set(0, 0, 0);
      rig.bodyPivot.position.set(0, 0, 0);
      rig.headPivot.rotation.set(0, 0, 0);
      rig.leftArmPivot.rotation.set(0, 0, 0.08);
      rig.rightArmPivot.rotation.set(0, 0, -0.08);
      rig.leftLegPivot.rotation.set(0, 0, 0);
      rig.rightLegPivot.rotation.set(0, 0, 0);
      rig.shadowPlane.visible = true;
      rig.signPivot.visible = false;
    }
  }

  private createCharacterRig(
    comp: CompetitorRecord,
    showBadges: boolean
  ): CharacterRig {
    const model: CharacterModelType = comp.model ?? 'menino_bone';
    const outfit: CharacterOutfitType = comp.outfit ?? 'heroi';

    const root = new THREE.Group();
    root.name = `RobloxCompetitor_${comp.numberLabel}`;

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    const disposables: CharacterRig['disposables'] = {
      geometries: [],
      materials: [],
      textures: [],
    };

    const skinMat = this.getSkinMaterial(model);

    // Determine outfit primary & pants colors
    let torsoColor = new THREE.Color(comp.colorHex);
    let accentColor = new THREE.Color(comp.accentHex);
    let pantsColor = new THREE.Color(0x1e293b);

    if (outfit === 'natal') {
      torsoColor = new THREE.Color(0xdc2626);
      accentColor = new THREE.Color(0x16a34a);
      pantsColor = new THREE.Color(0x991b1b);
    } else if (outfit === 'astronauta') {
      torsoColor = new THREE.Color(0xf8fafc);
      accentColor = new THREE.Color(comp.colorHex);
      pantsColor = new THREE.Color(0xe2e8f0);
    } else if (outfit === 'praia') {
      torsoColor = new THREE.Color(comp.colorHex);
      accentColor = new THREE.Color(0xfde047);
      pantsColor = new THREE.Color(0x0284c7);
    } else if (outfit === 'pijama') {
      torsoColor = new THREE.Color(comp.accentHex);
      accentColor = new THREE.Color(comp.colorHex);
      pantsColor = new THREE.Color(comp.accentHex);
    } else if (outfit === 'festa') {
      torsoColor = new THREE.Color(comp.colorHex);
      accentColor = new THREE.Color(0xfbbf24);
      pantsColor = new THREE.Color(comp.colorHex);
    }

    const suitMat = new THREE.MeshStandardMaterial({
      color: torsoColor,
      roughness: outfit === 'festa' ? 0.25 : 0.38,
      metalness: outfit === 'festa' || outfit === 'astronauta' ? 0.16 : 0.06,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      roughness: 0.32,
      metalness: 0.18,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: pantsColor,
      roughness: 0.58,
      metalness: 0.06,
    });
    disposables.materials.push(suitMat, accentMat, pantsMat);

    // Shadow grounding plane
    const shadowPlane = new THREE.Mesh(this.sharedGeos.shadowPlane, this.sharedShadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.018;
    root.add(shadowPlane);

    // Legs
    const leftLegPivot = new THREE.Group();
    leftLegPivot.position.set(-0.145, 0.56, 0);
    const leftLeg = new THREE.Mesh(
      this.sharedGeos.leg,
      outfit === 'praia' ? skinMat : pantsMat
    );
    leftLeg.position.y = -0.23;
    leftLeg.castShadow = true;
    const leftShoe = new THREE.Mesh(
      this.sharedGeos.shoe,
      outfit === 'pijama' ? this.sharedWhiteMat : accentMat
    );
    leftShoe.position.set(0, -0.505, 0.02);
    leftShoe.castShadow = true;
    leftLegPivot.add(leftLeg, leftShoe);
    bodyPivot.add(leftLegPivot);

    const rightLegPivot = new THREE.Group();
    rightLegPivot.position.set(0.145, 0.56, 0);
    const rightLeg = new THREE.Mesh(
      this.sharedGeos.leg,
      outfit === 'praia' ? skinMat : pantsMat
    );
    rightLeg.position.y = -0.23;
    rightLeg.castShadow = true;
    const rightShoe = new THREE.Mesh(
      this.sharedGeos.shoe,
      outfit === 'pijama' ? this.sharedWhiteMat : accentMat
    );
    rightShoe.position.set(0, -0.505, 0.02);
    rightShoe.castShadow = true;
    rightLegPivot.add(rightLeg, rightShoe);
    bodyPivot.add(rightLegPivot);

    // Torso
    const torso = new THREE.Mesh(this.sharedGeos.torso, suitMat);
    torso.position.y = 0.88;
    torso.castShadow = true;
    bodyPivot.add(torso);

    const belt = new THREE.Mesh(
      this.sharedGeos.belt,
      outfit === 'heroi' || outfit === 'natal' ? this.sharedGoldMat : this.sharedShoeMat
    );
    belt.position.y = 0.61;
    bodyPivot.add(belt);

    const neckStud = new THREE.Mesh(this.sharedGeos.neckStud, skinMat);
    neckStud.position.y = 1.21;
    bodyPivot.add(neckStud);

    // Outfit-specific 3D accessories
    let hasBackAccessory = false;
    if (outfit === 'heroi') {
      hasBackAccessory = true;
      const cape = new THREE.Mesh(this.sharedGeos.cape, accentMat);
      cape.position.set(0, 0.82, -0.185);
      cape.rotation.x = 0.12;
      cape.castShadow = true;
      bodyPivot.add(cape);
    } else if (outfit === 'astronauta') {
      hasBackAccessory = true;
      const pack = new THREE.Mesh(this.sharedGeos.jetpack, this.sharedWhiteMat);
      pack.position.set(0, 0.90, -0.19);
      pack.castShadow = true;
      bodyPivot.add(pack);
    } else if (outfit === 'festa') {
      const skirt = new THREE.Mesh(this.sharedGeos.skirt, accentMat);
      skirt.position.set(0, 0.56, 0);
      skirt.castShadow = true;
      bodyPivot.add(skirt);
    } else if (outfit === 'natal') {
      const collar = new THREE.Mesh(this.sharedGeos.collar, this.sharedWhiteMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 1.18, 0);
      bodyPivot.add(collar);
    } else if (outfit === 'praia') {
      const lei = new THREE.Mesh(this.sharedGeos.collar, accentMat);
      lei.rotation.x = Math.PI / 2;
      lei.position.set(0, 1.16, 0);
      bodyPivot.add(lei);
    }

    // Mermaid tail fin or cat tail on back if model is sereia/gatinha
    if (model === 'sereia') {
      const fin = new THREE.Mesh(this.sharedGeos.skirt, accentMat);
      fin.position.set(0, 0.45, 0);
      bodyPivot.add(fin);
    } else if (model === 'gatinha' || model === 'ursinho') {
      const tail = new THREE.Mesh(this.sharedGeos.earRound, accentMat);
      tail.position.set(0, 0.62, -0.19);
      bodyPivot.add(tail);
    }

    // Large Back Number + Front Number
    if (showBadges) {
      const numberTex = this.createNumberBadgeTexture(
        comp.numberLabel,
        comp.colorHex,
        comp.accentHex
      );
      const badgeMat = new THREE.MeshBasicMaterial({
        map: numberTex,
        transparent: true,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      disposables.textures.push(numberTex);
      disposables.materials.push(badgeMat);

      const frontBadge = new THREE.Mesh(this.sharedGeos.frontBadgePlane, badgeMat);
      frontBadge.position.set(0, 0.90, 0.16);
      bodyPivot.add(frontBadge);

      const backBadge = new THREE.Mesh(this.sharedGeos.backBadgePlane, badgeMat);
      backBadge.rotation.y = Math.PI;
      backBadge.position.set(0, 0.91, hasBackAccessory ? -0.285 : -0.17);
      bodyPivot.add(backBadge);
    }

    // Arms
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.395, 1.15, 0);
    const leftSleeve = new THREE.Mesh(
      this.sharedGeos.armSleeve,
      outfit === 'praia' ? skinMat : suitMat
    );
    leftSleeve.position.y = -0.16;
    leftSleeve.castShadow = true;
    const leftHand = new THREE.Mesh(this.sharedGeos.handBlock, skinMat);
    leftHand.position.y = -0.44;
    leftHand.castShadow = true;
    leftArmPivot.add(leftSleeve, leftHand);
    bodyPivot.add(leftArmPivot);

    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.395, 1.15, 0);
    const rightSleeve = new THREE.Mesh(
      this.sharedGeos.armSleeve,
      outfit === 'praia' ? skinMat : suitMat
    );
    rightSleeve.position.y = -0.16;
    rightSleeve.castShadow = true;
    const rightHand = new THREE.Mesh(this.sharedGeos.handBlock, skinMat);
    rightHand.position.y = -0.44;
    rightHand.castShadow = true;
    rightArmPivot.add(rightSleeve, rightHand);

    // Cheering Placard attached to right hand (visible in audience mode)
    const signPivot = new THREE.Group();
    signPivot.position.set(0, -0.46, 0.12);
    signPivot.rotation.x = Math.PI * 0.45;
    signPivot.visible = false;
    const signStick = new THREE.Mesh(this.sharedGeos.signStick, this.sharedWhiteMat);
    signStick.position.y = 0.25;
    const signMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const signMesh = new THREE.Mesh(this.sharedGeos.signBoard, signMat);
    signMesh.position.y = 0.56;
    signPivot.add(signStick, signMesh);
    rightArmPivot.add(signPivot);
    bodyPivot.add(rightArmPivot);

    // Head + Model-specific features
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.23, 0);

    const headMesh = new THREE.Mesh(this.sharedGeos.head, skinMat);
    headMesh.castShadow = true;
    headPivot.add(headMesh);

    const faceMat =
      model === 'robozinho'
        ? this.sharedRobotFaceMat
        : model === 'pirata'
        ? this.sharedPirateFaceMat
        : this.sharedFaceMat;
    const facePlane = new THREE.Mesh(this.sharedGeos.facePlane, faceMat);
    facePlane.position.set(0, 0.21, 0.212);
    headPivot.add(facePlane);

    this.attachModelHeadAccessories(model, headPivot, suitMat, accentMat);
    bodyPivot.add(headPivot);

    return {
      root,
      bodyPivot,
      torso,
      headPivot,
      leftArmPivot,
      rightArmPivot,
      leftLegPivot,
      rightLegPivot,
      shadowPlane,
      signPivot,
      signMesh,
      signMat,
      signTex: null,
      signNumber: null,
      disposables,
    };
  }

  private attachModelHeadAccessories(
    model: CharacterModelType,
    headPivot: THREE.Group,
    suitMat: THREE.MeshStandardMaterial,
    accentMat: THREE.MeshStandardMaterial
  ): void {
    switch (model) {
      case 'menina_tranca': {
        const hairTop = new THREE.Mesh(this.sharedGeos.cap, accentMat);
        hairTop.position.set(0, 0.42, 0);
        const leftBraid = new THREE.Mesh(this.sharedGeos.braid, accentMat);
        leftBraid.position.set(-0.23, 0.14, -0.04);
        leftBraid.rotation.z = 0.14;
        const rightBraid = new THREE.Mesh(this.sharedGeos.braid, accentMat);
        rightBraid.position.set(0.23, 0.14, -0.04);
        rightBraid.rotation.z = -0.14;
        headPivot.add(hairTop, leftBraid, rightBraid);
        break;
      }
      case 'menino_bone': {
        const capTop = new THREE.Mesh(this.sharedGeos.cap, suitMat);
        capTop.position.set(0, 0.42, 0);
        const capBrim = new THREE.Mesh(this.sharedGeos.capBrim, accentMat);
        capBrim.position.set(0, 0.37, 0.23);
        headPivot.add(capTop, capBrim);
        break;
      }
      case 'robozinho': {
        const stem = new THREE.Mesh(this.sharedGeos.antennaStem, this.sharedDarkMat);
        stem.position.set(0, 0.52, 0);
        const tip = new THREE.Mesh(this.sharedGeos.antennaTip, this.sharedGoldMat);
        tip.position.set(0, 0.64, 0);
        const earL = new THREE.Mesh(this.sharedGeos.earRound, accentMat);
        earL.position.set(-0.22, 0.22, 0);
        const earR = new THREE.Mesh(this.sharedGeos.earRound, accentMat);
        earR.position.set(0.22, 0.22, 0);
        headPivot.add(stem, tip, earL, earR);
        break;
      }
      case 'gatinha': {
        const earL = new THREE.Mesh(this.sharedGeos.earCone, accentMat);
        earL.position.set(-0.14, 0.47, 0);
        earL.rotation.z = 0.22;
        const earR = new THREE.Mesh(this.sharedGeos.earCone, accentMat);
        earR.position.set(0.14, 0.47, 0);
        earR.rotation.z = -0.22;
        headPivot.add(earL, earR);
        break;
      }
      case 'ursinho': {
        const earL = new THREE.Mesh(this.sharedGeos.earRound, suitMat);
        earL.position.set(-0.16, 0.44, 0);
        const earR = new THREE.Mesh(this.sharedGeos.earRound, suitMat);
        earR.position.set(0.16, 0.44, 0);
        headPivot.add(earL, earR);
        break;
      }
      case 'alienigena': {
        [-0.1, 0.1].forEach((ax) => {
          const stem = new THREE.Mesh(this.sharedGeos.antennaStem, accentMat);
          stem.position.set(ax, 0.52, 0);
          stem.rotation.z = -ax * 1.4;
          const orb = new THREE.Mesh(this.sharedGeos.antennaTip, this.sharedGoldMat);
          orb.position.set(ax * 1.3, 0.63, 0);
          headPivot.add(stem, orb);
        });
        break;
      }
      case 'sereia': {
        const hair = new THREE.Mesh(this.sharedGeos.cap, accentMat);
        hair.position.set(0, 0.42, 0);
        const crown = new THREE.Mesh(this.sharedGeos.earCone, this.sharedGoldMat);
        crown.position.set(0, 0.54, 0.08);
        headPivot.add(hair, crown);
        break;
      }
      case 'pirata': {
        const bandana = new THREE.Mesh(this.sharedGeos.cap, this.sharedDarkMat);
        bandana.position.set(0, 0.42, 0);
        const emblem = new THREE.Mesh(this.sharedGeos.earRound, this.sharedGoldMat);
        emblem.scale.set(0.65, 0.65, 0.4);
        emblem.position.set(0, 0.42, 0.21);
        headPivot.add(bandana, emblem);
        break;
      }
    }
  }

  private createRobloxFaceTexture(
    variant: 'classic' | 'robot' | 'pirate'
  ): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 256);

    if (variant === 'robot') {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(38, 78, 180, 72, 22);
      ctx.fill();

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(88, 114, 18, 0, Math.PI * 2);
      ctx.arc(168, 114, 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(128, 162, 28, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else {
      const drawEye = (cx: number, cy: number) => {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.ellipse(cx, cy, 17, 25, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx - 5, cy - 8, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx + 5, cy + 7, 3, 0, Math.PI * 2);
        ctx.fill();
      };

      drawEye(84, 112);
      if (variant === 'pirate') {
        // Pirate eye patch on right eye
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.ellipse(172, 112, 26, 28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(40, 82);
        ctx.lineTo(222, 128);
        ctx.stroke();
      } else {
        drawEye(172, 112);
      }

      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(64, 72);
      ctx.quadraticCurveTo(84, 62, 104, 72);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(152, 72);
      ctx.quadraticCurveTo(172, 62, 192, 72);
      ctx.stroke();

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(128, 146, 40, 0.22 * Math.PI, 0.78 * Math.PI);
      ctx.stroke();

      ctx.fillStyle = 'rgba(244, 63, 94, 0.26)';
      ctx.beginPath();
      ctx.ellipse(54, 148, 14, 9, 0, 0, Math.PI * 2);
      ctx.ellipse(202, 148, 14, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAnisotropy;
    return tex;
  }

  private createNumberBadgeTexture(
    label: string,
    bgHex: string,
    accentHex: string
  ): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 256);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(14, 24, 228, 208, 26);
    ctx.fill();

    ctx.lineWidth = 14;
    ctx.strokeStyle = accentHex;
    ctx.stroke();

    ctx.fillStyle = bgHex;
    ctx.fillRect(42, 36, 172, 16);

    ctx.fillStyle = '#0f172a';
    ctx.font = '900 132px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 140);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAnisotropy;
    return tex;
  }

  private createCheeringSignTexture(favoriteNumber: string): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 192;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#fef08a';
    ctx.fillRect(0, 0, 256, 192);

    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 16;
    ctx.strokeRect(8, 8, 240, 176);

    ctx.fillStyle = '#0f172a';
    ctx.font = '900 28px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('VAI', 128, 42);

    ctx.fillStyle = '#be123c';
    ctx.font = '900 84px Outfit, sans-serif';
    ctx.fillText(`#${favoriteNumber}`, 128, 122);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAnisotropy;
    return tex;
  }

  public clearRigs(): void {
    for (const id of Array.from(this.rigs.keys())) {
      this.removeRig(id);
    }
  }

  public dispose(): void {
    this.clearRigs();
    Object.values(this.sharedGeos).forEach((g) => g.dispose());
    for (const mat of this.skinMatCache.values()) {
      mat.dispose();
    }
    this.skinMatCache.clear();
    this.sharedPantsMat.dispose();
    this.sharedShoeMat.dispose();
    this.sharedWhiteMat.dispose();
    this.sharedGoldMat.dispose();
    this.sharedDarkMat.dispose();
    this.sharedFaceMat.dispose();
    this.sharedRobotFaceMat.dispose();
    this.sharedPirateFaceMat.dispose();
    this.sharedFaceTex.dispose();
    this.sharedRobotFaceTex.dispose();
    this.sharedPirateFaceTex.dispose();
    this.sharedShadowMat.dispose();
    this.scene.remove(this.rootGroup);
  }
}
