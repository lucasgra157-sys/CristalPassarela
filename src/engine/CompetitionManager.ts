import * as THREE from 'three';
import { AnimationManager } from './AnimationManager';
import { AudienceManager } from './AudienceManager';
import { AudioManager } from './AudioManager';
import { BillboardManager } from './BillboardManager';
import { BridgeGenerator } from './BridgeGenerator';
import { CameraManager } from './CameraManager';
import { CharacterAI } from './CharacterAI';
import { CharacterManager } from './CharacterManager';
import { CollectiveMemory } from './CollectiveMemory';
import { ParticleManager } from './ParticleManager';
import { PhysicsManager } from './PhysicsManager';
import { PlatformManager, PlatformTile } from './PlatformManager';
import {
  COMPETITOR_PALETTE,
  CharacterModelType,
  CharacterOutfitType,
  CompetitorRecord,
  DEFAULT_CONFIG,
  ScenarioTheme,
  SeededRNG,
  SimulationConfig,
  SimulationSnapshot,
  TileSide,
} from './types';

type RunnerPhase =
  | 'intro'
  | 'approaching'
  | 'hesitating'
  | 'jumping'
  | 'cracking'
  | 'falling'
  | 'finishing_walk'
  | 'celebrating'
  | 'ending'
  | 'between_delay';

const ALL_MODELS: CharacterModelType[] = [
  'menina_tranca',
  'menino_bone',
  'robozinho',
  'gatinha',
  'ursinho',
  'alienigena',
  'sereia',
  'pirata',
];

const ALL_OUTFITS: CharacterOutfitType[] = [
  'pijama',
  'natal',
  'praia',
  'astronauta',
  'heroi',
  'festa',
];

export class CompetitionManager {
  private config: SimulationConfig;
  private rng: SeededRNG;

  private bridgeGen: BridgeGenerator;
  private billboardMgr: BillboardManager;
  private platformMgr: PlatformManager;
  private charMgr: CharacterManager;
  private animMgr: AnimationManager;
  private audienceMgr: AudienceManager;
  private memory: CollectiveMemory;
  private physicsMgr: PhysicsManager;
  private particleMgr: ParticleManager;
  private cameraMgr: CameraManager;
  private audioMgr: AudioManager;

  private competitors: CompetitorRecord[] = [];
  private usedNumbers = new Set<number>();
  private round = 1;
  private attemptNumber = 0;
  private activeIdx = -1;
  private runnerPhase: RunnerPhase = 'between_delay';
  private phaseTimer = 0;
  private phaseDuration = 0.5;
  private totalElapsed = 0;
  private paused = false;
  private competitionPhase: 'running' | 'victory_pause' | 'paused' = 'running';

  // Active runner kinematic state
  private actorPos = new THREE.Vector3(0, 0, 2.2);
  private jumpStartPos = new THREE.Vector3();
  private jumpEndPos = new THREE.Vector3();
  private chosenSide: TileSide = 'left';
  private hesitatesExtra = false;
  private activeTile: PlatformTile | null = null;
  private lastCrackStage = 0;
  private fallVelY = 0;
  private fallDriftX = 0;
  private fallDriftZ = 0;
  private trampolineHits = 0;
  private winnerRecord: CompetitorRecord | null = null;
  private confettiBurstTimer = 0;
  private footstepAccum = 0;
  private introJinglePlayed = false;

  private calloutText = 'QUEM VAI CONSEGUIR?';
  private calloutTone: SimulationSnapshot['calloutTone'] = 'neutral';
  private calloutKey = 1;
  private onScenarioChange?: (scenario: ScenarioTheme) => void;

