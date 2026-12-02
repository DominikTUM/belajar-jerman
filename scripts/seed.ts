// Seed script: loads the prepared vocabulary, grammar and readings into MongoDB + Elasticsearch.
// Usage: node scripts/seed.ts   (env: MONGO_URL, MONGO_DB, REDIS_URL, ELASTICSEARCH_URL)
import { config } from '../server/config.ts';
import { client, connectMongo } from '../server/infra/mongo.ts';
import { connectRedis, redis } from '../server/infra/redis.ts';
import { ensureIndices, es } from '../server/infra/search.ts';
import { seedContent } from '../server/seed.ts';

const started = Date.now();
try {
  await connectMongo();
  await connectRedis();
  // Elasticsearch ist optional: ohne läuft das Seeding nur gegen MongoDB, die Volltextsuche bleibt aus.
  if (!config.esEnabled) console.log('Elasticsearch deaktiviert (ELASTICSEARCH_ENABLED=false)');
  else if (await waitForElasticsearch()) await ensureIndices();
  else console.warn('Elasticsearch nicht erreichbar – überspringe Indexierung (Suche deaktiviert)');
  await seedContent();
  console.log(`Seed abgeschlossen in ${((Date.now() - started) / 1000).toFixed(1)} s`);
} catch (e) {
  console.error('Seed fehlgeschlagen:', e);
  process.exitCode = 1;
} finally {
  await client.close();
  await redis.quit().catch(() => {});
  await es.close();
}

async function waitForElasticsearch(): Promise<boolean> {
  const tries = Number(process.env.ES_WAIT_TRIES ?? 15);
  for (let i = 0; i < tries; i++) {
    try {
      const h = await es.cluster.health({ wait_for_status: 'yellow', timeout: '5s' });
      if (h.status !== 'red') return true;
    } catch {
      /* not ready yet */
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  return false;
}
