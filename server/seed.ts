// Seeds the prepared learning content (src/content/data) into MongoDB and Elasticsearch.
// Idempotent: upserts seed documents, removes seed documents that no longer exist in the source,
// and leaves documents with source "admin" untouched.
import type { AnyBulkWriteOperation } from 'mongodb';
import { buildBundleFromSource, contentVersion } from '../src/content/source.ts';
import { col } from './infra/mongo.ts';
import { reindexVocabulary } from './infra/search.ts';
import { redis } from './infra/redis.ts';

type WithId = { _id: string };

async function syncCollection<T extends WithId>(c: { bulkWrite: (ops: AnyBulkWriteOperation<T>[]) => Promise<unknown>; deleteMany: (f: object) => Promise<{ deletedCount: number }> }, docs: T[]) {
  const now = new Date();
  const ops = docs.map(
    (d) =>
      ({
        replaceOne: { filter: { _id: d._id }, replacement: { ...d, source: 'seed', updatedAt: now }, upsert: true },
      }) as unknown as AnyBulkWriteOperation<T>,
  );
  if (ops.length) await c.bulkWrite(ops);
  const removed = await c.deleteMany({ source: 'seed', _id: { $nin: docs.map((d) => d._id) } });
  return { upserted: docs.length, removed: removed.deletedCount };
}

export async function seedContent(log: (m: string) => void = console.log) {
  const b = buildBundleFromSource();
  const r1 = await syncCollection(col.vocab() as never, b.vocab.map(({ id, ...v }) => ({ _id: id, ...v })));
  const r3 = await syncCollection(col.grammar() as never, b.grammar.map(({ id, ...g }, order) => ({ _id: id, ...g, order })));
  const r4 = await syncCollection(col.readings() as never, b.readings.map(({ id, ...r }, order) => ({ _id: id, ...r, order })));
  await col.cando().deleteMany({});
  await col.cando().insertMany(b.cando.map((c, i) => ({ _id: `de:${c.level}`, lang: 'de' as const, level: c.level, items: c.items, order: i })));
  log(`MongoDB: ${r1.upserted} Wörter, ${r3.upserted} Grammatik, ${r4.upserted} Texte; entfernt: ${r1.removed + r3.removed + r4.removed}`);

  // The version covers everything in the DB (incl. admin-added entries).
  const [vocab, grammar, readings] = await Promise.all([
    col.vocab().find({}, { projection: { updatedAt: 0, source: 0 } }).sort({ order: 1 }).toArray(),
    col.grammar().find({}, { projection: { updatedAt: 0, source: 0 } }).toArray(),
    col.readings().find({}, { projection: { updatedAt: 0, source: 0 } }).toArray(),
  ]);
  const version = contentVersion({ vocab, grammar, readings, cando: b.cando } as never);
  await col.meta().updateOne({ _id: 'contentVersion' }, { $set: { value: version, updatedAt: new Date() } }, { upsert: true });
  log(`Content-Version: ${version}`);

  try {
    const n = await reindexVocabulary(vocab.map(({ _id, ...v }) => ({ id: _id, ...v })) as never);
    log(`Elasticsearch: ${n} Einträge indexiert`);
  } catch (e) {
    log(`Elasticsearch übersprungen (nicht erreichbar): ${(e as Error).message}`);
  }

  // invalidate cached bundles
  try {
    for await (const keys of redis.scanIterator({ MATCH: 'content:bundle:*' })) {
      const list = Array.isArray(keys) ? keys : [keys];
      if (list.length) await redis.del(list);
    }
  } catch {
    /* ignore */
  }
  return version;
}
