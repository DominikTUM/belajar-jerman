import { ExternalLink, Loader2, Plus, Shuffle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Button, Card, PageHeader, SpeakButton } from '../components/ui';
import type { DictEntry } from '../components/WordInfo';
import { customCardDef, customCardId, DE_DICT, lemmaOf } from '../content';
import { api } from '../lib/api';
import { useStore } from '../lib/store';
import { t } from '../i18n';

export function DiscoverPage() {
  const { customWords, addCustomWord, introduce, cards } = useStore();
  const lang = 'de' as const;
  const [entry, setEntry] = useState<DictEntry | null>(null);
  const [stats, setStats] = useState<{ lemmas: number; cached: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState<DictEntry[]>([]);

  const next = useCallback(async (tries = 0): Promise<void> => {
    setBusy(true);
    setError('');
    try {
      // don't suggest words already in the app vocabulary or added by the user
      const exclude = [...customWords.filter((w) => w.lang === lang).map((w) => w.word)];
      const r = await api<{ entry: DictEntry | null; stats: { lemmas: number; cached: number } }>(
        `/dict/random?lang=${lang}&exclude=${encodeURIComponent(exclude.slice(-200).join(','))}`,
      );
      const known = DE_DICT.has(lemmaOf(r.entry?.word ?? ''));
      if (r.entry && known && tries < 5) return next(tries + 1);
      setEntry(r.entry);
      setStats(r.stats);
      if (r.entry) setHistory((h) => [r.entry!, ...h].slice(0, 20));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }, [customWords]);

  useEffect(() => {
    setEntry(null);
    next();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const added = (e: DictEntry) => customWords.some((w) => w.lang === lang && w.word === e.word);
  const add = (e: DictEntry) => {
    const w = {
      lang,
      word: e.word,
      meaning: e.senses.flatMap((s) => s.definitions).slice(0, 3).join('; '),
      pos: e.senses[0]?.pos,
      example: e.senses[0]?.examples[0],
      addedAt: Date.now(),
    };
    addCustomWord(w);
    if (!cards.has(customCardId(w))) introduce([customCardDef(w)]);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title={t("Entdecken")}
        subtitle={t("Zufällige Wörter aus dem Online-Wörterbuch (Wiktionary). Gefällt dir ein Wort, nimm es in deine Karten auf. Abgerufene Einträge werden auf dem Server zwischengespeichert.")}
      />
      <Card className="min-h-56 p-6">
        {busy && !entry && (
          <div className="flex h-44 items-center justify-center text-stone-500">
            <Loader2 className="animate-spin" />
          </div>
        )}
        {error && <div className="text-sm text-red-600">{error}</div>}
        {entry && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-4xl font-bold">{entry.word}</span>
              <SpeakButton text={entry.word} lang={lang} size={22} />
              <a href={entry.url} target="_blank" rel="noreferrer" className="ml-auto text-stone-400 hover:text-nila-600" aria-label={t("Auf Wiktionary öffnen")}>
                <ExternalLink size={18} />
              </a>
            </div>
            {entry.senses.map((s, i) => (
              <div key={i}>
                <div className="text-xs text-stone-500 italic">{s.pos}</div>
                <ol className="ml-5 list-decimal">
                  {s.definitions.map((d, j) => (
                    <li key={j}>{d}</li>
                  ))}
                </ol>
                {s.examples.map((ex, j) => (
                  <div key={j} className="mt-1 text-sm text-stone-600 italic dark:text-stone-400">
                    {ex}
                  </div>
                ))}
              </div>
            ))}
            <div className="flex gap-2 pt-2">
              <Button onClick={() => add(entry)} disabled={added(entry)} variant={added(entry) ? 'secondary' : 'success'}>
                <Plus size={16} /> {added(entry) ? t("In deinen Karten") : t("Lernen")}
              </Button>
              <Button variant="secondary" onClick={() => next()} disabled={busy}>
                {busy ? <Loader2 className="animate-spin" size={16} /> : <Shuffle size={16} />} {t("Nächstes Wort")}
              </Button>
            </div>
          </div>
        )}
      </Card>
      <p className="mt-2 text-xs text-stone-500">
        {t("Bedeutungen auf Englisch · Quelle: en.wiktionary.org (CC BY-SA)")}
        {stats && t(" · {lemmas} Stichwörter lokal bekannt, {cached} Einträge gecacht", { lemmas: stats.lemmas, cached: stats.cached })}
      </p>

      {history.length > 1 && (
        <>
          <h2 className="mt-6 mb-2 font-semibold">{t("Zuletzt angesehen")}</h2>
          <Card className="divide-y divide-stone-100 p-0 dark:divide-stone-800">
            {history.slice(1).map((h) => (
              <div key={h.word} className="flex items-center gap-2 px-4 py-2">
                <div className="min-w-0 flex-1">
                  <b>{h.word}</b> <span className="text-sm text-stone-600 dark:text-stone-400">– {h.senses[0]?.definitions[0]}</span>
                </div>
                <Button size="sm" variant="ghost" disabled={added(h)} onClick={() => add(h)}>
                  <Plus size={14} />
                </Button>
              </div>
            ))}
          </Card>
        </>
      )}
    </div>
  );
}
