import * as THREE from 'three';
import { CharacterRig } from './CharacterManager';

export class AnimationManager {
  public applyWalk(rig: CharacterRig, phase: number, speedFactor = 1): void {
    const swing = Math.sin(phase * 9.5 * speedFactor);
    const bob = Math.abs(Math.cos(phase * 9.5 * speedFactor)) * 0.06;

    rig.bodyPivot.position.y = bob;
    rig.bodyPivot.rotation.set(0.08, 0, Math.sin(phase * 4.75) * 0.03);
    rig.headPivot.rotation.set(-0.04, Math.sin(phase * 4.75) * 0.06, 0);

    rig.leftLegPivot.rotation.set(swing * 0.68, 0, 0);
    rig.rightLegPivot.rotation.set(-swing * 0.68, 0, 0);
    rig.leftArmPivot.rotation.set(-swing * 0.58, 0, 0.14);
    rig.rightArmPivot.rotation.set(swing * 0.58, 0, -0.14);
    rig.shadowPlane.visible = true;
  }

  public applyIdle(rig: CharacterRig, elapsed: number, phaseOffset = 0): void {
    const t = elapsed + phaseOffset;
    const breath = Math.sin(t * 2.4) * 0.02;
    rig.bodyPivot.position.y = breath;
    rig.bodyPivot.rotation.set(0, Math.sin(t * 0.8) * 0.05, 0);
    rig.headPivot.rotation.set(Math.sin(t * 1.4) * 0.04, Math.sin(t * 0.9) * 0.1, 0);
    rig.leftLegPivot.rotation.set(0, 0, 0);
    rig.rightLegPivot.rotation.set(0, 0, 0);
    rig.leftArmPivot.rotation.set(0, 0, 0.12 + Math.sin(t * 1.8) * 0.03);
    rig.rightArmPivot.rotation.set(0, 0, -0.12 - Math.sin(t * 1.8) * 0.03);
    rig.shadowPlane.visible = true;
  }

  /**
   * Suspense & Hesitation: crouch slightly, look left, pause, look right, lean nervously.
   * progress is 0..1 across suspenseDuration.
   */
  public applyHesitation(
    rig: CharacterRig,
    progress: number,
    chosenSide: 'left' | 'right',
    hesitatesExtra: boolean
  ): void {
    const crouch = -0.05 * Math.sin(Math.min(1, progress * 2) * Math.PI * 0.5);
    rig.bodyPivot.position.y = crouch;
    rig.bodyPivot.rotation.set(0.14, 0, 0);

    let lookYaw = 0;
    if (progress < 0.3) {
      // Look left
      lookYaw = THREE.MathUtils.lerp(0, 0.62, progress / 0.3);
    } else if (progress < 0.62) {
      // Swing to right
      lookYaw = THREE.MathUtils.lerp(0.62, -0.62, (progress - 0.3) / 0.32);
    } else if (hesitatesExtra && progress < 0.82) {
      // Quick nervous double check
      lookYaw = THREE.MathUtils.lerp(-0.62, 0.35, (progress - 0.62) / 0.2);
    } else {
      // Lock eyes onto chosen tile
      const targetYaw = chosenSide === 'left' ? 0.34 : -0.34;
      const startYaw = hesitatesExtra ? 0.35 : -0.62;
      const denom = hesitatesExtra ? 0.18 : 0.38;
      const p = Math.min(1, (progress - (hesitatesExtra ? 0.82 : 0.62)) / denom);
      lookYaw = THREE.MathUtils.lerp(startYaw, targetYaw, p);
    }

    rig.headPivot.rotation.set(-0.22, lookYaw, 0);
    rig.bodyPivot.rotation.y = lookYaw * 0.28;

    const tension = Math.sin(progress * 26) * 0.04;
    rig.leftArmPivot.rotation.set(-0.25 + tension, 0, 0.38);
    rig.rightArmPivot.rotation.set(-0.25 - tension, 0, -0.38);
    rig.leftLegPivot.rotation.set(-0.18, 0, 0);
    rig.rightLegPivot.rotation.set(0.14, 0, 0);
    rig.shadowPlane.visible = true;
  }

