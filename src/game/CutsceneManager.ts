import * as THREE from 'three';
import type { CompanyData } from '../data/types';
import { CameraController } from './CameraController';
import { AudioManager } from './AudioManager';

/**
 * Company-entry cutscene. Rather than pre-rendered images (which risk the
 * "wrong company's picture" bug the spec explicitly warns against), the
 * cutscene does a cinematic camera flythrough of the SAME 3D campus model
 * the player just walked up to — so the visuals can never mismatch the
 * company identity, by construction. An explicit id->company lookup (see
 * Game.ts `openCutscene`) still locks which company's data/lore is shown.
 */
export class CutsceneManager {
  private root = document.getElementById('cutscene-root')!;
  private elapsed = 0;
  private focus = new THREE.Vector3();
  private active = false;
  private onDecision: ((enterOffice: boolean) => void) | null = null;

  begin(company: CompanyData, cameraController: CameraController, audio: AudioManager, onDecision: (enterOffice: boolean) => void) {
    this.active = true;
    this.elapsed = 0;
    this.focus.set(company.worldPosition.x, 0, company.worldPosition.z);
    this.onDecision = onDecision;

    this.root.classList.add('visible');
    this.root.setAttribute('aria-hidden', 'false');
    this.root.innerHTML = `
      <div class="cutscene-flash active" id="cutscene-flash"></div>
      <div class="cutscene-bars top"></div>
      <div class="cutscene-bars bottom"></div>
      <div class="cutscene-panel" id="cutscene-panel" style="opacity:0">
        <h1 class="cutscene-title">${company.name}</h1>
        <p class="cutscene-tagline">"${company.tagline}"</p>
        <div class="cutscene-lore">
          <p>${company.headquarters}</p>
          <p>${company.rankings[0] ?? ''}</p>
          <p style="color:var(--paper-dim); font-size:0.85rem;">V flips open the notebook. This is the moment the account really starts — not with a pitch, but with a question: what is actually true here, and what will need to be proven?</p>
        </div>
        <div class="cutscene-actions">
          <button class="action-btn primary" id="cutscene-continue">Continue to Office ▸</button>
          <button class="action-btn ghost" id="cutscene-stay">Stay Outside</button>
        </div>
      </div>
    `;
    audio.play('evidence');

    window.setTimeout(() => {
      const panel = document.getElementById('cutscene-panel');
      if (panel) panel.style.transition = 'opacity 0.5s ease';
      if (panel) panel.style.opacity = '1';
    }, 250);

    document.getElementById('cutscene-continue')!.addEventListener('click', () => this.decide(true));
    document.getElementById('cutscene-stay')!.addEventListener('click', () => this.decide(false));
  }

  private decide(enterOffice: boolean) {
    this.active = false;
    this.root.classList.remove('visible');
    this.root.setAttribute('aria-hidden', 'true');
    this.root.innerHTML = '';
    this.onDecision?.(enterOffice);
    this.onDecision = null;
  }

  isActive() {
    return this.active;
  }

  /** Slow cinematic orbit around the campus while the cutscene panel is up. */
  update(dt: number, cameraController: CameraController) {
    if (!this.active) return;
    this.elapsed += dt;
    const radius = 30 - Math.min(10, this.elapsed * 3);
    const angle = this.elapsed * 0.18;
    const x = this.focus.x + Math.cos(angle) * radius * 0.4;
    const z = this.focus.z + Math.sin(angle) * radius * 0.4;
    cameraController.snapTo(x, z);
  }
}
