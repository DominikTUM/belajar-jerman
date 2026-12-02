import { Check, RotateCcw, Volume2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { READINGS } from '../content';
import type { Question } from '../lib/practice';
import { checkAnswer, normalize, shuffle, type Verdict } from '../lib/text';
import { speak } from '../lib/tts';
import { Button, Card, InlineMd, ProgressBar, cx } from './ui';
import { t } from '../i18n';

export type AnswerResult = { correct: boolean; verdict: Verdict; given: string; expected: string };

/** One exercise. Calls onAnswer when checked, onNext when the user continues. */
export function ExerciseView({
  q,
  onAnswer,
  onNext,
  nextLabel,
}: {
  q: Question;
  onAnswer?: (r: AnswerResult) => void;
  onNext: (r: AnswerResult) => void;
  nextLabel?: string;
  lang?: 'de';
}) {
  const [input, setInput] = useState('');
  const [picked, setPicked] = useState<number | null>(null);
  const [built, setBuilt] = useState<number[]>([]);
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [showText, setShowText] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  // MC: shuffle options but keep track of the correct one
  const mcOptions = useMemo(() => {
    if (q.type !== 'mc') return [];
    return shuffle(q.options.map((text, i) => ({ text, correct: i === q.correct })));
  }, [q]);
  const orderWords = useMemo(() => (q.type === 'order' ? shuffle(q.answer.split(/\s+/).map((w, i) => ({ w, i }))) : []), [q]);

  useEffect(() => {
    setInput('');
    setPicked(null);
    setBuilt([]);
    setResult(null);
    setShowText(false);
    if (q.audio) setTimeout(() => speak(q.audio!.text, q.audio!.lang), 250);
    setTimeout(() => inputRef.current?.focus(), 50);
  }, [q]);

  useEffect(() => {
    if (result) nextRef.current?.focus();
  }, [result]);

  const finish = (r: AnswerResult) => {
    setResult(r);
    onAnswer?.(r);
  };

  const submitText = () => {
    if (result || q.type === 'mc' || q.type === 'order') return;
    const verdict = checkAnswer(input, q.answers);
    finish({ correct: verdict !== 'wrong', verdict, given: input, expected: q.answers[0] });
  };

  const submitOrder = () => {
    if (q.type !== 'order') return;
    const given = built.map((i) => orderWords[i].w).join(' ');
    const ok = normalize(given) === normalize(q.answer);
    finish({ correct: ok, verdict: ok ? 'correct' : 'wrong', given, expected: q.answer });
  };

  const reading = q.readingId ? READINGS.find((r) => r.id === q.readingId) : undefined;

  let body: ReactNode;
  if (q.type === 'mc') {
    body = (
      <div className={'grid grid-cols-1 gap-2'}>
        {mcOptions.map((o, i) => {
          const state = result ? (o.correct ? 'right' : picked === i ? 'wrong' : 'idle') : 'idle';
          return (
            <button
              key={i}
              disabled={!!result}
              onClick={() => {
                setPicked(i);
                finish({
                  correct: o.correct,
                  verdict: o.correct ? 'correct' : 'wrong',
                  given: o.text,
                  expected: mcOptions.find((x) => x.correct)!.text,
                });
              }}
              className={cx(
                'rounded-xl px-4 py-3 text-left ring-1 transition',
                state === 'idle' && 'bg-white ring-stone-300 hover:ring-nila-400 dark:bg-stone-900 dark:ring-stone-700',
                state === 'right' && 'bg-emerald-50 ring-2 ring-emerald-500 dark:bg-emerald-950/40',
                state === 'wrong' && 'bg-red-50 ring-2 ring-red-500 dark:bg-red-950/40',
              )}
            >
              <InlineMd src={o.text} />
            </button>
          );
        })}
      </div>
    );
  } else if (q.type === 'order') {
    const remaining = orderWords.map((_, i) => i).filter((i) => !built.includes(i));
    body = (
      <div>
        <div className="mb-3 text-stone-600 dark:text-stone-400">„{q.tr}“</div>
        <div className="mb-3 flex min-h-14 flex-wrap gap-2 rounded-xl border-2 border-dashed border-stone-300 p-2 dark:border-stone-700">
          {built.map((i) => (
            <button
              key={i}
              disabled={!!result}
              onClick={() => setBuilt(built.filter((x) => x !== i))}
              className="rounded-lg bg-nila-100 px-3 py-1.5 font-medium text-nila-900 dark:bg-nila-900/60 dark:text-nila-100"
            >
              {orderWords[i].w}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {remaining.map((i) => (
            <button
              key={i}
              disabled={!!result}
              onClick={() => setBuilt([...built, i])}
              className="rounded-lg bg-white px-3 py-1.5 font-medium ring-1 ring-stone-300 hover:ring-nila-400 dark:bg-stone-800 dark:ring-stone-700"
            >
              {orderWords[i].w}
            </button>
          ))}
        </div>
        {!result && (
          <div className="mt-4 flex gap-2">
            <Button onClick={submitOrder} disabled={!built.length}>
              {t("Prüfen")}
            </Button>
            <Button variant="ghost" onClick={() => setBuilt([])}>
              <RotateCcw size={16} /> {t("Zurücksetzen")}
            </Button>
          </div>
        )}
      </div>
    );
  } else {
    body = (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (result) onNext(result);
          else submitText();
        }}
      >
        {q.type === 'tr' && <div className="mb-3 text-lg">„{q.tr}“</div>}
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={!!result}
          autoCapitalize={t("off")}
          autoCorrect={t("off")}
          autoComplete="off"
          spellCheck={false}
          placeholder={q.type === 'tr' ? t("Deutsch …") : t("Antwort …")}
          className={cx(
            'w-full rounded-xl bg-white px-4 py-3 text-lg ring-1 outline-none focus:ring-2 dark:bg-stone-900',
            !result && 'ring-stone-300 focus:ring-nila-500 dark:ring-stone-700',
            result?.verdict === 'correct' && 'ring-2 ring-emerald-500',
            result?.verdict === 'close' && 'ring-2 ring-amber-500',
            result?.verdict === 'wrong' && 'ring-2 ring-red-500',
          )}
        />
        {!result && (
          <Button type="submit" className="mt-3" disabled={!input.trim()}>
            {t("Prüfen")}
          </Button>
        )}
      </form>
    );
  }

  const prompt = q.type === 'gap' ? q.q.replace(/___/g, '＿＿＿') : q.type === 'mc' ? q.q : q.type === 'tr' ? t('Übersetze:') : t('Bilde den Satz:');

  return (
    <div className="animate-pop">
      {q.section && <div className="mb-2 text-xs font-medium uppercase tracking-wide text-soga-700 dark:text-soga-300">{q.section}</div>}
      {reading && (
        <details className="mb-4 rounded-xl bg-soga-100/70 p-3 dark:bg-stone-800/60" open>
          <summary className="cursor-pointer text-sm font-semibold">{t("Text:")} {reading.title}</summary>
          <div className="mt-2 space-y-2 text-[15px] leading-relaxed">
            {reading.text.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </details>
      )}
      <div className="mb-4 whitespace-pre-line text-lg font-medium">
        <InlineMd src={prompt} />
      </div>
      {q.big && (
        <div className="mb-4 text-center text-3xl font-bold">{q.big}</div>
      )}
      {q.audio && (
        <div className="mb-4 flex items-center justify-center gap-3">
          <Button variant="secondary" onClick={() => speak(q.audio!.text, q.audio!.lang)}>
            <Volume2 size={18} /> {t("Nochmal hören")}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => speak(q.audio!.text, q.audio!.lang, { rate: 0.6 })}>
            {t("langsam")}
          </Button>
          {result && (
            <button className="text-sm text-stone-500 underline" onClick={() => setShowText(!showText)}>
              {t("Text")}
            </button>
          )}
        </div>
      )}
      {showText && q.audio && <div className="mb-3 text-center text-stone-600">{q.audio.text}</div>}
      {body}
      {result && (
        <div
          className={cx(
            'mt-4 flex items-start gap-3 rounded-xl p-3',
            result.verdict === 'correct' && 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200',
            result.verdict === 'close' && 'bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200',
            result.verdict === 'wrong' && 'bg-red-50 text-red-900 dark:bg-red-950/40 dark:text-red-200',
          )}
        >
          {result.correct ? <Check className="mt-0.5 shrink-0" size={20} /> : <X className="mt-0.5 shrink-0" size={20} />}
          <div className="min-w-0 flex-1">
            <div className="font-semibold">
              {result.verdict === 'correct' ? t("Richtig!") : result.verdict === 'close' ? t("Fast richtig – achte auf die Schreibung:") : t("Leider falsch. Richtig ist:")}
            </div>
            {result.verdict !== 'correct' && (
              <div className="mt-0.5">
                <InlineMd src={result.expected} />
              </div>
            )}
            {q.type === 'mc' && q.explain && <div className="mt-1 text-sm">{q.explain}</div>}
          </div>
          <Button ref={nextRef} onClick={() => onNext(result)} size="sm" variant={result.correct ? 'success' : 'primary'}>
            {nextLabel ?? t('Weiter')}
          </Button>
        </div>
      )}
    </div>
  );
}

/** Runs a list of questions and shows a summary at the end. */
export function QuizRunner({
  questions,
  onFinish,
  lang = 'de',
  summary,
}: {
  questions: Question[];
  onFinish?: (score: number, total: number, wrong: { q: Question; r: AnswerResult }[]) => void;
  lang?: 'de';
  summary?: (score: number, total: number) => ReactNode;
}) {
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [wrong, setWrong] = useState<{ q: Question; r: AnswerResult }[]>([]);
  const [done, setDone] = useState(false);

  if (!questions.length) return <Card>{t("Für diese Auswahl gibt es (noch) keine Aufgaben.")}</Card>;

  if (done) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <Card className="animate-pop">
        <div className="text-center">
          <div className="text-5xl font-bold text-nila-700 dark:text-nila-300">{pct}%</div>
          <div className="mt-1 text-stone-600 dark:text-stone-400">
            {score} {t("von")} {questions.length} {t("richtig")}
          </div>
          {summary?.(score, questions.length)}
        </div>
        {wrong.length > 0 && (
          <div className="mt-6">
            <div className="mb-2 font-semibold">{t("Zum Wiederholen")}</div>
            <ul className="space-y-2 text-sm">
              {wrong.map(({ q, r }, k) => (
                <li key={k} className="rounded-lg bg-stone-100 p-2 dark:bg-stone-800">
                  <div className="text-stone-600 dark:text-stone-400">
                    <InlineMd src={q.type === 'tr' || q.type === 'order' ? q.tr : q.q.replace(/___/g, '＿＿')} />
                    {q.big && <span className="ml-2">{q.big}</span>}
                  </div>
                  <div>
                    <span className="text-red-600 line-through dark:text-red-400">{r.given || '—'}</span>{' '}
                    <span className="font-medium text-emerald-700 dark:text-emerald-400">
                      {r.expected}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>
    );
  }

  const q = questions[i];
  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <ProgressBar value={i} max={questions.length} className="flex-1" />
        <span className="text-sm tabular-nums text-stone-500">
          {i + 1}/{questions.length}
        </span>
      </div>
      <Card>
        <ExerciseView
          key={i}
          q={q}
          lang={lang}
          nextLabel={i + 1 < questions.length ? t("Weiter") : t("Auswerten")}
          onNext={(r) => {
            const s = score + (r.correct ? 1 : 0);
            const w = r.correct ? wrong : [...wrong, { q, r }];
            setScore(s);
            setWrong(w);
            if (i + 1 < questions.length) setI(i + 1);
            else {
              setDone(true);
              onFinish?.(s, questions.length, w);
            }
          }}
        />
      </Card>
    </div>
  );
}
