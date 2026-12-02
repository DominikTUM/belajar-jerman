// Server-side view of a learner's state – used by the MCP server and the journal API.
import { ObjectId } from 'mongodb';
import { DefaultScheduler } from 'ts-fsrs';
import {
  CANDO_DE,
  CARD_BY_ID,
  CARDS,
  DE_DICT,
  DE_GRAMMAR,
  DE_VOCAB,
  DE_VOCAB_BY_ID,
  GRAMMAR_BY_ID,
  READINGS,
  LEVELS,
  lemmaOf,
  type CustomWord,
  type Level,
} from '../src/content/index.ts';
import { col, type IssueDoc, type WritingDoc } from './infra/mongo.ts';

const scheduler = await DefaultScheduler({
  desiredRetention: 0.9,
  enableFuzz: true,
  enableShortTerm: true,
  learningSteps: ['1m', '10m'],
  relearningSteps: ['10m'],
  maximumInterval: 3650,
});

export interface CardState {
  stability: number;
  difficulty: number;
  state: number;
  dueAt: string | Date;
  lastReviewAt: string | Date | null;
  reps: number;
  lapses: number;
  scheduledDays: number;
  [k: string]: unknown;
}

export type Stage = 'new' | 'learning' | 'young' | 'mature';
export const stageOf = (s?: CardState): Stage =>
  !s || s.state === 0 ? 'new' : s.state === 1 || s.state === 3 ? 'learning' : s.scheduledDays >= 21 ? 'mature' : 'young';

const slug = (s: string) => s.toLowerCase().replace(/\s+/g, '_');

export async function loadCards(uid: ObjectId) {
  const docs = await col.cards().find({ userId: uid }).toArray();
  return new Map(docs.map((d) => [d.cardId, { deck: d.deck, due: d.due, state: d.state as unknown as CardState }]));
}

export async function getKv<T>(uid: ObjectId, key: string, fallback: T): Promise<T> {
  const d = await col.kv().findOne({ userId: uid, key });
  return d ? (d.value as T) : fallback;
}
export async function setKv(uid: ObjectId, key: string, value: unknown) {
  await col.kv().updateOne({ userId: uid, key }, { $set: { value } }, { upsert: true });
}

export function describeCard(id: string, customWords: CustomWord[] = []): { lang: 'de'; kind: string; text: string } | null {
  const def = CARD_BY_ID.get(id);
  if (def) {
    switch (def.kind) {
      case 'dev-r':
      case 'dev-p': {
        const v = DE_VOCAB_BY_ID.get(def.ref);
        return v ? { lang: 'de', kind: def.kind === 'dev-r' ? 'Wort erkennen' : 'Wort produzieren', text: `${v.word} = ${v.tr}` } : null;
      }
      case 'gram': {
        const g = GRAMMAR_BY_ID.get(def.ref);
        return g ? { lang: 'de', kind: 'Grammatik', text: `${g.title} (${g.level})` } : null;
      }
    }
  }
  if (id.startsWith('cw:')) {
    const [, , w] = id.split(':');
    const cw = customWords.find((x) => slug(x.word) === w);
    return { lang: 'de', kind: 'Wörterbuch-Wort', text: cw ? `${cw.word} = ${cw.meaning}` : w };
  }
  return null;
}

