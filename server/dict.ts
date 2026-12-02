// Online dictionary (English Wiktionary). Three cache layers:
//   Redis (hot, 1 day) → MongoDB (durable, 180 days) → Wiktionary API.
// Found entries are also indexed in Elasticsearch for full-text search.
import { col } from './infra/mongo.ts';
import { getJson, setJson } from './infra/redis.ts';
import { indexDictionaryEntry } from './infra/search.ts';

const UA = 'BelajarJermanApp/1.0 (language learning app; uses Wiktionary API)';
const CATEGORY: Record<string, string> = { de: 'Category:German lemmas' };
const LANG_NAME: Record<string, string> = { de: 'German' };
const CACHE_DAYS = 180;

export interface DictSense {
  pos: string;
  definitions: string[];
  examples: string[];
}
export interface DictEntry {
  lang: string;
  word: string;
  senses: DictSense[];
  source: 'wiktionary';
  url: string;
}

function stripHtml(s: string): string {
  return s
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchJson(url: string): Promise<unknown> {
  const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(10_000) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`Wiktionary HTTP ${r.status}`);
  return r.json();
}

interface RestDefinition {
  partOfSpeech: string;
  language: string;
  definitions: { definition: string; examples?: string[]; parsedExamples?: { example: string }[] }[];
}

export async function lookup(lang: string, rawWord: string): Promise<DictEntry | null> {
  if (!CATEGORY[lang]) throw new Error('Unbekannte Sprache');
  const word = rawWord.trim();
  if (!word || word.length > 80) return null;
  const key = `${lang}:${word}`;

  const hot = await getJson<{ e: DictEntry | null }>(`dict:${key}`).catch(() => null);
  if (hot) return hot.e;

  const doc = await col.dictCache().findOne({ _id: key });
  if (doc && Date.now() - doc.fetchedAt.getTime() < CACHE_DAYS * 86400_000) {
    setJson(`dict:${key}`, { e: doc.entry }, 86400).catch(() => {});
    return doc.entry as DictEntry | null;
  }

  const json = (await fetchJson(`https://en.wiktionary.org/api/rest_v1/page/definition/${encodeURIComponent(word.replace(/ /g, '_'))}`)) as Record<string, RestDefinition[]> | null;
  const senses: DictSense[] = (json?.[lang] ?? [])
    .filter((b) => b.language === LANG_NAME[lang])
    .map((b) => ({
      pos: b.partOfSpeech,
      definitions: b.definitions.map((d) => stripHtml(d.definition)).filter(Boolean).slice(0, 6),
      examples: b.definitions
        .flatMap((d) => d.parsedExamples?.map((e) => e.example) ?? d.examples ?? [])
        .map(stripHtml)
        .filter(Boolean)
        .slice(0, 3),
    }))
    .filter((s) => s.definitions.length > 0);

  const entry: DictEntry | null = senses.length
    ? { lang, word, senses, source: 'wiktionary', url: `https://en.wiktionary.org/wiki/${encodeURIComponent(word)}#${LANG_NAME[lang]}` }
    : null;
  await col.dictCache().updateOne({ _id: key }, { $set: { lang, word, entry, fetchedAt: new Date() } }, { upsert: true });
  setJson(`dict:${key}`, { e: entry }, 86400).catch(() => {});
  if (entry) indexDictionaryEntry(lang, word, senses.flatMap((s) => s.definitions)).catch(() => {});
  return entry;
}

const LETTERS = 'abcdefghijklmnoprstuvwz';

async function harvestLemmas(lang: string) {
  const prefix = LETTERS[Math.floor(Math.random() * LETTERS.length)] + 'aeiouäö'[Math.floor(Math.random() * 7)];
  const url =
    'https://en.wiktionary.org/w/api.php?action=query&list=categorymembers&format=json&cmnamespace=0&cmlimit=100' +
    `&cmtitle=${encodeURIComponent(CATEGORY[lang])}&cmstartsortkeyprefix=${prefix}`;
  const json = (await fetchJson(url)) as { query?: { categorymembers?: { title: string }[] } } | null;
  const titles = (json?.query?.categorymembers ?? [])
    .map((m) => m.title)
    .filter((t) => /^[a-zäöüß-]+( [a-zäöüß]+)?$/i.test(t) && !t.startsWith('-') && !t.endsWith('-') && t.length <= 24);
  if (titles.length)
    await col.lemmas().bulkWrite(
      titles.map((t) => ({ updateOne: { filter: { _id: `${lang}:${t}` }, update: { $setOnInsert: { lang, word: t } }, upsert: true } })),
    );
}

export async function randomEntry(lang: string, exclude: Set<string>): Promise<DictEntry | null> {
  if (!CATEGORY[lang]) throw new Error('Unbekannte Sprache');
  const count = await col.lemmas().countDocuments({ lang });
  if (count < 300 || Math.random() < 0.15) await harvestLemmas(lang).catch(() => {});
  for (let attempt = 0; attempt < 6; attempt++) {
    const [row] = await col.lemmas().aggregate<{ _id: string; word: string }>([{ $match: { lang } }, { $sample: { size: 1 } }]).toArray();
    if (!row) return null;
    if (exclude.has(row.word.toLowerCase())) continue;
    const e = await lookup(lang, row.word);
    if (e) return e;
    await col.lemmas().deleteOne({ _id: row._id });
  }
  return null;
}

export async function cacheStats(lang: string) {
  const [lemmas, cached] = await Promise.all([col.lemmas().countDocuments({ lang }), col.dictCache().countDocuments({ lang, entry: { $ne: null } })]);
  return { lemmas, cached };
}
