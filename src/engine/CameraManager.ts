import * as THREE from 'three';
import { CameraMode, CompetitorState, SimulationConfig } from './types';

// Pre-allocated scratch vectors (zero GC in render loop)
const _desiredPos = new THREE.Vector3();
const _desiredLook = new THREE.Vector3();
const _currentLook = new THREE.Vector3();

export class CameraManager {
  private camera: THREE.PerspectiveCamera;
  private initialized = false;
  private resolvedMode: CameraMode = 'main';
  private autoSwitchTimer = 0;
  private autoAngleCycle = 0;

  constructor(camera: THREE.PerspectiveCamera) {
    this.camera = camera;
    _currentLook.set(0, 1.2, -10);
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
        _desiredPos.set(
          actorPos.x * 0.55,
          actorPos.y + 4.2,
          actorPos.z + 7.2
        );
        _desiredLook.set(
          actorPos.x * 0.4,
          actorPos.y + 1.0,
          actorPos.z - 5.5
        );
        break;
      }
      case 'main': {
        // 2.5D Panoramic elevated view showing upcoming glass tiles
        _desiredPos.set(
          actorPos.x * 0.35 + 11.5,
          6.8,
          actorPos.z + 9.5
        );
        _desiredLook.set(0, 0.8, actorPos.z - 8.5);
        break;
      }
      case 'side': {
        // Lateral profile highlighting jump trajectory & abyss depth
        _desiredPos.set(
          config.bridgeWidth * 1.65 + 4.5,
          3.2,
          actorPos.z - 2.2
        );
        _desiredLook.set(0, 0.6, actorPos.z - 2.6);
        break;
      }
      case 'front': {
        // Dramatic low-angle frontal approach shot
        _desiredPos.set(
          actorPos.x * 0.4 - 2.4,
          2.6,
          actorPos.z - 9.2
        );
        _desiredLook.set(actorPos.x, 1.15, actorPos.z + 0.5);
        break;
      }
      case 'suspense': {
        // Tight cinematic over-the-shoulder suspense framing looking down the two lanes
        const sideShift = actorPos.x >= 0 ? 1.85 : -1.85;
        _desiredPos.set(
          actorPos.x + sideShift,
          2.35,
          actorPos.z + 3.25
        );
        _desiredLook.set(0, 0.45, actorPos.z - 4.2);
        break;
      }
      case 'fall': {
        // Tracks the falling competitor down to the safety trampoline and captures the bounce
        const trampFloor = -Math.max(12, Math.min(26, config.bridgeHeight * 0.34));
        _desiredPos.set(
          actorPos.x + 7.2,
          Math.max(actorPos.y + 4.5, trampFloor + 5.2),
          actorPos.z + 8.4
        );
        _desiredLook.set(actorPos.x, Math.max(actorPos.y + 0.6, trampFloor + 0.8), actorPos.z);
        break;
      }
      case 'aerial': {
        // High architectural overhead shot showing the entire crystal bridge
        const camH = Math.max(24, bridgeLen * 0.52);
        _desiredPos.set(
          Math.sin(elapsed * 0.14) * 12,
          camH,
          bridgeMidZ + 16
        );
        _desiredLook.set(0, 0, bridgeMidZ - 2);
        break;
      }
      case 'victory': {
        // Orbiting hero shot around the winner at the glowing portal
        const angle = elapsed * 0.65;
        _desiredPos.set(
          actorPos.x + Math.sin(angle) * 6.8,
          3.2 + Math.sin(elapsed * 0.9) * 0.6,
          actorPos.z + Math.cos(angle) * 6.8
        );
        _desiredLook.set(actorPos.x, 1.8, finishZ - 4.0);
        break;
      }
      default: {
        _desiredPos.set(11, 7, actorPos.z + 9);
        _desiredLook.set(0, 0.8, actorPos.z - 7);
        break;
      }
    }

    if (!this.initialized) {
      this.camera.position.copy(_desiredPos);
      _currentLook.copy(_desiredLook);
      this.camera.lookAt(_currentLook);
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
      _desiredPos.x,
      posLambda,
      dt
    );
    this.camera.position.y = THREE.MathUtils.damp(
      this.camera.position.y,
      _desiredPos.y,
      posLambda,
      dt
    );
    this.camera.position.z = THREE.MathUtils.damp(
      this.camera.position.z,
      _desiredPos.z,
      posLambda,
      dt
    );

    _currentLook.x = THREE.MathUtils.damp(_currentLook.x, _desiredLook.x, lookLambda, dt);
    _currentLook.y = THREE.MathUtils.damp(_currentLook.y, _desiredLook.y, lookLambda, dt);
    _currentLook.z = THREE.MathUtils.damp(_currentLook.z, _desiredLook.z, lookLambda, dt);

    this.camera.lookAt(_currentLook);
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
