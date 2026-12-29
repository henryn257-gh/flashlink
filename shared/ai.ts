/** Shapes shared by the AI endpoints and the UI. */
export interface Summary {
  overview: string;
  keyPoints: string[];
}

export interface QuizQuestion {
  question: string;
  choices: string[];
  answerIndex: number;
}

export interface Quiz {
  questions: QuizQuestion[];
}

export const AI_LIMITS = {
  maxCards: 200,
  maxChars: 20_000,
  maxQuestions: 10,
} as const;
