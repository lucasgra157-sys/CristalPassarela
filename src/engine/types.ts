export type AIPersonality =
  | 'random'
  | 'observer'
  | 'smart'
  | 'hasty'
  | 'cautious'
  | 'lucky';

export type DifficultyLevel = 'easy' | 'normal' | 'hard' | 'extreme';

export type IntelligenceMode = 'random' | 'collective' | 'individual' | 'mixed';

export type CameraMode =
  | 'auto'
  | 'follow'
  | 'main'
  | 'side'
  | 'front'
  | 'suspense'
  | 'fall'
  | 'aerial'
  | 'victory';

export type ScenarioTheme =
  | 'kpop'
  | 'natal'
  | 'papel'
  | 'fundo_mar'
  | 'doces'
  | 'espaco'
  | 'princesas'
  | 'dinossauros'
  | 'cyber_abyss';

export const SCENARIO_LABELS: Record<ScenarioTheme, string> = {
  kpop: 'K-Pop',
  natal: 'Natal',
  papel: 'Animais de Papel',
  fundo_mar: 'Fundo do Mar',
  doces: 'Doces',
  espaco: 'Espaço',
  princesas: 'Princesas',
  dinossauros: 'Dinossauros',
  cyber_abyss: 'Abismo Cristalino',
};

export type CharacterModelType =
  | 'menina_tranca'
  | 'menino_bone'
  | 'robozinho'
  | 'gatinha'
  | 'ursinho'
  | 'alienigena'
  | 'sereia'
  | 'pirata';

export type CharacterOutfitType =
  | 'pijama'
  | 'natal'
  | 'praia'
  | 'astronauta'
  | 'heroi'
  | 'festa';

export const MODEL_LABELS: Record<CharacterModelType, string> = {
  menina_tranca: 'Menina de Trança',
  menino_bone: 'Menino de Boné',
  robozinho: 'Robôzinho',
  gatinha: 'Gatinha',
  ursinho: 'Ursinho',
  alienigena: 'Alienígena',
  sereia: 'Sereia',
  pirata: 'Pirata',
};

export const OUTFIT_LABELS: Record<CharacterOutfitType, string> = {
  pijama: 'Pijama',
  natal: 'Fantasia de Natal',
  praia: 'Roupa de Praia',
  astronauta: 'Uniforme de Astronauta',
  heroi: 'Capa de Herói',
  festa: 'Vestido de Festa',
};

export type PlatformImageMode = 'per_tile' | 'per_pair';

export type CompetitorState =
  | 'waiting'
  | 'approaching'
  | 'hesitating'
  | 'jumping'
  | 'landing'
  | 'falling'
  | 'celebrating'
  | 'eliminated'
  | 'audience'
  | 'winner';

export type TileSide = 'left' | 'right';

export type TileKnowledgeStatus = 'unknown' | 'safe' | 'broken';

export interface StepMemory {
  stepIndex: number;
  left: TileKnowledgeStatus;
  right: TileKnowledgeStatus;
  testedCount: number;
}

export interface AIParams {
  correctChance: number; // Base chance bias (0..1, 0.5 = fair)
  decisionTime: number; // Seconds spent deciding
  walkTime: number; // Seconds per step jump/walk
  reactionTime: number; // Delay before reacting to tile state
  hesitationProb: number; // 0..1 chance of double-look hesitation
  learnCapacity: number; // 0..1 chance of using collective/own memory
}

export interface CompetitorRecord {
  id: number;
  numberLabel: string;
  colorHex: string;
  accentHex: string;
  model: CharacterModelType;
  outfit: CharacterOutfitType;
  personality: AIPersonality;
  aiParams: AIParams;
  state: CompetitorState;
  currentStep: number; // -1 = start deck, 0..steps-1 = on bridge, steps = finish
  furthestStep: number;
  choices: { step: number; side: TileSide; safe: boolean }[];
  fallStyle: number;
}

