import { getSource } from '../data/sources';

export interface DialogueLine {
  speaker: string;
  text: string;
  label?: string;
  sourceIds?: string[];
}

/** Renders one dialogue "page" at a time inside #dialogue-root, Ace-Attorney-inspired but with original styling. */
export class DialogueUI {
  private root = document.getElementById('dialogue-root')!;
  private onAdvance: (() => void) | null = null;
  private typeTimer: number | null = null;

  show(line: DialogueLine, progressLabel: string, onAdvance: () => void, reducedMotion: boolean) {
    this.root.classList.add('visible');
    this.root.setAttribute('aria-hidden', 'false');
    this.onAdvance = onAdvance;

    const sourceHtml = line.sourceIds?.length
      ? `<div class="dialogue-source-tag" id="dlg-source-tag">📎 Source${line.sourceIds.length > 1 ? 's' : ''}: ${line.sourceIds
          .map((id) => getSource(id)?.publisher ?? id)
          .join('; ')}</div>`
      : '';

    this.root.innerHTML = `
      <div class="dialogue-box" role="dialog" aria-live="polite">
        <div class="dialogue-speaker">${line.speaker}${line.label ? ` — ${line.label}` : ''}</div>
        <div class="dialogue-text" id="dlg-text"></div>
        <div class="dialogue-footer">
          <div class="dialogue-progress">${progressLabel}</div>
          <button class="action-btn primary" id="dlg-next">Continue ▸</button>
        </div>
        ${sourceHtml}
      </div>
    `;

    const textEl = document.getElementById('dlg-text')!;
    if (reducedMotion) {
      textEl.textContent = line.text;
    } else {
      this.typewrite(textEl, line.text);
    }

    const nextBtn = document.getElementById('dlg-next')!;
    nextBtn.addEventListener('click', () => this.advance());
  }

  private typewrite(el: HTMLElement, text: string) {
    if (this.typeTimer) window.clearInterval(this.typeTimer);
    let i = 0;
    el.textContent = '';
    this.typeTimer = window.setInterval(() => {
      i += 2;
      el.textContent = text.slice(0, i);
      if (i >= text.length) {
        if (this.typeTimer) window.clearInterval(this.typeTimer);
      }
    }, 8);
  }

  private advance() {
    if (this.typeTimer) {
      window.clearInterval(this.typeTimer);
      this.typeTimer = null;
    }
    this.onAdvance?.();
  }

  showChoice(prompt: string, speaker: string, choices: { label: string; onSelect: () => void }[]) {
    this.root.classList.add('visible');
    this.root.innerHTML = `
      <div class="dialogue-box" role="dialog" aria-live="polite">
        <div class="dialogue-speaker">${speaker}</div>
        <div class="dialogue-text">${prompt}</div>
        <div class="dialogue-meta" id="dlg-choices"></div>
      </div>
    `;
    const container = document.getElementById('dlg-choices')!;
    choices.forEach((choice, i) => {
      const btn = document.createElement('button');
      btn.className = 'action-btn' + (i === 0 ? ' primary' : '');
      btn.style.marginRight = '0.5rem';
      btn.style.marginTop = '0.4rem';
      btn.textContent = choice.label;
      btn.addEventListener('click', () => choice.onSelect());
      container.appendChild(btn);
    });
  }

  hide() {
    this.root.classList.remove('visible');
    this.root.setAttribute('aria-hidden', 'true');
    this.root.innerHTML = '';
  }
}
