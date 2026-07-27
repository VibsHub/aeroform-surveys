import * as THREE from 'three';
import { CollisionSystem } from './CollisionSystem';
import { PLAYER_RADIUS, PLAYER_SPEED, WALK_SPEED } from './constants';

/**
 * V — the player character. In the overworld V rides a bicycle (visibly
 * oriented to travel direction, leaning into turns, pedalling wheels). In
 * office interiors the bicycle is hidden and V walks instead.
 */
export class PlayerController {
  readonly group: THREE.Group;
  private bikeGroup!: THREE.Group;
  private riderGroup!: THREE.Group;
  private frontWheel!: THREE.Mesh;
  private rearWheel!: THREE.Mesh;
  private pedals!: THREE.Mesh;

  x = 0;
  z = 0;
  heading = 0; // radians, 0 = facing -Z (north)
  private targetHeading = 0;
  private speed = 0;
  private mode: 'bicycle' | 'walk' = 'bicycle';
  private wheelSpin = 0;
  private lean = 0;
  frozen = false;

  constructor(private collisions: CollisionSystem) {
    this.group = new THREE.Group();
    this.buildRider();
    this.buildBicycle();
  }

  private buildRider() {
    const rider = new THREE.Group();
    const jacketMat = new THREE.MeshStandardMaterial({ color: '#0f8f6b', roughness: 0.6 });
    const skinMat = new THREE.MeshStandardMaterial({ color: '#8a5a3c', roughness: 0.7 });
    const hairMat = new THREE.MeshStandardMaterial({ color: '#1a1410' });
    const backpackMat = new THREE.MeshStandardMaterial({ color: '#2e2e2e' });
    const pantsMat = new THREE.MeshStandardMaterial({ color: '#33363f' });

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.55, 4, 8), jacketMat);
    torso.position.y = 1.05;
    torso.castShadow = true;
    rider.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 12), skinMat);
    head.position.y = 1.6;
    head.castShadow = true;
    rider.add(head);

    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
    hair.position.y = 1.66;
    rider.add(hair);

    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 0.2), backpackMat);
    backpack.position.set(0, 1.02, 0.28);
    rider.add(backpack);

    const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.45, 4, 6), pantsMat);
    legL.position.set(-0.16, 0.55, 0);
    const legR = legL.clone();
    legR.position.x = 0.16;
    rider.add(legL, legR);

    const armMat = jacketMat;
    const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.4, 4, 6), armMat);
    armL.position.set(-0.32, 1.05, 0.15);
    armL.rotation.x = -0.6;
    const armR = armL.clone();
    armR.position.x = 0.32;
    rider.add(armL, armR);

    rider.position.y = 0.35;
    this.riderGroup = rider;
    this.group.add(rider);
  }

  private buildBicycle() {
    const bike = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: '#d94f2b', metalness: 0.4, roughness: 0.4 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: '#1c1c1c', roughness: 0.8 });
    const rimMat = new THREE.MeshStandardMaterial({ color: '#c0c0c0', metalness: 0.6, roughness: 0.3 });

    const buildWheel = () => {
      const wheel = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 8, 20), wheelMat);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 6, 16), rimMat);
      wheel.add(tire, rim);
      return wheel;
    };

    this.frontWheel = buildWheel() as unknown as THREE.Mesh;
    this.frontWheel.position.set(0, 0.42, -0.65);
    this.rearWheel = buildWheel() as unknown as THREE.Mesh;
    this.rearWheel.position.set(0, 0.42, 0.65);
    bike.add(this.frontWheel, this.rearWheel);

    const frameBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.3), frameMat);
    frameBar.position.set(0, 0.55, 0);
    frameBar.rotation.x = 0.15;
    bike.add(frameBar);

    const seatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 6), frameMat);
    seatPost.position.set(0, 0.78, 0.55);
    bike.add(seatPost);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.26), new THREE.MeshStandardMaterial({ color: '#222' }));
    seat.position.set(0, 1.0, 0.5);
    bike.add(seat);

    const handlePost = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), frameMat);
    handlePost.position.set(0, 0.82, -0.6);
    bike.add(handlePost);

    const handlebar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.06), frameMat);
    handlebar.position.set(0, 1.05, -0.62);
    bike.add(handlebar);

    // Pedal crank (spins for pedalling animation).
    this.pedals = new THREE.Group() as unknown as THREE.Mesh;
    const crank = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.03), new THREE.MeshStandardMaterial({ color: '#333' }));
    (this.pedals as unknown as THREE.Group).add(crank);
    (this.pedals as unknown as THREE.Group).position.set(0, 0.45, 0.05);
    bike.add(this.pedals);

    // Front basket — a small nod to "explorer" flavor.
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.18, 0.22), new THREE.MeshStandardMaterial({ color: '#7a5c3a' }));
    basket.position.set(0, 0.95, -0.68);
    bike.add(basket);

    bike.traverse((obj) => {
      if (obj instanceof THREE.Mesh) obj.castShadow = true;
    });

    this.bikeGroup = bike;
    this.group.add(bike);
  }

  setMode(mode: 'bicycle' | 'walk') {
    this.mode = mode;
    this.bikeGroup.visible = mode === 'bicycle';
    // In walk mode, drop the rider down to stand on the ground instead of "sitting" height.
    this.riderGroup.position.y = mode === 'bicycle' ? 0.35 : 0;
  }

  setPosition(x: number, z: number) {
    this.x = x;
    this.z = z;
    this.group.position.set(x, 0, z);
  }

  /** Advances the player using a normalized-ish input vector {x,y} in screen/world space. dt in seconds. */
  update(dt: number, input: { x: number; y: number }, collisions: CollisionSystem) {
    if (this.frozen) return;
    const magnitude = Math.min(1, Math.hypot(input.x, input.y));
    const maxSpeed = this.mode === 'bicycle' ? PLAYER_SPEED : WALK_SPEED;

    if (magnitude > 0.001) {
      this.targetHeading = Math.atan2(input.x, input.y);
      this.speed = THREE.MathUtils.lerp(this.speed, maxSpeed * magnitude, Math.min(1, dt * 6));
    } else {
      this.speed = THREE.MathUtils.lerp(this.speed, 0, Math.min(1, dt * 8));
    }

    // Smoothly rotate heading toward target — never snaps, never slides sideways while mis-facing.
    let diff = this.targetHeading - this.heading;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    const turnSpeed = this.mode === 'bicycle' ? 9 : 12;
    this.heading += diff * Math.min(1, dt * turnSpeed);

    if (this.speed > 0.02) {
      const dx = Math.sin(this.heading) * this.speed * dt;
      const dz = Math.cos(this.heading) * this.speed * dt;
      const resolved = collisions.resolve(this.x + dx, this.z + dz, PLAYER_RADIUS);
      this.x = resolved.x;
      this.z = resolved.z;
    }

    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.heading;

    // Bicycle-specific animation: wheel spin + pedal spin + lean into turns.
    if (this.mode === 'bicycle') {
      this.wheelSpin += this.speed * dt * 3.2;
      this.frontWheel.rotation.x = this.wheelSpin;
      this.rearWheel.rotation.x = this.wheelSpin;
      (this.pedals as unknown as THREE.Group).rotation.x = this.wheelSpin * 1.4;

      const targetLean = THREE.MathUtils.clamp(-diff * 1.6, -0.35, 0.35);
      this.lean = THREE.MathUtils.lerp(this.lean, targetLean, Math.min(1, dt * 6));
      this.bikeGroup.rotation.z = this.lean;
      this.riderGroup.rotation.z = this.lean * 0.7;
    } else {
      // Simple walk bob for the on-foot mode.
      const bob = Math.sin(performance.now() * 0.012) * (this.speed > 0.1 ? 0.04 : 0);
      this.riderGroup.position.y = bob;
    }
  }

  isMoving() {
    return this.speed > 0.15;
  }
}
