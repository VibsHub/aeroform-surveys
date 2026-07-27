import { COMPANIES } from './companies';
import type { CompanyData, QuizQuestion } from './types';

/** Convenience re-export: all final-quiz question sets, keyed by company id. */
export const QUESTIONS_BY_COMPANY: Record<CompanyData['id'], QuizQuestion[]> = COMPANIES.reduce(
  (acc, c) => {
    acc[c.id] = c.finalQuiz;
    return acc;
  },
  {} as Record<CompanyData['id'], QuizQuestion[]>,
);
