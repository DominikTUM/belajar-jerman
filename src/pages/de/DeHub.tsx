import { BookOpen, BookText, Dumbbell, GraduationCap, Library, Sparkles } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Card, PageHeader, ProgressBar } from '../../components/ui';
import { DE_GRAMMAR, DE_VOCAB, READINGS } from '../../content';
import { useStore } from '../../lib/store';
import { t } from '../../i18n';

export function HubTile({ to, icon, title, desc, progress }: { to: string; icon: ReactNode; title: string; desc: string; progress?: [number, number] }) {
  return (
    <Link to={to}>
      <Card className="h-full transition hover:ring-nila-300 dark:hover:ring-nila-700">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-nila-100 p-2.5 text-nila-700 dark:bg-nila-900/60 dark:text-nila-300">{icon}</div>
          <div className="min-w-0 flex-1">
            <div className="font-semibold">{title}</div>
            <div className="text-sm text-stone-600 dark:text-stone-400">{desc}</div>
            {progress && (
              <div className="mt-2 flex items-center gap-2">
                <ProgressBar value={progress[0]} max={progress[1]} className="flex-1" />
                <span className="text-xs text-stone-500 tabular-nums">
                  {progress[0]}/{progress[1]}
                </span>
              </div>
            )}
          </div>
        </div>
      </Card>
    </Link>
  );
}

export function DeHub() {
  const { cards, kv } = useStore();
  const vocabStarted = useMemo(() => DE_VOCAB.filter((v) => cards.has(`dev:${v.id}:r`)).length, [cards]);
  const grammarDone = DE_GRAMMAR.filter((g) => cards.has(`gram:${g.id}`)).length;
  const readDone = READINGS.filter((r) => (kv.readTexts as string[] | undefined)?.includes(r.id)).length;
  return (
    <div>
      <PageHeader title={t("Bahasa Jerman")} subtitle={t("Wortschatz mit Artikel und Plural, Grammatik Schritt für Schritt, Lesen mit Verständnishilfe – A1 bis B1.")} />
      <div className="grid gap-3 sm:grid-cols-2">
        <HubTile to="/de/vocab" icon={<BookText size={22} />} title={t("Wortschatz")} desc={t("Häufige Wörter A1–B1 mit Artikel, Plural und Beispielsätzen")} progress={[vocabStarted, DE_VOCAB.length]} />
        <HubTile to="/de/grammar" icon={<BookOpen size={22} />} title={t("Grammatik")} desc={t("Lektionen mit Erklärungen auf Indonesisch und Übungen")} progress={[grammarDone, DE_GRAMMAR.length]} />
        <HubTile to="/de/read" icon={<Library size={22} />} title={t("Lesen")} desc={t("Gestufte Texte, Wörter antippen zum Nachschlagen")} progress={[readDone, READINGS.length]} />
        <HubTile to="/discover" icon={<Sparkles size={22} />} title={t("Wörterbuch & Entdecken")} desc={t("Wörter online nachschlagen und zu den Karten hinzufügen")} />
        <HubTile to="/practice" icon={<Dumbbell size={22} />} title={t("Übungen")} desc={t("Artikel, Plural, Quiz, Hören, Diktat, Satzbau")} />
        <HubTile to="/tests" icon={<GraduationCap size={22} />} title={t("Niveautests")} desc={t("Prüfe dein Niveau von A1 bis B1")} />
      </div>
    </div>
  );
}
