import { useMemo, useState } from 'react';
import type { DayStat } from '../lib/store';
import { todayKey } from '../lib/text';
import { cx } from './ui';
import { localeTag, t } from '../i18n';

// Sequential ramp (one hue, light → dark) for magnitude. Step 0 = no activity.
const HEAT_LIGHT = ['#e7e5e4', '#c3c8f0', '#9ba2e4', '#5554c7', '#332e82'];
const HEAT_DARK = ['#292524', '#2d2b67', '#3d34a0', '#7277d5', '#c3c8f0'];

const dayKeyOf = (d: Date) => todayKey(d);

/** Review-activity heatmap for the last N weeks, with hover tooltip. */
export function Heatmap({ days, weeks = 20 }: { days: DayStat[]; weeks?: number }) {
  const [hover, setHover] = useState<{ day: string; n: number; x: number; y: number } | null>(null);
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of days) m.set(d.day, (m.get(d.day) ?? 0) + d.n);
    return m;
  }, [days]);

  const cells = useMemo(() => {
    const today = new Date();
    const end = new Date(today);
    end.setDate(end.getDate() + (6 - ((end.getDay() + 6) % 7))); // to Sunday (weeks start Monday)
    const start = new Date(end);
    start.setDate(start.getDate() - weeks * 7 + 1);
    const out: { key: string; n: number; future: boolean; col: number; row: number; date: Date }[] = [];
    for (let i = 0; i < weeks * 7; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const key = dayKeyOf(d);
      out.push({ key, n: counts.get(key) ?? 0, future: d > today, col: Math.floor(i / 7), row: i % 7, date: d });
    }
    return out;
  }, [counts, weeks]);

  const max = Math.max(1, ...cells.map((c) => c.n));
  const step = (n: number) => (n === 0 ? 0 : Math.min(4, Math.ceil((n / max) * 4)));
  const size = 13;
  const gap = 3;
  const w = weeks * (size + gap);
  const h = 7 * (size + gap);

  return (
    <div className="relative">
      <div className="overflow-x-auto">
        <svg width={w + 20} height={h} role="img" aria-label={t("Lernaktivität der letzten Wochen")} className="block">
          {['Mo', '', 'Mi', '', 'Fr', '', 'So'].map((l, i) => (
            <text key={i} x={0} y={i * (size + gap) + size - 2} className="fill-stone-400 text-[9px]">
              {l}
            </text>
          ))}
          {cells.map((c) =>
            c.future ? null : (
              <g key={c.key}>
                <rect
                  x={20 + c.col * (size + gap)}
                  y={c.row * (size + gap)}
                  width={size}
                  height={size}
                  rx={3}
                  className="heat-cell"
                  data-step={step(c.n)}
                  style={{ ['--l' as string]: HEAT_LIGHT[step(c.n)], ['--d' as string]: HEAT_DARK[step(c.n)] }}
                />
                {/* larger invisible hit target */}
                <rect
                  x={20 + c.col * (size + gap) - 1}
                  y={c.row * (size + gap) - 1}
                  width={size + 2}
                  height={size + 2}
                  fill="transparent"
                  onMouseEnter={(e) => {
                    const r = (e.target as SVGRectElement).getBoundingClientRect();
                    const pr = (e.currentTarget.ownerSVGElement!.parentElement!.parentElement as HTMLElement).getBoundingClientRect();
                    setHover({ day: c.key, n: c.n, x: r.left - pr.left + size / 2, y: r.top - pr.top });
                  }}
                  onMouseLeave={() => setHover(null)}
                  onClick={(e) => {
                    const r = (e.target as SVGRectElement).getBoundingClientRect();
                    const pr = (e.currentTarget.ownerSVGElement!.parentElement!.parentElement as HTMLElement).getBoundingClientRect();
                    setHover({ day: c.key, n: c.n, x: r.left - pr.left + size / 2, y: r.top - pr.top });
                  }}
                />
              </g>
            ),
          )}
        </svg>
      </div>
      {hover && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-stone-900 px-2 py-1 text-xs whitespace-nowrap text-white shadow dark:bg-stone-100 dark:text-stone-900"
          style={{ left: hover.x, top: hover.y - 4 }}
        >
          {new Date(hover.day).toLocaleDateString(localeTag(), { weekday: 'short', day: 'numeric', month: 'short' })}: {hover.n} {t("Wiederholungen")}
        </div>
      )}
      <div className="mt-2 flex items-center gap-1 text-[11px] text-stone-500">
        {t("weniger")}
        {[0, 1, 2, 3, 4].map((s) => (
          <span key={s} className="heat-cell inline-block h-2.5 w-2.5 rounded-[3px]" style={{ ['--l' as string]: HEAT_LIGHT[s], ['--d' as string]: HEAT_DARK[s] }} />
        ))}
        {t("mehr")}
      </div>
    </div>
  );
}

