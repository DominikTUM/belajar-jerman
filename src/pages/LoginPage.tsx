import { browserSupportsWebAuthn } from '@simplewebauthn/browser';
import { BookOpenCheck, Fingerprint, KeyRound, Sparkles, Bot } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button, LanguageSwitch, cx } from '../components/ui';
import { useStore } from '../lib/store';
import { t } from '../i18n';

const inputCls =
  'w-full rounded-xl bg-white px-4 py-3 ring-1 ring-stone-300 outline-none focus:ring-2 focus:ring-nila-500 dark:bg-stone-800 dark:ring-stone-700';

function friendly(e: unknown): string {
  const err = e as Error;
  if (err?.name === 'NotAllowedError') return t("Vorgang abgebrochen oder Zeit abgelaufen.");
  if (err?.name === 'InvalidStateError') return t("Dieser Passkey ist bereits registriert.");
  if (err?.name === 'SecurityError') return 'Passkeys benötigen HTTPS (oder localhost).';
  return err?.message ?? t("Unbekannter Fehler");
}

export function LoginPage() {
  const { login, loginWithPasskey, registerWithPasskey, registrationAllowed } = useStore();
  const [mode, setMode] = useState<'login' | 'register'>(registrationAllowed ? 'register' : 'login');
  const [method, setMethod] = useState<'passkey' | 'password'>('passkey');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const webauthn = browserSupportsWebAuthn();
  const usePasskey = webauthn && method === 'passkey';

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(friendly(e));
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'login') {
      if (usePasskey) run(loginWithPasskey);
      else run(() => login(username.trim(), password));
    } else {
      if (usePasskey) run(() => registerWithPasskey(username.trim()));
      else run(() => login(username.trim(), password, true));
    }
  };

  return (
    <div className="relative grid min-h-screen lg:grid-cols-2">
      <LanguageSwitch className="absolute top-4 right-4 z-10" />
      {/* Hero */}
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-nila-800 via-nila-900 to-nila-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-6 -bottom-10 text-[11rem] leading-none font-black text-white/5 select-none">Deutsch</div>
        <div className="flex items-center gap-2 text-lg font-bold">
          <img src="/icon.svg" alt="" className="h-8 w-8" /> {t("Belajar Jerman")}
        </div>
        <div className="relative max-w-md space-y-6">
          <h2 className="text-4xl leading-tight font-bold">{t("Deutsch lernen – mit System.")}</h2>
          <ul className="space-y-3 text-nila-100">
            <li className="flex gap-3">
              <BookOpenCheck className="shrink-0 text-soga-300" /> {t("Spaced Repetition (FSRS), Grammatik A1–B1, gestufte Lesetexte")}
            </li>
            <li className="flex gap-3">
              <Sparkles className="shrink-0 text-soga-300" /> {t("Artikel, Plural und Verbformen – dazu ein Online-Wörterbuch")}
            </li>
            <li className="flex gap-3">
              <Bot className="shrink-0 text-soga-300" /> {t("KI-Tutor über MCP: Schreib- und Konversationstraining mit Fortschrittsprotokoll")}
            </li>
          </ul>
        </div>
        <div className="text-sm text-nila-300">{t("Viel Erfolg beim Lernen!")}</div>
      </div>

      {/* Form */}
      <div className="flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 text-center lg:hidden">
            <img src="/icon.svg" alt="" className="mx-auto h-16 w-16" />
            <h1 className="mt-2 text-2xl font-bold">{t("Belajar Jerman")}</h1>
            <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">{t("Deutsch lernen für Indonesier")}</p>
          </div>

          <h2 className="text-2xl font-bold">{mode === 'login' ? t("Willkommen zurück") : t("Konto erstellen")}</h2>
          <p className="mt-1 mb-6 text-sm text-stone-600 dark:text-stone-400">
            {mode === 'login' ? t("Melde dich an, um weiterzulernen.") : t("Dein Lernstand wird sicher auf deinem Server gespeichert.")}
          </p>

          {webauthn && (
            <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-stone-200/70 p-1 dark:bg-stone-800/70">
              {(
                [
                  ['passkey', 'Passkey', Fingerprint],
                  ['password', t("Passwort"), KeyRound],
                ] as const
              ).map(([m, label, Icon]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethod(m)}
                  className={cx(
                    'flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition',
                    method === m ? 'bg-white text-nila-800 shadow-sm dark:bg-stone-900 dark:text-nila-200' : 'text-stone-600 dark:text-stone-400',
                  )}
                >
                  <Icon size={16} /> {label}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={submit} className="space-y-3">
            {(mode === 'register' || !usePasskey) && (
              <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder={t("Benutzername")} autoComplete="username webauthn" autoCapitalize={t("off")} className={inputCls} />
            )}
            {!usePasskey && (
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("Passwort")}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                className={inputCls}
              />
            )}
            {usePasskey && (
              <p className="rounded-xl bg-nila-50 p-3 text-sm text-nila-900 dark:bg-nila-950/60 dark:text-nila-200">
                {mode === 'login'
                  ? t("Melde dich mit Fingerabdruck, Gesichtserkennung oder der Geräte-PIN an – ohne Passwort.")
                  : t("Es wird ein Passkey auf diesem Gerät erstellt (Fingerabdruck, Face ID oder PIN). Weitere Geräte und ein Passwort kannst du später im Konto hinzufügen.")}
              </p>
            )}
            {error && <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">{error}</div>}
            <Button type="submit" className="w-full" size="lg" disabled={busy || ((mode === 'register' || !usePasskey) && !username) || (!usePasskey && !password)}>
              {usePasskey && <Fingerprint size={18} />}
              {mode === 'login' ? (usePasskey ? t("Mit Passkey anmelden") : t("Anmelden")) : usePasskey ? t("Passkey erstellen & registrieren") : t("Registrieren")}
            </Button>
            {registrationAllowed && (
              <button
                type="button"
                className="w-full pt-2 text-center text-sm text-nila-700 hover:underline dark:text-nila-300"
                onClick={() => {
                  setMode(mode === 'login' ? 'register' : 'login');
                  setError('');
                }}
              >
                {mode === 'login' ? t("Noch kein Konto? Registrieren") : t("Schon ein Konto? Anmelden")}
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
