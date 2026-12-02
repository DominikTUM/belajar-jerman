import { CheckCircle2 } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ReviewCard } from '../components/ReviewCard';
import { ButtonLink, Card, LevelBadge, PageHeader, ProgressBar } from '../components/ui';
import { DECKS, type CardDef, type DeckId } from '../content';
import { ALL_DECKS, buildSession } from '../lib/queue';
import type { Grade } from '../lib/srs';
import { useStore } from '../lib/store';
import { t } from '../i18n';

export function ReviewPage() {
  const [params] = useSearchParams();
  const decks = (params.get('decks')?.split(',').filter((d) => ALL_DECKS.includes(d as DeckId)) as DeckId[]) || [];
  const store = useStore();
  const [queue, setQueue] = useState<CardDef[]>(() =>
    buildSession(store.cards, store.customWords, store.settings, decks.length ? decks : ALL_DECKS),
  );
  const [idx, setIdx] = useState(0);
  const [stats, setStats] = useState({ done: 0, ok: 0 });
  const started = useRef(Date.now());

  const current = queue[idx];

  const rate = useCallback(
    (g: Grade) => {
      if (!current) return;
      const after = store.review(current, g, Date.now() - started.current);
      started.current = Date.now();
      setStats((s) => ({ done: s.done + 1, ok: s.ok + (g > 1 ? 1 : 0) }));
      // learning steps due within ~15 min come back later in this session
      if (after.dueAt.getTime() - Date.now() < 15 * 60_000) {
        setQueue((q) => {
          const next = [...q];
          next.splice(Math.min(next.length, idx + 1 + 4), 0, current);
          return next;
        });
      }
      setIdx((i) => i + 1);
    },
    [current, idx, store],
  );

  const deckName = decks.length === 1 ? t(DECKS.find((d) => d.id === decks[0])?.name ?? '') : t('Alle Bereiche');

  if (!current) {
    return (
      <div className="mx-auto max-w-xl">
        <PageHeader title={t("Wiederholung")} subtitle={deckName} />
        <Card className="text-center">
          <CheckCircle2 className="mx-auto mb-3 text-emerald-600" size={48} />
          <div className="text-xl font-semibold">{stats.done ? t("Sitzung abgeschlossen!") : t("Nichts fällig")}</div>
          {stats.done > 0 ? (
            <div className="mt-1 text-stone-600 dark:text-stone-400">
              {stats.done} {t("Wiederholungen ·")} {Math.round((stats.ok / stats.done) * 100)} {t("% gewusst")}
            </div>
          ) : (
            <div className="mt-1 text-stone-600 dark:text-stone-400">
              {t("Neue Karten kommen täglich dazu. Du kannst Lektionen öffnen, Übungen machen oder im Wörterbuch stöbern.")}
            </div>
          )}
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <ButtonLink to="/">{t("Zur Übersicht")}</ButtonLink>
            <ButtonLink to="/practice" variant="secondary">
              {t("Freies Üben")}
            </ButtonLink>
          </div>
        </Card>
      </div>
    );
  }

  const isNew = !store.cards.has(current.id);
  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-4 flex items-center gap-3">
        <ProgressBar value={idx} max={queue.length} className="flex-1" />
        <span className="text-sm text-stone-500 tabular-nums">
          {idx}/{queue.length}
        </span>
      </div>
      <div className="mb-2 flex items-center gap-2 text-xs text-stone-500">
        <LevelBadge level={current.level} />
        {t(DECKS.find((d) => d.id === current.deck)?.name ?? '')}
        {isNew && <span className="rounded-md bg-soga-200 px-1.5 py-0.5 font-semibold text-soga-900">{t("NEU")}</span>}
      </div>
      <Card className="p-5 md:p-7">
        <ReviewCard key={`${current.id}-${idx}`} def={current} state={store.cards.get(current.id)?.state} onRate={rate} />
      </Card>
      <p className="mt-3 hidden text-center text-xs text-stone-400 md:block">{t("Tastatur: Leertaste = aufdecken · 1–4 = bewerten")}</p>
    </div>
  );
}
