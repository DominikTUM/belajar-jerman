// Loads the DB-backed content bundle with stale-while-revalidate caching in IndexedDB.
import { applyBundle, type ContentBundle } from '../content';
import { cacheGet, cacheSet } from './cache';
import { t } from '../i18n';

const KEY = 'content:bundle';

async function fetchBundle(cachedVersion?: string): Promise<ContentBundle | null> {
  const res = await fetch('/api/content', {
    headers: cachedVersion ? { 'If-None-Match': `"${cachedVersion}"` } : undefined,
    credentials: 'same-origin',
  });
  if (res.status === 304) return null;
  if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? t('Inhalte nicht verfügbar ({status})', { status: res.status }));
  return (await res.json()) as ContentBundle;
}

/**
 * Apply cached content immediately if available, then revalidate in the background.
 * Resolves once content is usable. `onUpdate` fires when a newer version was applied later.
 */
export async function loadContent(onUpdate: (version: string) => void): Promise<string> {
  const cached = await cacheGet<ContentBundle>(KEY);
  if (cached) {
    applyBundle(cached);
    fetchBundle(cached.version)
      .then((fresh) => {
        if (fresh && fresh.version !== cached.version) {
          applyBundle(fresh);
          cacheSet(KEY, fresh);
          onUpdate(fresh.version);
        }
      })
      .catch(() => {
        /* offline: keep cached content */
      });
    return cached.version;
  }
  const fresh = await fetchBundle();
  if (!fresh) throw new Error(t('Inhalte nicht verfügbar'));
  applyBundle(fresh);
  cacheSet(KEY, fresh);
  return fresh.version;
}