/** Single-series bar chart (e.g. review forecast). */
export function Bars({ data, unit = '' }: { data: { label: string; value: number; title?: string }[]; unit?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div>
      <div className="relative flex h-32 items-end gap-[2px]">
        {data.map((d, i) => (
          <div
            key={i}
            className="relative flex h-full flex-1 cursor-default items-end"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            onClick={() => setHover(i)}
          >
            <div
              className={cx('w-full rounded-t-[4px] bg-nila-600 transition-opacity dark:bg-nila-400', hover !== null && hover !== i && 'opacity-50')}
              style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value ? 2 : 0 }}
            />
            {hover === i && (
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 rounded-lg bg-stone-900 px-2 py-1 text-xs whitespace-nowrap text-white shadow dark:bg-stone-100 dark:text-stone-900">
                {d.title ?? d.label}: {d.value}
                {unit}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="mt-1 h-px bg-stone-300 dark:bg-stone-700" />
      <div className="mt-1 flex gap-[2px] text-[10px] text-stone-500">
        {data.map((d, i) => (
          <div key={i} className="flex-1 truncate text-center">
            {d.label}
          </div>
        ))}
      </div>
    </div>
  );
}

// Ordinal stages new → mature: one hue stepped light → dark, plus labels (never color alone).
export const STAGE_COLORS = ['#d6d3d1', '#9ba2e4', '#5554c7', '#2d2b67'];
export const STAGE_COLORS_DARK = ['#44403c', '#3d34a0', '#7277d5', '#c3c8f0'];

/** Segmented bar with legend: distribution of cards by stage. */
export function StageBar({ parts, total }: { parts: { label: string; value: number }[]; total: number }) {
  const [hover, setHover] = useState<number | null>(null);
  return (
    <div>
      <div className="relative flex h-3 gap-[2px] overflow-hidden rounded-[4px] bg-stone-100 dark:bg-stone-800">
        {parts.map((p, i) =>
          p.value ? (
            <div
              key={i}
              className="heat-cell h-full first:rounded-l-[4px] last:rounded-r-[4px]"
              style={{ width: `${(p.value / Math.max(1, total)) * 100}%`, ['--l' as string]: STAGE_COLORS[i], ['--d' as string]: STAGE_COLORS_DARK[i] }}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            />
          ) : null,
        )}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-600 dark:text-stone-400">
        {parts.map((p, i) => (
          <span key={i} className={cx('flex items-center gap-1.5', hover === i && 'font-semibold text-stone-900 dark:text-stone-100')}>
            <span className="heat-cell inline-block h-2.5 w-2.5 rounded-[3px]" style={{ ['--l' as string]: STAGE_COLORS[i], ['--d' as string]: STAGE_COLORS_DARK[i] }} />
            {p.label} <span className="tabular-nums">{p.value}</span>
          </span>
        ))}
        <span className="ml-auto tabular-nums">{t("von")} {total}</span>
      </div>
    </div>
  );
}
