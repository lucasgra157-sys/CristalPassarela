import * as THREE from 'three';
import { CameraMode, CompetitorState, SimulationConfig } from './types';

export class CameraManager {
  private camera: THREE.PerspectiveCamera;
  private initialized = false;
  private resolvedMode: CameraMode = 'main';
  private autoSwitchTimer = 0;
  private autoAngleCycle = 0;
  private desiredPos = new THREE.Vector3();
  private desiredLook = new THREE.Vector3();
  private currentLook = new THREE.Vector3(0, 1.2, -10);

  constructor(camera: THREE.PerspectiveCamera) {
    this.camera = camera;
  }

  public getResolvedMode(): CameraMode {
    return this.resolvedMode;
  }

  public snapTo(
    actorPos: THREE.Vector3,
    actorState: CompetitorState,
    config: SimulationConfig,
    finishZ: number
  ): void {
    this.initialized = false;
    this.update(0.016, 0, actorPos, actorState, config, finishZ);
  }

  public update(
    dt: number,
    elapsed: number,
    actorPos: THREE.Vector3,
    actorState: CompetitorState,
    config: SimulationConfig,
    finishZ: number
  ): void {
    const mode = this.resolveMode(dt, actorState, config.cameraMode);
    this.resolvedMode = mode;

    const bridgeMidZ = finishZ * 0.5;
    const bridgeLen = Math.abs(finishZ);

    switch (mode) {
      case 'follow': {
        // Fixed-angle third-person chase camera that follows the character continuously without switching angles
        this.desiredPos.set(
          actorPos.x * 0.55,
          actorPos.y + 4.2,
          actorPos.z + 7.2
        );
        this.desiredLook.set(
          actorPos.x * 0.4,
          actorPos.y + 1.0,
          actorPos.z - 5.5
        );
        break;
      }
      case 'main': {
        // 2.5D Panoramic elevated view showing upcoming glass tiles
        this.desiredPos.set(
          actorPos.x * 0.35 + 11.5,
          6.8,
          actorPos.z + 9.5
        );
        this.desiredLook.set(0, 0.8, actorPos.z - 8.5);
        break;
      }
      case 'side': {
        // Lateral profile highlighting jump trajectory & abyss depth
        this.desiredPos.set(
          config.bridgeWidth * 1.65 + 4.5,
          3.2,
          actorPos.z - 2.2
        );
        this.desiredLook.set(0, 0.6, actorPos.z - 2.6);
        break;
      }
      case 'front': {
        // Dramatic low-angle frontal approach shot
        this.desiredPos.set(
          actorPos.x * 0.4 - 2.4,
          2.6,
          actorPos.z - 9.2
        );
        this.desiredLook.set(actorPos.x, 1.15, actorPos.z + 0.5);
        break;
      }
      case 'suspense': {
        // Tight cinematic over-the-shoulder suspense framing looking down the two lanes
        const sideShift = actorPos.x >= 0 ? 1.85 : -1.85;
        this.desiredPos.set(
          actorPos.x + sideShift,
          2.35,
          actorPos.z + 3.25
        );
        this.desiredLook.set(0, 0.45, actorPos.z - 4.2);
        break;
      }
      case 'fall': {
        // Tracks the falling competitor down to the safety trampoline and captures the bounce
        const trampFloor = -Math.max(12, Math.min(26, config.bridgeHeight * 0.34));
        this.desiredPos.set(
          actorPos.x + 7.2,
          Math.max(actorPos.y + 4.5, trampFloor + 5.2),
          actorPos.z + 8.4
        );
        this.desiredLook.set(actorPos.x, Math.max(actorPos.y + 0.6, trampFloor + 0.8), actorPos.z);
        break;
      }
      case 'aerial': {
        // High architectural overhead shot showing the entire crystal bridge
        const camH = Math.max(24, bridgeLen * 0.52);
        this.desiredPos.set(
          Math.sin(elapsed * 0.14) * 12,
          camH,
          bridgeMidZ + 16
        );
        this.desiredLook.set(0, 0, bridgeMidZ - 2);
        break;
      }
      case 'victory': {
        // Orbiting hero shot around the winner at the glowing portal
        const angle = elapsed * 0.65;
        this.desiredPos.set(
          actorPos.x + Math.sin(angle) * 6.8,
          3.2 + Math.sin(elapsed * 0.9) * 0.6,
          actorPos.z + Math.cos(angle) * 6.8
        );
        this.desiredLook.set(actorPos.x, 1.8, finishZ - 4.0);
        break;
      }
      default: {
        this.desiredPos.set(11, 7, actorPos.z + 9);
        this.desiredLook.set(0, 0.8, actorPos.z - 7);
        break;
      }
    }

    if (!this.initialized) {
      this.camera.position.copy(this.desiredPos);
      this.currentLook.copy(this.desiredLook);
      this.camera.lookAt(this.currentLook);
      this.initialized = true;
      return;
    }

    const posLambda =
      mode === 'fall'
        ? 7.5
        : mode === 'follow'
        ? actorState === 'falling'
          ? 7.5
          : 5.5
        : mode === 'suspense'
        ? 5.2
        : 3.6;
    const lookLambda =
      mode === 'fall'
        ? 9.0
        : mode === 'follow'
        ? actorState === 'falling'
          ? 8.5
          : 6.5
        : 5.4;

    this.camera.position.x = THREE.MathUtils.damp(
      this.camera.position.x,
      this.desiredPos.x,
      posLambda,
      dt
    );
    this.camera.position.y = THREE.MathUtils.damp(
      this.camera.position.y,
      this.desiredPos.y,
      posLambda,
      dt
    );
    this.camera.position.z = THREE.MathUtils.damp(
      this.camera.position.z,
      this.desiredPos.z,
      posLambda,
      dt
    );

    this.currentLook.x = THREE.MathUtils.damp(this.currentLook.x, this.desiredLook.x, lookLambda, dt);
    this.currentLook.y = THREE.MathUtils.damp(this.currentLook.y, this.desiredLook.y, lookLambda, dt);
    this.currentLook.z = THREE.MathUtils.damp(this.currentLook.z, this.desiredLook.z, lookLambda, dt);

    this.camera.lookAt(this.currentLook);
  }

  private resolveMode(
    dt: number,
    actorState: CompetitorState,
    requested: CameraMode
  ): CameraMode {
    if (requested !== 'auto') return requested;

    if (actorState === 'falling') return 'fall';
    if (actorState === 'celebrating' || actorState === 'winner') return 'victory';
    if (actorState === 'hesitating') return 'suspense';

    this.autoSwitchTimer += dt;
    if (this.autoSwitchTimer > 5.5) {
      this.autoSwitchTimer = 0;
      this.autoAngleCycle = (this.autoAngleCycle + 1) % 4;
    }

    if (actorState === 'approaching') return 'front';

    switch (this.autoAngleCycle) {
      case 0:
        return 'main';
      case 1:
        return 'side';
      case 2:
        return 'front';
      default:
        return 'main';
    }
  }
}
