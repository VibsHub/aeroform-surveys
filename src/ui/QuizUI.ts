import type { QuizQuestion } from '../data/types';
import { getSource } from '../data/sources';

export interface QuizResult {
  question: QuizQuestion;
  selected: string;
  correct: boolean;
}

/** Renders a single quiz question (any QuizFormat) and, for multi-question runs, the final verdict screen. */
export class QuizUI {
  private root = document.getElementById('quiz-root')!;

  showQuestion(
    question: QuizQuestion,
    index: number,
    total: number,
    kicker: string,
    onAnswer: (selected: string) => void,
  ) {
    this.root.classList.add('visible');
    const pct = total > 1 ? ((index + 1) / total) * 100 : 100;
    this.root.innerHTML = `
      <div class="quiz-panel" role="dialog" aria-label="Question ${index + 1} of ${total}">
        <div class="quiz-kicker">${kicker} — ${question.format.replace(/-/g, ' ')}</div>
        ${total > 1 ? `<div class="quiz-progressbar"><div style="width:${pct}%"></div></div>` : ''}
        <p class="quiz-prompt">${question.prompt}</p>
        <div class="quiz-options" id="quiz-options"></div>
      </div>
    `;
    const optionsEl = document.getElementById('quiz-options')!;
    question.options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.className = 'quiz-option';
      btn.textContent = opt;
      btn.addEventListener('click', () => onAnswer(opt));
      optionsEl.appendChild(btn);
    });
  }

  showAnswerFeedback(question: QuizQuestion, selected: string, correct: boolean, onContinue: () => void) {
    const optionsEl = document.getElementById('quiz-options');
    if (optionsEl) {
      Array.from(optionsEl.children).forEach((child) => {
        const btn = child as HTMLButtonElement;
        btn.disabled = true;
        const isCorrectAnswer = Array.isArray(question.correctAnswer)
          ? question.correctAnswer.includes(btn.textContent ?? '')
          : btn.textContent === question.correctAnswer;
        if (isCorrectAnswer) btn.classList.add('correct');
        else if (btn.textContent === selected) btn.classList.add('incorrect');
      });
    }
    const panel = this.root.querySelector('.quiz-panel');
    if (panel) {
      const src = question.sourceIds[0] ? getSource(question.sourceIds[0]) : undefined;
      const feedback = document.createElement('div');
      feedback.className = 'quiz-explanation';
      feedback.innerHTML = `
        <strong>${correct ? '✓ Correct.' : '✗ Not quite.'}</strong> ${question.explanation}
        ${src ? `<br/><em>Source: ${src.publisher}, ${src.sourceDate}</em>` : ''}
        <div style="margin-top:0.6rem; text-align:right;">
          <button class="action-btn primary" id="quiz-continue">Continue ▸</button>
        </div>
      `;
      panel.appendChild(feedback);
      document.getElementById('quiz-continue')!.addEventListener('click', onContinue);
    }
  }

  showVerdict(
    companyName: string,
    results: QuizResult[],
    onRetry: () => void,
    onClose: () => void,
    weakDepartments: string[],
  ) {
    const correctCount = results.filter((r) => r.correct).length;
    const pct = Math.round((correctCount / results.length) * 100);
    const byCategory = new Map<string, { correct: number; total: number }>();
    results.forEach((r) => {
      const entry = byCategory.get(r.question.category) ?? { correct: 0, total: 0 };
      entry.total++;
      if (r.correct) entry.correct++;
      byCategory.set(r.question.category, entry);
    });

    const verdictLabel = pct >= 80 ? 'NOT GUILTY OF NEGLIGENCE — Account Ready' : pct >= 60 ? 'CASE CONTINUED — Further Study Needed' : 'OBJECTION SUSTAINED — Revisit the Evidence';

    this.root.innerHTML = `
      <div class="quiz-panel" role="dialog" aria-label="Final Verdict">
        <div class="quiz-kicker">V on the Stand — ${companyName}</div>
        <p class="quiz-prompt">${verdictLabel}</p>
        <div class="verdict-score">${correctCount} / ${results.length} (${pct}%)</div>
        <div class="verdict-breakdown">
          ${Array.from(byCategory.entries())
            .map(([cat, v]) => `<div class="verdict-row"><span>${cat}</span><span>${v.correct}/${v.total}</span></div>`)
            .join('')}
        </div>
        ${weakDepartments.length ? `<p style="font-size:0.85rem;color:var(--paper-dim)">Recommended review: ${weakDepartments.join(', ')}</p>` : ''}
        <div class="cutscene-actions">
          <button class="action-btn primary" id="quiz-retry">Retry Quiz</button>
          <button class="action-btn ghost" id="quiz-close">Return to Office</button>
        </div>
      </div>
    `;
    document.getElementById('quiz-retry')!.addEventListener('click', onRetry);
    document.getElementById('quiz-close')!.addEventListener('click', onClose);
  }

  hide() {
    this.root.classList.remove('visible');
    this.root.innerHTML = '';
  }
}
