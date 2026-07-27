import type { SaveData } from '../game/SaveManager';

export interface MenuCallbacks {
  onToggleMute: (muted: boolean) => void;
  onToggleReducedMotion: (reduced: boolean) => void;
  onTextScale: (scale: number) => void;
  onResetProgress: () => void;
  onOpenDebug: () => void;
  onClose: () => void;
}

/** Pause / settings menu — accessibility toggles, reset progress, and (for developers) the debug menu entry point. */
export class MenuUI {
  private root = document.getElementById('menu-root')!;

  open(settings: SaveData['settings'], callbacks: MenuCallbacks) {
    this.root.classList.add('visible');
    this.root.innerHTML = `
      <div class="menu-panel" role="dialog" aria-label="Menu">
        <h2>Menu</h2>
        <div class="menu-row">
          <label for="menu-mute">Mute audio</label>
          <input type="checkbox" id="menu-mute" ${settings.muted ? 'checked' : ''} />
        </div>
        <div class="menu-row">
          <label for="menu-reduced-motion">Reduce motion</label>
          <input type="checkbox" id="menu-reduced-motion" ${settings.reducedMotion ? 'checked' : ''} />
        </div>
        <div class="menu-row">
          <label for="menu-text-scale">Text size</label>
          <input type="range" id="menu-text-scale" min="1" max="1.4" step="0.1" value="${settings.textScale}" />
        </div>
        <div class="menu-row">
          <span>Reset all saved progress</span>
          <button class="action-btn" id="menu-reset">Reset</button>
        </div>
        <div class="menu-row">
          <span>Developer tools</span>
          <button class="action-btn" id="menu-debug">Debug Menu</button>
        </div>
        <div style="text-align:right; margin-top:1rem;">
          <button class="action-btn primary" id="menu-close">Resume</button>
        </div>
      </div>
    `;
    document.getElementById('menu-mute')!.addEventListener('change', (e) => callbacks.onToggleMute((e.target as HTMLInputElement).checked));
    document.getElementById('menu-reduced-motion')!.addEventListener('change', (e) => callbacks.onToggleReducedMotion((e.target as HTMLInputElement).checked));
    document.getElementById('menu-text-scale')!.addEventListener('input', (e) => callbacks.onTextScale(parseFloat((e.target as HTMLInputElement).value)));
    document.getElementById('menu-reset')!.addEventListener('click', () => {
      if (confirm('Reset all saved progress? This cannot be undone.')) callbacks.onResetProgress();
    });
    document.getElementById('menu-debug')!.addEventListener('click', () => callbacks.onOpenDebug());
    document.getElementById('menu-close')!.addEventListener('click', () => {
      this.close();
      callbacks.onClose();
    });
  }

  close() {
    this.root.classList.remove('visible');
    this.root.innerHTML = '';
  }
}
