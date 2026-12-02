// Content (vocabulary, grammar, readings) lives in MongoDB. The server assembles it into a
// versioned bundle, caches it in memory + Redis and applies it to the shared registries.
import type { ContentBundle, Level } from '../src/content/types.ts';
import { applyBundle } from '../src/content/index.ts';
import { col } from './infra/mongo.ts';
import { getJson, setJson } from './infra/redis.ts';

let current: ContentBundle | null = null;

const strip = <T extends { _id: string; source?: string; updatedAt?: Date }>(d: T) => {
  const { _id, source, updatedAt, ...rest } = d;
  void source;
  void updatedAt;
  return { id: _id, ...rest };
};

export async function contentVersionInDb(): Promise<string | null> {
  const m = await col.meta().findOne({ _id: 'contentVersion' });
  return (m?.value as string) ?? null;
}

async function loadFromMongo(version: string): Promise<ContentBundle> {
  const [vocab, grammar, readings, cando] = await Promise.all([
    col.vocab().find().sort({ order: 1 }).toArray(),
    col.grammar().find().sort({ order: 1 }).toArray(),
    col.readings().find().sort({ order: 1 }).toArray(),
    col.cando().find().sort({ order: 1 }).toArray(),
  ]);
  return {
    version,
    vocab: vocab.map(strip) as ContentBundle['vocab'],
    grammar: grammar.map((g) => {
      const { order, ...rest } = strip(g) as ReturnType<typeof strip> & { order?: number };
      void order;
      return rest;
    }) as ContentBundle['grammar'],
    readings: readings.map((r) => {
      const { order, ...rest } = strip(r) as ReturnType<typeof strip> & { order?: number };
      void order;
      return rest;
    }) as ContentBundle['readings'],
    cando: cando.map((c) => ({ level: c.level as Level, items: c.items })),
  };
}

/** Get the current bundle (memory → Redis → MongoDB). Re-applies registries when the version changed. */
export async function getBundle(): Promise<ContentBundle | null> {
  const version = await contentVersionInDb();
  if (!version) return null;
  if (current?.version === version) return current;
  const key = `content:bundle:${version}`;
  let b = await getJson<ContentBundle>(key).catch(() => null);
  if (!b) {
    b = await loadFromMongo(version);
    setJson(key, b, 7 * 86400).catch(() => {});
  }
  current = b;
  applyBundle(b);
  return b;
}

export const currentVersion = () => current?.version ?? null;
