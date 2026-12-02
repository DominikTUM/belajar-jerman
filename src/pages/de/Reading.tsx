import { CheckCircle2, Eye, EyeOff, Play, Square } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { QuizRunner } from '../../components/Exercise';
import { Button, Card, LevelBadge, PageHeader, Sheet } from '../../components/ui';
import { WordInfo, lookupLocal } from '../../components/WordInfo';
import { LEVELS, READINGS, type Level } from '../../content';
import type { Question } from '../../lib/practice';
import { stageOf } from '../../lib/srs';
import { useStore } from '../../lib/store';
import { shuffle, tokenize } from '../../lib/text';
import { speak, stopSpeaking } from '../../lib/tts';
import { cx } from '../../components/ui';
import { t } from '../../i18n';

export function ReadingList() {
  const { kv } = useStore();
  const read = (kv.readTexts as string[] | undefined) ?? [];
  return (
    <div>
      <PageHeader back="/de" title={t("Lesen")} subtitle={t("Tippe auf ein Wort, um die Bedeutung zu sehen. Unbekannte Wörter kannst du direkt lernen.")} />
      <div className="space-y-5">
        {LEVELS.map((l) => (
          <section key={l}>
            <h2 className="mb-2 flex items-center gap-2 font-semibold">
              <LevelBadge level={l as Level} /> {t("Niveau")} {l}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {READINGS.filter((r) => r.level === l).map((r) => (
                <Link key={r.id} to={`/de/read/${r.id}`}>
                  <Card className="h-full transition hover:ring-nila-300">
                    <div className="flex items-center gap-2 font-semibold">
                      {read.includes(r.id) && <CheckCircle2 className="text-emerald-600" size={18} />}
                      {r.title}
                    </div>
                    <div className="text-sm text-stone-600 dark:text-stone-400">{r.titleTr}</div>
                    <div className="mt-1 line-clamp-2 text-sm text-stone-500">{r.text[0]}</div>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

export function ReadingPage() {
  const { rid } = useParams();
  const r = READINGS.find((x) => x.id === rid);
  const { kv, setKv, cards, addResult } = useStore();
  const [showDe, setShowDe] = useState(false);
  const [word, setWord] = useState<string | null>(null);
  const [quiz, setQuiz] = useState(false);
  const [playing, setPlaying] = useState(false);

  const questions = useMemo<Question[]>(
    () =>
      (r?.questions ?? []).map((q) => {
        const opts = shuffle(q.options);
        return { type: 'mc', q: q.q, options: opts, correct: opts.indexOf(q.options[q.correct]) } as Question;
      }),
    [r],
  );

  // Highlight words that are in your deck by learning stage
  const known = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of r?.text ?? [])
      for (const t of tokenize(p))
        if (t.word) {
          const key = t.t.toLowerCase();
          if (m.has(key)) continue;
          const e = lookupLocal(key)[0];
          const st = e && cards.get(`dev:${e.id}:r`);
          m.set(key, !e ? 'unknown' : st ? stageOf(st.state) : 'dict');
        }
    return m;
  }, [r, cards]);

  if (!r) return <Card>{t("Text nicht gefunden.")}</Card>;
  const read = (kv.readTexts as string[] | undefined) ?? [];

  const playAll = () => {
    if (playing) {
      stopSpeaking();
      setPlaying(false);
      return;
    }
    setPlaying(true);
    speak(r.text.join(' '), 'de', { onEnd: () => setPlaying(false) });
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        back="/de/read"
        title={r.title}
        subtitle={
          <span className="flex items-center gap-2">
            <LevelBadge level={r.level} /> {r.titleTr}
          </span>
        }
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={playAll} aria-label={t("Vorlesen")}>
              {playing ? <Square size={16} /> : <Play size={16} />}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setShowDe(!showDe)} aria-label={t("Übersetzung")}>
              {showDe ? <EyeOff size={16} /> : <Eye size={16} />} {t("Übersetzung")}
            </Button>
          </>
        }
      />
      <Card className="space-y-4 p-5 text-lg leading-relaxed md:p-7">
        {r.text.map((p, i) => (
          <div key={i}>
            <p>
              {tokenize(p).map((t, k) =>
                t.word ? (
                  <span
                    key={k}
                    onClick={() => setWord(t.t)}
                    className={cx(
                      'cursor-pointer rounded px-0.5 hover:bg-nila-100 dark:hover:bg-nila-900/60',
                      known.get(t.t.toLowerCase()) === 'unknown' && 'decoration-soga-400 underline decoration-dotted underline-offset-4',
                      known.get(t.t.toLowerCase()) === 'learning' && 'bg-amber-100/70 dark:bg-amber-900/30',
                    )}
                  >
                    {t.t}
                  </span>
                ) : (
                  <span key={k}>{t.t}</span>
                ),
              )}
            </p>
            {showDe && <p className="mt-1 text-base text-stone-500 italic">{r.tr[i]}</p>}
          </div>
        ))}
      </Card>
      <p className="mt-2 text-xs text-stone-500">
        {t("Gepunktet unterstrichen = nicht im App-Wortschatz (wird online nachgeschlagen) · gelb = gerade in Arbeit")}
      </p>

      <h2 className="mt-6 mb-2 font-semibold">{t("Verständnisfragen")}</h2>
      {quiz ? (
        <QuizRunner
          questions={questions}
          onFinish={(score, total) => {
            addResult({ kind: 'reading', ref: r.id, score, total });
            if (!read.includes(r.id)) setKv('readTexts', [...read, r.id]);
          }}
        />
      ) : (
        <Card className="flex items-center justify-between gap-3">
          <span className="text-sm text-stone-600 dark:text-stone-400">{r.questions.length} {t("Fragen zum Text")}</span>
          <Button onClick={() => setQuiz(true)}>{t("Fragen beantworten")}</Button>
        </Card>
      )}

      <Sheet open={!!word} onClose={() => setWord(null)}>
        {word && <WordInfo word={word} />}
      </Sheet>
    </div>
  );
}
