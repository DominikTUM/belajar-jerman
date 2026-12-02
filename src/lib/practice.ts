// Generators for free practice modes and level tests (Einstufungstests).
import {
  DE_GRAMMAR,
  DE_VOCAB,
  READINGS,
  type Exercise,
  type Level,
  type VocabEntry,
} from '../content';
import { t } from '../i18n';
import { sample, shuffle } from './text';

/** An exercise plus optional presentation extras. */
export type Question = Exercise & {
  section?: string;
  /** Large display (word) */
  big?: string;
  bigClass?: 'word';
  /** Play this text via TTS (listening) */
  audio?: { text: string; lang: 'de' };
  /** Reading passage shown above the question */
  readingId?: string;
};

const mcQ = (q: string, correct: string, wrong: string[], extra: Partial<Question> = {}): Question => {
  const options = shuffle([correct, ...wrong]);
  return { type: 'mc', q, options, correct: options.indexOf(correct), ...extra } as Question;
};

function distractors<T>(pool: T[], exclude: T, n: number, key: (t: T) => string): T[] {
  const seen = new Set([key(exclude)]);
  const out: T[] = [];
  for (const x of shuffle(pool)) {
    const k = key(x);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(x);
    if (out.length >= n) break;
  }
  return out;
}

const vocabOf = (levels: Level[]) => DE_VOCAB.filter((v) => levels.includes(v.level));
const short = (tr: string) => tr.split(/[;(]/)[0].trim();
const isNoun = (v: VocabEntry) => /^(der|die|das) /i.test(v.word);

export function vocabMeaningMC(levels: Level[], n: number): Question[] {
  const pool = vocabOf(levels);
  return sample(pool, n).map((v) => {
    const wrong = distractors(pool, v, 3, (x) => short(x.tr)).map((x) => short(x.tr));
    return mcQ(t('Was bedeutet …?'), short(v.tr), wrong, { big: v.word, bigClass: 'word', section: t('Wortschatz') });
  });
}

export function vocabReverseMC(levels: Level[], n: number): Question[] {
  const pool = vocabOf(levels);
  return sample(pool, n).map((v) => {
    const wrong = distractors(pool, v, 3, (x) => x.word).map((x) => x.word);
    return mcQ(t('Wie heißt „{w}“ auf Deutsch?', { w: short(v.tr) }), v.word, wrong, { section: t('Wortschatz') });
  });
}

export function vocabTyping(levels: Level[], n: number): Question[] {
  return sample(vocabOf(levels), n).map(
    (v): Question => ({ type: 'tr', tr: short(v.tr), answers: [v.word], section: t('Wortschatz') }),
  );
}

export function listening(levels: Level[], n: number): Question[] {
  const pool = vocabOf(levels).filter((v) => v.ex);
  return sample(pool, n).map((v, i) => {
    if (i % 2 === 0) {
      const wrong = distractors(pool, v, 3, (x) => short(x.tr)).map((x) => short(x.tr));
      return mcQ(t('Hör zu: Was bedeutet das Wort?'), short(v.tr), wrong, {
        audio: { text: v.word, lang: 'de' },
        section: t('Hören'),
      });
    }
    return {
      type: 'gap',
      q: t('Hör zu und schreib, was du hörst: ___'),
      answers: [v.word],
      audio: { text: v.word, lang: 'de' },
      section: t('Hören'),
    } as Question;
  });
}

export function dictation(levels: Level[], n: number): Question[] {
  const pool = vocabOf(levels).filter((v) => v.ex && v.ex.split(' ').length <= 7);
  return sample(pool, n).map(
    (v): Question => ({
      type: 'gap',
      q: t('Diktat – schreib den Satz: ___'),
      answers: [v.ex!],
      audio: { text: v.ex!, lang: 'de' },
      section: t('Hören'),
    }),
  );
}

export function grammarDrill(levels: Level[], n: number): Question[] {
  const pts = DE_GRAMMAR.filter((g) => levels.includes(g.level));
  const all = pts.flatMap((g) => g.exercises.map((e) => ({ ...e, section: t('Grammatik · {title}', { title: g.title }) }) as Question));
  return sample(all, n);
}

/** Gender of nouns: pick der / die / das. */
export function articleDrill(levels: Level[], n: number): Question[] {
  const pool = vocabOf(levels).filter(isNoun);
  return sample(pool, n).map((v) => {
    const art = v.word.split(' ')[0].toLowerCase();
    const noun = v.word.slice(art.length + 1);
    return mcQ(t('Welcher Artikel passt?'), art, ['der', 'die', 'das'].filter((x) => x !== art), {
      big: noun,
      bigClass: 'word',
      section: t('Artikel'),
    });
  });
}

/** Plural of nouns: type the plural form. */
export function pluralDrill(levels: Level[], n: number): Question[] {
  const pool = vocabOf(levels).filter((v) => isNoun(v) && /^die /i.test(v.note ?? '') && v.note!.toLowerCase() !== v.word.toLowerCase());
  return sample(pool, n).map(
    (v): Question => ({
      type: 'gap',
      q: t('Plural von **{w}**: ___', { w: v.word }),
      answers: [v.note!, v.note!.replace(/^die /i, '')],
      section: t('Plural'),
    }),
  );
}

/** Sentence building from vocab example sentences. */
export function sentenceOrder(levels: Level[], n: number): Question[] {
  const pool = vocabOf(levels).filter((v) => v.ex && v.exTr && v.ex.split(' ').length >= 3 && v.ex.split(' ').length <= 8);
  return sample(pool, n).map(
    (v): Question => ({ type: 'order', answer: v.ex!.replace(/[.!?]$/, ''), tr: v.exTr!, section: t('Satzbau') }),
  );
}

export function readingQuestions(level: Level, maxTexts = 1): Question[] {
  const texts = sample(
    READINGS.filter((r) => r.level === level),
    maxTexts,
  );
  return texts.flatMap((r) =>
    r.questions.map((q) => {
      const correct = q.options[q.correct];
      return mcQ(q.q, correct, q.options.filter((_, i) => i !== q.correct), { readingId: r.id, section: t('Lesen') });
    }),
  );
}

// ---------- Level tests ----------
export interface LevelTest {
  lang: 'de';
  level: Level;
  questions: Question[];
}

export const PASS_MARK = 0.7;

export function buildLevelTest(lang: 'de', level: Level): LevelTest {
  return {
    lang,
    level,
    questions: [
      ...vocabMeaningMC([level], 6),
      ...vocabReverseMC([level], 4),
      ...listening([level], 2),
      ...articleDrill([level], 3),
      ...grammarDrill([level], 10),
      ...readingQuestions(level, 1),
    ],
  };
}

export const TEST_LEVELS: Record<'de', Level[]> = {
  de: ['A1', 'A2', 'B1'],
};

export type PracticeMode = {
  id: string;
  lang: 'de';
  title: string;
  desc: string;
  build: (levels: Level[]) => Question[];
};

export const PRACTICE_MODES: PracticeMode[] = [
  { id: 'de-meaning', lang: 'de', title: 'Vokabel-Quiz', desc: 'Deutsch → Indonesisch, Multiple Choice', build: (l) => vocabMeaningMC(l, 15) },
  { id: 'de-reverse', lang: 'de', title: 'Umgekehrt', desc: 'Indonesisch → Deutsch, Multiple Choice', build: (l) => vocabReverseMC(l, 15) },
  { id: 'de-typing', lang: 'de', title: 'Schreiben', desc: 'Indonesisch → Deutsch tippen (mit Artikel)', build: (l) => vocabTyping(l, 12) },
  { id: 'de-articles', lang: 'de', title: 'Artikel-Training', desc: 'der, die oder das? Das Geschlecht der Nomen üben', build: (l) => articleDrill(l, 15) },
  { id: 'de-plural', lang: 'de', title: 'Plural-Training', desc: 'Den Plural der Nomen bilden', build: (l) => pluralDrill(l, 12) },
  { id: 'de-listening', lang: 'de', title: 'Hörverstehen', desc: 'Wörter hören, verstehen und schreiben', build: (l) => listening(l, 12) },
  { id: 'de-dictation', lang: 'de', title: 'Diktat', desc: 'Ganze Sätze hören und aufschreiben', build: (l) => dictation(l, 8) },
  { id: 'de-grammar', lang: 'de', title: 'Grammatik-Drill', desc: 'Gemischte Übungen aus allen Lektionen', build: (l) => grammarDrill(l, 15) },
  { id: 'de-order', lang: 'de', title: 'Satzbau', desc: 'Sätze aus Wörtern zusammensetzen (Verbposition!)', build: (l) => sentenceOrder(l, 10) },
];

export type { VocabEntry };
