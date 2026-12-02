import { marked } from 'marked';
import { Volume2, X } from 'lucide-react';
import { useEffect, useMemo, type ComponentProps, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { Level } from '../content';
import { LEVELS } from '../content';
import { speak, ttsAvailable } from '../lib/tts';
import type { Stage } from '../lib/srs';
import { UI_LANGS, setLang, t, useLang } from '../i18n';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-nila-700 text-white hover:bg-nila-800 active:bg-nila-900 dark:bg-nila-600 dark:hover:bg-nila-500',
  secondary:
    'bg-white text-stone-800 ring-1 ring-stone-300 hover:bg-stone-50 dark:bg-stone-800 dark:text-stone-100 dark:ring-stone-700 dark:hover:bg-stone-700',
  ghost: 'text-stone-700 hover:bg-stone-200/60 dark:text-stone-300 dark:hover:bg-stone-800',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  success: 'bg-emerald-600 text-white hover:bg-emerald-700',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: ComponentProps<'button'> & { variant?: Variant; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <button
      {...props}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' && 'px-3 py-1.5 text-sm',
        size === 'md' && 'px-4 py-2.5 text-sm',
        size === 'lg' && 'px-5 py-3.5 text-base',
        VARIANTS[variant],
        className,
      )}
    />
  );
}

export function ButtonLink({
  to,
  variant = 'primary',
  className,
  children,
}: {
  to: string;
  variant?: Variant;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors',
        VARIANTS[variant],
        className,
      )}
    >
      {children}
    </Link>
  );
}

