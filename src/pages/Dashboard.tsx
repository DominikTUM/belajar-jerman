import { BookOpen, Flame, GraduationCap, Play, Sparkles, Target } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { Heatmap } from '../components/Charts';
import { ButtonLink, Card, LevelBadge, ProgressBar, Stat } from '../components/ui';
import { DECKS, DE_GRAMMAR } from '../content';
import { deckCounts } from '../lib/queue';
import { useStore, type DayStat } from '../lib/store';
import { todayKey } from '../lib/text';
import { t } from '../i18n';

export function computeStreak(days: DayStat[]): number {
  const active = new Set(days.filter((d) => d.n > 0).map((d) => d.day));
  const d = new Date();
  if (!active.has(todayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (active.has(todayKey(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

function greeting() {
  const h = new Date().getHours();
  if (h < 11) return t("Guten Morgen");
  if (h < 18) return t("Guten Tag");
  return t("Guten Abend");
}

export function Dashboard() {
  const { user, cards, customWords, settings, days, results } = useStore();
  const today = todayKey();
  const todayCount = days.filter((d) => d.day === today).reduce((s, d) => s + d.n, 0);
  const streak = computeStreak(days);

  const counts = useMemo(
    () => DECKS.map((d) => ({ ...d, ...deckCounts(cards, customWords, settings, d.id) })),
    [cards, customWords, settings],
  );
  const totalDue = counts.reduce((s, c) => s + c.due + c.fresh, 0);

  const nextGrammar = useMemo(() => DE_GRAMMAR.find((g) => settings.levels.includes(g.level) && !cards.has(`gram:${g.id}`)), [cards, settings.levels]);

  const lastTest = [...results].reverse().find((r) => r.kind === 'test');

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {greeting()}, {user?.username}!
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-400">
          {totalDue > 0 ? t("{totalDue} Karten warten auf dich.", { totalDue }) : t("Alles erledigt für heute – sehr gut! 🎉")}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Stat label={t("Serie")} value={<span className="flex items-center gap-1"><Flame className="text-soga-500" size={22} />{streak}</span>} hint={streak === 1 ? 'Tag' : t("Tage")} />
        <Stat label={t("Heute")} value={todayCount} hint={t("Ziel {dailyGoal}", { dailyGoal: settings.dailyGoal })} />
        <Stat label={t("Karten")} value={cards.size} hint={t("begonnen")} />
      </div>
      <ProgressBar value={todayCount} max={settings.dailyGoal} color="bg-soga-500" />

      <Card className="bg-gradient-to-br from-nila-700 to-nila-900 text-white ring-0 dark:from-nila-800 dark:to-nila-950">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm text-nila-200">{t("Tägliche Wiederholung")}</div>
            <div className="text-3xl font-bold tabular-nums">{totalDue}</div>
            <div className="text-xs text-nila-200">{t("fällige + neue Karten aus allen Bereichen")}</div>
          </div>
          <Link to="/review" className="flex items-center gap-2 rounded-2xl bg-white px-5 py-3 font-semibold text-nila-800 shadow hover:bg-nila-50">
            <Play size={18} fill="currentColor" /> {t("Start")}
          </Link>
        </div>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        {counts.map((d) => (
          <Card key={d.id} className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate font-medium">{t(d.name)}</div>
              <div className="text-xs text-stone-500">
                <span className="font-semibold text-nila-700 tabular-nums dark:text-nila-300">{d.due}</span> {t("fällig ·")}{' '}
                <span className="tabular-nums">{d.fresh}</span> {t("neu")}
              </div>
            </div>
            <ButtonLink to={`/review?decks=${d.id}`} variant="secondary" className="shrink-0 px-3 py-1.5">
              {t("Lernen")}
            </ButtonLink>
          </Card>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {nextGrammar && (
          <Link to={`/de/grammar/${nextGrammar.id}`}>
            <Card className="h-full transition hover:ring-nila-300">
              <div className="mb-1 flex items-center gap-2 text-xs font-medium text-soga-700 uppercase dark:text-soga-300">
                <BookOpen size={14} /> {t("Nächste Grammatik")}
              </div>
              <div className="flex items-center gap-2 font-semibold">
                <LevelBadge level={nextGrammar.level} /> {nextGrammar.title}
              </div>
              <div className="mt-1 text-sm text-stone-600 dark:text-stone-400">{nextGrammar.summary}</div>
            </Card>
          </Link>
        )}
        <Link to="/tests">
          <Card className="h-full transition hover:ring-nila-300">
            <div className="mb-1 flex items-center gap-2 text-xs font-medium text-soga-700 uppercase dark:text-soga-300">
              <GraduationCap size={14} /> {t("Niveautests")}
            </div>
            <div className="font-semibold">{t("Teste dein Niveau (A1–B1)")}</div>
            <div className="mt-1 text-sm text-stone-600 dark:text-stone-400">
              {lastTest ? t("Zuletzt: {ref} – {v1} %", { ref: lastTest.ref, v1: Math.round((lastTest.score / lastTest.total) * 100) }) : t("Wortschatz, Grammatik, Hören und Lesen")}
            </div>
          </Card>
        </Link>
        <Link to="/discover">
          <Card className="h-full transition hover:ring-nila-300">
            <div className="mb-1 flex items-center gap-2 text-xs font-medium text-soga-700 uppercase dark:text-soga-300">
              <Sparkles size={14} /> {t("Entdecken")}
            </div>
            <div className="font-semibold">{t("Zufällige Wörter aus dem Wörterbuch")}</div>
            <div className="mt-1 text-sm text-stone-600 dark:text-stone-400">{t("Zehntausende deutsche Einträge (Wiktionary)")}</div>
          </Card>
        </Link>
      </div>

      <Card>
        <div className="mb-3 flex items-center gap-2 font-semibold">
          <Target size={18} /> {t("Aktivität")}
        </div>
        <Heatmap days={days} />
      </Card>
    </div>
  );
}
