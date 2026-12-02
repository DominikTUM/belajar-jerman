import { describe, expect, it } from 'vitest';
import { checkAnswer, normalize } from '../src/lib/text';
import { applyBundle, CARDS, DE_DICT, DE_GRAMMAR, DE_VOCAB, lemmaOf, READINGS } from '../src/content';
import { buildBundleFromSource } from '../src/content/source';

// Content normally comes from MongoDB; tests build the same bundle from the seed sources.
const bundle = buildBundleFromSource();
applyBundle(bundle);

describe('content bundle', () => {
  it('is versioned deterministically', () => {
    expect(buildBundleFromSource().version).toBe(bundle.version);
  });
  it('round-trips through JSON (as served by the API)', () => {
    applyBundle(JSON.parse(JSON.stringify(bundle)));
    expect(DE_VOCAB.length).toBe(bundle.vocab.length);
    expect(CARDS.length).toBeGreaterThan(600);
  });
});

describe('vocabulary content', () => {
  it('has A1, A2 and B1 entries with unique ids', () => {
    const ids = new Set(DE_VOCAB.map((v) => v.id));
    expect(ids.size).toBe(DE_VOCAB.length);
    for (const lv of ['A1', 'A2', 'B1']) expect(DE_VOCAB.filter((v) => v.level === lv).length).toBeGreaterThan(80);
  });
  it('every entry has German word, Indonesian meaning and an example', () => {
    for (const v of DE_VOCAB) {
      expect(v.word, v.id).toBeTruthy();
      expect(v.tr, v.id).toBeTruthy();
      expect(v.ex, v.id).toBeTruthy();
      expect(v.exTr, v.id).toBeTruthy();
    }
  });
  it('nouns carry an article and a plural note', () => {
    for (const v of DE_VOCAB.filter((x) => x.pos === 'n' && /^(der|die|das) /.test(x.word))) {
      expect(v.note, v.id).toBeTruthy();
    }
  });
  it('indexes by lemma', () => {
    expect(lemmaOf('der Tisch')).toBe('tisch');
    expect(DE_DICT.get(lemmaOf('der Tisch'))?.length).toBeGreaterThan(0);
  });
});

describe('grammar & readings', () => {
  it('grammar points have exercises and examples', () => {
    expect(DE_GRAMMAR.length).toBeGreaterThanOrEqual(10);
    for (const g of DE_GRAMMAR) {
      expect(g.exercises.length, g.id).toBeGreaterThan(0);
      expect(g.examples.length, g.id).toBeGreaterThan(0);
    }
  });
  it('readings have matching paragraphs and translations', () => {
    for (const r of READINGS) {
      expect(r.tr.length, r.id).toBe(r.text.length);
      for (const q of r.questions) expect(q.correct).toBeLessThan(q.options.length);
    }
  });
});

describe('text normalization', () => {
  it('treats umlauts and ß like their ASCII spellings', () => {
    expect(normalize('Grüße')).toBe('gruesse');
    expect(checkAnswer('Gruesse', ['Grüße'])).toBe('correct');
    expect(checkAnswer('Strasse', ['Straße'])).toBe('correct');
  });
  it('flags typos as close and others as wrong', () => {
    expect(checkAnswer('Schuele', ['Schule'])).not.toBe('wrong');
    expect(checkAnswer('Haus', ['Tisch'])).toBe('wrong');
  });
});
