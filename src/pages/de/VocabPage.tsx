import { Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/api';
import { Button, Card, LevelBadge, LevelPicker, PageHeader, Sheet, SpeakButton, StageBadge, Tabs } from '../../components/ui';
import { WordInfo } from '../../components/WordInfo';
import { CARD_BY_ID, DE_VOCAB, DE_VOCAB_BY_ID, type Level } from '../../content';
import { stageOf } from '../../lib/srs';
import { useStore } from '../../lib/store';
import { normalize } from '../../lib/text';
import { t } from '../../i18n';

const PAGE = 60;

export function VocabPage() {
  const { cards, introduce, resetCards, customWords, removeCustomWord, settings } = useStore();
  const [tab, setTab] = useState<'list' | 'mine'>('list');
  const [levels, setLevels] = useState<Level[]>(settings.levels);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'new' | 'learning' | 'known'>('all');
  const [limit, setLimit] = useState(PAGE);
  const [open, setOpen] = useState<string | null>(null);

  // Full-text search via Elasticsearch (stemming, fuzzy, Indonesian meanings); local filter as fallback.
  const [hits, setHits] = useState<string[] | null>(null);
  const [dictHits, setDictHits] = useState<{ word: string; definitions: string }[]>([]);
  useEffect(() => {
    const query = q.trim();
    if (!query) {
      setHits(null);
      setDictHits([]);
      return;
    }
    const t = setTimeout(() => {
      api<{ vocab: { ref: string }[]; dictionary: { word: string; definitions: string }[] }>(`/search?q=${encodeURIComponent(query)}`)
        .then((r) => {
          setHits(r.vocab.map((h) => h.ref));
          setDictHits(r.dictionary);
        })
        .catch(() => setHits(null));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  const list = useMemo(() => {
    const nq = normalize(q);
    const base = hits ? hits.map((id) => DE_VOCAB_BY_ID.get(id)).filter((v): v is NonNullable<typeof v> => !!v) : DE_VOCAB;
    return base
      .filter((v) => hits !== null || levels.includes(v.level)) // search spans all levels
      .filter((v) => hits || !nq || normalize(v.word).includes(nq) || normalize(v.tr).includes(nq))
      .filter((v) => {
        if (filter === 'all') return true;
        const st = cards.get(`dev:${v.id}:r`);
        if (filter === 'new') return !st;
        const s = stageOf(st?.state);
        return filter === 'known' ? s === 'mature' || s === 'young' : !!st && s === 'learning';
      });
  }, [levels, q, filter, cards, hits]);

  const notStarted = list.filter((v) => !cards.has(`dev:${v.id}:r`));

  return (
    <div>
      <PageHeader back="/de" title={t("Wortschatz")} subtitle={t("{length} Wörter und Wendungen, nach Häufigkeit und Niveau geordnet", { length: DE_VOCAB.length })} />
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'list', label: t("Liste") },
          { id: 'mine', label: t("Aus Wörterbuch ({v1})", { v1: customWords.length }) },
        ]}
      />

      {tab !== 'mine' && (
        <div className="mb-4 space-y-3">
          <LevelPicker value={levels} onChange={setLevels} levels={['A1', 'A2', 'B1']} />
          {tab === 'list' && (
            <div className="flex flex-wrap gap-2">
              <div className="relative min-w-48 flex-1">
                <Search className="absolute top-1/2 left-3 -translate-y-1/2 text-stone-400" size={16} />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={t("Suchen (Deutsch oder Indonesisch)…")}
                  className="w-full rounded-xl bg-white py-2 pr-3 pl-9 ring-1 ring-stone-300 outline-none focus:ring-2 focus:ring-nila-500 dark:bg-stone-900 dark:ring-stone-700"
                />
              </div>
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value as typeof filter)}
                className="rounded-xl bg-white px-3 py-2 ring-1 ring-stone-300 dark:bg-stone-900 dark:ring-stone-700"
              >
                <option value="all">{t("Alle")}</option>
                <option value="new">{t("Noch nicht begonnen")}</option>
                <option value="learning">{t("In Arbeit")}</option>
                <option value="known">{t("Gelernt")}</option>
              </select>
            </div>
          )}
        </div>
      )}

      {tab === 'list' && (
        <>
          <div className="mb-2 flex items-center justify-between text-sm text-stone-500">
            <span>{list.length} {t("Einträge")}</span>
            {notStarted.length > 0 && (
              <Button size="sm" variant="secondary" onClick={() => introduce(notStarted.slice(0, 20).map((v) => CARD_BY_ID.get(`dev:${v.id}:r`)!))}>
                {t("Nächste 20 sofort lernen")}
              </Button>
            )}
          </div>
          <Card className="divide-y divide-stone-100 p-0 dark:divide-stone-800">
            {list.slice(0, limit).map((v) => {
              const st = cards.get(`dev:${v.id}:r`);
              return (
                <button key={v.id} onClick={() => setOpen(v.word)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-stone-50 dark:hover:bg-stone-800/50">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{v.word}</span>
                      <span className="text-xs text-stone-400">{v.pos}</span>
                      {v.note && <span className="text-xs text-stone-400">· {v.note}</span>}
                    </div>
                    <div className="truncate text-sm text-stone-600 dark:text-stone-400">{v.tr}</div>
                  </div>
                  <LevelBadge level={v.level} />
                  <StageBadge stage={stageOf(st?.state)} started={!!st} />
                  <SpeakButton text={v.word} size={16} />
                </button>
              );
            })}
          </Card>
          {dictHits.length > 0 && (
            <div className="mt-4">
              <div className="mb-2 text-xs font-medium tracking-wide text-stone-500 uppercase">{t("Aus dem Wörterbuch-Cache")}</div>
              <Card className="divide-y divide-stone-100 p-0 dark:divide-stone-800">
                {dictHits.map((d) => (
                  <button key={d.word} onClick={() => setOpen(d.word)} className="block w-full px-4 py-2 text-left text-sm hover:bg-stone-50 dark:hover:bg-stone-800/50">
                    <b>{d.word}</b> <span className="text-stone-600 dark:text-stone-400">– {d.definitions.split(' | ')[0]}</span>
                  </button>
                ))}
              </Card>
            </div>
          )}
          {list.length > limit && (
            <div className="mt-3 text-center">
              <Button variant="secondary" onClick={() => setLimit(limit + PAGE)}>
                {t("Mehr anzeigen")}
              </Button>
            </div>
          )}
        </>
      )}

      {tab === 'mine' && (
        <Card className="divide-y divide-stone-100 p-0 dark:divide-stone-800">
          {customWords.length === 0 && (
            <div className="p-6 text-center text-sm text-stone-500">{t("Noch keine Wörter. Unter „Entdecken“ oder beim Lesen kannst du Wörter aus dem Online-Wörterbuch hinzufügen.")}</div>
          )}
          {customWords
            .map((w) => (
              <div key={w.word} className="flex items-center gap-3 px-4 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{w.word}</div>
                  <div className="truncate text-sm text-stone-600 dark:text-stone-400">{w.meaning}</div>
                </div>
                <SpeakButton text={w.word} size={16} />
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    removeCustomWord(w);
                    resetCards([`cw:de:${w.word.toLowerCase().replace(/\s+/g, '_')}`]);
                  }}
                >
                  {t("Entfernen")}
                </Button>
              </div>
            ))}
        </Card>
      )}

      <Sheet open={!!open} onClose={() => setOpen(null)}>
        {open && <WordInfo word={open} />}
      </Sheet>
    </div>
  );
}
