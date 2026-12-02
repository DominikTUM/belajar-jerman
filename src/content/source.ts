// Builds the content bundle from the prepared source files in ./data.
// Used by the seed script (→ MongoDB) and by tests. NOT imported by the web client.
import { createHash } from 'node:crypto';
import { lines } from './helpers.ts';
import type { ContentBundle, Level, VocabEntry } from './types.ts';
import { A1, A2 } from './data/de/vocab-a.ts';
import { B1 } from './data/de/vocab-b.ts';
import { GRAMMAR_A } from './data/de/grammar-a.ts';
import { GRAMMAR_B } from './data/de/grammar-b.ts';
import { CANDO, READINGS } from './data/de/readings.ts';

const slug = (s: string) => s.toLowerCase().replace(/\s+/g, '_');

function parseVocab(): VocabEntry[] {
  const out: VocabEntry[] = [];
  const seen = new Map<string, number>();
  let order = 0;
  const src: [Level, string][] = [
    ['A1', A1],
    ['A2', A2],
    ['B1', B1],
  ];
  for (const [level, text] of src) {
    for (const [word, tr, pos, ex, exTr, note] of lines(text)) {
      const base = slug(word);
      const n = (seen.get(base) ?? 0) + 1;
      seen.set(base, n);
      const e: VocabEntry = { id: n === 1 ? base : `${base}~${n}`, word, tr, pos, level, order: order++ };
      if (ex) e.ex = ex;
      if (exTr) e.exTr = exTr;
      if (note) e.note = note;
      out.push(e);
    }
  }
  return out;
}

export function contentVersion(b: Omit<ContentBundle, 'version'>): string {
  return createHash('sha256').update(JSON.stringify(b)).digest('hex').slice(0, 16);
}

export function buildBundleFromSource(): ContentBundle {
  const body = {
    vocab: parseVocab(),
    grammar: [...GRAMMAR_A, ...GRAMMAR_B],
    readings: READINGS,
    cando: CANDO,
  };
  return { version: contentVersion(body), ...body };
}