  constructor(
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    isSoftwareGl: boolean,
    maxAnisotropy: number,
    audioMgr: AudioManager,
    initialConfig: SimulationConfig = DEFAULT_CONFIG,
    onScenarioChange?: (scenario: ScenarioTheme) => void
  ) {
    this.config = { ...initialConfig };
    this.rng = new SeededRNG(this.config.seed);
    this.audioMgr = audioMgr;
    this.onScenarioChange = onScenarioChange;

    this.bridgeGen = new BridgeGenerator(scene, maxAnisotropy);
    this.billboardMgr = new BillboardManager(scene, maxAnisotropy);
    this.platformMgr = new PlatformManager(scene, isSoftwareGl, maxAnisotropy);
    this.charMgr = new CharacterManager(scene, maxAnisotropy);
    this.animMgr = new AnimationManager();
    this.audienceMgr = new AudienceManager(
      scene,
      this.charMgr,
      this.animMgr,
      maxAnisotropy
    );
    this.memory = new CollectiveMemory();
    this.physicsMgr = new PhysicsManager(scene, isSoftwareGl);
    this.particleMgr = new ParticleManager(scene);
    this.cameraMgr = new CameraManager(camera);

    this.startCompetition(true, false);
  }

  public async waitForAssetsReady(): Promise<void> {
    await Promise.all([
      this.platformMgr.waitForAssetsReady(),
      this.billboardMgr.waitForAssetsReady(),
    ]);
  }

  public getConfig(): SimulationConfig {
    return { ...this.config };
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (this.winnerRecord) {
      this.competitionPhase = paused ? 'paused' : 'victory_pause';
    } else {
      this.competitionPhase = paused ? 'paused' : 'running';
    }
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public applyConfig(partial: Partial<SimulationConfig>): void {
    const prev = this.config;
    const next = { ...this.config, ...partial };
    this.config = next;

    const geometryChanged =
      prev.steps !== next.steps ||
      prev.bridgeWidth !== next.bridgeWidth ||
      prev.bridgeHeight !== next.bridgeHeight ||
      prev.stepDistance !== next.stepDistance ||
      prev.scenario !== next.scenario;

    const rosterChanged =
      prev.competitorCount !== next.competitorCount ||
      prev.difficulty !== next.difficulty ||
      prev.intelligenceMode !== next.intelligenceMode;

    if (geometryChanged || rosterChanged) {
      this.startCompetition(geometryChanged, !geometryChanged);
      return;
    }

    if (
      prev.platformImages !== next.platformImages ||
      prev.platformImageMode !== next.platformImageMode
    ) {
      this.platformMgr.updateTileImages(next);
    }

    if (prev.billboardImages !== next.billboardImages) {
      this.billboardMgr.setCustomImages(next.billboardImages);
    }

    for (const c of this.competitors) {
      c.aiParams = CharacterAI.buildAIParams(
        c.personality,
        next.difficulty,
        next.suspenseTime,
        next.walkTime
      );
    }
  }

  public restartSameCourse(): void {
    this.round++;
    this.startCompetition(false, true);
  }

  public generateNewCourse(): void {
    this.round++;
    this.config.seed = (this.config.seed * 1664525 + 1013904223) >>> 0 || 123456;
    this.startCompetition(true, false);
  }

  private generateRandomUniqueNumbers(count: number): string[] {
    // Pool 1..99 shuffled deterministically so numbers are never in boring sequence
    const available: number[] = [];
    for (let n = 1; n <= 99; n++) {
      if (!this.usedNumbers.has(n)) available.push(n);
    }
    if (available.length < count) {
      this.usedNumbers.clear();
      available.length = 0;
      for (let n = 1; n <= Math.max(99, count + 20); n++) {
        available.push(n);
      }
    }

    // Fisher-Yates shuffle
    for (let i = available.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng.next() * (i + 1));
      const tmp = available[i];
      available[i] = available[j];
      available[j] = tmp;
    }

    const picked = available.slice(0, count);
    picked.forEach((n) => this.usedNumbers.add(n));
    return picked.map((n) => String(n).padStart(2, '0'));
  }

