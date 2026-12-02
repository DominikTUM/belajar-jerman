import { t } from '../i18n';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (fn: () => void) => {
  onUnauthorized = fn;
};

export async function api<T = unknown>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method: opts.method ?? (opts.body !== undefined ? 'POST' : 'GET'),
    headers: opts.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    credentials: 'same-origin',
  });
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* empty */
  }
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/')) onUnauthorized?.();
    throw new ApiError(res.status, (data as { error?: string })?.error ?? t('Fehler {status}', { status: res.status }));
  }
  return data as T;
}

// ---- Outbox: writes that failed (offline) are retried later ----
const OUTBOX_KEY = 'belajar-outbox';
interface OutboxItem {
  path: string;
  method?: string;
  body: unknown;
}

function readOutbox(): OutboxItem[] {
  try {
    return JSON.parse(localStorage.getItem(OUTBOX_KEY) ?? '[]');
  } catch {
    return [];
  }
}
function writeOutbox(items: OutboxItem[]) {
  try {
    localStorage.setItem(OUTBOX_KEY, JSON.stringify(items));
  } catch {
    /* storage unavailable */
  }
}

export const outboxSize = () => readOutbox().length;

/** Send a write; if the network fails, keep it for later. */
export async function sendWrite(path: string, body: unknown, method?: string): Promise<void> {
  try {
    await api(path, { body, method });
  } catch (e) {
    if (e instanceof ApiError && e.status < 500 && e.status !== 0) throw e;
    writeOutbox([...readOutbox(), { path, body, method }]);
  }
}

let flushing = false;
export async function flushOutbox(): Promise<void> {
  if (flushing) return;
  flushing = true;
  try {
    let items = readOutbox();
    while (items.length) {
      try {
        await api(items[0].path, { body: items[0].body, method: items[0].method });
      } catch (e) {
        if (!(e instanceof ApiError) || e.status >= 500) break; // still offline
        // client error: drop the item
      }
      items = items.slice(1);
      writeOutbox(items);
    }
  } finally {
    flushing = false;
  }
}
