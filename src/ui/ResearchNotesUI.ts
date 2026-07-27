import type { CompanyData } from '../data/types';
import { SOURCES, isStale } from '../data/sources';

/** The visible "Sources / Research Notes" panel required inside every company office. */
export class ResearchNotesUI {
  private root = document.getElementById('evidence-root')!;

  open(company: CompanyData, onClose: () => void) {
    const relevant = SOURCES.filter((s) => company.sourceIds.includes(s.id) || company.departments.some((d) => d.steps.some((st) => st.sourceIds.includes(s.id))));
    this.root.classList.add('visible');
    this.root.innerHTML = `
      <div class="evidence-panel" role="dialog" aria-label="Research Notes">
        <h2>Research Notes — ${company.shortName}</h2>
        <p style="font-size:0.85rem;color:var(--paper-dim)">Last researched: ${company.lastUpdated}. Every fact in this office traces back to one of the sources below.</p>
        <div class="sources-panel">
          ${relevant
            .map(
              (s) => `
            <details>
              <summary>${s.title} <span class="source-confidence ${s.confidence}">${s.confidence}</span> ${
                s.officialSource ? '<span style="color:var(--teal-bright)">official</span>' : '<span style="color:var(--paper-dim)">third-party</span>'
              } ${isStale(s) ? '<span class="stale-warning">STALE</span>' : ''}</summary>
              <div>
                <div><strong>Publisher:</strong> ${s.publisher}</div>
                <div><strong>Category:</strong> ${s.category}</div>
                <div><strong>Source date:</strong> ${s.sourceDate}</div>
                <div><strong>Retrieved:</strong> ${s.retrievedDate}</div>
                <div><a href="${s.url}" target="_blank" rel="noopener">${s.url}</a></div>
              </div>
            </details>`,
            )
            .join('')}
        </div>
        <div style="margin-top:1rem; text-align:right;">
          <button class="action-btn primary" id="research-close">Close</button>
        </div>
      </div>
    `;
    document.getElementById('research-close')!.addEventListener('click', () => {
      this.close();
      onClose();
    });
  }

  close() {
    this.root.classList.remove('visible');
    this.root.innerHTML = '';
  }
}
