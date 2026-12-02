import { ExternalLink, Loader2, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CARD_BY_ID, DE_DICT, customCardDef, customCardId, lemmaOf, type VocabEntry } from '../content';
import { api } from '../lib/api';
import { cachedFetch } from '../lib/cache';
import { stageOf } from '../lib/srs';
import { useStore } from '../lib/store';
import { Button, LevelBadge, SpeakButton, StageBadge } from './ui';
import { t } from '../i18n';

export interface DictSense {
  pos: string;
  definitions: string[];
  examples: string[];
}
export interface DictEntry {
  lang: string;
  word: string;
  senses: DictSense[];
  url: string;
}

/** Online dictionary lookup, cached on the client (IndexedDB) for 30 days. */
export const dictLookup = (lang: string, word: string) =>
  cachedFetch(`dict:${lang}:${word}`, 30 * 86400_000, () => api<{ entry: DictEntry | null }>(`/dict/lookup?lang=${lang}&word=${encodeURIComponent(word)}`));

/** App vocabulary entries for a word form (article and case are ignored). */
export const lookupLocal = (w: string): VocabEntry[] => DE_DICT.get(lemmaOf(w)) ?? [];

export function VocabLine({ v }: { v: VocabEntry }) {
  const { cards, introduce } = useStore();
  const rec = CARD_BY_ID.get(`dev:${v.id}:r`)!;
  const st = cards.get(rec.id);
  return (
    <div className="flex items-start gap-2 rounded-xl bg-stone-50 p-3 dark:bg-stone-800/60">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-lg font-semibold">{v.word}</span>
          <LevelBadge level={v.level} />
          <span className="text-xs text-stone-500">{v.pos}</span>
        </div>
        <div>{v.tr}</div>
        {v.note && <div className="text-xs text-stone-500">{v.pos === 'v' ? t("Formen:") : t("Plural:")} {v.note}</div>}
        {v.ex && (
          <div className="mt-1 text-sm">
            <span className="italic">{v.ex}</span> <span className="text-stone-500">– {v.exTr}</span>
          </div>
        )}
      </div>
      <SpeakButton text={v.word} />
      {st ? (
        <StageBadge stage={stageOf(st.state)} />
      ) : (
        <Button size="sm" variant="secondary" onClick={() => introduce([rec])}>
          <Plus size={14} /> {t("Lernen")}
        </Button>
      )}
    </div>
  );
}

/** Explains a word: app vocabulary first, online dictionary (Wiktionary) as fallback. */
export function WordInfo({ word, lang = 'de' }: { word: string; lang?: 'de' }) {
  const { addCustomWord, introduce, customWords, cards } = useStore();
  const local = lookupLocal(word);
  const [online, setOnline] = useState<DictEntry | null | 'loading' | 'error'>(null);

  const needOnline = !local.length;
  useEffect(() => {
    setOnline(null);
    if (!needOnline) return;
    setOnline('loading');
    let cancelled = false;
    dictLookup(lang, word.trim())
      .then(async (r) => (r.entry || word === word.toLowerCase() ? r : dictLookup(lang, word.toLowerCase())))
      .then((r) => !cancelled && setOnline(r.entry))
      .catch(() => !cancelled && setOnline('error'));
    return () => {
      cancelled = true;
    };
  }, [word, lang, needOnline]);

  const onlineEntry = online && typeof online === 'object' ? online : null;
  const already = onlineEntry && customWords.some((w) => w.lang === lang && w.word === onlineEntry.word);
  const addOnline = () => {
    if (!onlineEntry) return;
    const s = onlineEntry.senses[0];
    const w = {
      lang,
      word: onlineEntry.word,
      meaning: onlineEntry.senses.flatMap((x) => x.definitions).slice(0, 3).join('; '),
      pos: s?.pos,
      example: s?.examples[0],
      addedAt: Date.now(),
    };
    addCustomWord(w);
    if (!cards.has(customCardId(w))) introduce([customCardDef(w)]);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <span className="text-2xl font-bold">{word}</span>
        <SpeakButton text={word} lang={lang} />
      </div>

      {local.length > 0 && (
        <div className="space-y-2">
          {local.map((v) => (
            <VocabLine key={v.id} v={v} />
          ))}
        </div>
      )}

      {needOnline && (
        <div className="rounded-xl ring-1 ring-stone-200 p-3 dark:ring-stone-800">
          <div className="mb-1 flex items-center justify-between text-xs font-medium tracking-wide text-stone-500 uppercase">
            {t("Online-Wörterbuch (Wiktionary, englisch)")}
            {onlineEntry && (
              <a href={onlineEntry.url} target="_blank" rel="noreferrer" className="text-nila-700 dark:text-nila-300" aria-label={t("Wiktionary öffnen")}>
                <ExternalLink size={14} />
              </a>
            )}
          </div>
          {online === 'loading' && (
            <div className="flex items-center gap-2 text-sm text-stone-500">
              <Loader2 className="animate-spin" size={16} /> {t("Suche …")}
            </div>
          )}
          {online === 'error' && <div className="text-sm text-stone-500">{t("Wörterbuch nicht erreichbar.")}</div>}
          {online === null && <div className="text-sm text-stone-500">{t("Kein Eintrag gefunden.")}</div>}
          {onlineEntry && (
            <div className="space-y-2">
              {onlineEntry.word !== word && <div className="text-sm text-stone-500">{t("Eintrag für:")} <b>{onlineEntry.word}</b></div>}
              {onlineEntry.senses.map((s, i) => (
                <div key={i}>
                  <div className="text-xs text-stone-500 italic">{s.pos}</div>
                  <ol className="ml-5 list-decimal text-sm">
                    {s.definitions.map((d, j) => (
                      <li key={j}>{d}</li>
                    ))}
                  </ol>
                  {s.examples[0] && <div className="mt-1 text-sm text-stone-600 italic dark:text-stone-400">{s.examples[0]}</div>}
                </div>
              ))}
              <Button size="sm" variant={already ? 'secondary' : 'primary'} disabled={!!already} onClick={addOnline}>
                <Plus size={14} /> {already ? t("In deinen Karten") : t("Zu meinen Karten")}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
