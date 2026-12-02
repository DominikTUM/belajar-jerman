/** Normalize an answer for comparison: lowercase, strip accents/punctuation, unify e-variants. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // é, è, ê → e
    .replace(/[‘’'`´]/g, '')
    .replace(/[.,!?;:"“”„()[\]{}…/\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

export type Verdict = 'correct' | 'close' | 'wrong';

/** Compare a typed answer against accepted answers. "close" = typo-level difference. */
export function checkAnswer(input: string, accepted: string[]): Verdict {
  const a = normalize(input);
  if (!a) return 'wrong';
  let best = Infinity;
  for (const acc of accepted) {
    for (const variant of expandAlternatives(acc)) {
      const b = normalize(variant);
      if (a === b || a.replace(/-/g, ' ') === b.replace(/-/g, ' ')) return 'correct';
      best = Math.min(best, levenshtein(a, b));
    }
  }
  const len = Math.max(...accepted.map((x) => x.length));
  return best <= (len > 7 ? 2 : len > 3 ? 1 : 0) ? 'close' : 'wrong';
}

/** "ab/an" or "gehen (nach)" → alternatives */
function expandAlternatives(s: string): string[] {
  const parts = s.split(/\s*\/\s*/);
  const out: string[] = [];
  for (const p of parts) {
    out.push(p);
    if (/\(.*\)/.test(p)) {
      out.push(p.replace(/\s*\([^)]*\)\s*/g, ' ').trim());
      out.push(p.replace(/[()]/g, ''));
    }
  }
  return out;
}

export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function sample<T>(arr: readonly T[], n: number): T[] {
  return shuffle(arr).slice(0, n);
}

/** Split text into word tokens and separators, keeping hyphenated words together. */
export function tokenize(text: string): { t: string; word: boolean }[] {
  const out: { t: string; word: boolean }[] = [];
  const re = /([A-Za-zÀ-ÿ]+(?:-[A-Za-zÀ-ÿ]+)*)|([^A-Za-zÀ-ÿ]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) out.push({ t: m[0], word: !!m[1] });
  return out;
}

export const todayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
