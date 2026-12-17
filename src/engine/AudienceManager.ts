import * as THREE from 'three';
import { AnimationManager } from './AnimationManager';
import { CharacterManager, CharacterRig } from './CharacterManager';
import {
  COMPETITOR_PALETTE,
  CharacterModelType,
  CharacterOutfitType,
  CompetitorRecord,
  SeededRNG,
} from './types';

export type AudienceReaction = 'watch' | 'cheer' | 'shock';

interface AudienceMember {
  rig: CharacterRig;
  targetPos: THREE.Vector3;
  targetYaw: number;
  phaseOffset: number;
  favoriteNumber: string;
  isFallenCompetitor: boolean;
  hasSign: boolean;
}

const MODELS: CharacterModelType[] = [
  'menina_tranca',
  'menino_bone',
  'robozinho',
  'gatinha',
  'ursinho',
  'alienigena',
  'sereia',
  'pirata',
];

const OUTFITS: CharacterOutfitType[] = [
  'pijama',
  'natal',
  'praia',
  'astronauta',
  'heroi',
  'festa',
];

export class AudienceManager {
  private scene: THREE.Scene;
  private charMgr: CharacterManager;
  private animMgr: AnimationManager;
  private rootGroup: THREE.Group;
  private members: AudienceMember[] = [];
  private seatSlots: { pos: THREE.Vector3; yaw: number }[] = [];
  private nextFallenSlotIdx = 0;

  private reaction: AudienceReaction = 'watch';
  private reactionTimer = 0;

  // Floating 3D reaction banner ("UHUU!" / "OOOH!")
  private bannerSprite: THREE.Sprite | null = null;
  private cheerBannerTex: THREE.CanvasTexture;
  private shockBannerTex: THREE.CanvasTexture;

  constructor(
    scene: THREE.Scene,
    charMgr: CharacterManager,
    animMgr: AnimationManager,
    maxAnisotropy = 4
  ) {
    this.scene = scene;
    this.charMgr = charMgr;
    this.animMgr = animMgr;
    this.rootGroup = new THREE.Group();
    this.rootGroup.name = 'TrampolineAudience';
    this.scene.add(this.rootGroup);

    this.cheerBannerTex = this.createBannerTexture('UHUU!!', '#22c55e', '#fef08a');
    this.shockBannerTex = this.createBannerTexture('OOOH!!', '#ef4444', '#ffffff');
    this.cheerBannerTex.anisotropy = maxAnisotropy;
    this.shockBannerTex.anisotropy = maxAnisotropy;
  }

