// Seed script: loads the prepared vocabulary, grammar and readings into MongoDB + Elasticsearch.
// Usage: node scripts/seed.ts   (env: MONGO_URL, MONGO_DB, REDIS_URL, ELASTICSEARCH_URL)
import { client, connectMongo } from '../server/infra/mongo.ts';
import { connectRedis, redis } from '../server/infra/redis.ts';
import { ensureIndices, es } from '../server/infra/search.ts';
import { seedContent } from '../server/seed.ts';

const started = Date.now();
try {
  await connectMongo();
  await connectRedis();
  await waitForElasticsearch();
  await ensureIndices();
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

async function waitForElasticsearch() {
  for (let i = 0; i < 60; i++) {
    try {
      const h = await es.cluster.health({ wait_for_status: 'yellow', timeout: '5s' });
      if (h.status !== 'red') return;
    } catch {
      /* not ready yet */
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error('Elasticsearch nicht erreichbar');
}
