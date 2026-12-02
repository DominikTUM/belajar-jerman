// Client-side cache on IndexedDB (falls back to memory). Used for:
//  - the content bundle (versioned via ETag, stale-while-revalidate)
//  - the last sync snapshot per user (instant start, offline use)
//  - online dictionary lookups (TTL)
const DB_NAME = 'belajar-cache';
const STORE = 'kv';
const memory = new Map<string, unknown>();

let dbPromise: Promise<IDBDatabase | null> | null = null;
function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

interface Entry<T> {
  v: T;
  t: number; // stored at
}

export async function cacheGet<T>(key: string, maxAgeMs?: number): Promise<T | undefined> {
  let e = memory.get(key) as Entry<T> | undefined;
  if (!e) {
    const db = await openDb();
    if (db)
      e = await new Promise<Entry<T> | undefined>((resolve) => {
        try {
          const r = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
          r.onsuccess = () => resolve(r.result as Entry<T> | undefined);
          r.onerror = () => resolve(undefined);
        } catch {
          resolve(undefined);
        }
      });
    if (e) memory.set(key, e);
  }
  if (!e) return undefined;
  if (maxAgeMs !== undefined && Date.now() - e.t > maxAgeMs) return undefined;
  return e.v;
}

export async function cacheSet<T>(key: string, v: T): Promise<void> {
  const e: Entry<T> = { v, t: Date.now() };
  memory.set(key, e);
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(e, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function cacheDel(prefix: string): Promise<void> {
  for (const k of [...memory.keys()]) if (k.startsWith(prefix)) memory.delete(k);
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE, 'readwrite');
      const store = tx.objectStore(STORE);
      const r = store.openCursor();
      r.onsuccess = () => {
        const c = r.result;
        if (!c) return;
        if (String(c.key).startsWith(prefix)) c.delete();
        c.continue();
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

/** Read-through cache for GET requests (with TTL). */
export async function cachedFetch<T>(key: string, maxAgeMs: number, load: () => Promise<T>): Promise<T> {
  const hit = await cacheGet<T>(key, maxAgeMs);
  if (hit !== undefined) return hit;
  const v = await load();
  cacheSet(key, v);
  return v;
}
