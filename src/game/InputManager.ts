/** Unifies keyboard (WASD/arrows) and touch-joystick input into one movement vector + interact events. */
export class InputManager {
  private keys = new Set<string>();
  private joystickVector = { x: 0, y: 0 };
  private interactHandlers: Array<() => void> = [];
  private pauseHandlers: Array<() => void> = [];

  constructor() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys.add(e.code);
    if (e.code === 'Space' || e.code === 'KeyE') {
      e.preventDefault();
      this.interactHandlers.forEach((h) => h());
    }
    if (e.code === 'Escape') {
      this.pauseHandlers.forEach((h) => h());
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  onInteract(handler: () => void) {
    this.interactHandlers.push(handler);
  }

  onPause(handler: () => void) {
    this.pauseHandlers.push(handler);
  }

  setJoystickVector(x: number, y: number) {
    this.joystickVector.x = x;
    this.joystickVector.y = y;
  }

  /** Returns a normalized-ish {x,y} movement vector in [-1,1], combining keyboard and joystick. */
  getMovementVector(): { x: number; y: number } {
    let x = 0;
    let y = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;

    if (x !== 0 || y !== 0) {
      const len = Math.hypot(x, y) || 1;
      return { x: x / len, y: y / len };
    }
    return { ...this.joystickVector };
  }

  dispose() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
  }
}
