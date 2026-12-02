import { BarChart3, Dumbbell, Home, Languages, MessageSquareText, Settings, Sparkles, WifiOff } from 'lucide-react';
import { useMemo } from 'react';
import { NavLink, Outlet, Link } from 'react-router';
import { ALL_DECKS, buildSession } from '../lib/queue';
import { useStore } from '../lib/store';
import { Avatar } from '../pages/AccountPage';
import { cx } from './ui';
import { t } from '../i18n';

const NAV = [
  { to: '/', label: 'Start', icon: Home, end: true },
  { to: '/de', label: 'Deutsch', icon: Languages },
  { to: '/practice', label: 'Üben', icon: Dumbbell },
  { to: '/progress', label: 'Fortschritt', icon: BarChart3, short: 'Stats' },
];

const EXTRA = [
  { to: '/journal', label: 'Schreiben', icon: MessageSquareText },
  { to: '/discover', label: 'Entdecken', icon: Sparkles },
];

export function Layout() {
  const { cards, customWords, settings, user, offline } = useStore();
  const due = useMemo(() => buildSession(cards, customWords, settings, ALL_DECKS, 999).length, [cards, customWords, settings]);

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    cx(
      'rounded-lg px-3 py-1.5 text-sm font-medium transition',
      isActive ? 'bg-nila-100 text-nila-800 dark:bg-nila-900/60 dark:text-nila-100' : 'text-stone-600 hover:bg-stone-200/60 dark:text-stone-400 dark:hover:bg-stone-800',
    );

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-soga-50/85 backdrop-blur dark:border-stone-800 dark:bg-stone-950/85">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <Link to="/" className="flex items-center gap-2 font-bold text-nila-800 dark:text-nila-200">
            <img src="/icon.svg" alt="" className="h-7 w-7" />
            <span className="hidden sm:inline">{t("Belajar Jerman")}</span>
          </Link>
          <nav className="hidden flex-1 items-center gap-1 md:flex">
            {[...NAV, ...EXTRA].map((n) => (
              <NavLink key={n.to} to={n.to} end={'end' in n ? Boolean(n.end) : undefined} className={linkCls}>
                {t(n.label)}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1 md:ml-0">
            {offline && (
              <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-800 dark:bg-amber-900/50 dark:text-amber-200" title={t("Offline – Änderungen werden später synchronisiert")}>
                <WifiOff size={14} /> {t("offline")}
              </span>
            )}
            {EXTRA.map((n) => (
              <Link key={n.to} to={n.to} className="rounded-full p-2 text-stone-600 hover:bg-stone-200/60 md:hidden dark:text-stone-400" aria-label={t(n.label)}>
                <n.icon size={20} />
              </Link>
            ))}
            <Link to="/review" className="flex items-center gap-1.5 rounded-full bg-nila-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-nila-800 dark:bg-nila-600">
              {t("Lernen")}
              {due > 0 && <span className="rounded-full bg-white/25 px-1.5 text-xs tabular-nums">{due}</span>}
            </Link>
            <Link to="/settings" className="rounded-full p-2 text-stone-600 hover:bg-stone-200/60 dark:text-stone-400 dark:hover:bg-stone-800" aria-label={t("Einstellungen")}>
              <Settings size={20} />
            </Link>
            {user && (
              <Link to="/account" aria-label={t("Konto")} className="rounded-full ring-2 ring-transparent transition hover:ring-soga-300">
                <Avatar name={user.username} size="sm" />
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="pb-safe mx-auto max-w-5xl px-4 pt-5">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden dark:border-stone-800 dark:bg-stone-900/95">
        <div className="grid grid-cols-5">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) => cx('flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium', isActive ? 'text-nila-700 dark:text-nila-300' : 'text-stone-500')}
            >
              <n.icon size={22} />
              {t(n.short ?? n.label)}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
