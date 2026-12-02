export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
export type Level = (typeof LEVELS)[number];

/** The only learning language of this app is German. */
export type Lang = 'de';

/** Decks group cards for scheduling and statistics. */
export type DeckId = 'de-vocab' | 'de-grammar';

export interface VocabEntry {
  id: string;
  /** German headword; nouns carry their article ("der Tisch") */
  word: string;
  /** Indonesian meaning */
  tr: string;
  pos: string;
  level: Level;
  /** Example sentence (German) */
  ex?: string;
  /** Example translation (Indonesian) */
  exTr?: string;
  /** Plural for nouns ("die Tische"), principal parts for verbs ("isst, aß, hat gegessen") */
  note?: string;
  /** frequency/teaching order (lower = earlier) */
  order: number;
}

export type Exercise =
  | { type: 'gap'; q: string; answers: string[]; hint?: string }
  | { type: 'mc'; q: string; options: string[]; correct: number; explain?: string }
  /** Build the German sentence from shuffled words; `tr` is the Indonesian prompt */
  | { type: 'order'; tr: string; answer: string }
  /** Translate Indonesian → German */
  | { type: 'tr'; tr: string; answers: string[] };

export interface GrammarPoint {
  id: string;
  lang: Lang;
  level: Level;
  /** Titles and explanations are written in Indonesian */
  title: string;
  summary: string;
  /** Markdown body (Indonesian, German examples) */
  body: string;
  /** [German, Indonesian] */
  examples: [string, string][];
  exercises: Exercise[];
}

export interface ReadingQuestion {
  q: string;
  options: string[];
  correct: number;
}

export interface Reading {
  id: string;
  level: Level;
  /** German title */
  title: string;
  titleTr: string;
  /** Paragraphs of German text */
  text: string[];
  /** Paragraph translations (Indonesian) */
  tr: string[];
  questions: ReadingQuestion[];
}

export interface CanDo {
  level: Level;
  items: string[];
}

/** All database-backed learning content, delivered to clients as one versioned bundle. */
export interface ContentBundle {
  version: string;
  vocab: VocabEntry[];
  grammar: GrammarPoint[];
  readings: Reading[];
  cando: CanDo[];
}
