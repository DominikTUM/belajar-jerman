import { Award, CheckCircle2, Clock } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { QuizRunner } from '../components/Exercise';
import { Button, Card, LevelBadge, PageHeader } from '../components/ui';
import type { Level } from '../content';
import { buildLevelTest, PASS_MARK, TEST_LEVELS } from '../lib/practice';
import { useStore, type ResultRow } from '../lib/store';
import { t } from '../i18n';

export function testRef(lang: 'de', level: Level) {
  return `${lang}:${level}`;
}

export function bestTest(results: ResultRow[], lang: 'de', level: Level) {
  const rs = results.filter((r) => r.kind === 'test' && r.ref === testRef(lang, level));
  if (!rs.length) return null;
  return rs.reduce((a, b) => (b.score / b.total > a.score / a.total ? b : a));
}

export function TestsPage() {
  const { results } = useStore();
  return (
    <div>
      <PageHeader
        title={t("Niveautests")}
        subtitle={t("Jeder Test mischt Wortschatz, Hören, Artikel, Grammatik und Leseverstehen des jeweiligen Niveaus. Bestanden ab {v1} %. Jeder Durchlauf ist neu zusammengestellt.", { v1: Math.round(PASS_MARK * 100) })}
      />
      {(['de'] as const).map((lang) => (
        <section key={lang} className="mb-6">
          <h2 className="mb-2 font-semibold">{t("Bahasa Jerman")}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {TEST_LEVELS[lang].map((level) => {
              const b = bestTest(results, lang, level);
              const pct = b ? Math.round((b.score / b.total) * 100) : null;
              const passed = pct !== null && pct >= PASS_MARK * 100;
              const attempts = results.filter((r) => r.kind === 'test' && r.ref === testRef(lang, level)).length;
              const writing = results.filter((r) => r.kind === 'assessment' && r.ref === testRef(lang, level));
              const bestWriting = writing.length ? Math.max(...writing.map((r) => Math.round((r.score / r.total) * 100))) : null;
              return (
                <Link key={level} to={`/tests/${level}`}>
                  <Card className="h-full transition hover:ring-nila-300">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-lg font-semibold">
                        <LevelBadge level={level} /> {t("Test")} {level}
                      </div>
                      {passed && <Award className="text-soga-500" />}
                    </div>
                    <div className="mt-2 text-sm text-stone-600 dark:text-stone-400">
                      {pct === null ? (
                        t("Noch nicht gemacht")
                      ) : (
                        <span className="flex items-center gap-1">
                          {passed ? <CheckCircle2 size={14} className="text-emerald-600" /> : <Clock size={14} />}
                          {t("Bestes Ergebnis")} {pct} % · {attempts} {t("Versuch")}{attempts === 1 ? '' : 'e'}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-xs text-stone-500">
                      {t("Schreibteil (KI-Tutor):")} {bestWriting === null ? t("optional") : `${bestWriting} %`}
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

export function TestRun() {
  const { level } = useParams() as { level: Level };
  const lang = 'de' as const;
  const { addResult } = useStore();
  const [test, setTest] = useState(() => buildLevelTest(lang, level));
  const [started, setStarted] = useState(false);
  const [round, setRound] = useState(0);

  if (!TEST_LEVELS[lang]?.includes(level)) return <Card>{t("Test nicht gefunden.")}</Card>;
  const sections = [...new Set(test.questions.map((q) => (q.section ?? '').split(' · ')[0]))];

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader back="/tests" title={t("Niveautest {level}", { level })} subtitle={t("Bahasa Jerman")} />
      {!started ? (
        <Card className="space-y-3">
          <div className="text-sm">
            <b>{test.questions.length} {t("Aufgaben")}</b> {t("aus:")} {sections.join(', ')}
          </div>
          <div className="text-sm text-stone-600 dark:text-stone-400">
            {t("Nimm dir ca.")} {Math.ceil(test.questions.length * 0.6)} {t("Minuten Zeit. Hörübungen brauchen Ton. Bestanden ab")} {Math.round(PASS_MARK * 100)} %.
          </div>
          <Button size="lg" onClick={() => setStarted(true)}>
            {t("Test starten")}
          </Button>
        </Card>
      ) : (
        <QuizRunner
          key={round}
          questions={test.questions}
          lang={lang}
          onFinish={(score, total, wrong) => {
            const bySection: Record<string, number> = {};
            for (const w of wrong) {
              const s = (w.q.section ?? '').split(' · ')[0];
              bySection[s] = (bySection[s] ?? 0) + 1;
            }
            addResult({ kind: 'test', ref: testRef(lang, level), score, total, detail: { wrongBySection: bySection } });
          }}
          summary={(score, total) => {
            const passed = score / total >= PASS_MARK;
            return (
              <div className="mt-4 space-y-3">
                <div className={passed ? 'text-lg font-semibold text-emerald-700 dark:text-emerald-400' : 'text-lg font-semibold text-amber-700 dark:text-amber-400'}>
                  {passed ? t("🎉 Niveau {level} bestanden!", { level }) : t("Noch nicht bestanden – weiter üben!")}
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setTest(buildLevelTest(lang, level));
                      setRound(round + 1);
                    }}
                  >
                    {t("Neuer Test")}
                  </Button>
                  <Link to="/tests">
                    <Button>{t("Alle Tests")}</Button>
                  </Link>
                </div>
              </div>
            );
          }}
        />
      )}
    </div>
  );
}
