import { MODULES_PART_1 } from './modulesPart1';
import { MODULES_PART_2 } from './modulesPart2';
import { QUIZZES_PART_1 } from './quizzesPart1';
import { QUIZZES_PART_2 } from './quizzesPart2';
import type { QuizQuestionRaw, TrainingModule } from '../types/training';

export const TRAINING_MODULES: TrainingModule[] = [
  ...MODULES_PART_1,
  ...MODULES_PART_2,
];

export const QUIZ_BANKS: Record<string, QuizQuestionRaw[]> = {
  ...QUIZZES_PART_1,
  ...QUIZZES_PART_2,
};

export const TOTAL_QUESTIONS_PER_QUIZ = 4;
export const TOTAL_QUIZ_SLOTS = TRAINING_MODULES.length * TOTAL_QUESTIONS_PER_QUIZ;
export const TOTAL_BANK_SIZE = Object.values(QUIZ_BANKS).reduce(
  (sum, list) => sum + list.length,
  0
);