  public build(
    trampolineY: number,
    standMetrics: { tier1X: number; tier2X: number; tier1Y: number; tier2Y: number },
    finishZ: number,
    seed: number,
    remainingNumbers: string[]
  ): void {
    this.clear();

    const rng = new SeededRNG(seed + 404);
    const { tier1X, tier2X, tier1Y, tier2Y } = standMetrics;
    const zStart = 1.6;
    const zEnd = finishZ + 1.4;
    const span = Math.max(12, zStart - zEnd);

    // Neat stadium rows lined up along both left and right viewing platforms
    this.seatSlots = [];
    const rowsPerSide = 10;
    // Fill front row (Tier 1) first so the initial audience lines up cleanly along both side platforms
    for (let r = 0; r < rowsPerSide; r++) {
      const z = zStart - (r / Math.max(1, rowsPerSide - 1)) * span;
      this.seatSlots.push({
        pos: new THREE.Vector3(-tier1X, tier1Y, z),
        yaw: Math.PI * 0.45,
      });
      this.seatSlots.push({
        pos: new THREE.Vector3(tier1X, tier1Y, z),
        yaw: -Math.PI * 0.45,
      });
    }
    // Elevated second row (Tier 2) on both side platforms (mostly filled as fallen runners join!)
    for (let r = 0; r < rowsPerSide; r++) {
      const z = zStart - (r / Math.max(1, rowsPerSide - 1)) * span - 0.55;
      this.seatSlots.push({
        pos: new THREE.Vector3(-tier2X, tier2Y, z),
        yaw: Math.PI * 0.47,
      });
      this.seatSlots.push({
        pos: new THREE.Vector3(tier2X, tier2Y, z),
        yaw: -Math.PI * 0.47,
      });
    }

    // Spawn 20 initial cheering spectators lined up cleanly along Row 1 of both side platforms
    const initialCount = Math.min(20, this.seatSlots.length);
    for (let i = 0; i < initialCount; i++) {
      const slot = this.seatSlots[i];
      const pal = COMPETITOR_PALETTE[(i + 3) % COMPETITOR_PALETTE.length];
      const fakeRecord: CompetitorRecord = {
        id: 1000 + i,
        numberLabel: '00',
        colorHex: pal.suit,
        accentHex: pal.accent,
        model: MODELS[Math.floor(rng.next() * MODELS.length)],
        outfit: OUTFITS[Math.floor(rng.next() * OUTFITS.length)],
        personality: 'random',
        aiParams: {
          correctChance: 0.5,
          decisionTime: 1,
          walkTime: 0.7,
          reactionTime: 0.3,
          hesitationProb: 0,
          learnCapacity: 0,
        },
        state: 'audience',
        currentStep: -1,
        furthestStep: -1,
        choices: [],
        fallStyle: 0,
      };

      const rig = this.charMgr.createStandaloneRig(fakeRecord, false);
      rig.root.position.copy(slot.pos);
      rig.root.rotation.set(0, slot.yaw, 0);
      this.rootGroup.add(rig.root);

      const favNum =
        remainingNumbers.length > 0
          ? remainingNumbers[i % remainingNumbers.length]
          : '01';
      const hasSign = i % 2 === 0;
      this.charMgr.setRigSign(rig, hasSign ? favNum : null);

      this.members.push({
        rig,
        targetPos: slot.pos.clone(),
        targetYaw: slot.yaw,
        phaseOffset: rng.range(0, Math.PI * 2),
        favoriteNumber: favNum,
        isFallenCompetitor: false,
        hasSign,
      });
    }

    this.nextFallenSlotIdx = initialCount;

    // Reaction floating banner sprite
    const spriteMat = new THREE.SpriteMaterial({
      map: this.cheerBannerTex,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    });
    this.bannerSprite = new THREE.Sprite(spriteMat);
    this.bannerSprite.position.set(0, trampolineY + 5.2, -span * 0.45);
    this.bannerSprite.scale.set(9.5, 4.2, 1);
    this.bannerSprite.visible = false;
    this.rootGroup.add(this.bannerSprite);
  }

  public admitFallenCompetitor(
    rig: CharacterRig,
    comp: CompetitorRecord,
    remainingNumbers: string[],
    rng: SeededRNG
  ): void {
    // Pick a seat slot; if capacity reached, replace oldest generic spectator first
    let seat: { pos: THREE.Vector3; yaw: number };
    if (this.nextFallenSlotIdx < this.seatSlots.length) {
      seat = this.seatSlots[this.nextFallenSlotIdx++];
    } else {
      const genericIdx = this.members.findIndex((m) => !m.isFallenCompetitor);
      if (genericIdx >= 0) {
        const old = this.members.splice(genericIdx, 1)[0];
        seat = { pos: old.targetPos.clone(), yaw: old.targetYaw };
        this.rootGroup.remove(old.rig.root);
        this.charMgr.disposeRig(old.rig);
      } else {
        // Keep max ~34 audience rigs on screen for smooth FPS
        const slot = this.seatSlots[comp.id % this.seatSlots.length];
        seat = {
          pos: slot.pos.clone().add(new THREE.Vector3(0, 0, rng.range(-0.9, 0.9))),
          yaw: slot.yaw,
        };
      }
    }

    // Re-parent the fallen competitor's existing Roblox rig into the trampoline audience!
    rig.bodyPivot.rotation.set(0, 0, 0);
    rig.bodyPivot.position.set(0, 0, 0);
    rig.headPivot.rotation.set(0, 0, 0);
    rig.leftLegPivot.rotation.set(0, 0, 0);
    rig.rightLegPivot.rotation.set(0, 0, 0);
    rig.shadowPlane.visible = true;
    this.rootGroup.add(rig.root);

    const favNum =
      remainingNumbers.length > 0
        ? remainingNumbers[Math.floor(rng.next() * remainingNumbers.length)]
        : comp.numberLabel;
    this.charMgr.setRigSign(rig, favNum);

    this.members.push({
      rig,
      targetPos: seat.pos.clone(),
      targetYaw: seat.yaw,
      phaseOffset: rng.range(0, Math.PI * 2),
      favoriteNumber: favNum,
      isFallenCompetitor: true,
      hasSign: true,
    });
  }

