import type { QuizQuestion } from '../data/types';
import { QuizUI, QuizResult } from '../ui/QuizUI';
import { AudioManager } from './AudioManager';

/** Runs a sequence of quiz questions (single knowledge-check OR the 15+ question final exam) and reports results. */
export class QuizManager {
  private ui = new QuizUI();

  runSingle(question: QuizQuestion, kicker: string, onDone: (correct: boolean) => void, audio: AudioManager) {
    this.ui.showQuestion(question, 0, 1, kicker, (selected) => {
      const correct = Array.isArray(question.correctAnswer)
        ? question.correctAnswer.includes(selected)
        : selected === question.correctAnswer;
      audio.play(correct ? 'correct' : 'incorrect');
      this.ui.showAnswerFeedback(question, selected, correct, () => {
        this.ui.hide();
        onDone(correct);
      });
    });
  }

  runFinal(
    companyName: string,
    questions: QuizQuestion[],
    audio: AudioManager,
    onFinished: (results: QuizResult[]) => void,
    onClose: () => void,
  ) {
    const results: QuizResult[] = [];
    audio.play('tension');

    const askNext = (index: number) => {
      if (index >= questions.length) {
        const weak = this.computeWeakAreas(results);
        this.ui.showVerdict(
          companyName,
          results,
          () => {
            this.runFinal(companyName, questions, audio, onFinished, onClose);
          },
          () => {
            this.ui.hide();
            onClose();
          },
          weak,
        );
        onFinished(results);
        return;
      }
      const q = questions[index];
      this.ui.showQuestion(q, index, questions.length, `V on the Stand — Question ${index + 1}`, (selected) => {
        const correct = Array.isArray(q.correctAnswer) ? q.correctAnswer.includes(selected) : selected === q.correctAnswer;
        audio.play(correct ? 'correct' : 'incorrect');
        results.push({ question: q, selected, correct });
        this.ui.showAnswerFeedback(q, selected, correct, () => askNext(index + 1));
      });
    };
    askNext(0);
  }

  private computeWeakAreas(results: QuizResult[]): string[] {
    const byCat = new Map<string, { correct: number; total: number }>();
    results.forEach((r) => {
      const e = byCat.get(r.question.category) ?? { correct: 0, total: 0 };
      e.total++;
      if (r.correct) e.correct++;
      byCat.set(r.question.category, e);
    });
    return Array.from(byCat.entries())
      .filter(([, v]) => v.correct / v.total < 0.6)
      .map(([cat]) => cat);
  }

  hide() {
    this.ui.hide();
  }
}