  public applyJump(rig: CharacterRig, t: number): void {
    // t in [0, 1]
    const arcTilt = THREE.MathUtils.lerp(-0.15, 0.22, t);
    rig.bodyPivot.position.y = 0;
    rig.bodyPivot.rotation.set(arcTilt, 0, 0);
    rig.headPivot.rotation.set(-arcTilt * 0.6, 0, 0);

    const tuck = Math.sin(t * Math.PI);
    rig.leftLegPivot.rotation.set(-0.65 * tuck, 0, 0);
    rig.rightLegPivot.rotation.set(0.45 * tuck, 0, 0);
    rig.leftArmPivot.rotation.set(-1.35 * tuck, 0, 0.45);
    rig.rightArmPivot.rotation.set(-1.35 * tuck, 0, -0.45);
    rig.shadowPlane.visible = false;
  }

  /**
   * 4 visually distinct fall variations so eliminations never look repetitive.
   */
  public applyFall(rig: CharacterRig, fallTime: number, fallStyle: number): void {
    rig.shadowPlane.visible = false;
    const flail = Math.sin(fallTime * 19);
    const flail2 = Math.cos(fallTime * 16);

    switch (fallStyle % 4) {
      case 0:
        // Backwards slip & wild arm windmilling
        rig.bodyPivot.rotation.set(
          -Math.min(Math.PI * 0.65, fallTime * 2.1),
          fallTime * 1.4,
          Math.sin(fallTime * 6) * 0.35
        );
        rig.leftArmPivot.rotation.set(-2.4 + flail * 0.9, 0, 0.7);
        rig.rightArmPivot.rotation.set(-2.4 - flail * 0.9, 0, -0.7);
        rig.leftLegPivot.rotation.set(0.5 + flail2 * 0.5, 0, 0);
        rig.rightLegPivot.rotation.set(-0.4 - flail2 * 0.5, 0, 0);
        break;
      case 1:
        // Forward headfirst stumble tumble
        rig.bodyPivot.rotation.set(
          fallTime * 3.4,
          Math.sin(fallTime * 3) * 0.5,
          fallTime * 0.9
        );
        rig.leftArmPivot.rotation.set(-1.8 + flail * 0.6, 0, 0.9);
        rig.rightArmPivot.rotation.set(-1.8 - flail * 0.6, 0, -0.9);
        rig.leftLegPivot.rotation.set(-0.7 + flail * 0.4, 0, 0);
        rig.rightLegPivot.rotation.set(0.7 - flail * 0.4, 0, 0);
        break;
      case 2:
        // Dramatic corkscrew spin
        rig.bodyPivot.rotation.set(
          0.45 * Math.sin(fallTime * 4),
          fallTime * 6.5,
          0.35
        );
        rig.leftArmPivot.rotation.set(-0.5, 0, 1.45 + flail * 0.2);
        rig.rightArmPivot.rotation.set(-0.5, 0, -1.45 - flail * 0.2);
        rig.leftLegPivot.rotation.set(0.3, 0, 0.35);
        rig.rightLegPivot.rotation.set(-0.3, 0, -0.35);
        break;
      default:
        // Sudden drop & frantic kicking
        rig.bodyPivot.rotation.set(
          -0.25 + Math.sin(fallTime * 5) * 0.25,
          fallTime * 2.2,
          Math.cos(fallTime * 7) * 0.4
        );
        rig.leftArmPivot.rotation.set(-2.7 + flail * 0.4, 0, 0.5);
        rig.rightArmPivot.rotation.set(-2.7 + flail2 * 0.4, 0, -0.5);
        rig.leftLegPivot.rotation.set(flail * 0.95, 0, 0);
        rig.rightLegPivot.rotation.set(-flail * 0.95, 0, 0);
        break;
    }
    rig.headPivot.rotation.set(-0.45, Math.sin(fallTime * 12) * 0.35, 0);
  }

