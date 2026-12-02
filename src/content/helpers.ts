import type { Exercise } from './types.ts';

/** Gap-fill: use ___ for the gap. Multiple accepted answers. */
export const gap = (q: string, ...answers: string[]): Exercise => ({ type: 'gap', q, answers });
/** Multiple choice: first option is correct; options are shuffled at display time. */
export const mc = (q: string, correct: string, ...wrong: string[]): Exercise => ({
  type: 'mc',
  q,
  options: [correct, ...wrong],
  correct: 0,
});
/** Word order: build the German sentence from shuffled words (prompt in Indonesian). */
export const ord = (answer: string, tr: string): Exercise => ({ type: 'order', answer, tr });
/** Translate Indonesian → German. Multiple accepted answers. */
export const tr = (trText: string, ...answers: string[]): Exercise => ({ type: 'tr', tr: trText, answers });

/** Parse "a|b|c" lines into string arrays, skipping blanks and # comments. */
export function lines(src: string): string[][] {
  return src
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .map((l) => l.split('|').map((p) => p.trim()));
}
