const env = process.env;

export const config = {
  port: Number(env.PORT ?? 3000),
  mongoUrl: env.MONGO_URL ?? 'mongodb://localhost:27017',
  mongoDb: env.MONGO_DB ?? 'belajar-jerman',
  redisUrl: env.REDIS_URL ?? 'redis://localhost:6379',
  // ELASTICSEARCH_ENABLED=false schaltet Elasticsearch komplett ab (kein Index, keine Verbindungsversuche)
  esEnabled: (env.ELASTICSEARCH_ENABLED ?? 'true') !== 'false',
  esUrl: env.ELASTICSEARCH_URL ?? 'http://localhost:9200',
  esIndexPrefix: env.ES_INDEX_PREFIX ?? 'belajar-jerman',
  allowRegistration: env.ALLOW_REGISTRATION !== 'false',
  cookieSecure: env.COOKIE_SECURE === 'true',
  trustProxy: env.TRUST_PROXY,
  rpId: env.RP_ID,
  origin: env.ORIGIN,
  /** Public base URL (for MCP setup instructions) */
  publicUrl: env.PUBLIC_URL,
  autoSeed: env.AUTO_SEED === 'true',
};
