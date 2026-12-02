import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { startAuthentication, startRegistration } from '@simplewebauthn/browser';
import { api, ApiError, flushOutbox, sendWrite, setUnauthorizedHandler } from './api';
import { cacheDel, cacheGet, cacheSet } from './cache';
import { loadContent } from './content';
import { initScheduler, newCard, review as srsReview, reviveCard, schedulerReady, type Grade, type SrsCard } from './srs';
import { setTtsRate } from './tts';
import type { CardDef, CustomWord, DeckId, Level } from '../content';

export interface StoredCard {
  id: string;
  deck: string;
  state: SrsCard;
  introducedAt: number;
}

export interface DayStat {
  day: string;
  deck: string;
  n: number;
  ok: number;
}

export interface ResultRow {
  id: string;
  kind: string; // 'test' | 'practice' | 'grammar' | 'reading'
  ref: string;
  score: number;
  total: number;
  ts: number;
}

export interface Settings {
  newPerDay: Partial<Record<DeckId, number>>;
  levels: Level[];
  retention: number;
  ttsRate: number;
  autoplay: boolean;
  dailyGoal: number;
}

export const DEFAULT_SETTINGS: Settings = {
  newPerDay: { 'de-vocab': 10 },
  levels: ['A1'],
  retention: 0.9,
  ttsRate: 0.9,
  autoplay: true,
  dailyGoal: 50,
};

export interface User {
  id: string;
  username: string;
}

interface StoreValue {
  user: User | null;
  ready: boolean;
  offline: boolean;
  contentError: string | null;
  contentVersion: string;
  registrationAllowed: boolean;
  cards: Map<string, StoredCard>;
  kv: Record<string, unknown>;
  days: DayStat[];
  results: ResultRow[];
  settings: Settings;
  customWords: CustomWord[];
  login: (username: string, password: string, register?: boolean) => Promise<void>;
  loginWithPasskey: () => Promise<void>;
  registerWithPasskey: (username: string) => Promise<void>;
  addPasskey: (name?: string) => Promise<void>;
  logout: () => Promise<void>;
  reload: () => Promise<void>;
  review: (def: Pick<CardDef, 'id' | 'deck'>, grade: Grade, durationMs?: number) => SrsCard;
  introduce: (defs: Pick<CardDef, 'id' | 'deck'>[]) => void;
  resetCards: (ids: string[]) => void;
  setKv: (key: string, value: unknown) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  addResult: (r: Omit<ResultRow, 'id' | 'ts'> & { detail?: unknown }) => void;
  addCustomWord: (w: CustomWord) => void;
  removeCustomWord: (w: Pick<CustomWord, 'lang' | 'word'>) => void;
}

const Ctx = createContext<StoreValue | null>(null);

