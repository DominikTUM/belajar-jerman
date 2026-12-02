// Runtime content registry. Vocabulary, grammar and readings come from the database
// (as a versioned ContentBundle) and are applied with applyBundle().
import type { CanDo, ContentBundle, DeckId, GrammarPoint, Lang, Level, Reading, VocabEntry } from './types.ts';

export * from './types.ts';

const slug = (s: string) => s.toLowerCase().replace(/\s+/g, '_');

/** "der Tisch" → "tisch": headword without article, lowercase */
export const lemmaOf = (word: string) => word.toLowerCase().replace(/^(der|die|das)\s+/, '').trim();

// ---------- Mutable registries (filled by applyBundle) ----------
export const DE_VOCAB: VocabEntry[] = [];
export const DE_VOCAB_BY_ID = new Map<string, VocabEntry>();
/** lowercase lemma (without article) → entries */
export const DE_DICT = new Map<string, VocabEntry[]>();
export const DE_GRAMMAR: GrammarPoint[] = [];
export const GRAMMAR_BY_ID = new Map<string, GrammarPoint>();
export const READINGS: Reading[] = [];
export const CANDO_DE: CanDo[] = [];
export const CARDS: CardDef[] = [];
export const CARD_BY_ID = new Map<string, CardDef>();
export let CONTENT_VERSION = '';

// ---------- Cards ----------
export type CardKind =
  | 'dev-r' // German → Indonesian
  | 'dev-p' // Indonesian → German (typed)
  | 'gram' // grammar exercise
  | 'cw-r'; // custom (dictionary) word → meaning

export interface CardDef {
  id: string;
  deck: DeckId;
  kind: CardKind;
  ref: string;
  level: Level;
  order: number;
  /** Card that must be in review state before this one is introduced */
  requires?: string;
  /** true: only introduced explicitly (grammar lessons, dictionary words) */
  manual?: boolean;
}

function buildCards(): CardDef[] {
  const cards: CardDef[] = [];
  for (const v of DE_VOCAB) {
    cards.push({ id: `dev:${v.id}:r`, deck: 'de-vocab', kind: 'dev-r', ref: v.id, level: v.level, order: v.order * 2 });
    cards.push({ id: `dev:${v.id}:p`, deck: 'de-vocab', kind: 'dev-p', ref: v.id, level: v.level, order: v.order * 2 + 1, requires: `dev:${v.id}:r` });
  }
  DE_GRAMMAR.forEach((g, i) => cards.push({ id: `gram:${g.id}`, deck: 'de-grammar', kind: 'gram', ref: g.id, level: g.level, order: i, manual: true }));
  return cards;
}

const replace = <T>(arr: T[], items: T[]) => {
  arr.length = 0;
  arr.push(...items);
};

/** Load a content bundle into the registries (idempotent). */
export function applyBundle(b: ContentBundle) {
  replace(DE_VOCAB, [...b.vocab].sort((x, y) => x.order - y.order));
  DE_VOCAB_BY_ID.clear();
  DE_DICT.clear();
  for (const v of DE_VOCAB) {
    DE_VOCAB_BY_ID.set(v.id, v);
    const k = lemmaOf(v.word);
    DE_DICT.set(k, [...(DE_DICT.get(k) ?? []), v]);
  }
  replace(DE_GRAMMAR, b.grammar);
  GRAMMAR_BY_ID.clear();
  for (const g of b.grammar) GRAMMAR_BY_ID.set(g.id, g);
  replace(READINGS, b.readings);
  replace(CANDO_DE, b.cando);
  replace(CARDS, buildCards());
  CARD_BY_ID.clear();
  for (const c of CARDS) CARD_BY_ID.set(c.id, c);
  CONTENT_VERSION = b.version;
}

/** Dictionary words the user added (from Wiktionary or an AI tutor). Stored in kv "customWords". */
export interface CustomWord {
  lang: Lang;
  word: string;
  meaning: string;
  pos?: string;
  example?: string;
  addedAt: number;
}
export const customCardId = (w: { lang: string; word: string }) => `cw:${w.lang}:${slug(w.word)}`;
export function customCardDef(w: CustomWord): CardDef {
  return { id: customCardId(w), deck: 'de-vocab', kind: 'cw-r', ref: `${w.lang}:${w.word}`, level: 'B1', order: -1, manual: true };
}

export const DECKS: { id: DeckId; name: string; lang: Lang }[] = [
  { id: 'de-vocab', name: 'Deutsch · Wortschatz', lang: 'de' },
  { id: 'de-grammar', name: 'Deutsch · Grammatik', lang: 'de' },
];
