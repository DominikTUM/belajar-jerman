import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { QuizRunner } from '../components/Exercise';
import { Button, Card, LevelPicker, PageHeader } from '../components/ui';
import type { Level } from '../content';
import { PRACTICE_MODES } from '../lib/practice';
import { useStore } from '../lib/store';
import { t } from '../i18n';

export function PracticePage() {
  const { results } = useStore();
  const best = (id: string) => {
    const rs = results.filter((r) => r.kind === 'practice' && r.ref === id);
    return rs.length ? Math.max(...rs.map((r) => Math.round((r.score / r.total) * 100))) : null;
  };
  return (
    <div>
      <PageHeader title={t("Übungen")} subtitle={t("Freies Üben ohne Einfluss auf deinen Wiederholungsplan. Ergebnisse werden gespeichert.")} />
      <div className="grid gap-3 sm:grid-cols-2">
        {PRACTICE_MODES.map((m) => {
          const b = best(m.id);
          return (
            <Link key={m.id} to={`/practice/${m.id}`}>
              <Card className="h-full transition hover:ring-nila-300">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold">{t(m.title)}</div>
                    <div className="text-sm text-stone-600 dark:text-stone-400">{t(m.desc)}</div>
                  </div>
                  {b !== null && <span className="rounded-md bg-stone-100 px-1.5 py-0.5 text-xs text-stone-600 tabular-nums dark:bg-stone-800 dark:text-stone-300">{t("Best")} {b}%</span>}
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
      <div className="mt-6">
        <Link to="/tests">
          <Card className="bg-soga-100/70 transition hover:ring-soga-300 dark:bg-stone-900">
            <div className="font-semibold">{t("Bereit für mehr? → Niveautests")}</div>
            <div className="text-sm text-stone-600 dark:text-stone-400">{t("Gemischte Tests mit Wortschatz, Grammatik, Hören und Lesen für jedes Niveau.")}</div>
          </Card>
        </Link>
      </div>
    </div>
  );
}

export function PracticeRun() {
  const { mode: modeId } = useParams();
  const mode = PRACTICE_MODES.find((m) => m.id === modeId);
  const { settings, addResult } = useStore();
  const usesLevels = !!mode;
  const available: Level[] = ['A1', 'A2', 'B1'];
  const [levels, setLevels] = useState<Level[]>(() => {
    const f = settings.levels.filter((l) => available.includes(l));
    return f.length ? f : ['A1'];
  });
  const [round, setRound] = useState(0);
  const [started, setStarted] = useState(!usesLevels);
  const questions = useMemo(() => (mode ? mode.build(levels) : []), [mode, levels, round]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!mode) return <Card>{t("Übung nicht gefunden.")}</Card>;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader back="/practice" title={t(mode.title)} subtitle={t(mode.desc)} />
      {!started ? (
        <Card className="space-y-4">
          <div>
            <div className="mb-2 text-sm font-medium">{t("Niveau(s)")}</div>
            <LevelPicker value={levels} onChange={setLevels} levels={available} />
          </div>
          <Button size="lg" onClick={() => setStarted(true)}>
            {t("Los geht's")}
          </Button>
        </Card>
      ) : (
        <QuizRunner
          key={round}
          questions={questions}
          lang={mode.lang}
          onFinish={(score, total) => addResult({ kind: 'practice', ref: mode.id, score, total })}
          summary={() => (
            <div className="mt-4 flex justify-center gap-2">
              <Button onClick={() => setRound(round + 1)}>{t("Neue Runde")}</Button>
              {usesLevels && (
                <Button variant="secondary" onClick={() => setStarted(false)}>
                  {t("Niveau ändern")}
                </Button>
              )}
            </div>
          )}
        />
      )}
    </div>
  );
}
