// Elasticsearch: full-text search over vocabulary (app content) and cached dictionary entries.
import { Client } from '@elastic/elasticsearch';
import { config } from '../config.ts';
import type { VocabEntry } from '../../src/content/types.ts';

export const es = new Client({ node: config.esUrl, requestTimeout: 10_000 });
export const VOCAB_INDEX = `${config.esIndexPrefix}-vocabulary`;
export const DICT_INDEX = `${config.esIndexPrefix}-dictionary`;

export interface VocabSearchDoc {
  ref: string; // entry id
  word: string; // with article ("der Tisch")
  lemma: string; // without article
  tr: string; // Indonesian meaning
  pos: string;
  level: string;
  note?: string;
  example?: string;
  exampleTr?: string;
}

const lemmaOf = (w: string) => w.toLowerCase().replace(/^(der|die|das)\s+/, '');

const vocabMapping = {
  settings: {
    analysis: {
      analyzer: {
        folded: { type: 'custom' as const, tokenizer: 'standard', filter: ['lowercase', 'asciifolding'] },
      },
    },
  },
  mappings: {
    properties: {
      ref: { type: 'keyword' as const },
      word: { type: 'text' as const, analyzer: 'folded' },
      lemma: { type: 'search_as_you_type' as const, analyzer: 'folded', fields: { stem: { type: 'text' as const, analyzer: 'german' }, raw: { type: 'keyword' as const } } },
      tr: { type: 'text' as const, analyzer: 'indonesian' },
      pos: { type: 'keyword' as const },
      level: { type: 'keyword' as const },
      note: { type: 'text' as const, analyzer: 'folded' },
      example: { type: 'text' as const, analyzer: 'german' },
      exampleTr: { type: 'text' as const, analyzer: 'indonesian' },
    },
  },
};

const dictMapping = {
  mappings: {
    properties: {
      lang: { type: 'keyword' as const },
      word: { type: 'search_as_you_type' as const },
      definitions: { type: 'text' as const, analyzer: 'english' },
    },
  },
};

export async function ensureIndices() {
  if (!config.esEnabled) return;
  if (!(await es.indices.exists({ index: VOCAB_INDEX }))) await es.indices.create({ index: VOCAB_INDEX, ...vocabMapping });
  if (!(await es.indices.exists({ index: DICT_INDEX }))) await es.indices.create({ index: DICT_INDEX, ...dictMapping });
}

/** Recreate the vocabulary index from content (called by the seed script). */
export async function reindexVocabulary(vocab: VocabEntry[]) {
  if (!config.esEnabled) return 0;
  if (await es.indices.exists({ index: VOCAB_INDEX })) await es.indices.delete({ index: VOCAB_INDEX });
  await es.indices.create({ index: VOCAB_INDEX, ...vocabMapping });
  const docs: VocabSearchDoc[] = vocab.map((v) => ({ ref: v.id, word: v.word, lemma: lemmaOf(v.word), tr: v.tr, pos: v.pos, level: v.level, note: v.note, example: v.ex, exampleTr: v.exTr }));
  const operations = docs.flatMap((d) => [{ index: { _index: VOCAB_INDEX, _id: `de:${d.ref}` } }, d]);
  const r = await es.bulk({ refresh: true, operations });
  if (r.errors) throw new Error('Elasticsearch bulk index failed');
  return docs.length;
}

export async function indexDictionaryEntry(lang: string, word: string, definitions: string[]) {
  if (!config.esEnabled) return;
  await es.index({ index: DICT_INDEX, id: `${lang}:${word}`, document: { lang, word, definitions: definitions.join(' | ') } });
}

export interface SearchHit {
  ref: string;
  word: string;
  tr: string;
  level: string;
  score: number;
}

export async function searchVocabulary(q: string, size = 40): Promise<SearchHit[]> {
  if (!config.esEnabled) throw new Error('Elasticsearch ist deaktiviert');
  const r = await es.search<VocabSearchDoc>({
    index: VOCAB_INDEX,
    size,
    query: {
      bool: {
        should: [
          { term: { 'lemma.raw': { value: q.toLowerCase(), boost: 10 } } },
          { multi_match: { query: q, type: 'bool_prefix', fields: ['lemma', 'lemma._2gram', 'lemma._3gram'], boost: 4 } },
          { match: { 'lemma.stem': { query: q, boost: 3 } } },
          { match: { word: { query: q, fuzziness: 'AUTO', boost: 2 } } },
          { match: { tr: { query: q, boost: 2 } } },
          { match: { note: { query: q } } },
          { match: { example: { query: q } } },
          { match: { exampleTr: { query: q } } },
        ],
        minimum_should_match: 1,
      },
    },
  });
  return r.hits.hits.map((h) => ({
    ref: h._source!.ref,
    word: h._source!.word,
    tr: h._source!.tr,
    level: h._source!.level,
    score: h._score ?? 0,
  }));
}

export async function searchDictionary(q: string, lang?: string, size = 15) {
  if (!config.esEnabled) return [];
  const r = await es.search<{ lang: string; word: string; definitions: string }>({
    index: DICT_INDEX,
    size,
    query: {
      bool: {
        filter: lang ? [{ term: { lang } }] : [],
        should: [
          { multi_match: { query: q, type: 'bool_prefix', fields: ['word', 'word._2gram', 'word._3gram'], boost: 3 } },
          { match: { definitions: q } },
        ],
        minimum_should_match: 1,
      },
    },
  });
  return r.hits.hits.map((h) => ({ lang: h._source!.lang, word: h._source!.word, definitions: h._source!.definitions }));
}