export interface SimulationConfig {
  steps: 10 | 15 | 20 | 30 | 40 | 50;
  competitorCount: 5 | 10 | 20 | 50 | 100;
  bridgeWidth: number; // 4.5 .. 9.0
  bridgeHeight: number; // 35 .. 120
  stepDistance: number; // 2.8 .. 5.2
  difficulty: DifficultyLevel;
  intelligenceMode: IntelligenceMode;
  speedMultiplier: 0.5 | 1 | 2 | 4 | 8;
  suspenseTime: number; // seconds (0.4 .. 3.5)
  walkTime: number; // seconds (0.35 .. 1.6)
  fallTime: number; // seconds (1.2 .. 3.8)
  betweenDelay: number; // seconds (0.3 .. 2.5)
  autoContinue: boolean;
  cameraMode: CameraMode;
  seed: number;
  channelName: string;
  enableIntro: boolean;
  enableEnding: boolean;
  scenario: ScenarioTheme;
  platformImages: string[];
  platformImageMode: PlatformImageMode;
  billboardImages: string[];
}

export interface AudioSettings {
  muted: boolean;
  masterVolume: number;
  sfxVolume: number;
  musicVolume: number;
}

export interface SimulationSnapshot {
  round: number;
  attemptNumber: number;
  activeCompetitorId: number | null;
  activeCompetitorNumber: string;
  activeCompetitorColor: string;
  activePersonality: AIPersonality;
  remainingCount: number;
  eliminatedCount: number;
  totalCompetitors: number;
  currentStep: number; // 0-based or -1
  totalSteps: number;
  furthestStep: number;
  progressRatio: number; // 0..1
  phase: 'running' | 'victory_pause' | 'paused';
  winner: CompetitorRecord | null;
  calloutText: string;
  calloutTone: 'neutral' | 'suspense' | 'danger' | 'success' | 'victory';
  calloutKey: number;
  competitors: CompetitorRecord[];
  memory: StepMemory[];
  totalDiscovered: number;
  totalHits: number;
  totalFalls: number;
  activeCamera: CameraMode;
  overlayPhase: 'none' | 'intro' | 'ending';
  overlayProgress: number;
}

export const DEFAULT_CONFIG: SimulationConfig = {
  steps: 15,
  competitorCount: 20,
  bridgeWidth: 6.2,
  bridgeHeight: 68,
  stepDistance: 3.6,
  difficulty: 'normal',
  intelligenceMode: 'mixed',
  speedMultiplier: 1,
  suspenseTime: 1.5,
  walkTime: 0.72,
  fallTime: 2.3,
  betweenDelay: 0.9,
  autoContinue: true,
  cameraMode: 'auto',
  seed: 202612,
  channelName: 'SUPER PONTE KIDS',
  enableIntro: true,
  enableEnding: true,
  scenario: 'kpop',
  platformImages: [],
  platformImageMode: 'per_pair',
  billboardImages: [],
};

export const PERSONALITY_LABELS: Record<AIPersonality, string> = {
  random: 'Aleatório',
  observer: 'Observador',
  smart: 'Inteligente',
  hasty: 'Apressado',
  cautious: 'Cauteloso',
  lucky: 'Sortudo',
};

export const COMPETITOR_PALETTE: { suit: string; accent: string }[] = [
  { suit: '#0ea5e9', accent: '#bae6fd' },
  { suit: '#f43f5e', accent: '#fecdd3' },
  { suit: '#10b981', accent: '#a7f3d0' },
  { suit: '#f59e0b', accent: '#fde68a' },
  { suit: '#8b5cf6', accent: '#ddd6fe' },
  { suit: '#ec4899', accent: '#fbcfe8' },
  { suit: '#14b8a6', accent: '#99f6e4' },
  { suit: '#f97316', accent: '#fed7aa' },
  { suit: '#3b82f6', accent: '#bfdbfe' },
  { suit: '#eab308', accent: '#fef08a' },
  { suit: '#06b6d4', accent: '#a5f3fc' },
  { suit: '#ef4444', accent: '#fecaca' },
];

/**
 * Deterministic Mulberry32 PRNG so simulations & MP4 video exports
 * reproduce identically frame-by-frame.
 */
export class SeededRNG {
  private state: number;

  constructor(seed: number) {
    this.state = (seed >>> 0) || 1;
  }

  public next(): number {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  public range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  public int(min: number, maxInclusive: number): number {
    return Math.floor(this.range(min, maxInclusive + 1));
  }

  public pick<T>(arr: readonly T[]): T {
    return arr[Math.floor(this.next() * arr.length)];
  }
}
