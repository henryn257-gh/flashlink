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

export interface GeneratedSet {
  title: string;
  description: string;
  cards: { term: string; definition: string }[];
}

export const AI_LIMITS = {
  maxCards: 200,
  maxChars: 20_000,
  maxQuestions: 10,
  maxNotes: 200,
  maxGenerated: 30,
} as const;