export function Card({ className, children, onClick }: { className?: string; children: ReactNode; onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      className={cx(
        'rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200/80 dark:bg-stone-900 dark:ring-stone-800',
        onClick && 'cursor-pointer transition hover:ring-nila-300 dark:hover:ring-nila-700',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function PageHeader({ title, subtitle, back, actions }: { title: ReactNode; subtitle?: ReactNode; back?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex items-start justify-between gap-3">
      <div className="min-w-0">
        {back && (
          <Link to={back} className="mb-1 inline-block text-sm text-nila-700 hover:underline dark:text-nila-300">
            {t("← Zurück")}
          </Link>
        )}
        <h1 className="text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-50">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
    </div>
  );
}

const LEVEL_COLORS: Record<Level, string> = {
  A1: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300',
  A2: 'bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-300',
  B1: 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300',
  B2: 'bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-300',
  C1: 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-300',
  C2: 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200',
};
export function LevelBadge({ level }: { level: Level }) {
  return <span className={cx('rounded-md px-1.5 py-0.5 text-xs font-semibold', LEVEL_COLORS[level])}>{level}</span>;
}

export const STAGE_LABEL: Record<Stage, string> = { new: 'neu', learning: 'lernend', young: 'jung', mature: 'gefestigt' };
const STAGE_COLORS: Record<Stage, string> = {
  new: 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400',
  learning: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300',
  young: 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300',
  mature: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300',
};
export function StageBadge({ stage, started = true }: { stage: Stage; started?: boolean }) {
  if (!started) return <span className="text-xs text-stone-400">–</span>;
  return <span className={cx('rounded-md px-1.5 py-0.5 text-xs font-medium', STAGE_COLORS[stage])}>{t(STAGE_LABEL[stage])}</span>;
}

export function ProgressBar({ value, max, className, color = 'bg-nila-600' }: { value: number; max: number; className?: string; color?: string }) {
  const pct = max ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className={cx('h-2 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800', className)}>
      <div className={cx('h-full rounded-full transition-all', color)} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function LevelPicker({
  value,
  onChange,
  levels = LEVELS as unknown as Level[],
  multi = true,
}: {
  value: Level[];
  onChange: (v: Level[]) => void;
  levels?: Level[];
  multi?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {levels.map((l) => {
        const on = value.includes(l);
        return (
          <button
            key={l}
            onClick={() => {
              if (!multi) return onChange([l]);
              const next = on ? value.filter((x) => x !== l) : [...value, l];
              onChange(next.length ? (levels.filter((x) => next.includes(x)) as Level[]) : value);
            }}
            className={cx(
              'rounded-lg px-3 py-1.5 text-sm font-semibold ring-1 transition',
              on
                ? 'bg-nila-700 text-white ring-nila-700 dark:bg-nila-600 dark:ring-nila-600'
                : 'bg-white text-stone-600 ring-stone-300 hover:bg-stone-50 dark:bg-stone-900 dark:text-stone-400 dark:ring-stone-700',
            )}
          >
            {l}
          </button>
        );
      })}
    </div>
  );
}

export function SpeakButton({ text, lang = 'de', className, size = 18 }: { text: string; lang?: 'de'; className?: string; size?: number }) {
  if (!ttsAvailable()) return null;
  return (
    <button
      type="button"
      aria-label={t("Vorlesen")}
      onClick={(e) => {
        e.stopPropagation();
        speak(text, lang);
      }}
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-full p-1.5 text-nila-700 hover:bg-nila-100 dark:text-nila-300 dark:hover:bg-nila-900/50',
        className,
      )}
    >
      <Volume2 size={size} />
    </button>
  );
}

marked.setOptions({ gfm: true, breaks: false });
export function Markdown({ src, className }: { src: string; className?: string }) {
  const html = useMemo(() => {
    const h = marked.parse(src.trim(), { async: false }) as string;
    return h.replace(/<table>/g, '<div class="table-wrap"><table>').replace(/<\/table>/g, '</table></div>');
  }, [src]);
  return <div className={cx('prose-lesson', className)} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function InlineMd({ src }: { src: string }) {
  const html = useMemo(() => marked.parseInline(src, { async: false }) as string, [src]);
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}

export function Sheet({ open, onClose, children, title }: { open: boolean; onClose: () => void; children: ReactNode; title?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 md:items-center" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-pop max-h-[85vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-8 shadow-xl md:max-w-lg md:rounded-3xl dark:bg-stone-900"
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="text-lg font-semibold">{title}</div>
          <button onClick={onClose} className="rounded-full p-1 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800" aria-label={t("Schließen")}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, tabs }: { value: T; onChange: (v: T) => void; tabs: { id: T; label: ReactNode }[] }) {
  return (
    <div className="mb-4 flex gap-1 overflow-x-auto rounded-xl bg-stone-200/70 p-1 dark:bg-stone-800/70">
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={cx(
            'flex-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition',
            value === t.id ? 'bg-white text-nila-800 shadow-sm dark:bg-stone-900 dark:text-nila-200' : 'text-stone-600 dark:text-stone-400',
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border-2 border-dashed border-stone-300 p-8 text-center text-sm text-stone-500 dark:border-stone-700">{children}</div>;
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="rounded-2xl bg-white p-4 ring-1 ring-stone-200/80 dark:bg-stone-900 dark:ring-stone-800">
      <div className="text-xs font-medium uppercase tracking-wide text-stone-500">{label}</div>
      <div className="mt-1 text-2xl font-bold tabular-nums">{value}</div>
      {hint && <div className="mt-0.5 text-xs text-stone-500">{hint}</div>}
    </div>
  );
}

/** Deutsch / English toggle. */
export function LanguageSwitch({ className }: { className?: string }) {
  const lang = useLang();
  return (
    <div className={cx('inline-flex rounded-xl bg-stone-100 p-0.5 dark:bg-stone-800', className)} role="group" aria-label="Language">
      {UI_LANGS.map((l) => (
        <button
          key={l.id}
          type="button"
          onClick={() => setLang(l.id)}
          aria-pressed={lang === l.id}
          className={cx(
            'rounded-[10px] px-3 py-1 text-sm font-medium transition',
            lang === l.id ? 'bg-white text-nila-800 shadow-sm dark:bg-stone-700 dark:text-nila-100' : 'text-stone-600 hover:text-stone-900 dark:text-stone-400',
          )}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
