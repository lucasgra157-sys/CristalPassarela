import * as THREE from 'three';
import { PlatformTile } from './PlatformManager';
import { SeededRNG } from './types';

interface GlassShard {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  angVel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export class PhysicsManager {
  private scene: THREE.Scene;
  private rootGroup: THREE.Group;
  private shards: GlassShard[] = [];
  private shardGeos: THREE.BufferGeometry[] = [];
  private shardMat: THREE.MeshPhysicalMaterial;

  constructor(scene: THREE.Scene, isSoftwareGl: boolean) {
    this.scene = scene;
    this.rootGroup = new THREE.Group();
    this.rootGroup.name = 'ShatterPhysicsGroup';
    this.scene.add(this.rootGroup);

    // Pre-build 4 distinct polygonal crystal shard geometries
    this.shardGeos = [
      this.createShardPolyGeometry(0.28, 0.06, 0.34),
      this.createShardPolyGeometry(0.22, 0.055, 0.24),
      this.createShardPolyGeometry(0.35, 0.06, 0.2),
      this.createShardPolyGeometry(0.18, 0.05, 0.28),
    ];

    this.shardMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      emissive: 0x0284c7,
      emissiveIntensity: 0.25,
      metalness: 0.05,
      roughness: 0.08,
      transparent: true,
      opacity: isSoftwareGl ? 0.65 : 0.85,
      clearcoat: 1.0,
      side: THREE.DoubleSide,
    });
  }

  public spawnGlassShatter(tile: PlatformTile, rng: SeededRNG): void {
    const count = 20;
    const hw = tile.width * 0.44;
    const hd = tile.depth * 0.44;
    const cx = tile.basePos.x;
    const cz = tile.basePos.z;

    for (let i = 0; i < count; i++) {
      const geo = this.shardGeos[i % this.shardGeos.length];
      const mesh = new THREE.Mesh(geo, this.shardMat);
      const ox = rng.range(-hw, hw);
      const oz = rng.range(-hd, hd);
      mesh.position.set(cx + ox, -0.06 + rng.range(-0.04, 0.04), cz + oz);
      mesh.rotation.set(
        rng.range(-0.3, 0.3),
        rng.range(0, Math.PI * 2),
        rng.range(-0.3, 0.3)
      );
      const scale = rng.range(0.75, 1.45);
      mesh.scale.set(scale, 1, scale);
      this.rootGroup.add(mesh);

      const radialSpeed = rng.range(1.2, 4.4);
      const dirX = ox !== 0 ? ox / Math.hypot(ox, oz) : rng.range(-1, 1);
      const dirZ = oz !== 0 ? oz / Math.hypot(ox, oz) : rng.range(-1, 1);

      this.shards.push({
        mesh,
        vel: new THREE.Vector3(
          dirX * radialSpeed + rng.range(-0.9, 0.9),
          rng.range(-1.5, 2.2),
          dirZ * radialSpeed + rng.range(-0.9, 0.9)
        ),
        angVel: new THREE.Vector3(
          rng.range(-8, 8),
          rng.range(-8, 8),
          rng.range(-8, 8)
        ),
        life: 0,
        maxLife: 3.6,
      });
    }
  }

  public update(dt: number, trampolineY = -24): void {
    const gravity = -24.0;
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      s.life += dt;
      s.vel.y += gravity * dt;
      s.vel.x *= 1 - 0.35 * dt;
      s.vel.z *= 1 - 0.35 * dt;

      s.mesh.position.addScaledVector(s.vel, dt);
      if (s.mesh.position.y <= trampolineY + 0.05 && s.vel.y < 0) {
        s.mesh.position.y = trampolineY + 0.05;
        s.vel.y = Math.abs(s.vel.y) * 0.48;
        s.vel.x *= 0.82;
        s.vel.z *= 0.82;
      }

      s.mesh.rotation.x += s.angVel.x * dt;
      s.mesh.rotation.y += s.angVel.y * dt;
      s.mesh.rotation.z += s.angVel.z * dt;

      if (s.life >= s.maxLife || s.mesh.position.y < trampolineY - 12) {
        this.rootGroup.remove(s.mesh);
        this.shards.splice(i, 1);
      }
    }
  }

  public clear(): void {
    for (const s of this.shards) {
      this.rootGroup.remove(s.mesh);
    }
    this.shards = [];
  }

  private createShardPolyGeometry(w: number, h: number, d: number): THREE.BufferGeometry {
    const shape = new THREE.Shape();
    shape.moveTo(-w * 0.5, -d * 0.4);
    shape.lineTo(w * 0.45, -d * 0.5);
    shape.lineTo(w * 0.55, d * 0.25);
    shape.lineTo(-w * 0.15, d * 0.55);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: h,
      bevelEnabled: false,
    });
    geo.rotateX(Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }

  public dispose(): void {
    this.clear();
    this.shardGeos.forEach((g) => g.dispose());
    this.shardMat.dispose();
    this.scene.remove(this.rootGroup);
  }
}