  private buildWaveCompetitors(count: number, idOffset: number): CompetitorRecord[] {
    const numbers = this.generateRandomUniqueNumbers(count);
    const wave: CompetitorRecord[] = [];
    for (let i = 0; i < count; i++) {
      const idxNum = idOffset + i;
      const palette =
        COMPETITOR_PALETTE[
          Math.floor(this.rng.next() * COMPETITOR_PALETTE.length)
        ];
      const model = ALL_MODELS[Math.floor(this.rng.next() * ALL_MODELS.length)];
      const outfit = ALL_OUTFITS[Math.floor(this.rng.next() * ALL_OUTFITS.length)];
      const personality = CharacterAI.assignPersonality(
        idxNum,
        this.config.intelligenceMode,
        this.rng
      );
      const aiParams = CharacterAI.buildAIParams(
        personality,
        this.config.difficulty,
        this.config.suspenseTime,
        this.config.walkTime
      );
      wave.push({
        id: idxNum + 1,
        numberLabel: numbers[i],
        colorHex: palette.suit,
        accentHex: palette.accent,
        model,
        outfit,
        personality,
        aiParams,
        state: 'waiting',
        currentStep: -1,
        furthestStep: -1,
        choices: [],
        fallStyle: idxNum % 4,
      });
    }
    return wave;
  }

  private getRemainingCompetitors(): CompetitorRecord[] {
    return this.competitors.filter(
      (c) => c.state !== 'eliminated' && c.state !== 'audience'
    );
  }

  private startCompetition(rebuildBridge: boolean, reuseSequence: boolean): void {
    this.rng = new SeededRNG(this.config.seed);
    this.usedNumbers.clear();
    this.physicsMgr.clear();
    this.particleMgr.clear();
    this.bridgeGen.setVictoryBoost(false);

    if (rebuildBridge) {
      this.onScenarioChange?.(this.config.scenario);
      this.bridgeGen.build(this.config);
      this.billboardMgr.build(
        this.bridgeGen.getFinishZ(),
        this.config.bridgeHeight,
        this.config.scenario
      );
    }
    this.platformMgr.generateCourse(this.config, reuseSequence);
    this.memory.reset(this.config.steps);

    this.competitors = this.buildWaveCompetitors(this.config.competitorCount, 0);

    this.attemptNumber = 0;
    this.activeIdx = -1;
    this.winnerRecord = null;
    this.competitionPhase = this.paused ? 'paused' : 'running';
    this.activeTile = null;
    this.introJinglePlayed = false;
    this.charMgr.syncRoster(this.competitors, null);

    const remainingNumbers = this.competitors.map((c) => c.numberLabel);
    this.audienceMgr.build(
      this.bridgeGen.getTrampolineY(),
      this.bridgeGen.getStandMetrics(),
      this.bridgeGen.getFinishZ(),
      this.config.seed,
      remainingNumbers
    );
    this.billboardMgr.setCustomImages(this.config.billboardImages);
    this.billboardMgr.update(
      this.totalElapsed,
      this.config.scenario,
      remainingNumbers.length,
      remainingNumbers[0] ?? '--',
      null
    );

    this.setCallout('QUEM VAI CONSEGUIR?', 'neutral');

    if (this.config.enableIntro) {
      this.actorPos.set(0, 0, 2.2);
      this.runnerPhase = 'intro';
      this.phaseTimer = 0;
      this.phaseDuration = 3.6;
    } else {
      this.beginNextCompetitor();
    }
    this.cameraMgr.snapTo(
      this.actorPos,
      this.getActiveCompetitor()?.state ?? 'waiting',
      this.config,
      this.bridgeGen.getFinishZ()
    );
  }

  public skipIntro(): void {
    if (this.runnerPhase !== 'intro') return;
    this.beginNextCompetitor();
  }

