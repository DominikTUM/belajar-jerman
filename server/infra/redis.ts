import { createClient } from 'redis';
import { config } from '../config.ts';

export const redis = createClient({ url: config.redisUrl });
redis.on('error', (e) => console.error('[redis]', e.message));

export async function connectRedis() {
  await redis.connect();
}

export async function getJson<T>(key: string): Promise<T | null> {
  const v = await redis.get(key);
  return v ? (JSON.parse(v) as T) : null;
}

export async function setJson(key: string, value: unknown, ttlSeconds?: number) {
  const s = JSON.stringify(value);
  if (ttlSeconds) await redis.set(key, s, { EX: ttlSeconds });
  else await redis.set(key, s);
}

/** Read-through cache helper. */
export async function cached<T>(key: string, ttlSeconds: number, load: () => Promise<T>): Promise<T> {
  try {
    const hit = await getJson<T>(key);
    if (hit !== null) return hit;
  } catch {
    /* redis down: fall through */
  }
  const v = await load();
  setJson(key, v, ttlSeconds).catch(() => {});
  return v;
}

/** Fixed-window rate limit. Returns true if the call is allowed. */
export async function rateLimit(key: string, max: number, windowSeconds: number): Promise<boolean> {
  const k = `rl:${key}`;
  const n = await redis.incr(k);
  if (n === 1) await redis.expire(k, windowSeconds);
  return n <= max;
}
