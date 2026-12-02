import { Bot, CheckCircle2, MessageSquareText, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Bars } from '../components/Charts';
import { Button, Card, Empty, PageHeader, Tabs, cx } from '../components/ui';
import { api } from '../lib/api';
import { localeTag, t } from '../i18n';

interface Issue {
  id: string;
  lang: 'de';
  category: string;
  title: string;
  detail: string | null;
  examples: string[];
  occurrences: number;
  status: 'open' | 'resolved';
  source: 'app' | 'mcp';
  updatedAt: number;
}
interface Session {
  id: string;
  lang: 'de';
  mode: string;
  direction: string | null;
  level: string | null;
  score: number | null;
  summary: string | null;
  strengths: string[];
  mistakes: { original: string; correction: string; explanation?: string; category?: string }[];
  newWords: string[];
  exchanges: number | null;
  ts: number;
}

const CATEGORY: Record<string, string> = {
  grammar: 'Grammatik',
  vocabulary: 'Wortschatz',
  spelling: 'Rechtschreibung',
  pronunciation: 'Aussprache',
  register: 'Register/Höflichkeit',
  'word-order': 'Wortstellung',
  'articles-cases': 'Artikel & Kasus',
  verbs: 'Verben',
  other: 'Sonstiges',
};
const MODE: Record<string, string> = { translation: 'Übersetzen', 'free-writing': 'Freies Schreiben', conversation: 'Konversation' };
const DIRECTION: Record<string, string> = { 'id-to-de': 'ID → DE', 'de-to-id': 'DE → ID', both: 'beide Richtungen' };
const LANG: Record<string, string> = { de: 'Deutsch' };

interface Assessment {
  id: string;
  ref: string;
  score: number;
  total: number;
  ts: number;
  detail: { criteria: Record<string, number>; feedback: string; wordCount?: number; passed: boolean; mistakes: { original: string; correction: string; explanation?: string }[] };
}
const CRITERIA: Record<string, string> = { task: 'Aufgabe', coherence: 'Kohärenz', vocabulary: 'Wortschatz', grammar: 'Grammatik', register: 'Register' };