async function streak(uid: ObjectId): Promise<number> {
  const rows = await col
    .reviews()
    .aggregate<{ _id: string }>([{ $match: { userId: uid, ts: { $gt: new Date(Date.now() - 400 * 86400_000) } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$ts' } } } }])
    .toArray();
  const days = new Set(rows.map((r) => r._id));
  const key = (d: Date) => d.toISOString().slice(0, 10);
  const d = new Date();
  if (!days.has(key(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(key(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export async function learningStatus(uid: ObjectId) {
  const cards = await loadCards(uid);
  const settings = await getKv(uid, 'settings', { levels: ['A1'] } as { levels: Level[] });
  const now = Date.now();
  const decks: Record<string, { started: number; due: number; stages: Record<Stage, number>; total: number }> = {};
  for (const d of ['de-vocab', 'de-grammar'])
    decks[d] = { started: 0, due: 0, stages: { new: 0, learning: 0, young: 0, mature: 0 }, total: CARDS.filter((c) => c.deck === d).length };
  for (const [, c] of cards) {
    const d = decks[c.deck];
    if (!d) continue;
    d.started++;
    if (c.due.getTime() <= now) d.due++;
    d.stages[stageOf(c.state)]++;
  }
  const vocabByLevel = [...LEVELS].map((l) => {
    const items = DE_VOCAB.filter((v) => v.level === l);
    const known = items.filter((v) => ['young', 'mature'].includes(stageOf(cards.get(`dev:${v.id}:r`)?.state))).length;
    return { level: l, known, total: items.length };
  });
  const grammarDone = DE_GRAMMAR.filter((g) => cards.has(`gram:${g.id}`)).map((g) => ({ id: g.id, title: g.title, level: g.level, stage: stageOf(cards.get(`gram:${g.id}`)?.state) }));
  const tests = await col
    .results()
    .aggregate<{ _id: string; best: number; attempts: number }>([
      { $match: { userId: uid, kind: 'test' } },
      { $group: { _id: '$ref', best: { $max: { $divide: ['$score', '$total'] } }, attempts: { $sum: 1 } } },
    ])
    .toArray();
  const weekRows = await col.reviews().find({ userId: uid, ts: { $gt: new Date(now - 7 * 86400_000) } }, { projection: { rating: 1 } }).toArray();
  const cando = await getKv<string[]>(uid, 'cando', []);
  const readTexts = await getKv<string[]>(uid, 'readTexts', []);
  const customWords = await getKv<CustomWord[]>(uid, 'customWords', []);
  return {
    activeLevels: settings.levels,
    streakDays: await streak(uid),
    last7Days: {
      reviews: weekRows.length,
      accuracyPercent: weekRows.length ? Math.round((weekRows.filter((r) => r.rating > 1).length / weekRows.length) * 100) : null,
    },
    decks,
    germanVocabularyByLevel: vocabByLevel,
    grammarLessonsDone: grammarDone,
    levelTests: tests.map((t) => ({ test: t._id, bestPercent: Math.round(t.best * 100), attempts: t.attempts, passed: t.best >= 0.7 })),
    canDo: CANDO_DE.map((c) => ({
      level: c.level,
      achieved: c.items.filter((_, i) => cando.includes(`de:${c.level}:${i}`)),
      total: c.items.length,
    })),
    readingsDone: READINGS.filter((r) => readTexts.includes(r.id)).map((r) => `${r.title} (${r.level})`),
    customDictionaryWords: customWords.length,
    openIssues: await col.issues().countDocuments({ userId: uid, status: 'open' }),
  };
}

export async function weakSpots(uid: ObjectId, limit = 20) {
  const cards = await loadCards(uid);
  const custom = await getKv<CustomWord[]>(uid, 'customWords', []);
  const leeches = [...cards.entries()]
    .filter(([, c]) => c.state.lapses >= 2)
    .sort((a, b) => b[1].state.lapses - a[1].state.lapses)
    .slice(0, limit)
    .map(([id, c]) => ({ ...describeCard(id, custom), lapses: c.state.lapses, stage: stageOf(c.state) }));
  const misses = await col
    .reviews()
    .aggregate<{ _id: string; misses: number; last: Date }>([
      { $match: { userId: uid, rating: 1, ts: { $gt: new Date(Date.now() - 14 * 86400_000) } } },
      { $group: { _id: '$cardId', misses: { $sum: 1 }, last: { $max: '$ts' } } },
      { $sort: { misses: -1, last: -1 } },
      { $limit: limit },
    ])
    .toArray();
  const results = await col.results().find({ userId: uid, kind: { $in: ['test', 'grammar'] } }).sort({ ts: -1 }).limit(15).toArray();
  return {
    leeches,
    recentlyForgotten: misses.map((m) => ({ ...describeCard(m._id, custom), timesForgotten14d: m.misses })),
    weakGrammarLessons: results
      .filter((r) => r.kind === 'grammar' && r.score / r.total < 0.7)
      .map((r) => ({ lesson: GRAMMAR_BY_ID.get(r.ref)?.title ?? r.ref, percent: Math.round((r.score / r.total) * 100) })),
    levelTestWeaknesses: results
      .filter((r) => r.kind === 'test' && r.detail)
      .map((r) => ({ test: r.ref, percent: Math.round((r.score / r.total) * 100), wrongBySection: (r.detail as { wrongBySection?: unknown }).wrongBySection })),
    openIssues: await listIssues(uid, 'open'),
  };
}

export async function vocabulary(uid: ObjectId, status: 'known' | 'learning' | 'unstarted' | 'all', level?: Level, limit = 100) {
  const cards = await loadCards(uid);
  const st = (id: string) => (cards.has(id) ? stageOf(cards.get(id)!.state) : null);
  const match = (s: Stage | null) =>
    status === 'all' ? true : status === 'unstarted' ? s === null : status === 'known' ? s === 'young' || s === 'mature' : s === 'learning' || s === 'new';
  return DE_VOCAB.filter((v) => (!level || v.level === level) && match(st(`dev:${v.id}:r`)))
    .slice(0, limit)
    .map((v) => ({ word: v.word, indonesian: v.tr, pos: v.pos, level: v.level, note: v.note, stage: st(`dev:${v.id}:r`) ?? 'nicht begonnen', canProduce: ['young', 'mature'].includes(st(`dev:${v.id}:p`) ?? '') }));
}

export async function grammarOverview(uid: ObjectId, level?: Level) {
  const cards = await loadCards(uid);
  return DE_GRAMMAR.filter((g) => !level || g.level === level).map((g) => ({
    id: g.id,
    level: g.level,
    title: g.title,
    summary: g.summary,
    status: cards.has(`gram:${g.id}`) ? stageOf(cards.get(`gram:${g.id}`)!.state) : 'nicht begonnen',
  }));
}

export function lookupLocal(word: string) {
  const w = lemmaOf(word);
  return { entries: (DE_DICT.get(w) ?? []).map((e) => ({ word: e.word, indonesian: e.tr, pos: e.pos, level: e.level, note: e.note, example: e.ex, exampleIndonesian: e.exTr })) };
}

export async function addWords(uid: ObjectId, words: { word: string; meaning: string; note?: string }[]) {
  const custom = await getKv<CustomWord[]>(uid, 'customWords', []);
  const cards = await loadCards(uid);
  const added: string[] = [];
  const skipped: string[] = [];
  const now = new Date();
  for (const w of words) {
    const word = w.word.trim();
    if (!word) continue;
    const local = DE_DICT.get(lemmaOf(word))?.[0];
    const cardId = local ? `dev:${local.id}:r` : `cw:de:${slug(word)}`;
    if (cards.has(cardId)) {
      skipped.push(word);
      continue;
    }
    if (!local && !custom.some((c) => c.word === word))
      custom.push({ lang: 'de', word, meaning: w.note ? `${w.meaning} (${w.note})` : w.meaning, addedAt: Date.now() });
    await col.cards().updateOne(
      { userId: uid, cardId },
      { $setOnInsert: { deck: 'de-vocab', state: scheduler.newCard({ now }) as never, due: now, introducedAt: now, updatedAt: now } },
      { upsert: true },
    );
    added.push(word);
  }
  await setKv(uid, 'customWords', custom);
  return { added, alreadyInDeck: skipped };
}

export async function gradeWords(uid: ObjectId, results: { word: string; correct: boolean; productive?: boolean }[]) {
  const cards = await loadCards(uid);
  const out: { word: string; result: string }[] = [];
  const now = new Date();
  for (const r of results) {
    const w = lemmaOf(r.word);
    let candidates: string[] = [];
    const v = DE_DICT.get(w)?.[0];
    if (v) candidates = r.productive === false ? [`dev:${v.id}:r`] : [`dev:${v.id}:p`, `dev:${v.id}:r`];
    candidates.push(`cw:de:${slug(r.word.trim())}`);
    const id = candidates.find((c) => cards.has(c));
    if (!id) {
      out.push({ word: r.word, result: 'nicht in den Karten (ggf. mit add_words_to_deck hinzufügen)' });
      continue;
    }
    const c = cards.get(id)!;
    const before = { ...c.state, dueAt: new Date(c.state.dueAt), lastReviewAt: c.state.lastReviewAt ? new Date(c.state.lastReviewAt) : null };
    const grade = r.correct ? 3 : 1;
    const after = scheduler.review({ card: before as never, grade, now }).card as unknown as CardState;
    await col.cards().updateOne({ userId: uid, cardId: id }, { $set: { state: after as never, due: new Date(after.dueAt), updatedAt: now } });
    await col.reviews().insertOne({ userId: uid, cardId: id, deck: c.deck, rating: grade, prevState: before.state, ts: now, durationMs: null, source: 'mcp' });
    out.push({ word: r.word, result: `${r.correct ? 'richtig' : 'falsch'} → nächste Wiederholung ${new Date(after.dueAt).toISOString().slice(0, 10)}` });
  }
  return out;
}

// ---------- Issues ----------
export const issueOut = (d: IssueDoc) => ({
  id: d._id!.toHexString(),
  lang: d.lang,
  category: d.category,
  title: d.title,
  detail: d.detail ?? null,
  examples: d.examples,
  occurrences: d.occurrences,
  status: d.status,
  source: d.source,
  createdAt: d.createdAt.getTime(),
  updatedAt: d.updatedAt.getTime(),
});

export async function listIssues(uid: ObjectId, status?: 'open' | 'resolved') {
  const docs = await col
    .issues()
    .find({ userId: uid, ...(status ? { status } : {}) })
    .sort({ status: 1, updatedAt: -1 })
    .limit(200)
    .toArray();
  return docs.map(issueOut);
}

export async function logIssue(uid: ObjectId, i: { lang: string; category: string; title: string; detail?: string; example?: string }, source: 'app' | 'mcp') {
  const now = new Date();
  const existing = await col.issues().findOne({ userId: uid, lang: i.lang, status: 'open', title: { $regex: `^${i.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } });
  if (existing) {
    const examples = i.example && !existing.examples.includes(i.example) ? [...existing.examples, i.example].slice(-10) : existing.examples;
    await col.issues().updateOne({ _id: existing._id }, { $inc: { occurrences: 1 }, $set: { examples, updatedAt: now, ...(i.detail ? { detail: i.detail } : {}) } });
    return { id: existing._id.toHexString(), occurrences: existing.occurrences + 1, merged: true };
  }
  const r = await col.issues().insertOne({
    userId: uid,
    lang: i.lang,
    category: i.category,
    title: i.title,
    detail: i.detail,
    examples: i.example ? [i.example] : [],
    occurrences: 1,
    status: 'open',
    source,
    createdAt: now,
    updatedAt: now,
  });
  return { id: r.insertedId.toHexString(), occurrences: 1, merged: false };
}

export async function updateIssue(uid: ObjectId, id: string, patch: { status?: 'open' | 'resolved'; detail?: string }) {
  if (!ObjectId.isValid(id)) return false;
  const set: Partial<IssueDoc> = { updatedAt: new Date() };
  if (patch.status) set.status = patch.status;
  if (patch.detail) set.detail = patch.detail;
  const r = await col.issues().updateOne({ _id: new ObjectId(id), userId: uid }, { $set: set });
  return r.matchedCount > 0;
}

// ---------- Writing sessions ----------
export const writingOut = (d: WritingDoc) => ({
  id: d._id!.toHexString(),
  lang: d.lang,
  mode: d.mode,
  direction: d.direction ?? null,
  level: d.level ?? null,
  score: d.score ?? null,
  summary: d.summary ?? null,
  strengths: d.strengths,
  mistakes: d.mistakes,
  newWords: d.newWords,
  exchanges: d.exchanges ?? null,
  ts: d.ts.getTime(),
});

export async function listWritingSessions(uid: ObjectId, limit = 30) {
  return (await col.writing().find({ userId: uid }).sort({ ts: -1 }).limit(limit).toArray()).map(writingOut);
}

export async function logWritingSession(uid: ObjectId, s: Omit<WritingDoc, '_id' | 'userId' | 'ts'>) {
  const r = await col.writing().insertOne({ ...s, userId: uid, ts: new Date() });
  return r.insertedId.toHexString();
}

// ---------- Writing tasks ----------
// Prompts are in German (the learner writes German); the tutor explains in Indonesian.
const TOPICS: Record<Level, string[]> = {
  A1: ['Stell dich vor (Name, Herkunft, Wohnort, Beruf).', 'Beschreibe deine Familie.', 'Was isst und trinkst du gern?', 'Beschreibe dein Zimmer oder deine Wohnung.'],
  A2: ['Erzähl von deinem letzten Wochenende.', 'Schreib eine Nachricht an eine Freundin und lade sie ein.', 'Beschreibe deinen Tagesablauf.', 'Erzähl von deiner letzten Reise.'],
  B1: ['Was sind Vor- und Nachteile vom Leben in der Stadt?', 'Erzähl von einem Problem, das du gelöst hast.', 'Beschreibe ein Fest oder eine Tradition aus Indonesien.', 'Schreib eine Beschwerde an ein Hotel.'],
  B2: ['Sollte man in Deutschland mehr Fremdsprachen in der Grundschule unterrichten? Argumentiere.', 'Wie verändern soziale Medien unsere Kommunikation?', 'Schreib eine formelle E-Mail an eine Universität.', 'Diskutiere: Tourismus auf Bali – Segen oder Fluch?'],
  C1: ['Analysiere die Rolle von Gemeinschaft („gotong royong“) in der modernen Gesellschaft.', 'Verfasse einen Kommentar zum Fachkräftemangel in Deutschland.', 'Schreib eine kurze Rede zur Eröffnung eines Seminars.', 'Erkläre ein Sprichwort und wende es auf eine aktuelle Situation an.'],
  C2: ['Schreib einen Essay (ca. 400 Wörter) über Mehrsprachigkeit.', 'Fasse einen Gesetzestext in einfacher Sprache zusammen.', 'Verfasse eine literarische Kurzszene.', 'Schreib eine Glosse über den Berufsverkehr.'],
};

export async function writingTask(
  uid: ObjectId,
  mode: 'translation' | 'free-writing' | 'conversation',
  direction: 'id-to-de' | 'de-to-id' | 'both',
  level: Level,
  count = 5,
) {
  if (mode === 'translation') {
    const pool: { german: string; indonesian: string; level: string }[] = [
      ...DE_VOCAB.filter((v) => v.ex && v.exTr && v.level === level).map((v) => ({ german: v.ex!, indonesian: v.exTr!, level: v.level })),
      ...DE_GRAMMAR.filter((g) => g.level === level).flatMap((g) => g.examples.map(([de, id]) => ({ german: de, indonesian: id, level: g.level }))),
    ];
    const picked = pool.sort(() => Math.random() - 0.5).slice(0, count);
    return {
      instructions:
        direction === 'de-to-id'
          ? 'Gib der lernenden Person nacheinander die deutschen Sätze und lass sie ins Indonesische übersetzen. Bewerte die Bedeutung, nicht Wort für Wort. Erkläre auf Indonesisch.'
          : direction === 'id-to-de'
            ? 'Gib der lernenden Person nacheinander die indonesischen Sätze und lass sie ins Deutsche übersetzen. Akzeptiere sinngleiche Varianten; korrigiere Artikel, Kasus, Verbposition und Endungen. Erkläre auf Indonesisch.'
            : 'Wechsle die Richtung ab: mal Indonesisch → Deutsch, mal Deutsch → Indonesisch.',
      items: picked.map((p, i) => ({ nr: i + 1, ...p })),
      afterwards: 'Rufe am Ende log_writing_session mit Punktzahl, Fehlern und Stärken auf und für wiederkehrende Fehler log_issue.',
    };
  }
  return {
    instructions:
      mode === 'conversation'
        ? 'Führe ein natürliches Gespräch auf Deutsch auf dem Niveau der lernenden Person. Benutze hauptsächlich bekannten Wortschatz (ca. 90–95 % bekannte Wörter). Korrigiere Fehler kurz und freundlich nach jeder Antwort (recast); erkläre auf Indonesisch nur bei Bedarf.'
        : 'Gib der lernenden Person das Schreibthema (auf Deutsch). Nach dem Text: markiere Fehler, gib eine korrigierte Fassung, erkläre die 2–3 wichtigsten Punkte auf Indonesisch und bewerte (0–100).',
    topicSuggestions: TOPICS[level],
    knownVocabularySample: await vocabulary(uid, 'known', undefined, 120),
    currentlyLearning: await vocabulary(uid, 'learning', undefined, 40),
    afterwards: 'Rufe am Ende log_writing_session auf. Neue nützliche Wörter mit add_words_to_deck aufnehmen, richtig/falsch benutzte bekannte Wörter mit grade_words bewerten, wiederkehrende Fehler mit log_issue festhalten.',
  };
}

// ---------- Level assessment (writing part, rated by an AI tutor) ----------
const RUBRIC = [
  { key: 'task', name: 'Aufgabenerfüllung', desc: 'Inhalt vollständig, Textsorte und Adressat getroffen' },
  { key: 'coherence', name: 'Kohärenz & Aufbau', desc: 'Gliederung, Konnektoren, Absatzlogik' },
  { key: 'vocabulary', name: 'Wortschatzspektrum', desc: 'Breite, Präzision, Idiomatik, Wortbildung' },
  { key: 'grammar', name: 'Grammatische Korrektheit', desc: 'Artikel, Kasus, Verbposition, Konjugation, Rechtschreibung' },
  { key: 'register', name: 'Register & Stil', desc: 'angemessene Formalität (du/Sie), Höflichkeit, Stilmittel' },
] as const;

const LEVEL_DESCRIPTORS: Record<Level, string> = {
  A1: 'Einfache Sätze über sich selbst; isolierte Wendungen.',
  A2: 'Kurze, einfache Notizen und Mitteilungen; einfache Konnektoren (und, aber, weil).',
  B1: 'Zusammenhängende Texte zu vertrauten Themen; Erfahrungen und Meinungen begründen.',
  B2: 'Klare, detaillierte Texte; Argumente abwägen; formelle Briefe.',
  C1: 'Gut strukturierte Texte zu komplexen Themen; flexibles Register; Kohäsionsmittel.',
  C2: 'Stilistisch souveräne, nuancierte Texte; nahezu fehlerfrei.',
};

export async function assessmentTask(uid: ObjectId, level: Level) {
  const objective = await col.results().find({ userId: uid, kind: 'test', ref: `de:${level}` }).sort({ ts: -1 }).limit(3).toArray();
  return {
    level,
    targetDescriptor: LEVEL_DESCRIPTORS[level],
    task: {
      instructions:
        'Gib der lernenden Person EINE der folgenden Schreibaufgaben (oder lass sie wählen). Mindestlänge: A1–A2 ca. 60 Wörter, B1–B2 ca. 150, C1 ca. 250, C2 ca. 400. ' +
        'Keine Hilfe während des Schreibens. Danach jedes Kriterium mit 0–5 bewerten (3 = Niveau erreicht), Fehler mit Korrektur auflisten (Erklärungen auf Indonesisch) und record_level_assessment aufrufen.',
      prompts: TOPICS[level],
    },
    rubric: RUBRIC.map((r) => ({ ...r, scale: '0 = nicht vorhanden · 1–2 = unter Niveau · 3 = Niveau erreicht · 4–5 = über Niveau' })),
    previousObjectiveTests: objective.map((r) => ({ percent: Math.round((r.score / r.total) * 100), date: r.ts.toISOString().slice(0, 10) })),
  };
}

export async function recordAssessment(
  uid: ObjectId,
  a: { level: Level; criteria: Record<string, number>; feedback: string; wordCount?: number; mistakes?: { original: string; correction: string; explanation?: string }[] },
) {
  const values = RUBRIC.map((r) => Math.max(0, Math.min(5, a.criteria[r.key] ?? 0)));
  const score = values.reduce((s, v) => s + v, 0);
  const total = RUBRIC.length * 5;
  const passed = values.every((v) => v >= 3);
  const r = await col.results().insertOne({
    userId: uid,
    kind: 'assessment',
    ref: `de:${a.level}`,
    score,
    total,
    detail: { criteria: Object.fromEntries(RUBRIC.map((rb, i) => [rb.key, values[i]])), feedback: a.feedback, wordCount: a.wordCount, mistakes: a.mistakes ?? [], passed },
    ts: new Date(),
  });
  return { id: r.insertedId.toHexString(), percent: Math.round((score / total) * 100), passed, note: passed ? 'Alle Kriterien auf Niveau – Schreibteil bestanden.' : 'Mindestens ein Kriterium unter Niveau (< 3).' };
}
