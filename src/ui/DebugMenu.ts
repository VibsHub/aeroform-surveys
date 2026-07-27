import { COMPANY_IDS, COMPANY_LABELS, CompanyId } from '../game/constants';

export interface DebugCallbacks {
  teleport: (id: CompanyId) => void;
  openCutscene: (id: CompanyId) => void;
  enterOffice: (id: CompanyId) => void;
  markAllDepartmentsComplete: (id: CompanyId) => void;
  launchFinalQuiz: (id: CompanyId) => void;
  toggleColliderDebug: (enabled: boolean) => void;
  clearSave: () => void;
  close: () => void;
}

/** Developer debug menu — teleport, unlock content, visualize triggers, reset progress. */
export class DebugMenu {
  private root = document.getElementById('debug-root')!;
  private colliderDebug = false;

  open(callbacks: DebugCallbacks) {
    this.root.classList.add('visible');
    this.root.innerHTML = `
      <div class="debug-panel" role="dialog" aria-label="Debug Menu">
        <h2>Debug Menu</h2>
        ${COMPANY_IDS.map((id) => this.companySection(id)).join('')}
        <div class="debug-section">
          <h3>World</h3>
          <label style="display:flex; gap:0.4rem; align-items:center; font-size:0.85rem;">
            <input type="checkbox" id="dbg-colliders" /> Show collision &amp; trigger volumes
          </label>
        </div>
        <div class="debug-section">
          <h3>Save Data</h3>
          <button class="action-btn" id="dbg-clear-save">Clear Saved Progress</button>
        </div>
        <div style="text-align:right; margin-top:1rem;">
          <button class="action-btn primary" id="dbg-close">Close</button>
        </div>
      </div>
    `;

    COMPANY_IDS.forEach((id) => {
      document.getElementById(`dbg-teleport-${id}`)!.addEventListener('click', () => callbacks.teleport(id));
      document.getElementById(`dbg-cutscene-${id}`)!.addEventListener('click', () => callbacks.openCutscene(id));
      document.getElementById(`dbg-office-${id}`)!.addEventListener('click', () => callbacks.enterOffice(id));
      document.getElementById(`dbg-depts-${id}`)!.addEventListener('click', () => callbacks.markAllDepartmentsComplete(id));
      document.getElementById(`dbg-quiz-${id}`)!.addEventListener('click', () => callbacks.launchFinalQuiz(id));
    });

    document.getElementById('dbg-colliders')!.addEventListener('change', (e) => {
      this.colliderDebug = (e.target as HTMLInputElement).checked;
      callbacks.toggleColliderDebug(this.colliderDebug);
    });
    document.getElementById('dbg-clear-save')!.addEventListener('click', () => callbacks.clearSave());
    document.getElementById('dbg-close')!.addEventListener('click', () => {
      this.close();
      callbacks.close();
    });
  }

  private companySection(id: CompanyId) {
    return `
      <div class="debug-section">
        <h3>${COMPANY_LABELS[id]}</h3>
        <div class="debug-grid">
          <button class="action-btn" id="dbg-teleport-${id}">Teleport</button>
          <button class="action-btn" id="dbg-cutscene-${id}">Open Cutscene</button>
          <button class="action-btn" id="dbg-office-${id}">Enter Office</button>
          <button class="action-btn" id="dbg-depts-${id}">Complete Depts</button>
          <button class="action-btn" id="dbg-quiz-${id}">Final Quiz</button>
        </div>
      </div>
    `;
  }

  close() {
    this.root.classList.remove('visible');
    this.root.innerHTML = '';
  }
}
