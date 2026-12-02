// Thin wrapper around ts-fsrs (FSRS-7) with JSON-safe card state.
import { DefaultScheduler, Rating } from 'ts-fsrs';
import { t } from '../i18n';

export { Rating };
export type Grade = 1 | 2 | 3 | 4;

/** Card memory state as produced by ts-fsrs (subset we rely on). */
export interface SrsCard {
  stability: number;
  difficulty: number;
  state: number; // 0 new, 1 learning, 2 review, 3 relearning
  dueAt: Date;
  lastReviewAt: Date | null;
  reps: number;
  lapses: number;
  scheduledDays: number;
  [k: string]: unknown;
}

type Scheduler = Awaited<ReturnType<typeof DefaultScheduler>>;
let scheduler: Scheduler | null = null;
let currentRetention = -1;

export async function initScheduler(retention = 0.9) {
  if (scheduler && retention === currentRetention) return;
  scheduler = await DefaultScheduler({
    desiredRetention: retention,
    enableFuzz: true,
    enableShortTerm: true,
    learningSteps: ['1m', '10m'],
    relearningSteps: ['10m'],
    maximumInterval: 3650,
  });
  currentRetention = retention;
}

export const schedulerReady = () => scheduler !== null;

function s(): Scheduler {
  if (!scheduler) throw new Error(t('Scheduler nicht initialisiert'));
  return scheduler;
}

export function newCard(now = new Date()): SrsCard {
  return s().newCard({ now }) as unknown as SrsCard;
}

export function review(card: SrsCard, grade: Grade, now = new Date()): SrsCard {
  return s().review({ card: card as never, grade, now }).card as unknown as SrsCard;
}

/** Next due date for each grade – for the rating buttons. */
export function previewIntervals(card: SrsCard, now = new Date()): Record<Grade, Date> {
  const out = {} as Record<Grade, Date>;
  for (const item of s().preview({ card: card as never, now }) as Iterable<{ grade: number; card: { dueAt: Date } }>) {
    out[item.grade as Grade] = item.card.dueAt;
  }
  return out;
}

export function reviveCard(raw: Record<string, unknown>): SrsCard {
  return {
    ...(raw as unknown as SrsCard),
    dueAt: new Date(raw.dueAt as string),
    lastReviewAt: raw.lastReviewAt ? new Date(raw.lastReviewAt as string) : null,
  };
}

export type Stage = 'new' | 'learning' | 'young' | 'mature';
export function stageOf(c: SrsCard | undefined): Stage {
  if (!c || c.state === 0) return 'new';
  if (c.state === 1 || c.state === 3) return 'learning';
  return c.scheduledDays >= 21 ? 'mature' : 'young';
}

export function formatInterval(due: Date, now = new Date()): string {
  const min = Math.max(1, Math.round((due.getTime() - now.getTime()) / 60000));
  if (min < 60) return `${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} Std`;
  const d = Math.round(h / 24);
  if (d < 31) return `${d} T`;
  const mo = Math.round(d / 30);
  if (mo < 12) return `${mo} Mon`;
  return `${(d / 365).toFixed(1)} J`;
}
