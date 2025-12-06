export interface Question {
  id: number;
  text: string;
  type: 'MATCHING' | 'MCQ' | 'MULTI_SELECT' | 'GAP_FILL';
  options?: string[]; // For MCQ or Matching
  correctAnswer: string | string[]; // Array for multi-select
  label?: string; // e.g. "Questions 11-13"
}

export interface Paragraph {
  id: number;
  content: string;
  readTimeSeconds: number;
}

export interface AppState {
  phase: 'INTRO' | 'READING' | 'ANSWERING' | 'REVIEW' | 'RESULT';
  currentParaIndex: number;
  timeLeft: number;
  userAnswers: Record<number, string | string[]>;
  isPaused: boolean;
}

export enum QuestionColumn {
  LEFT,  // 11-18
  RIGHT  // 19-26
}