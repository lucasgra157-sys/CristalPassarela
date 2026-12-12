import * as THREE from 'three';
import { SeededRNG } from './types';

interface ParticleSlot {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Euler;
  angVel: THREE.Vector3;
  scale: number;
  life: number;
  maxLife: number;
  gravity: number;
  color: THREE.Color;
}

export class ParticleManager {
  private scene: THREE.Scene;
  private maxParticles = 320;
  private instMesh: THREE.InstancedMesh;
  private slots: ParticleSlot[] = [];
  private cursor = 0;
  private dummy = new THREE.Object3D();

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    const geo = new THREE.BoxGeometry(0.14, 0.14, 0.04);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
    });
    this.instMesh = new THREE.InstancedMesh(geo, mat, this.maxParticles);
    this.instMesh.frustumCulled = false;
    this.instMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    const white = new THREE.Color(0xffffff);
    for (let i = 0; i < this.maxParticles; i++) {
      this.slots.push({
        active: false,
        pos: new THREE.Vector3(0, -999, 0),
        vel: new THREE.Vector3(),
        rot: new THREE.Euler(),
        angVel: new THREE.Vector3(),
        scale: 0,
        life: 0,
        maxLife: 1,
        gravity: -14,
        color: new THREE.Color(0xffffff),
      });
      this.dummy.position.set(0, -999, 0);
      this.dummy.scale.setScalar(0);
      this.dummy.updateMatrix();
      this.instMesh.setMatrixAt(i, this.dummy.matrix);
      this.instMesh.setColorAt(i, white);
    }
    this.instMesh.instanceMatrix.needsUpdate = true;
    if (this.instMesh.instanceColor) this.instMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.instMesh);
  }

  private emit(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    colorHex: number,
    scale: number,
    maxLife: number,
    gravity: number,
    rng: SeededRNG
  ): void {
    const slot = this.slots[this.cursor];
    this.cursor = (this.cursor + 1) % this.maxParticles;

    slot.active = true;
    slot.pos.copy(pos);
    slot.vel.copy(vel);
    slot.rot.set(rng.range(0, 6), rng.range(0, 6), rng.range(0, 6));
    slot.angVel.set(rng.range(-10, 10), rng.range(-10, 10), rng.range(-10, 10));
    slot.scale = scale;
    slot.life = 0;
    slot.maxLife = maxLife;
    slot.gravity = gravity;
    slot.color.setHex(colorHex);
  }

  public spawnCrystalSparks(
    center: THREE.Vector3,
    count: number,
    colorHex: number,
    rng: SeededRNG
  ): void {
    const p = new THREE.Vector3();
    const v = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      p.set(
        center.x + rng.range(-0.6, 0.6),
        center.y + rng.range(0.02, 0.25),
        center.z + rng.range(-0.6, 0.6)
      );
      v.set(rng.range(-3.6, 3.6), rng.range(1.6, 5.2), rng.range(-3.6, 3.6));
      this.emit(p, v, colorHex, rng.range(0.6, 1.3), rng.range(0.55, 1.15), -15, rng);
    }
  }

  public spawnVictoryConfetti(center: THREE.Vector3, count: number, rng: SeededRNG): void {
    const confettiColors = [0xfbbf24, 0x38bdf8, 0xf43f5e, 0x34d399, 0xa855f7, 0xffffff];
    const p = new THREE.Vector3();
    const v = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      p.set(
        center.x + rng.range(-2.6, 2.6),
        center.y + rng.range(0.8, 3.8),
        center.z + rng.range(-2.2, 2.2)
      );
      v.set(rng.range(-4.5, 4.5), rng.range(4.2, 9.8), rng.range(-4.5, 4.5));
      const col = confettiColors[i % confettiColors.length];
      this.emit(p, v, col, rng.range(0.9, 1.8), rng.range(2.2, 4.0), -5.2, rng);
    }
  }

  public update(dt: number): void {
    let anyColor = false;
    for (let i = 0; i < this.maxParticles; i++) {
      const s = this.slots[i];
      if (!s.active) continue;

      s.life += dt;
      if (s.life >= s.maxLife) {
        s.active = false;
        this.dummy.position.set(0, -999, 0);
        this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix();
        this.instMesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }

      s.vel.y += s.gravity * dt;
      s.vel.x *= 1 - 0.85 * dt;
      s.vel.z *= 1 - 0.85 * dt;
      s.pos.addScaledVector(s.vel, dt);
      s.rot.x += s.angVel.x * dt;
      s.rot.y += s.angVel.y * dt;
      s.rot.z += s.angVel.z * dt;

      const fade = Math.max(0, 1 - s.life / s.maxLife);
      this.dummy.position.copy(s.pos);
      this.dummy.rotation.copy(s.rot);
      this.dummy.scale.setScalar(s.scale * fade);
      this.dummy.updateMatrix();
      this.instMesh.setMatrixAt(i, this.dummy.matrix);
      this.instMesh.setColorAt(i, s.color);
      anyColor = true;
    }

    this.instMesh.instanceMatrix.needsUpdate = true;
    if (anyColor && this.instMesh.instanceColor) {
      this.instMesh.instanceColor.needsUpdate = true;
    }
  }

  public clear(): void {
    for (let i = 0; i < this.maxParticles; i++) {
      this.slots[i].active = false;
      this.dummy.position.set(0, -999, 0);
      this.dummy.scale.setScalar(0);
      this.dummy.updateMatrix();
      this.instMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.instMesh.instanceMatrix.needsUpdate = true;
  }

  public dispose(): void {
    this.instMesh.geometry.dispose();
    (this.instMesh.material as THREE.Material).dispose();
    this.scene.remove(this.instMesh);
  }
}
