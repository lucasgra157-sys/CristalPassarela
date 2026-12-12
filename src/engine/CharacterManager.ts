import * as THREE from 'three';
import { CompetitorRecord } from './types';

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
  disposables: { materials: THREE.Material[]; textures: THREE.Texture[] };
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
  badgePlane: THREE.BufferGeometry;
  shadowPlane: THREE.BufferGeometry;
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
  // Classic Roblox rounded cylinder head profile via LatheGeometry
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
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.computeVertexNormals();
  return geo;
}

export class CharacterManager {
  private scene: THREE.Scene;
  private maxAnisotropy: number;
  private rootGroup: THREE.Group;
  private sharedGeos: SharedCharacterGeos;
  private sharedSkinMat: THREE.MeshStandardMaterial;
  private sharedPantsMat: THREE.MeshStandardMaterial;
  private sharedShoeMat: THREE.MeshStandardMaterial;
  private sharedFaceMat: THREE.MeshBasicMaterial;
  private sharedFaceTex: THREE.CanvasTexture;
  private sharedShadowMat: THREE.MeshBasicMaterial;
  private rigs = new Map<number, CharacterRig>();

  constructor(scene: THREE.Scene, maxAnisotropy = 4) {
    this.scene = scene;
    this.maxAnisotropy = maxAnisotropy;
    this.rootGroup = new THREE.Group();
    this.rootGroup.name = 'CompetitorsGroup';
    this.scene.add(this.rootGroup);

    this.sharedGeos = {
      torso: createBeveledBlockGeometry(0.56, 0.60, 0.30, 0.028),
      neckStud: new THREE.CylinderGeometry(0.095, 0.11, 0.08, 16),
      belt: createBeveledBlockGeometry(0.58, 0.07, 0.32, 0.012),
      head: createRobloxHeadGeometry(),
      facePlane: new THREE.PlaneGeometry(0.28, 0.24),
      cap: createBeveledBlockGeometry(0.42, 0.12, 0.42, 0.03),
      capBrim: createBeveledBlockGeometry(0.38, 0.04, 0.18, 0.015),
      armSleeve: createBeveledBlockGeometry(0.21, 0.38, 0.23, 0.022),
      handBlock: createBeveledBlockGeometry(0.19, 0.19, 0.20, 0.022),
      leg: createBeveledBlockGeometry(0.24, 0.46, 0.26, 0.022),
      shoe: createBeveledBlockGeometry(0.25, 0.11, 0.30, 0.018),
      badgePlane: new THREE.PlaneGeometry(0.36, 0.32),
      shadowPlane: new THREE.CircleGeometry(0.42, 20),
    };

    // Classic glossy plastic Roblox toy finish
    this.sharedSkinMat = new THREE.MeshStandardMaterial({
      color: 0xf7cf46, // Iconic warm Roblox toy yellow
      roughness: 0.36,
      metalness: 0.04,
    });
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

    this.sharedFaceTex = this.createRobloxFaceTexture();
    this.sharedFaceMat = new THREE.MeshBasicMaterial({
      map: this.sharedFaceTex,
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    this.sharedShadowMat = new THREE.MeshBasicMaterial({
      color: 0x020617,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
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

    const rig = this.createCharacterRig(comp);
    this.rigs.set(comp.id, rig);
    this.rootGroup.add(rig.root);
    return rig;
  }

  public getRig(id: number): CharacterRig | undefined {
    return this.rigs.get(id);
  }

  public removeRig(id: number): void {
    const rig = this.rigs.get(id);
    if (!rig) return;
    this.rootGroup.remove(rig.root);
    rig.disposables.materials.forEach((m) => m.dispose());
    rig.disposables.textures.forEach((t) => t.dispose());
    this.rigs.delete(id);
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
    }
  }

  private createCharacterRig(comp: CompetitorRecord): CharacterRig {
    const root = new THREE.Group();
    root.name = `RobloxCompetitor_${comp.numberLabel}`;

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    const suitMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(comp.colorHex),
      roughness: 0.35,
      metalness: 0.08,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(comp.accentHex),
      roughness: 0.3,
      metalness: 0.18,
    });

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

    // Contact shadow grounding plane
    const shadowPlane = new THREE.Mesh(this.sharedGeos.shadowPlane, this.sharedShadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.018;
    root.add(shadowPlane);

    // Blocky Roblox Legs (bottom of shoes sit flush at y = 0)
    const leftLegPivot = new THREE.Group();
    leftLegPivot.position.set(-0.145, 0.56, 0);
    const leftLeg = new THREE.Mesh(this.sharedGeos.leg, this.sharedPantsMat);
    leftLeg.position.y = -0.23;
    leftLeg.castShadow = true;
    const leftShoe = new THREE.Mesh(this.sharedGeos.shoe, accentMat);
    leftShoe.position.set(0, -0.505, 0.02);
    leftShoe.castShadow = true;
    leftLegPivot.add(leftLeg, leftShoe);
    bodyPivot.add(leftLegPivot);

    const rightLegPivot = new THREE.Group();
    rightLegPivot.position.set(0.145, 0.56, 0);
    const rightLeg = new THREE.Mesh(this.sharedGeos.leg, this.sharedPantsMat);
    rightLeg.position.y = -0.23;
    rightLeg.castShadow = true;
    const rightShoe = new THREE.Mesh(this.sharedGeos.shoe, accentMat);
    rightShoe.position.set(0, -0.505, 0.02);
    rightShoe.castShadow = true;
    rightLegPivot.add(rightLeg, rightShoe);
    bodyPivot.add(rightLegPivot);

    // Blocky Roblox Torso
    const torso = new THREE.Mesh(this.sharedGeos.torso, suitMat);
    torso.position.y = 0.88;
    torso.castShadow = true;
    bodyPivot.add(torso);

    const belt = new THREE.Mesh(this.sharedGeos.belt, this.sharedShoeMat);
    belt.position.y = 0.61;
    bodyPivot.add(belt);

    const neckStud = new THREE.Mesh(this.sharedGeos.neckStud, this.sharedSkinMat);
    neckStud.position.y = 1.21;
    bodyPivot.add(neckStud);

    // Front & Back Competitor Number Plates on Blocky Torso
    const frontBadge = new THREE.Mesh(this.sharedGeos.badgePlane, badgeMat);
    frontBadge.position.set(0, 0.90, 0.155);
    bodyPivot.add(frontBadge);

    const backBadge = new THREE.Mesh(this.sharedGeos.badgePlane, badgeMat);
    backBadge.rotation.y = Math.PI;
    backBadge.position.set(0, 0.90, -0.155);
    bodyPivot.add(backBadge);

    // Blocky Roblox Arms (short sleeves + yellow block hands)
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.395, 1.15, 0);
    const leftSleeve = new THREE.Mesh(this.sharedGeos.armSleeve, suitMat);
    leftSleeve.position.y = -0.16;
    leftSleeve.castShadow = true;
    const leftHand = new THREE.Mesh(this.sharedGeos.handBlock, this.sharedSkinMat);
    leftHand.position.y = -0.44;
    leftHand.castShadow = true;
    leftArmPivot.add(leftSleeve, leftHand);
    bodyPivot.add(leftArmPivot);

    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.395, 1.15, 0);
    const rightSleeve = new THREE.Mesh(this.sharedGeos.armSleeve, suitMat);
    rightSleeve.position.y = -0.16;
    rightSleeve.castShadow = true;
    const rightHand = new THREE.Mesh(this.sharedGeos.handBlock, this.sharedSkinMat);
    rightHand.position.y = -0.44;
    rightHand.castShadow = true;
    rightArmPivot.add(rightSleeve, rightHand);
    bodyPivot.add(rightArmPivot);

    // Classic Roblox Cylindrical Head + Expressive Toy Face + Cap
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.23, 0);