  public triggerReaction(
    type: 'cheer' | 'shock',
    focusZ?: number,
    duration = 1.65
  ): void {
    this.reaction = type;
    this.reactionTimer = duration;

    if (this.bannerSprite) {
      const mat = this.bannerSprite.material as THREE.SpriteMaterial;
      mat.map = type === 'cheer' ? this.cheerBannerTex : this.shockBannerTex;
      mat.opacity = 1;
      mat.needsUpdate = true;
      this.bannerSprite.visible = true;
      if (typeof focusZ === 'number') {
        this.bannerSprite.position.z = focusZ;
      }
    }
  }

  public update(
    dt: number,
    elapsed: number,
    trampolineY: number,
    remainingNumbers: string[],
    rng: SeededRNG
  ): void {
    if (this.reactionTimer > 0) {
      this.reactionTimer = Math.max(0, this.reactionTimer - dt);
      if (this.reactionTimer <= 0) {
        this.reaction = 'watch';
      }
    }

    if (this.bannerSprite) {
      if (this.reactionTimer > 0) {
        const alpha = Math.min(1, this.reactionTimer * 2.2);
        const mat = this.bannerSprite.material as THREE.SpriteMaterial;
        mat.opacity = alpha;
        this.bannerSprite.position.y =
          trampolineY + 5.0 + Math.sin(elapsed * 8) * 0.35;
      } else {
        this.bannerSprite.visible = false;
      }
    }

    const activeSet = new Set(remainingNumbers);

    for (let i = 0; i < this.members.length; i++) {
      const m = this.members[i];

      // Smoothly walk/glide fallen competitors from landing point to their audience seat
      m.rig.root.position.lerp(m.targetPos, Math.min(1, dt * 4.5));
      m.rig.root.rotation.y = THREE.MathUtils.lerp(
        m.rig.root.rotation.y,
        m.targetYaw,
        Math.min(1, dt * 5)
      );

      // Update favorite placard if their favorite competitor got eliminated
      if (
        m.hasSign &&
        remainingNumbers.length > 0 &&
        !activeSet.has(m.favoriteNumber)
      ) {
        m.favoriteNumber =
          remainingNumbers[Math.floor(rng.next() * remainingNumbers.length)];
        this.charMgr.setRigSign(m.rig, m.favoriteNumber);
      }

      if (this.reaction === 'cheer') {
        this.animMgr.applyAudienceCheer(m.rig, elapsed, m.phaseOffset);
      } else if (this.reaction === 'shock') {
        this.animMgr.applyAudienceShock(m.rig, elapsed, m.phaseOffset);
      } else {
        this.animMgr.applyAudienceWatch(m.rig, elapsed, m.phaseOffset);
      }
    }
  }

  private createBannerTexture(
    text: string,
    bgColor: string,
    textColor: string
  ): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 224;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 512, 224);

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(18, 18, 476, 188, 44);
    ctx.fill();

    ctx.lineWidth = 12;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.font = '900 96px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 118);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  public clear(): void {
    this.reaction = 'watch';
    this.reactionTimer = 0;
    this.nextFallenSlotIdx = 0;
    for (const m of this.members) {
      this.rootGroup.remove(m.rig.root);
      this.charMgr.disposeRig(m.rig);
    }
    this.members = [];
    this.seatSlots = [];
    if (this.bannerSprite) {
      (this.bannerSprite.material as THREE.Material).dispose();
      this.rootGroup.remove(this.bannerSprite);
      this.bannerSprite = null;
    }
  }

  public dispose(): void {
    this.clear();
    this.cheerBannerTex.dispose();
    this.shockBannerTex.dispose();
    this.scene.remove(this.rootGroup);
  }
}
