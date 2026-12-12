import { StepMemory, TileSide } from './types';

export class CollectiveMemory {
  private steps: StepMemory[] = [];
  public totalHits = 0;
  public totalFalls = 0;
  public furthestStepReached = -1;

  public reset(stepCount: number): void {
    this.steps = [];
    for (let i = 0; i < stepCount; i++) {
      this.steps.push({
        stepIndex: i,
        left: 'unknown',
        right: 'unknown',
        testedCount: 0,
      });
    }
    this.totalHits = 0;
    this.totalFalls = 0;
    this.furthestStepReached = -1;
  }

  public recordStepResult(stepIndex: number, side: TileSide, isSafe: boolean): void {
    const mem = this.steps[stepIndex];
    if (!mem) return;

    mem.testedCount++;
    if (isSafe) {
      this.totalHits++;
      if (side === 'left') {
        mem.left = 'safe';
        if (mem.right === 'unknown') mem.right = 'broken';
      } else {
        mem.right = 'safe';
        if (mem.left === 'unknown') mem.left = 'broken';
      }
      if (stepIndex > this.furthestStepReached) {
        this.furthestStepReached = stepIndex;
      }
    } else {
      this.totalFalls++;
      if (side === 'left') {
        mem.left = 'broken';
        if (mem.right === 'unknown') mem.right = 'safe';
      } else {
        mem.right = 'broken';
        if (mem.left === 'unknown') mem.left = 'safe';
      }
    }
  }

  public getStepMemory(stepIndex: number): StepMemory | undefined {
    return this.steps[stepIndex];
  }

  public getAllMemory(): StepMemory[] {
    return this.steps.map((s) => ({ ...s }));
  }

  public getDiscoveredCount(): number {
    let count = 0;
    for (const s of this.steps) {
      if (s.left !== 'unknown' || s.right !== 'unknown') count++;
    }
    return count;
  }
}