  private beginNextCompetitor(): void {
    let nextIdx = this.competitors.findIndex((c) => c.state === 'waiting');
    if (nextIdx === -1) {
      const wave = this.buildWaveCompetitors(
        this.config.competitorCount,
        this.competitors.length
      );
      this.competitors.push(...wave);
      nextIdx = this.competitors.findIndex((c) => c.state === 'waiting');
    }

    this.activeIdx = nextIdx;
    const comp = this.competitors[this.activeIdx];
    this.attemptNumber++;
    comp.state = 'approaching';
    comp.currentStep = -1;

    this.charMgr.layoutWaitingQueue(this.competitors, comp.id);
    const rig = this.charMgr.ensureRig(comp);
    rig.root.visible = true;
    this.actorPos.set(0, 0, 2.2);
    rig.root.position.copy(this.actorPos);
    rig.root.rotation.set(0, Math.PI, 0);

    this.runnerPhase = 'approaching';
    this.phaseTimer = 0;
    this.phaseDuration = Math.max(0.45, this.config.walkTime * 1.15);
    this.jumpStartPos.set(0, 0, 2.2);
    this.jumpEndPos.set(0, 0, -0.35);

    this.setCallout(
      this.attemptNumber === 1
        ? `COMPETIDOR #${comp.numberLabel} NA PONTE!`
        : `PRÓXIMO: #${comp.numberLabel}!`,
      'neutral'
    );
  }

  public getActiveCompetitor(): CompetitorRecord | null {
    if (this.activeIdx < 0 || this.activeIdx >= this.competitors.length) return null;
    return this.competitors[this.activeIdx];
  }

  public getActorZ(): number {
    return this.actorPos.z;
  }

  private setCallout(text: string, tone: SimulationSnapshot['calloutTone']): void {
    if (this.calloutText === text && this.calloutTone === tone) return;
    this.calloutText = text;
    this.calloutTone = tone;
    this.calloutKey++;
  }

  public step(rawDt: number, emitAudio = true): void {
    const visualDt = Math.min(rawDt, 0.05);
    const isOverlayPhase =
      this.runnerPhase === 'intro' || this.runnerPhase === 'ending';
    const dt = this.paused
      ? 0
      : isOverlayPhase
      ? visualDt
      : visualDt * this.config.speedMultiplier;

    this.totalElapsed += this.paused ? visualDt * 0.25 : dt;
    this.bridgeGen.update(this.totalElapsed, this.paused ? 0 : dt);
    this.platformMgr.update(this.paused ? 0 : dt, this.totalElapsed);
    this.physicsMgr.update(this.paused ? 0 : dt, this.bridgeGen.getTrampolineY());
    this.particleMgr.update(this.paused ? 0 : dt);

    if (!this.paused) {
      this.stepSimulation(dt, emitAudio);
    }

    const active = this.getActiveCompetitor();
    const remaining = this.getRemainingCompetitors();
    const remainingNumbers = remaining.map((c) => c.numberLabel);

    this.billboardMgr.update(
      this.totalElapsed,
      this.config.scenario,
      remaining.length,
      active?.numberLabel ?? '--',
      this.winnerRecord
    );

    this.audienceMgr.update(
      this.paused ? 0 : dt,
      this.totalElapsed,
      this.bridgeGen.getTrampolineY(),
      remainingNumbers,
      this.rng
    );

    this.cameraMgr.update(
      visualDt,
      this.totalElapsed,
      this.actorPos,
      active?.state ?? 'waiting',
      this.config,
      this.bridgeGen.getFinishZ()
    );
  }

