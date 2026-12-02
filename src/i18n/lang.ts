// UI language state. Pure TypeScript (no React, no DOM requirement) so the content layer can
// share it with the server, where the language is always German.
export type UiLang = 'de' | 'id';
export const UI_LANGS: { id: UiLang; label: string }[] = [
  { id: 'de', label: 'Deutsch' },
  { id: 'id', label: 'Bahasa Indonesia' },
];

const STORAGE_KEY = 'belajar-jerman.lang';
const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';

function detect(): UiLang {
  if (!isBrowser) return 'de';
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'de' || saved === 'id') return saved;
  } catch {
    /* storage unavailable */
  }
  // The app is made for Indonesian speakers: Indonesian unless the browser is German.
  return (navigator.language ?? 'id').toLowerCase().startsWith('de') ? 'de' : 'id';
}

let current: UiLang = detect();
if (isBrowser) document.documentElement.lang = current;
const listeners = new Set<() => void>();

export const getLang = (): UiLang => current;

/** Low-level subscription; listeners run in registration order. */
export function subscribeLang(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function setLang(lang: UiLang): void {
  if (lang === current) return;
  current = lang;
  if (isBrowser) {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* storage unavailable */
    }
    document.documentElement.lang = lang;
  }
  listeners.forEach((l) => l());
}