function AssessmentCard({ a }: { a: Assessment }) {
  const [lang, level] = a.ref.split(':');
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-semibold">
            {t("Schreibprüfung")} {level} · {t(LANG[lang])}
          </div>
          <div className="text-xs text-stone-500">
            {new Date(a.ts).toLocaleDateString(localeTag(), { dateStyle: 'medium' })}
            {a.detail.wordCount ? t(" · {wordCount} Wörter", { wordCount: a.detail.wordCount }) : ''}
          </div>
        </div>
        <span className={cx('rounded-lg px-2 py-1 text-sm font-semibold', a.detail.passed ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200')}>
          {a.detail.passed ? 'bestanden' : t("noch nicht")} · {Math.round((a.score / a.total) * 100)} %
        </span>
      </div>
      <div className="mt-3 grid grid-cols-5 gap-1 text-center text-xs">
        {Object.entries(CRITERIA).map(([k, label]) => (
          <div key={k} className="rounded-lg bg-stone-100 p-1.5 dark:bg-stone-800">
            <div className={cx('text-lg font-bold tabular-nums', (a.detail.criteria[k] ?? 0) >= 3 ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-300')}>{a.detail.criteria[k] ?? 0}</div>
            <div className="text-stone-500">{t(label)}</div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm whitespace-pre-line">{a.detail.feedback}</p>
      {a.detail.mistakes.length > 0 && (
        <details className="mt-2">
          <summary className="cursor-pointer text-sm font-medium">{a.detail.mistakes.length} {t("Korrekturen")}</summary>
          <ul className="mt-2 space-y-1 text-sm">
            {a.detail.mistakes.map((m, i) => (
              <li key={i}>
                <span className="text-red-600 line-through dark:text-red-400">{m.original}</span> → <span className="font-medium text-emerald-700 dark:text-emerald-400">{m.correction}</span>
                {m.explanation && <span className="text-stone-500"> – {m.explanation}</span>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  );
}

export function JournalPage() {
  const [tab, setTab] = useState<'sessions' | 'exams' | 'issues' | 'start'>('sessions');
  const [data, setData] = useState<{ issues: Issue[]; sessions: Session[]; mcpConnected: boolean; assessments: Assessment[] } | null>(null);
  const [error, setError] = useState('');
  const [showResolved, setShowResolved] = useState(false);
  const [draft, setDraft] = useState({ lang: 'de' as const, category: 'grammar', title: '', detail: '' });

  const load = useCallback(() => api<typeof data>('/journal').then(setData).catch((e) => setError(e.message)), []);
  useEffect(() => {
    load();
  }, [load]);

  const scoreTrend = useMemo(
    () =>
      [...(data?.sessions ?? [])]
        .filter((s) => s.score !== null)
        .reverse()
        .slice(-14)
        .map((s) => ({ label: new Date(s.ts).toLocaleDateString(localeTag(), { day: 'numeric', month: 'numeric' }), value: s.score!, title: `${t(MODE[s.mode] ?? s.mode)} (${t(LANG[s.lang] ?? s.lang)})` })),
    [data],
  );

  if (error) return <Card>{error}</Card>;
  if (!data) return <Card>{t("Lade …")}</Card>;
  const open = data.issues.filter((i) => i.status === 'open');
  const resolved = data.issues.filter((i) => i.status === 'resolved');

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t("Schreiben & Themen")} subtitle={t("Schreib- und Konversationssitzungen mit deinem KI-Tutor sowie deine Lernthemen – über MCP automatisch gepflegt.")} />
      {!data.mcpConnected && (
        <Card className="mb-4 flex items-center gap-3 bg-soga-100/70 dark:bg-stone-900">
          <Bot className="shrink-0 text-soga-700" />
          <div className="flex-1 text-sm">{t("Noch kein KI-Tutor verbunden. Verbinde Claude über MCP, um Schreiben und Konversation zu üben.")}</div>
          <Link to="/account">
            <Button size="sm">{t("Verbinden")}</Button>
          </Link>
        </Card>
      )}
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'sessions', label: t("Sitzungen ({length})", { length: data.sessions.length }) },
          { id: 'exams', label: t("Prüfungen ({length})", { length: data.assessments.length }) },
          { id: 'issues', label: t("Lernthemen ({length})", { length: open.length }) },
          { id: 'start', label: 'So geht’s' },
        ]}
      />

      {tab === 'sessions' && (
        <div className="space-y-3">
          {scoreTrend.length > 1 && (
            <Card>
              <div className="mb-2 text-sm font-semibold">{t("Bewertung der letzten Sitzungen")}</div>
              <Bars data={scoreTrend} unit={t(" Punkte")} />
            </Card>
          )}
          {data.sessions.length === 0 && <Empty>{t("Noch keine Sitzungen. Starte im MCP-Client z. B. den Prompt „conversation_practice“.")}</Empty>}
          {data.sessions.map((s) => (
            <Card key={s.id}>
              <div className="flex items-start gap-3">
                <MessageSquareText className="mt-0.5 shrink-0 text-nila-600" size={20} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 font-semibold">
                    {t(MODE[s.mode] ?? s.mode)} · {t(LANG[s.lang] ?? s.lang)}
                    {s.level && <span className="rounded bg-stone-100 px-1.5 text-xs dark:bg-stone-800">{s.level}</span>}
                    {s.direction && <span className="text-xs font-normal text-stone-500">{t(DIRECTION[s.direction] ?? s.direction)}</span>}
                  </div>
                  <div className="text-xs text-stone-500">{new Date(s.ts).toLocaleString(localeTag(), { dateStyle: 'medium', timeStyle: 'short' })}</div>
                  {s.summary && <p className="mt-2 text-sm">{s.summary}</p>}
                  {s.strengths.length > 0 && (
                    <div className="mt-2 text-sm">
                      <span className="font-medium text-emerald-700 dark:text-emerald-400">{t("Stärken:")} </span>
                      {s.strengths.join(' · ')}
                    </div>
                  )}
                  {s.mistakes.length > 0 && (
                    <details className="mt-2">
                      <summary className="cursor-pointer text-sm font-medium">{s.mistakes.length} {t("Korrekturen")}</summary>
                      <ul className="mt-2 space-y-2 text-sm">
                        {s.mistakes.map((m, i) => (
                          <li key={i} className="rounded-lg bg-stone-50 p-2 dark:bg-stone-800/60">
                            <span className="text-red-600 line-through dark:text-red-400">{m.original}</span> → <span className="font-medium text-emerald-700 dark:text-emerald-400">{m.correction}</span>
                            {m.explanation && <div className="mt-0.5 text-stone-600 dark:text-stone-400">{m.explanation}</div>}
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                  {s.newWords.length > 0 && <div className="mt-2 text-xs text-stone-500">{t("Neue Wörter:")} {s.newWords.join(', ')}</div>}
                </div>
                {s.score !== null && (
                  <div className={cx('text-2xl font-bold tabular-nums', s.score >= 80 ? 'text-emerald-600' : s.score >= 60 ? 'text-soga-600' : 'text-red-600')}>{s.score}</div>
                )}
                <button className="text-stone-400 hover:text-red-600" aria-label={t("Löschen")} onClick={() => confirm(t("Sitzung löschen?")) && api(`/writing/${s.id}`, { method: 'DELETE' }).then(load)}>
                  <Trash2 size={16} />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'exams' && (
        <div className="space-y-3">
          {data.assessments.length === 0 && (
            <Empty>
              {t("Noch keine Schreibprüfung. Im MCP-Client den Prompt")} <b>{t("level_assessment")}</b> {t("wählen (z. B. Niveau B1) – der Tutor bewertet nach fünf GER-Kriterien.")}
            </Empty>
          )}
          {data.assessments.map((a) => (
            <AssessmentCard key={a.id} a={a} />
          ))}
        </div>
      )}

      {tab === 'issues' && (
        <div className="space-y-3">
          <Card>
            <form
              className="grid gap-2 sm:grid-cols-[auto_auto_1fr_auto]"
              onSubmit={(e) => {
                e.preventDefault();
                api('/issues', { body: draft }).then(() => {
                  setDraft({ ...draft, title: '', detail: '' });
                  load();
                });
              }}
            >
              <select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} className="rounded-lg bg-stone-50 px-2 py-2 ring-1 ring-stone-300 dark:bg-stone-800 dark:ring-stone-700">
                {Object.entries(CATEGORY).map(([k, v]) => (
                  <option key={k} value={k}>
                    {t(v)}
                  </option>
                ))}
              </select>
              <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder={t("Neues Lernthema, z. B. „Akkusativ nach für/durch/ohne“")} className="rounded-lg bg-stone-50 px-3 py-2 ring-1 ring-stone-300 dark:bg-stone-800 dark:ring-stone-700" />
              <Button type="submit" disabled={draft.title.trim().length < 3}>
                <Plus size={16} />
              </Button>
            </form>
          </Card>
          {open.length === 0 && <Empty>{t("Keine offenen Lernthemen 🎉")}</Empty>}
          {open.map((i) => (
            <IssueCard key={i.id} i={i} onChange={load} />
          ))}
          {resolved.length > 0 && (
            <button className="text-sm text-nila-700 hover:underline dark:text-nila-300" onClick={() => setShowResolved(!showResolved)}>
              {showResolved ? t("Erledigte ausblenden") : t("{length} erledigte anzeigen", { length: resolved.length })}
            </button>
          )}
          {showResolved && resolved.map((i) => <IssueCard key={i.id} i={i} onChange={load} />)}
        </div>
      )}

      {tab === 'start' && (
        <Card className="space-y-4 text-sm">
          <p>
            <b>1.</b> {t("Unter")}{' '}
            <Link to="/account" className="text-nila-700 underline dark:text-nila-300">
              {t("Konto → KI-Tutor (MCP)")}
            </Link>{' '}
            {t("ein Token erstellen und Claude verbinden.")}
          </p>
          <p>
            <b>2.</b> {t("In Claude einen der Prompts wählen oder einfach schreiben:")}
          </p>
          <ul className="ml-5 list-disc space-y-1">
            <li>
              <i>{t("„Lass uns 10 Minuten Deutsch schreiben – Thema Essen.“")}</i> {t("→ Konversation mit Korrekturen")}
            </li>
            <li>
              <i>{t("„Gib mir 6 Sätze zum Übersetzen, Indonesisch → Deutsch, Niveau A2.“")}</i>
            </li>
            <li>
              <i>{t("„Übersetzungsübung Deutsch → Indonesisch, dann umgekehrt.“")}</i> {t("→ beide Richtungen")}
            </li>
            <li>
              <i>{t("„Was sind gerade meine Schwachstellen? Üb das mit mir.“")}</i>
            </li>
          </ul>
          <p>
            <b>3.</b> {t("Der Tutor speichert jede Sitzung hier, nimmt neue Wörter in deine Karten auf, bewertet benutzte Wörter im Wiederholungsplan und hält wiederkehrende Fehler als Lernthema fest.")}
          </p>
        </Card>
      )}
    </div>
  );
}

function IssueCard({ i, onChange }: { i: Issue; onChange: () => void }) {
  const resolved = i.status === 'resolved';
  return (
    <Card className={cx(resolved && 'opacity-60')}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">{i.title}</span>
            <span className="rounded bg-nila-50 px-1.5 text-xs text-nila-800 dark:bg-nila-950/60 dark:text-nila-200">{t(CATEGORY[i.category] ?? i.category)}</span>
            <span className="text-xs text-stone-500">{t(LANG[i.lang] ?? i.lang)}</span>
            {i.occurrences > 1 && <span className="rounded bg-red-50 px-1.5 text-xs text-red-700 dark:bg-red-950/50 dark:text-red-300">{i.occurrences}×</span>}
            {i.source === 'mcp' && <Bot size={14} className="text-stone-400" aria-label={t("vom KI-Tutor")} />}
          </div>
          {i.detail && <p className="mt-1 text-sm text-stone-700 dark:text-stone-300">{i.detail}</p>}
          {i.examples.length > 0 && (
            <ul className="mt-1 space-y-0.5 text-sm text-stone-600 dark:text-stone-400">
              {i.examples.map((e, k) => (
                <li key={k} className="font-mono text-xs">
                  {e}
                </li>
              ))}
            </ul>
          )}
        </div>
        <Button
          size="sm"
          variant={resolved ? 'secondary' : 'success'}
          onClick={() => api(`/issues/${i.id}`, { method: 'PATCH', body: { status: resolved ? 'open' : 'resolved' } }).then(onChange)}
        >
          {resolved ? <RotateCcw size={14} /> : <CheckCircle2 size={14} />} {resolved ? t("Wieder öffnen") : t("Erledigt")}
        </Button>
        <button className="pt-1.5 text-stone-400 hover:text-red-600" aria-label={t("Löschen")} onClick={() => confirm(t("Lernthema löschen?")) && api(`/issues/${i.id}`, { method: 'DELETE' }).then(onChange)}>
          <Trash2 size={16} />
        </button>
      </div>
    </Card>
  );
}
