import { COMPANY_IDS, COMPANY_LABELS, CompanyId } from '../game/constants';
import { Joystick } from './Joystick';

export interface HUDCallbacks {
  onInteract: () => void;
  onMenu: () => void;
  onMute: () => void;
  onJoystickMove: (x: number, y: number) => void;
}

/** Top HUD (progress + menu/mute), bottom interact prompt, and touch controls (joystick + Interact button). */
export class HUD {
  private hudRoot = document.getElementById('hud-root')!;
  private joystickRoot = document.getElementById('joystick-root')!;
  private promptEl: HTMLDivElement | null = null;
  private joystick: Joystick;
  private muted = false;

  constructor(private callbacks: HUDCallbacks) {
    this.buildTopBar();
    this.buildTouchControls();
    this.joystick = new Joystick(document.getElementById('joystick-zone')!, callbacks.onJoystickMove);
  }

  private buildTopBar() {
    this.hudRoot.setAttribute('aria-hidden', 'false');
    const progress = document.createElement('div');
    progress.className = 'hud-badge';
    progress.id = 'hud-progress';
    progress.innerHTML = COMPANY_IDS.map((id) => `<span data-company="${id}" title="${COMPANY_LABELS[id]}">○ ${COMPANY_LABELS[id].split(' ')[0]}</span>`).join(' &nbsp; ');
    this.hudRoot.appendChild(progress);

    const controls = document.createElement('div');
    controls.className = 'hud-controls';
    controls.innerHTML = `
      <button class="icon-btn" id="btn-mute" aria-label="Toggle sound">🔊</button>
      <button class="icon-btn" id="btn-menu" aria-label="Open menu">☰</button>
    `;
    this.hudRoot.appendChild(controls);

    document.getElementById('btn-menu')!.addEventListener('click', () => this.callbacks.onMenu());
    document.getElementById('btn-mute')!.addEventListener('click', () => {
      this.muted = !this.muted;
      document.getElementById('btn-mute')!.textContent = this.muted ? '🔇' : '🔊';
      this.callbacks.onMute();
    });
  }

  private buildTouchControls() {
    this.joystickRoot.setAttribute('aria-hidden', 'false');
    const zone = document.createElement('div');
    zone.className = 'joystick-zone';
    zone.id = 'joystick-zone';
    zone.setAttribute('role', 'application');
    zone.setAttribute('aria-label', 'Movement joystick');

    const interactBtn = document.createElement('button');
    interactBtn.className = 'touch-interact-btn';
    interactBtn.id = 'touch-interact-btn';
    interactBtn.textContent = 'INTERACT';
    interactBtn.setAttribute('aria-label', 'Interact');
    interactBtn.addEventListener('click', () => this.callbacks.onInteract());
    interactBtn.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        this.callbacks.onInteract();
      },
      { passive: false },
    );

    this.joystickRoot.appendChild(zone);
    this.joystickRoot.appendChild(interactBtn);
  }

  mountJoystick() {
    this.joystick.mount();
  }

  unmountJoystick() {
    this.joystick.unmount();
  }

  setInteractPrompt(label: string | null) {
    if (!label) {
      this.promptEl?.remove();
      this.promptEl = null;
      return;
    }
    if (!this.promptEl) {
      this.promptEl = document.createElement('div');
      this.promptEl.className = 'interact-prompt';
      document.getElementById('app')!.appendChild(this.promptEl);
    }
    this.promptEl.innerHTML = `<button class="interact-btn" id="interact-cta">${label} <span class="key-hint">E</span></button>`;
    document.getElementById('interact-cta')!.addEventListener('click', () => this.callbacks.onInteract());
  }

  setCompanyComplete(id: CompanyId) {
    const el = document.querySelector(`#hud-progress span[data-company="${id}"]`);
    if (el) el.textContent = `● ${COMPANY_LABELS[id].split(' ')[0]}`;
  }

  setVisible(visible: boolean) {
    this.hudRoot.style.display = visible ? 'flex' : 'none';
  }

  setTouchControlsVisible(visible: boolean) {
    this.joystickRoot.style.display = visible ? 'flex' : 'none';
    if (!visible) this.unmountJoystick();
  }
}