interface SyncResponse {
  user: User;
  cards: { id: string; deck: string; state: Record<string, unknown>; introducedAt: number }[];
  kv: Record<string, unknown>;
  days: DayStat[];
  results: ResultRow[];
}

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const isNetworkError = (e: unknown) => !(e instanceof ApiError) || e.status >= 500;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [offline, setOffline] = useState(false);
  const [contentError, setContentError] = useState<string | null>(null);
  const [contentVersion, setContentVersion] = useState('');
  const [registrationAllowed, setRegistrationAllowed] = useState(false);
  const [cards, setCards] = useState<Map<string, StoredCard>>(new Map());
  const [kv, setKvState] = useState<Record<string, unknown>>({});
  const [days, setDays] = useState<DayStat[]>([]);
  const [results, setResults] = useState<ResultRow[]>([]);
  const cardsRef = useRef(cards);
  cardsRef.current = cards;

  const settings = useMemo<Settings>(() => {
    const s = (kv.settings ?? {}) as Partial<Settings>;
    return { ...DEFAULT_SETTINGS, ...s, newPerDay: { ...DEFAULT_SETTINGS.newPerDay, ...s.newPerDay }, levels: Array.isArray(s.levels) && s.levels.length ? s.levels : DEFAULT_SETTINGS.levels };
  }, [kv.settings]);

  useEffect(() => {
    setTtsRate(settings.ttsRate);
  }, [settings.ttsRate]);

  const applySync = useCallback((data: SyncResponse) => {
    setUser(data.user);
    const map = new Map<string, StoredCard>();
    for (const c of data.cards) map.set(c.id, { ...c, state: reviveCard(c.state) });
    setCards(map);
    setKvState(data.kv);
    setDays(data.days);
    setResults(data.results);
  }, []);

  const loadData = useCallback(async () => {
    await flushOutbox();
    const data = await api<SyncResponse>(`/sync?tz=${new Date().getTimezoneOffset()}`);
    applySync(data);
    setOffline(false);
    cacheSet(`sync:${data.user.id}`, data);
    cacheSet('auth:lastUser', data.user);
    const s = (data.kv.settings ?? {}) as Partial<Settings>;
    await initScheduler(s.retention ?? DEFAULT_SETTINGS.retention);
  }, [applySync]);

  /** Start from the cached snapshot (instant, offline-capable). */
  const loadSnapshot = useCallback(
    async (u: User) => {
      const snap = await cacheGet<SyncResponse>(`sync:${u.id}`);
      if (!snap) return false;
      applySync(snap);
      return true;
    },
    [applySync],
  );

  const init = useCallback(async () => {
    try {
      const v = await loadContent((nv) => setContentVersion(nv));
      setContentVersion(v);
    } catch (e) {
      setContentError((e as Error).message);
    }
    try {
      const st = await api<{ user: User | null; registrationAllowed: boolean }>('/auth/status');
      setRegistrationAllowed(st.registrationAllowed);
      if (st.user) {
        const hadSnapshot = await loadSnapshot(st.user);
        if (hadSnapshot) {
          setReady(true);
          loadData().catch(() => setOffline(true));
        } else await loadData();
      } else setUser(null);
    } catch (e) {
      // Offline: continue with the last known user and snapshot
      const last = await cacheGet<User>('auth:lastUser');
      if (isNetworkError(e) && last && (await loadSnapshot(last))) setOffline(true);
      else setUser(null);
    } finally {
      if (!schedulerReady()) await initScheduler(DEFAULT_SETTINGS.retention).catch(() => {});
      setReady(true);
    }
  }, [loadData, loadSnapshot]);

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
    init();
    const onOnline = () => {
      setOffline(false);
      flushOutbox();
    };
    const onOffline = () => setOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    const t = setInterval(() => flushOutbox(), 60_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) loadData().catch(() => {});
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      document.removeEventListener('visibilitychange', onVisible);
      clearInterval(t);
    };
  }, [init, loadData]);

  // Persist a snapshot of the current state (debounced) for instant/offline start.
  useEffect(() => {
    if (!user || !ready) return;
    const t = setTimeout(() => {
      const snap: SyncResponse = {
        user,
        cards: [...cards.values()].map((c) => ({ id: c.id, deck: c.deck, state: c.state as unknown as Record<string, unknown>, introducedAt: c.introducedAt })),
        kv,
        days,
        results,
      };
      cacheSet(`sync:${user.id}`, snap);
    }, 1500);
    return () => clearTimeout(t);
  }, [user, ready, cards, kv, days, results]);

  const login = useCallback(
    async (username: string, password: string, register = false) => {
      await api(register ? '/auth/register' : '/auth/login', { body: { username, password } });
      await loadData();
    },
    [loadData],
  );

  const loginWithPasskey = useCallback(async () => {
    const { flowId, options } = await api<{ flowId: string; options: never }>('/auth/passkey/login-options', { body: {} });
    const response = await startAuthentication({ optionsJSON: options });
    await api('/auth/passkey/login-verify', { body: { flowId, response } });
    await loadData();
  }, [loadData]);

  const registerWithPasskey = useCallback(
    async (username: string) => {
      const { flowId, options } = await api<{ flowId: string; options: never }>('/auth/passkey/register-options', { body: { username } });
      const response = await startRegistration({ optionsJSON: options });
      await api('/auth/passkey/register-verify', { body: { flowId, response } });
      await loadData();
    },
    [loadData],
  );

  const addPasskey = useCallback(async (name?: string) => {
    const { flowId, options } = await api<{ flowId: string; options: never }>('/auth/passkey/register-options', { body: {} });
    const response = await startRegistration({ optionsJSON: options });
    await api('/auth/passkey/register-verify', { body: { flowId, response, name } });
  }, []);

  const logout = useCallback(async () => {
    await api('/auth/logout', { body: {} }).catch(() => {});
    if (user) await cacheDel(`sync:${user.id}`);
    await cacheDel('auth:lastUser');
    const st = await api<{ registrationAllowed: boolean }>('/auth/status').catch(() => null);
    if (st) setRegistrationAllowed(st.registrationAllowed);
    setUser(null);
    setCards(new Map());
    setKvState({});
  }, [user]);

  const bumpDay = useCallback((deck: string, ok: boolean) => {
    const day = todayStr();
    setDays((prev) => {
      const i = prev.findIndex((d) => d.day === day && d.deck === deck);
      if (i < 0) return [...prev, { day, deck, n: 1, ok: ok ? 1 : 0 }];
      const next = [...prev];
      next[i] = { ...next[i], n: next[i].n + 1, ok: next[i].ok + (ok ? 1 : 0) };
      return next;
    });
  }, []);

  const review = useCallback(
    (def: Pick<CardDef, 'id' | 'deck'>, grade: Grade, durationMs?: number) => {
      const existing = cardsRef.current.get(def.id);
      const now = new Date();
      const before = existing?.state ?? newCard(now);
      const after = srsReview(before, grade, now);
      const introducedAt = existing?.introducedAt ?? now.getTime();
      setCards((prev) => new Map(prev).set(def.id, { id: def.id, deck: def.deck, state: after, introducedAt }));
      bumpDay(def.deck, grade > 1);
      sendWrite('/review', { id: def.id, deck: def.deck, state: after, rating: grade, prevState: before.state, durationMs, introducedAt });
      return after;
    },
    [bumpDay],
  );

  const introduce = useCallback((defs: Pick<CardDef, 'id' | 'deck'>[]) => {
    const now = new Date();
    const fresh = defs.filter((d) => !cardsRef.current.has(d.id));
    if (!fresh.length) return;
    const list: StoredCard[] = fresh.map((d) => ({ id: d.id, deck: d.deck, state: newCard(now), introducedAt: now.getTime() }));
    setCards((prev) => {
      const m = new Map(prev);
      for (const c of list) m.set(c.id, c);
      return m;
    });
    sendWrite('/cards', { cards: list });
  }, []);

  const resetCards = useCallback((ids: string[]) => {
    setCards((prev) => {
      const m = new Map(prev);
      for (const id of ids) m.delete(id);
      return m;
    });
    sendWrite('/cards/reset', { ids });
  }, []);

  const setKv = useCallback((key: string, value: unknown) => {
    setKvState((prev) => ({ ...prev, [key]: value }));
    sendWrite(`/kv/${encodeURIComponent(key)}`, { value }, 'PUT');
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      setKv('settings', { ...settings, ...patch });
      if (patch.retention) initScheduler(patch.retention);
    },
    [settings, setKv],
  );

  const addResult = useCallback((r: Omit<ResultRow, 'id' | 'ts'> & { detail?: unknown }) => {
    setResults((prev) => [...prev, { id: `local-${Date.now()}`, kind: r.kind, ref: r.ref, score: r.score, total: r.total, ts: Date.now() }]);
    sendWrite('/results', r);
  }, []);

  const customWords = useMemo(() => (kv.customWords as CustomWord[] | undefined) ?? [], [kv.customWords]);

  const addCustomWord = useCallback(
    (w: CustomWord) => {
      if (customWords.some((x) => x.lang === w.lang && x.word === w.word)) return;
      setKv('customWords', [...customWords, w]);
    },
    [customWords, setKv],
  );
  const removeCustomWord = useCallback(
    (w: Pick<CustomWord, 'lang' | 'word'>) => setKv('customWords', customWords.filter((x) => !(x.lang === w.lang && x.word === w.word))),
    [customWords, setKv],
  );

  const value: StoreValue = {
    user,
    ready,
    offline,
    contentError,
    contentVersion,
    registrationAllowed,
    cards,
    kv,
    days,
    results,
    settings,
    customWords,
    login,
    loginWithPasskey,
    registerWithPasskey,
    addPasskey,
    logout,
    reload: loadData,
    review,
    introduce,
    resetCards,
    setKv,
    updateSettings,
    addResult,
    addCustomWord,
    removeCustomWord,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore outside provider');
  return v;
}
