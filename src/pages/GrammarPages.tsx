import { CheckCircle2, Circle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { QuizRunner } from '../components/Exercise';
import { Button, Card, LevelBadge, Markdown, PageHeader, SpeakButton, StageBadge } from '../components/ui';
import { DE_GRAMMAR, GRAMMAR_BY_ID, LEVELS, type Level } from '../content';
import type { Question } from '../lib/practice';
import { stageOf } from '../lib/srs';
import { useStore } from '../lib/store';
import { t } from '../i18n';

export function GrammarList() {
  const lang = 'de';
  const { cards } = useStore();
  const points = DE_GRAMMAR;
  const byLevel = LEVELS.map((l) => [l, points.filter((p) => p.level === l)] as const).filter(([, ps]) => ps.length);
  return (
    <div>
      <PageHeader
        back={`/${lang}`}
        title={t("Grammatik")}
        subtitle={t("Lies die Erklärung, mach die Übungen – danach kommt die Lektion automatisch in deine Wiederholungen.")}
      />
      <div className="space-y-6">
        {byLevel.map(([level, ps]) => (
          <section key={level}>
            <h2 className="mb-2 flex items-center gap-2 font-semibold">
              <LevelBadge level={level as Level} /> {t("Niveau")} {level}
              <span className="text-sm font-normal text-stone-500">
                {ps.filter((p) => cards.has(`gram:${p.id}`)).length}/{ps.length}
              </span>
            </h2>
            <Card className="divide-y divide-stone-100 p-0 dark:divide-stone-800">
              {ps.map((p) => {
                const st = cards.get(`gram:${p.id}`);
                return (
                  <Link key={p.id} to={`/${lang}/grammar/${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-stone-50 dark:hover:bg-stone-800/50">
                    {st ? <CheckCircle2 className="shrink-0 text-emerald-600" size={20} /> : <Circle className="shrink-0 text-stone-300" size={20} />}
                    <div className="min-w-0 flex-1">
                      <div className="font-medium">{p.title}</div>
                      <div className="truncate text-sm text-stone-600 dark:text-stone-400">{p.summary}</div>
                    </div>
                    {st && <StageBadge stage={stageOf(st.state)} />}
                  </Link>
                );
              })}
            </Card>
          </section>
        ))}
      </div>
    </div>
  );
}

export function GrammarLesson() {
  const { gid } = useParams();
  const g = GRAMMAR_BY_ID.get(gid ?? '');
  const { cards, review, addResult } = useStore();
  const [practicing, setPracticing] = useState(false);
  const [round, setRound] = useState(0);
  const questions = useMemo<Question[]>(() => (g ? g.exercises.map((e) => ({ ...e })) : []), [g, round]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!g) return <Card>{t("Lektion nicht gefunden.")}</Card>;
  const list = DE_GRAMMAR;
  const i = list.findIndex((x) => x.id === g.id);
  const next = list[i + 1];
  const prev = list[i - 1];
  const card = cards.get(`gram:${g.id}`);
  const deck = 'de-grammar' as const;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        back={`/${g.lang}/grammar`}
        title={g.title}
        subtitle={
          <span className="flex items-center gap-2">
            <LevelBadge level={g.level} /> {g.summary}
          </span>
        }
      />
      <Card className="p-5 md:p-7">
        <Markdown src={g.body} />
      </Card>

      <h2 className="mt-6 mb-2 font-semibold">{t("Beispiele")}</h2>
      <Card className="divide-y divide-stone-100 p-0 dark:divide-stone-800">
        {g.examples.map(([ex, tr], k) => (
          <div key={k} className="flex items-center gap-2 px-4 py-2.5">
            <div className="min-w-0 flex-1">
              <div className="font-medium">{ex}</div>
              <div className="text-sm text-stone-600 dark:text-stone-400">{tr}</div>
            </div>
            <SpeakButton text={ex} lang={g.lang} />
          </div>
        ))}
      </Card>

      <h2 className="mt-6 mb-2 flex items-center gap-2 font-semibold">
        {t("Übungen")} {card && <StageBadge stage={stageOf(card.state)} />}
      </h2>
      {practicing ? (
        <QuizRunner
          key={round}
          questions={questions}
          lang={g.lang}
          onFinish={(score, total) => {
            const pct = score / total;
            review({ id: `gram:${g.id}`, deck }, pct >= 0.9 ? 4 : pct >= 0.7 ? 3 : pct >= 0.5 ? 2 : 1);
            addResult({ kind: 'grammar', ref: g.id, score, total });
          }}
          summary={(score, total) => (
            <div className="mt-4 space-y-3">
              <p className="text-sm text-stone-600 dark:text-stone-400">
                {score / total >= 0.7
                  ? t("Sehr gut! Die Lektion ist jetzt in deinen Wiederholungen.")
                  : t("Lies die Erklärung noch einmal – die Lektion wird bald wiederholt.")}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <Button variant="secondary" onClick={() => setRound(round + 1)}>
                  {t("Nochmal üben")}
                </Button>
                {next && (
                  <Link to={`/${g.lang}/grammar/${next.id}`} onClick={() => setPracticing(false)}>
                    <Button>{t("Nächste Lektion →")}</Button>
                  </Link>
                )}
              </div>
            </div>
          )}
        />
      ) : (
        <Card className="text-center">
          <p className="mb-3 text-sm text-stone-600 dark:text-stone-400">{g.exercises.length} {t("Aufgaben · Lückentext, Auswahl, Satzbau und Übersetzung")}</p>
          <Button size="lg" onClick={() => setPracticing(true)}>
            {t("Übungen starten")}
          </Button>
        </Card>
      )}

      <div className="mt-6 flex justify-between text-sm">
        {prev ? (
          <Link onClick={() => setPracticing(false)} to={`/${g.lang}/grammar/${prev.id}`} className="text-nila-700 hover:underline dark:text-nila-300">
            ← {prev.title}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link onClick={() => setPracticing(false)} to={`/${g.lang}/grammar/${next.id}`} className="text-right text-nila-700 hover:underline dark:text-nila-300">
            {next.title} →
          </Link>
        )}
      </div>
    </div>
  );
}
