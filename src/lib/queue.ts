import { CARD_BY_ID, CARDS, customCardDef, customCardId, type CardDef, type CustomWord, type DeckId } from '../content';
import type { Settings, StoredCard } from './store';

export function resolveCard(id: string, customWords: CustomWord[]): CardDef | undefined {
  const def = CARD_BY_ID.get(id);
  if (def) return def;
  if (id.startsWith('cw:')) {
    const w = customWords.find((x) => customCardId(x) === id);
    return w ? customCardDef(w) : undefined;
  }
  return undefined;
}

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export function dueList(cards: Map<string, StoredCard>, customWords: CustomWord[], decks: DeckId[], now = new Date()) {
  const out: { def: CardDef; card: StoredCard }[] = [];
  for (const c of cards.values()) {
    if (c.state.dueAt.getTime() > now.getTime()) continue;
    const def = resolveCard(c.id, customWords);
    if (!def || !decks.includes(def.deck)) continue;
    out.push({ def, card: c });
  }
  return out.sort((a, b) => a.card.state.dueAt.getTime() - b.card.state.dueAt.getTime());
}

export function introducedToday(cards: Map<string, StoredCard>, deck: DeckId): number {
  const t = startOfToday();
  let n = 0;
  for (const c of cards.values()) if (c.deck === deck && c.introducedAt >= t && !c.id.startsWith('gram:')) n++;
  return n;
}

export function newCandidates(cards: Map<string, StoredCard>, settings: Settings, deck: DeckId, limit?: number): CardDef[] {
  const perDay = settings.newPerDay[deck] ?? 0;
  const remaining = limit ?? Math.max(0, perDay - introducedToday(cards, deck));
  if (!remaining) return [];
  const levels: string[] = settings.levels;
  const out: CardDef[] = [];
  for (const def of CARDS) {
    if (out.length >= remaining) break;
    if (def.deck !== deck || def.manual || cards.has(def.id)) continue;
    if (!levels.includes(def.level)) continue;
    if (def.requires) {
      const req = cards.get(def.requires);
      if (!req || req.state.state !== 2) continue;
    }
    out.push(def);
  }
  return out;
}

export const ALL_DECKS: DeckId[] = ['de-vocab', 'de-grammar'];

/** Build a review session: due cards first (oldest first) with new cards interleaved. */
export function buildSession(
  cards: Map<string, StoredCard>,
  customWords: CustomWord[],
  settings: Settings,
  decks: DeckId[] = ALL_DECKS,
  maxCards = 150,
): CardDef[] {
  const due = dueList(cards, customWords, decks).map((d) => d.def);
  const fresh = decks.flatMap((d) => newCandidates(cards, settings, d));
  const out: CardDef[] = [];
  let i = 0;
  let j = 0;
  while ((i < due.length || j < fresh.length) && out.length < maxCards) {
    // one new card after every 3 due cards
    if (j < fresh.length && (out.length % 4 === 3 || i >= due.length)) out.push(fresh[j++]);
    else if (i < due.length) out.push(due[i++]);
  }
  return out;
}

export function deckCounts(cards: Map<string, StoredCard>, customWords: CustomWord[], settings: Settings, deck: DeckId) {
  return {
    due: dueList(cards, customWords, [deck]).length,
    fresh: newCandidates(cards, settings, deck).length,
  };
}
