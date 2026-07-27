import nipplejs, { JoystickManager } from 'nipplejs';
import { JOYSTICK_DEADZONE } from '../game/constants';

/**
 * True analog joystick using nipplejs (MIT licensed — see THIRD_PARTY_NOTICES.md).
 * Press-hold-drag anywhere in the zone; direction AND distance both feed the
 * movement vector, with a dead zone near centre. Releasing always zeroes
 * movement — there is no "stuck" state.
 */
export class Joystick {
  private manager: JoystickManager | null = null;
  private vector = { x: 0, y: 0 };

  constructor(private zoneEl: HTMLElement, private onMove: (x: number, y: number) => void) {}

  mount() {
    if (this.manager) return;
    this.manager = nipplejs.create({
      zone: this.zoneEl,
      mode: 'static',
      position: { left: '50%', top: '50%' },
      color: 'rgba(232, 230, 225, 0.9)',
      fadeTime: 80,
      size: 110,
      restJoystick: true,
      dynamicPage: true,
    });

    this.manager.on('move', (_evt, data) => {
      if (!data.vector) return;
      let { x, y } = data.vector;
      const mag = Math.hypot(x, y);
      if (mag < JOYSTICK_DEADZONE) {
        x = 0;
        y = 0;
      }
      // nipplejs y-up -> our world uses +z as "forward/down screen", so invert y.
      this.vector = { x, y: -y };
      this.onMove(this.vector.x, this.vector.y);
    });

    this.manager.on('end', () => {
      this.vector = { x: 0, y: 0 };
      this.onMove(0, 0);
    });
  }

  unmount() {
    this.manager?.destroy();
    this.manager = null;
    this.vector = { x: 0, y: 0 };
    this.onMove(0, 0);
  }
}