  public applyCelebration(rig: CharacterRig, elapsed: number): void {
    const hop = Math.abs(Math.sin(elapsed * 6.2)) * 0.42;
    const wave = Math.sin(elapsed * 11) * 0.45;
    rig.bodyPivot.position.y = hop;
    rig.bodyPivot.rotation.set(0, Math.sin(elapsed * 2.6) * 0.45, 0);
    rig.headPivot.rotation.set(-0.15, Math.sin(elapsed * 5) * 0.2, 0);
    rig.leftArmPivot.rotation.set(-2.65 + wave, 0, 0.45);
    rig.rightArmPivot.rotation.set(-2.65 - wave, 0, -0.45);
    rig.leftLegPivot.rotation.set(Math.sin(elapsed * 6.2) * 0.25, 0, 0);
    rig.rightLegPivot.rotation.set(-Math.sin(elapsed * 6.2) * 0.25, 0, 0);
    rig.shadowPlane.visible = hop < 0.08;
  }

  public applyAudienceWatch(rig: CharacterRig, elapsed: number, phaseOffset: number): void {
    const t = elapsed + phaseOffset;
    const bounce = Math.abs(Math.sin(t * 2.8)) * 0.06;
    rig.bodyPivot.position.y = bounce;
    rig.bodyPivot.rotation.set(0, Math.sin(t * 1.4) * 0.08, 0);
    rig.headPivot.rotation.set(-0.22, Math.sin(t * 1.6) * 0.14, 0);
    rig.leftLegPivot.rotation.set(0, 0, 0);
    rig.rightLegPivot.rotation.set(0, 0, 0);
    rig.leftArmPivot.rotation.set(-0.25, 0, 0.18 + Math.sin(t * 2.2) * 0.08);
    // Hold cheering sign gently waving upward
    rig.rightArmPivot.rotation.set(-1.55 + Math.sin(t * 3.8) * 0.18, 0, -0.15);
    rig.shadowPlane.visible = true;
  }

  public applyAudienceCheer(rig: CharacterRig, elapsed: number, phaseOffset: number): void {
    const t = elapsed * 1.8 + phaseOffset;
    const hop = Math.abs(Math.sin(t * 5.2)) * 0.34;
    const wave = Math.sin(t * 8.5) * 0.35;
    rig.bodyPivot.position.y = hop;
    rig.bodyPivot.rotation.set(0, Math.sin(t * 2.2) * 0.2, 0);
    rig.headPivot.rotation.set(-0.25, Math.sin(t * 4) * 0.16, 0);
    rig.leftArmPivot.rotation.set(-2.5 + wave, 0, 0.4);
    rig.rightArmPivot.rotation.set(-2.3 - wave * 0.6, 0, -0.32);
    rig.leftLegPivot.rotation.set(Math.sin(t * 5.2) * 0.22, 0, 0);
    rig.rightLegPivot.rotation.set(-Math.sin(t * 5.2) * 0.22, 0, 0);
    rig.shadowPlane.visible = hop < 0.08;
  }

  public applyAudienceShock(rig: CharacterRig, elapsed: number, phaseOffset: number): void {
    const t = elapsed + phaseOffset;
    const gasp = Math.abs(Math.sin(t * 9)) * 0.05;
    rig.bodyPivot.position.y = gasp;
    rig.bodyPivot.rotation.set(-0.18, Math.sin(t * 14) * 0.06, 0);
    rig.headPivot.rotation.set(-0.35, Math.sin(t * 16) * 0.22, 0);
    rig.leftArmPivot.rotation.set(-2.45, 0, -0.32);
    rig.rightArmPivot.rotation.set(-2.45, 0, 0.32);
    rig.leftLegPivot.rotation.set(0.15, 0, 0);
    rig.rightLegPivot.rotation.set(-0.12, 0, 0);
    rig.shadowPlane.visible = true;
  }
}
