export interface Interactable {
  id: string;
  x: number;
  z: number;
  radius: number;
  label: string;
  locked?: boolean;
  onInteract: () => void;
}

/**
 * Tracks which interactable the player currently stands near (explicit
 * distance check against a real trigger volume, not "distance from a
 * building's centre"), and exposes it so the HUD can render a labeled
 * "Enter Office" / "Talk" button. Only ever surfaces ONE nearby interactable
 * at a time so there is no ambiguity about which company/station will fire.
 */
export class InteractionSystem {
  private interactables: Interactable[] = [];
  private current: Interactable | null = null;
  private onChangeHandlers: Array<(current: Interactable | null) => void> = [];

  register(interactable: Interactable) {
    this.interactables.push(interactable);
  }

  unregisterAll() {
    this.interactables = [];
    this.setCurrent(null);
  }

  onChange(handler: (current: Interactable | null) => void) {
    this.onChangeHandlers.push(handler);
  }

  update(px: number, pz: number) {
    let closest: Interactable | null = null;
    let closestDist = Infinity;
    for (const it of this.interactables) {
      const dist = Math.hypot(px - it.x, pz - it.z);
      if (dist <= it.radius && dist < closestDist) {
        closest = it;
        closestDist = dist;
      }
    }
    if (closest?.id !== this.current?.id) {
      this.setCurrent(closest);
    }
  }

  private setCurrent(interactable: Interactable | null) {
    this.current = interactable;
    this.onChangeHandlers.forEach((h) => h(this.current));
  }

  triggerCurrent() {
    if (this.current && !this.current.locked) {
      this.current.onInteract();
    }
  }

  getCurrent() {
    return this.current;
  }
}
