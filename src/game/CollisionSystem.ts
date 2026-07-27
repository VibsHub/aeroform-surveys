export interface CircleCollider {
  id: string;
  x: number;
  z: number;
  radius: number;
  /** Trigger colliders don't block movement, only fire overlap events. */
  isTrigger: boolean;
}

/** Simple circle-vs-circle collision for a top-down world. Deliberately not a full physics engine. */
export class CollisionSystem {
  private solids: CircleCollider[] = [];
  private triggers: CircleCollider[] = [];
  private debugEnabled = false;

  addSolid(collider: Omit<CircleCollider, 'isTrigger'>) {
    this.solids.push({ ...collider, isTrigger: false });
  }

  addTrigger(collider: Omit<CircleCollider, 'isTrigger'>) {
    this.triggers.push({ ...collider, isTrigger: true });
  }

  clear() {
    this.solids = [];
    this.triggers = [];
  }

  setDebug(enabled: boolean) {
    this.debugEnabled = enabled;
  }

  isDebug() {
    return this.debugEnabled;
  }

  /** Resolves player position against solid colliders, pushing it out of overlap. Returns corrected {x,z}. */
  resolve(x: number, z: number, radius: number): { x: number; z: number } {
    let px = x;
    let pz = z;
    for (const solid of this.solids) {
      const dx = px - solid.x;
      const dz = pz - solid.z;
      const dist = Math.hypot(dx, dz);
      const minDist = radius + solid.radius;
      if (dist < minDist && dist > 0.0001) {
        const overlap = minDist - dist;
        px += (dx / dist) * overlap;
        pz += (dz / dist) * overlap;
      } else if (dist <= 0.0001) {
        px += minDist;
      }
    }
    // Keep player within world bounds.
    const bound = 118;
    px = Math.max(-bound, Math.min(bound, px));
    pz = Math.max(-bound, Math.min(bound, pz));
    return { x: px, z: pz };
  }

  /** Returns ids of all triggers currently overlapping the given point. */
  getOverlappingTriggers(x: number, z: number, radius: number): string[] {
    const hits: string[] = [];
    for (const trig of this.triggers) {
      const dist = Math.hypot(x - trig.x, z - trig.z);
      if (dist < trig.radius + radius) hits.push(trig.id);
    }
    return hits;
  }

  getSolids() {
    return this.solids;
  }

  getTriggers() {
    return this.triggers;
  }
}
