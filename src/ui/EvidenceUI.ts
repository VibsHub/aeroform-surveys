import type { EvidenceCard } from '../data/types';
import { getSource, isStale } from '../data/sources';

/** V's evidence notebook — a grid of collected EvidenceCards with source-backed detail view. */
export class EvidenceUI {
  private root = document.getElementById('evidence-root')!;

  open(evidence: EvidenceCard[], title = "V's Notebook", onClose: () => void) {
    this.root.classList.add('visible');
    this.root.innerHTML = `
      <div class="evidence-panel" role="dialog" aria-label="${title}">
        <h2>${title}</h2>
        <div class="evidence-grid" id="evidence-grid"></div>
        <div class="evidence-detail" id="evidence-detail" hidden></div>
        <div style="margin-top:1rem; text-align:right;">
          <button class="action-btn primary" id="evidence-close">Close</button>
        </div>
      </div>
    `;
    const grid = document.getElementById('evidence-grid')!;
    if (evidence.length === 0) {
      grid.innerHTML = '<p style="color:var(--paper-dim)">No evidence collected yet.</p>';
    }
    evidence.forEach((card) => {
      const el = document.createElement('button');
      el.className = 'evidence-card';
      el.innerHTML = `<h3>${card.title}</h3><p>${card.summary}</p>`;
      el.addEventListener('click', () => this.showDetail(card));
      grid.appendChild(el);
    });
    document.getElementById('evidence-close')!.addEventListener('click', () => {
      this.close();
      onClose();
    });
  }

  private showDetail(card: EvidenceCard) {
    const detail = document.getElementById('evidence-detail')!;
    detail.hidden = false;
    const sourceList = card.sourceIds
      .map((id) => {
        const s = getSource(id);
        if (!s) return '';
        const stale = isStale(s) ? '<span class="stale-warning">STALE</span>' : '';
        return `<li><a href="${s.url}" target="_blank" rel="noopener">${s.title}</a> — ${s.publisher} (${s.sourceDate}) <span class="source-confidence ${s.confidence}">${s.confidence}</span> ${stale}</li>`;
      })
      .join('');
    detail.innerHTML = `
      <h3>${card.title}</h3>
      <p>${card.detail}</p>
      <div class="sources-panel"><strong>Sources</strong><ul>${sourceList}</ul></div>
    `;
  }

  close() {
    this.root.classList.remove('visible');
    this.root.innerHTML = '';
  }
}
