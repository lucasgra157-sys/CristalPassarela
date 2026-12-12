import {
  AIPersonality,
  AIParams,
  DifficultyLevel,
  IntelligenceMode,
  SeededRNG,
  StepMemory,
  TileSide,
} from './types';

export class CharacterAI {
  public static assignPersonality(
    index: number,
    mode: IntelligenceMode,
    rng: SeededRNG
  ): AIPersonality {
    if (mode === 'random') return 'random';
    if (mode === 'collective') return index % 2 === 0 ? 'observer' : 'smart';
    if (mode === 'individual') {
      const pool: AIPersonality[] = ['smart', 'hasty', 'cautious', 'lucky'];
      return pool[index % pool.length];
    }
    const mixedPool: AIPersonality[] = [
      'observer',
      'smart',
      'cautious',
      'hasty',
      'lucky',
      'random',
    ];
    return rng.pick(mixedPool);
  }

  public static buildAIParams(
    personality: AIPersonality,
    difficulty: DifficultyLevel,
    baseSuspense: number,
    baseWalk: number
  ): AIParams {
    // Difficulty adjusts luck/correctness bias & mistake probability
    const diffMod: Record<DifficultyLevel, { luck: number; learn: number }> = {
      easy: { luck: 0.14, learn: 0.12 },
      normal: { luck: 0.0, learn: 0.0 },
      hard: { luck: -0.08, learn: -0.14 },
      extreme: { luck: -0.15, learn: -0.28 },
    };
    const mod = diffMod[difficulty];

    switch (personality) {
      case 'random':
        return {
          correctChance: clamp01(0.5 + mod.luck),
          decisionTime: baseSuspense * 0.9,
          walkTime: baseWalk,
          reactionTime: 0.25,
          hesitationProb: 0.35,
          learnCapacity: 0.0,
        };
      case 'observer':
        return {
          correctChance: clamp01(0.52 + mod.luck),
          decisionTime: baseSuspense * 1.15,
          walkTime: baseWalk * 1.04,
          reactionTime: 0.2,
          hesitationProb: 0.45,
          learnCapacity: clamp01(0.92 + mod.learn),
        };
      case 'smart':
        return {
          correctChance: clamp01(0.58 + mod.luck),
          decisionTime: baseSuspense * 0.95,
          walkTime: baseWalk * 0.95,
          reactionTime: 0.14,
          hesitationProb: 0.25,
          learnCapacity: clamp01(0.98 + mod.learn),
        };
      case 'hasty':
        return {
          correctChance: clamp01(0.47 + mod.luck),
          decisionTime: baseSuspense * 0.48,
          walkTime: baseWalk * 0.78,
          reactionTime: 0.1,
          hesitationProb: 0.1,
          learnCapacity: clamp01(0.62 + mod.learn),
        };
      case 'cautious':
        return {
          correctChance: clamp01(0.54 + mod.luck),
          decisionTime: baseSuspense * 1.48,
          walkTime: baseWalk * 1.18,
          reactionTime: 0.32,
          hesitationProb: 0.78,
          learnCapacity: clamp01(0.88 + mod.learn),
        };
      case 'lucky':
        return {
          correctChance: clamp01(0.68 + mod.luck),
          decisionTime: baseSuspense * 0.85,
          walkTime: baseWalk * 0.92,
          reactionTime: 0.18,
          hesitationProb: 0.28,
          learnCapacity: clamp01(0.75 + mod.learn),
        };
    }
  }

  /**
   * Decides left or right tile using collective memory, personality learning capacity,
   * and simulated local probability.
   */
  public static chooseSide(
    aiParams: AIParams,
    intelligenceMode: IntelligenceMode,
    stepMemory: StepMemory | undefined,
    actualSafeSide: TileSide,
    rng: SeededRNG
  ): TileSide {
    const usesCollective =
      intelligenceMode !== 'random' && aiParams.learnCapacity > 0 && stepMemory;

    if (usesCollective && stepMemory) {
      const knowsLeftSafe = stepMemory.left === 'safe';
      const knowsRightSafe = stepMemory.right === 'safe';
      const knowsLeftBroken = stepMemory.left === 'broken';
      const knowsRightBroken = stepMemory.right === 'broken';

      // If memory knows the answer, apply learnCapacity (smart/observer almost always trust it)
      if ((knowsLeftSafe || knowsRightBroken) && rng.next() < aiParams.learnCapacity) {
        return 'left';
      }
      if ((knowsRightSafe || knowsLeftBroken) && rng.next() < aiParams.learnCapacity) {
        return 'right';
      }
    }

    // Unknown step: simulated probability
    const picksSafe = rng.next() < aiParams.correctChance;
    if (picksSafe) return actualSafeSide;
    return actualSafeSide === 'left' ? 'right' : 'left';
  }
}

function clamp01(v: number): number {
  return Math.max(0.08, Math.min(0.98, v));
}
