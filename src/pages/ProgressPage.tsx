import { Award } from 'lucide-react';
import { useMemo } from 'react';
import { Bars, Heatmap, StageBar } from '../components/Charts';
import { Card, LevelBadge, PageHeader, ProgressBar, Stat, cx } from '../components/ui';
import { CANDO_DE, CARDS, DECKS, DE_GRAMMAR, DE_VOCAB, LEVELS } from '../content';
import { PASS_MARK } from '../lib/practice';
import { stageOf, type Stage } from '../lib/srs';
import { useStore } from '../lib/store';
import { todayKey } from '../lib/text';
import { computeStreak } from './Dashboard';
import { bestTest } from './TestPages';
import { localeTag, t } from '../i18n';

const STAGES: Stage[] = ['new', 'learning', 'young', 'mature'];
const STAGE_NAMES = ['neu', 'lernend', 'jung', 'gefestigt'];

export function ProgressPage() {
  const { cards, days, results, kv, setKv, customWords } = useStore();
  const cando = (kv.cando as string[] | undefined) ?? [];

  const deckStages = useMemo(
    () =>
      DECKS.map((d) => {
        const total = CARDS.filter((c) => c.deck === d.id).length + (d.id === 'de-vocab' ? customWords.length : 0);
        const counts: Record<Stage, number> = { new: 0, learning: 0, young: 0, mature: 0 };
        for (const c of cards.values()) if (c.deck === d.id) counts[stageOf(c.state)]++;
        return { ...d, total, counts, started: Object.values(counts).reduce((a, b) => a + b, 0) };
      }),
    [cards, customWords],
  );

  const vocabByLevel = useMemo(
    () =>
      LEVELS.filter((l) => ['A1', 'A2', 'B1'].includes(l)).map((l) => {
        const items = DE_VOCAB.filter((v) => v.level === l);
        let started = 0;
        let known = 0;
        for (const v of items) {
          const st = cards.get(`dev:${v.id}:r`);
          if (st) started++;
          const s = stageOf(st?.state);
          if (st && (s === 'young' || s === 'mature')) known++;
        }
        const g = DE_GRAMMAR.filter((x) => x.level === l);
        const gDone = g.filter((x) => cards.has(`gram:${x.id}`)).length;
        return { level: l, total: items.length, started, known, gTotal: g.length, gDone };
      }),
    [cards],
  );

  const forecast = useMemo(() => {
    const out: { label: string; value: number; title: string }[] = [];
    const now = new Date();
    for (let i = 0; i < 14; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() + i);
      d.setHours(23, 59, 59, 999);
      const start = new Date(d);
      start.setHours(0, 0, 0, 0);
      let n = 0;
      for (const c of cards.values()) {
        const ts_ = c.state.dueAt.getTime();
        if ((i === 0 && ts_ <= d.getTime()) || (ts_ >= start.getTime() && ts_ <= d.getTime())) n++;
      }
      out.push({
        label: i === 0 ? t('heute') : d.toLocaleDateString(localeTag(), { weekday: 'short' }).slice(0, 2),
        value: n,
        title: d.toLocaleDateString(localeTag(), { weekday: 'long', day: 'numeric', month: 'short' }),
      });
    }
    return out;
  }, [cards]);

  const last30 = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 30);
    const ck = todayKey(cutoff);
    const rel = days.filter((d) => d.day >= ck);
    const n = rel.reduce((s, d) => s + d.n, 0);
    const ok = rel.reduce((s, d) => s + d.ok, 0);
    return { n, pct: n ? Math.round((ok / n) * 100) : 0 };
  }, [days]);

  const totalReviews = days.reduce((s, d) => s + d.n, 0);

  const toggle = (key: string) => setKv('cando', cando.includes(key) ? cando.filter((k) => k !== key) : [...cando, key]);

  return (
    <div className="space-y-6">
      <PageHeader title={t("Fortschritt")} subtitle={t("Dein Lernstand in allen Bereichen.")} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label={t("Serie")} value={computeStreak(days)} hint={t("Tage am Stück")} />
        <Stat label={t("Wiederholungen")} value={totalReviews} hint={t("insgesamt")} />
        <Stat label={t("Letzte 30 Tage")} value={last30.n} hint={t("{pct} % gewusst", { pct: last30.pct })} />
        <Stat label={t("Tests bestanden")} value={results.filter((r) => r.kind === 'test' && r.score / r.total >= PASS_MARK).map((r) => r.ref).filter((v, i, a) => a.indexOf(v) === i).length} />
      </div>

      <Card>
        <div className="mb-3 font-semibold">{t("Aktivität")}</div>
        <Heatmap days={days} weeks={26} />
      </Card>

      <Card>
        <div className="mb-3 font-semibold">{t("Fällige Wiederholungen (nächste 14 Tage)")}</div>
        <Bars data={forecast} unit={t(" Karten")} />
      </Card>

      <Card>
        <div className="mb-4 font-semibold">{t("Karten nach Lernstand")}</div>
        <div className="space-y-5">
          {deckStages.map((d) => (
            <div key={d.id}>
              <div className="mb-1.5 text-sm font-medium">{t(d.name)}</div>
              <StageBar
                total={d.total}
                parts={STAGES.map((s, i) => ({ label: t(STAGE_NAMES[i]), value: d.counts[s] }))}
              />
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <div className="mb-3 font-semibold">{t("Deutsch nach Niveau")}</div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-stone-500 uppercase">
                <th className="py-1 pr-3">{t("Niveau")}</th>
                <th className="py-1 pr-3">{t("Wortschatz gelernt")}</th>
                <th className="py-1 pr-3">{t("Grammatik")}</th>
                <th className="py-1">{t("Test")}</th>
              </tr>
            </thead>
            <tbody>
              {vocabByLevel.map((r) => {
                const bt = bestTest(results, 'de', r.level);
                const pct = bt ? Math.round((bt.score / bt.total) * 100) : null;
                return (
                  <tr key={r.level} className="border-t border-stone-100 dark:border-stone-800">
                    <td className="py-2 pr-3">
                      <LevelBadge level={r.level} />
                    </td>
                    <td className="py-2 pr-3">
                      <div className="flex items-center gap-2">
                        <ProgressBar value={r.known} max={r.total} className="w-24" />
                        <span className="tabular-nums">
                          {r.known}/{r.total}
                        </span>
                      </div>
                    </td>
                    <td className="py-2 pr-3 tabular-nums">
                      {r.gDone}/{r.gTotal}
                    </td>
                    <td className={cx('py-2 tabular-nums', pct !== null && pct >= PASS_MARK * 100 && 'font-semibold text-emerald-700 dark:text-emerald-400')}>
                      {pct === null ? '–' : `${pct} %`} {pct !== null && pct >= PASS_MARK * 100 && <Award size={14} className="inline text-soga-500" />}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {[
        { title: t("Kann-Beschreibungen"), lang: 'de', list: CANDO_DE },
      ].map((block) => (
        <Card key={block.lang}>
          <div className="mb-1 font-semibold">{block.title}</div>
          <p className="mb-3 text-sm text-stone-600 dark:text-stone-400">{t("Hake ab, was du dir zutraust – angelehnt an den Gemeinsamen Europäischen Referenzrahmen (GER).")}</p>
          <div className="space-y-4">
            {block.list.map((c) => {
              const done = c.items.filter((_, i) => cando.includes(`${block.lang}:${c.level}:${i}`)).length;
              return (
                <div key={c.level}>
                  <div className="mb-1 flex items-center gap-2">
                    <LevelBadge level={c.level} />
                    <ProgressBar value={done} max={c.items.length} className="flex-1" color="bg-emerald-600" />
                    <span className="text-xs text-stone-500 tabular-nums">
                      {done}/{c.items.length}
                    </span>
                  </div>
                  <ul className="space-y-1">
                    {c.items.map((it, i) => {
                      const key = `${block.lang}:${c.level}:${i}`;
                      return (
                        <li key={key}>
                          <label className="flex cursor-pointer items-start gap-2 text-sm">
                            <input type="checkbox" className="mt-0.5 accent-emerald-600" checked={cando.includes(key)} onChange={() => toggle(key)} />
                            <span className={cando.includes(key) ? 'text-stone-500 line-through' : ''}>{it}</span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </Card>
      ))}
    </div>
  );
}