    const headMesh = new THREE.Mesh(this.sharedGeos.head, this.sharedSkinMat);
    headMesh.castShadow = true;
    headPivot.add(headMesh);

    const facePlane = new THREE.Mesh(this.sharedGeos.facePlane, this.sharedFaceMat);
    facePlane.position.set(0, 0.21, 0.212);
    headPivot.add(facePlane);

    // Stylish matching Roblox cap (alternating forward/backward per competitor for fun variety)
    const capTop = new THREE.Mesh(this.sharedGeos.cap, suitMat);
    capTop.position.set(0, 0.42, 0);
    capTop.castShadow = true;
    const capBrim = new THREE.Mesh(this.sharedGeos.capBrim, accentMat);
    const backwardCap = comp.id % 3 === 0;
    capBrim.position.set(0, 0.37, backwardCap ? -0.23 : 0.23);
    headPivot.add(capTop, capBrim);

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
      disposables: {
        materials: [suitMat, accentMat, badgeMat],
        textures: [numberTex],
      },
    };
  }

  private createRobloxFaceTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 256);

    // Expressive Roblox-style eyes with glossy highlights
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
    drawEye(172, 112);

    // Friendly eyebrows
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

    // Cheerful classic toy smile
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(128, 146, 40, 0.22 * Math.PI, 0.78 * Math.PI);
    ctx.stroke();

    // Subtle rosy cheeks
    ctx.fillStyle = 'rgba(244, 63, 94, 0.25)';
    ctx.beginPath();
    ctx.ellipse(54, 148, 14, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(202, 148, 14, 9, 0, 0, Math.PI * 2);
    ctx.fill();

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
    ctx.roundRect(22, 42, 212, 172, 22);
    ctx.fill();

    ctx.lineWidth = 10;
    ctx.strokeStyle = accentHex;
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = '900 108px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 134);

    ctx.fillStyle = bgHex;
    ctx.fillRect(58, 54, 140, 12);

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
    this.sharedSkinMat.dispose();
    this.sharedPantsMat.dispose();
    this.sharedShoeMat.dispose();
    this.sharedFaceMat.dispose();
    this.sharedFaceTex.dispose();
    this.sharedShadowMat.dispose();
    this.scene.remove(this.rootGroup);
  }
}