  private stepSimulation(dt: number, emitAudio: boolean): void {
    const comp = this.getActiveCompetitor();

    for (let i = 0; i < this.competitors.length; i++) {
      const c = this.competitors[i];
      if (c.state === 'waiting' && c.id !== comp?.id) {
        const wRig = this.charMgr.getRig(c.id);
        if (wRig) this.animMgr.applyIdle(wRig, this.totalElapsed, c.id * 0.7);
      }
    }

    this.phaseTimer += dt;
    const progress = Math.min(1, this.phaseTimer / Math.max(0.001, this.phaseDuration));

    if (this.runnerPhase === 'intro') {
      if (!this.introJinglePlayed && emitAudio) {
        this.introJinglePlayed = true;
        this.audioMgr.playKidsIntroJingle();
      }
      if (progress >= 1) {
        this.beginNextCompetitor();
      }
      return;
    }

    if (this.runnerPhase === 'between_delay') {
      if (progress >= 1) {
        this.beginNextCompetitor();
      }
      return;
    }

    if (!comp) return;
    const rig = this.charMgr.getRig(comp.id);
    if (!rig) return;

    switch (this.runnerPhase) {
      case 'approaching': {
        this.actorPos.lerpVectors(this.jumpStartPos, this.jumpEndPos, progress);
        rig.root.position.copy(this.actorPos);
        rig.root.rotation.set(0, Math.PI, 0);
        this.animMgr.applyWalk(rig, this.totalElapsed, 1 / Math.max(0.5, this.config.walkTime));

        this.footstepAccum += dt;
        if (emitAudio && this.footstepAccum >= 0.26) {
          this.footstepAccum = 0;
          this.audioMgr.playFootstep();
        }

        if (progress >= 1) {
          this.enterHesitation(comp);
        }
        break;
      }

      case 'hesitating': {
        if (emitAudio) {
          this.audioMgr.updateSuspenseMusic(dt, true);
        }
        this.animMgr.applyHesitation(rig, progress, this.chosenSide, this.hesitatesExtra);

        if (progress >= 1) {
          if (emitAudio) this.audioMgr.updateSuspenseMusic(0, false);
          this.enterJump(comp);
        }
        break;
      }

      case 'jumping': {
        const nextStep = comp.currentStep + 1;
        const ease = progress < 0.5
          ? 2 * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 2) / 2;

        this.actorPos.lerpVectors(this.jumpStartPos, this.jumpEndPos, ease);
        this.actorPos.y = Math.sin(progress * Math.PI) * 0.92;
        rig.root.position.copy(this.actorPos);

        const dx = this.jumpEndPos.x - this.jumpStartPos.x;
        const dz = this.jumpEndPos.z - this.jumpStartPos.z;
        rig.root.rotation.set(0, Math.atan2(dx, dz), 0);
        this.animMgr.applyJump(rig, progress);

        if (progress >= 1) {
          this.actorPos.copy(this.jumpEndPos);
          this.actorPos.y = 0;
          rig.root.position.copy(this.actorPos);
          this.handleLanding(comp, nextStep, emitAudio);
        }
        break;
      }

      case 'cracking': {
        this.animMgr.applyIdle(rig, this.totalElapsed * 2.5, 0);
        rig.bodyPivot.position.y = -0.06;
        rig.headPivot.rotation.set(0.35, Math.sin(this.totalElapsed * 28) * 0.3, 0);

        const stage = progress < 0.35 ? 1 : progress < 0.72 ? 2 : 3;
        if (stage !== this.lastCrackStage && this.activeTile) {
          this.lastCrackStage = stage;
          this.platformMgr.setCrackingStage(this.activeTile, stage);
          this.particleMgr.spawnCrystalSparks(this.actorPos, 8, 0xfb7185, this.rng);
          if (emitAudio) this.audioMgr.playCrack(stage);
        }

        if (progress >= 1) {
          this.triggerShatterAndFall(comp, emitAudio);
        }
        break;
      }

      case 'falling': {
        const g = -23.0;
        const trampY = this.bridgeGen.getTrampolineY();
        this.fallVelY += g * dt;
        this.actorPos.x += this.fallDriftX * dt;
        this.actorPos.y += this.fallVelY * dt;
        this.actorPos.z += this.fallDriftZ * dt;

        if (this.actorPos.y <= trampY && this.fallVelY < 0) {
          this.actorPos.y = trampY;
          const impactSpeed = Math.abs(this.fallVelY);
          this.fallVelY = Math.max(9.5, impactSpeed * 0.68);
          this.trampolineHits++;
          const strength = Math.min(1.4, impactSpeed / 20);
          this.bridgeGen.triggerTrampolineBounce(strength);
          this.particleMgr.spawnCrystalSparks(
            this.actorPos,
            this.trampolineHits === 1 ? 18 : 8,
            this.trampolineHits === 1 ? 0x38bdf8 : 0xfbbf24,
            this.rng
          );
          if (emitAudio) {
            this.audioMgr.playTrampolineBounce(strength);
          }
          if (this.trampolineHits === 1) {
            this.setCallout('BOING! FOI PRA TORCIDA!', 'suspense');
          }
        }

        rig.root.position.copy(this.actorPos);
        this.animMgr.applyFall(rig, this.phaseTimer, comp.fallStyle);

        if (
          (progress >= 1 && this.trampolineHits >= 1) ||
          this.phaseTimer >= this.phaseDuration + 2.5
        ) {
          comp.state = 'audience';
          const detachedRig = this.charMgr.detachRig(comp.id);
          if (detachedRig) {
            const remainingNums = this.getRemainingCompetitors().map(
              (c) => c.numberLabel
            );
            this.audienceMgr.admitFallenCompetitor(
              detachedRig,
              comp,
              remainingNums,
              this.rng
            );
          }
          this.actorPos.set(0, 0, 2.2);
          this.runnerPhase = 'between_delay';
          this.phaseTimer = 0;
          this.phaseDuration = this.config.betweenDelay;
        }
        break;
      }

      case 'finishing_walk': {
        this.actorPos.lerpVectors(this.jumpStartPos, this.jumpEndPos, progress);
        rig.root.position.copy(this.actorPos);
        rig.root.rotation.set(0, Math.PI, 0);
        this.animMgr.applyWalk(rig, this.totalElapsed, 1.2);
        this.footstepAccum += dt;
        if (emitAudio && this.footstepAccum >= 0.24) {
          this.footstepAccum = 0;
          this.audioMgr.playFootstep();
        }

        if (progress >= 1) {
          this.triggerVictory(comp, emitAudio);
        }
        break;
      }

      case 'celebrating': {
        this.animMgr.applyCelebration(rig, this.totalElapsed);
        this.confettiBurstTimer -= dt;
        if (this.confettiBurstTimer <= 0) {
          this.confettiBurstTimer = 0.85;
          this.particleMgr.spawnVictoryConfetti(this.actorPos, 32, this.rng);
        }

        if (progress >= 1) {
          if (this.config.enableEnding) {
            this.runnerPhase = 'ending';
            this.phaseTimer = 0;
            this.phaseDuration = 5.5;
            if (emitAudio) {
              this.audioMgr.playKidsEndingJingle();
            }
          } else if (this.config.autoContinue) {
            this.round++;
            this.generateNewCourse();
          }
        }
        break;
      }

      case 'ending': {
        this.animMgr.applyCelebration(rig, this.totalElapsed);
        this.confettiBurstTimer -= dt;
        if (this.confettiBurstTimer <= 0) {
          this.confettiBurstTimer = 0.95;
          this.particleMgr.spawnVictoryConfetti(this.actorPos, 26, this.rng);
        }

        if (progress >= 1) {
          if (this.config.autoContinue) {
            this.round++;
            this.generateNewCourse();
          } else {
            this.phaseTimer = this.phaseDuration;
          }
        }
        break;
      }
    }
  }

  private enterHesitation(comp: CompetitorRecord): void {
    const nextStep = comp.currentStep + 1;
    if (nextStep >= this.config.steps) {
      comp.state = 'celebrating';
      this.runnerPhase = 'finishing_walk';
      this.phaseTimer = 0;
      this.phaseDuration = Math.max(0.8, this.config.walkTime * 1.8);
      this.jumpStartPos.copy(this.actorPos);
      this.jumpEndPos.set(0, 0, this.bridgeGen.getFinishZ() - 4.0);
      this.setCallout('ELE CONSEGUIU!', 'success');
      return;
    }

    comp.state = 'hesitating';
    this.runnerPhase = 'hesitating';
    this.phaseTimer = 0;

    const mem = this.memory.getStepMemory(nextStep);
    const actualSafe = this.platformMgr.getSafeSide(nextStep);
    this.chosenSide = CharacterAI.chooseSide(
      comp.aiParams,
      this.config.intelligenceMode,
      mem,
      actualSafe,
      this.rng
    );

    const alreadyKnown =
      this.config.intelligenceMode !== 'random' &&
      mem &&
      (mem.left !== 'unknown' || mem.right !== 'unknown') &&
      comp.aiParams.learnCapacity > 0.7;

    this.hesitatesExtra = !alreadyKnown && this.rng.next() < comp.aiParams.hesitationProb;

    const baseTime = comp.aiParams.decisionTime;
    this.phaseDuration = alreadyKnown
      ? Math.max(0.28, baseTime * 0.42)
      : Math.max(0.35, baseTime * (this.hesitatesExtra ? 1.25 : 0.92));

    this.setCallout(
      alreadyKnown ? 'CAMINHO CONHECIDO!' : 'ESCOLHA UMA PLATAFORMA!',
      'suspense'
    );
  }

  private enterJump(comp: CompetitorRecord): void {
    const nextStep = comp.currentStep + 1;
    const tile = this.platformMgr.getTile(nextStep, this.chosenSide);
    if (!tile) return;

    comp.state = 'jumping';
    this.activeTile = tile;
    this.runnerPhase = 'jumping';
    this.phaseTimer = 0;
    this.phaseDuration = Math.max(0.3, comp.aiParams.walkTime);
    this.jumpStartPos.copy(this.actorPos);
    this.jumpEndPos.set(tile.basePos.x, 0, tile.basePos.z);

    if (nextStep >= this.config.steps - 2) {
      this.setCallout('CUIDADO!', 'suspense');
    }
  }

  private handleLanding(
    comp: CompetitorRecord,
    stepIndex: number,
    emitAudio: boolean
  ): void {
    const tile = this.platformMgr.getTile(stepIndex, this.chosenSide);
    if (!tile) return;

    comp.currentStep = stepIndex;
    if (stepIndex > comp.furthestStep) comp.furthestStep = stepIndex;
    comp.choices.push({ step: stepIndex, side: this.chosenSide, safe: tile.isSafe });

    this.memory.recordStepResult(stepIndex, this.chosenSide, tile.isSafe);
    this.platformMgr.triggerLandingImpact(tile);

    if (tile.isSafe) {
      comp.state = 'landing';
      this.particleMgr.spawnCrystalSparks(this.actorPos, 10, 0x34d399, this.rng);
      this.audienceMgr.triggerReaction('cheer', this.actorPos.z, 1.35);
      if (emitAudio) {
        this.audioMgr.playGlassTap(true);
        this.audioMgr.playCrowdCheer();
      }

      if (stepIndex === this.config.steps - 1) {
        this.setCallout('ELE CONSEGUIU!', 'success');
      }
      this.enterHesitation(comp);
    } else if (tile.state === 'shattered') {
      this.triggerShatterAndFall(comp, emitAudio, true);
    } else {
      comp.state = 'landing';
      this.runnerPhase = 'cracking';
      this.phaseTimer = 0;
      this.phaseDuration = Math.max(0.24, comp.aiParams.reactionTime + 0.36);
      this.lastCrackStage = 0;
      this.setCallout('CUIDADO!', 'danger');
      if (emitAudio) this.audioMgr.playGlassTap(false);
    }
  }

  private triggerShatterAndFall(
    comp: CompetitorRecord,
    emitAudio: boolean,
    alreadyBroken = false
  ): void {
    if (!alreadyBroken) {
      if (this.activeTile) {
        this.platformMgr.shatterTile(this.activeTile);
        this.physicsMgr.spawnGlassShatter(this.activeTile, this.rng);
      }
      this.particleMgr.spawnCrystalSparks(this.actorPos, 24, 0x7dd3fc, this.rng);
    }

    comp.state = 'falling';
    this.runnerPhase = 'falling';
    this.phaseTimer = 0;
    this.phaseDuration = Math.max(2.6, this.config.fallTime + 0.55);
    this.trampolineHits = 0;
    this.fallVelY = -1.5;
    this.fallDriftX = this.rng.range(-0.85, 0.85);
    this.fallDriftZ = this.rng.range(-0.85, 0.85);

    this.audienceMgr.triggerReaction('shock', this.actorPos.z, 1.85);
    this.setCallout('PLATAFORMA QUEBRADA!', 'danger');
    if (emitAudio) {
      this.audioMgr.playShatter();
      this.audioMgr.playFallWhoosh();
      this.audioMgr.playCrowdOooh();
    }
  }

  private triggerVictory(comp: CompetitorRecord, emitAudio: boolean): void {
    comp.state = 'winner';
    comp.currentStep = this.config.steps;
    this.winnerRecord = comp;
    this.competitionPhase = 'victory_pause';
    this.runnerPhase = 'celebrating';
    this.phaseTimer = 0;
    this.phaseDuration = 5.5;
    this.confettiBurstTimer = 0.05;

    this.bridgeGen.setVictoryBoost(true);
    this.audienceMgr.triggerReaction('cheer', this.actorPos.z, 5.5);
    this.particleMgr.spawnVictoryConfetti(this.actorPos, 65, this.rng);
    this.setCallout('TEMOS UM VENCEDOR!', 'victory');

    if (emitAudio) {
      this.audioMgr.playVictoryFanfare();
      this.audioMgr.playCrowdCheer();
    }
  }

  public getSnapshot(): SimulationSnapshot {
    const active = this.getActiveCompetitor();
    const remainingCount = this.getRemainingCompetitors().length;
    const eliminatedCount = this.competitors.length - remainingCount;
    const currentStep = active ? Math.max(0, active.currentStep + 1) : 0;
    const progressRatio = active
      ? Math.max(0, Math.min(1, (active.currentStep + 1) / this.config.steps))
      : 0;

    const overlayPhase: SimulationSnapshot['overlayPhase'] =
      this.runnerPhase === 'intro'
        ? 'intro'
        : this.runnerPhase === 'ending'
        ? 'ending'
        : 'none';
    const overlayProgress =
      overlayPhase === 'none'
        ? 0
        : Math.min(1, this.phaseTimer / Math.max(0.001, this.phaseDuration));

    return {
      round: this.round,
      attemptNumber: this.attemptNumber,
      activeCompetitorId: active?.id ?? null,
      activeCompetitorNumber: active?.numberLabel ?? '--',
      activeCompetitorColor: active?.colorHex ?? '#38bdf8',
      activePersonality: active?.personality ?? 'random',
      remainingCount,
      eliminatedCount,
      totalCompetitors: this.competitors.length,
      currentStep,
      totalSteps: this.config.steps,
      furthestStep: Math.max(0, this.memory.furthestStepReached + 1),
      progressRatio,
      phase: this.competitionPhase,
      winner: this.winnerRecord ? { ...this.winnerRecord } : null,
      calloutText: this.calloutText,
      calloutTone: this.calloutTone,
      calloutKey: this.calloutKey,
      competitors: this.competitors.slice(0, 60).map((c) => ({ ...c })),
      memory: this.memory.getAllMemory(),
      totalDiscovered: this.memory.getDiscoveredCount(),
      totalHits: this.memory.totalHits,
      totalFalls: this.memory.totalFalls,
      activeCamera: this.cameraMgr.getResolvedMode(),
      overlayPhase,
      overlayProgress,
    };
  }

  public dispose(): void {
    this.bridgeGen.dispose();
    this.billboardMgr.dispose();
    this.audienceMgr.dispose();
    this.platformMgr.dispose();
    this.charMgr.dispose();
    this.physicsMgr.dispose();
    this.particleMgr.dispose();
  }
}
