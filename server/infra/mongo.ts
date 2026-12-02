import { MongoClient, type Binary, type Db, type ObjectId } from 'mongodb';
import { config } from '../config.ts';
import type { GrammarPoint, Reading, VocabEntry, CanDo } from '../../src/content/types.ts';

export interface UserDoc {
  _id: ObjectId;
  username: string;
  usernameLower: string;
  pwHash: string; // '' = passkey-only account
  createdAt: Date;
}
export interface CardDoc {
  userId: ObjectId;
  cardId: string;
  deck: string;
  state: Record<string, unknown>;
  due: Date;
  introducedAt: Date;
  updatedAt: Date;
}
export interface ReviewDoc {
  userId: ObjectId;
  cardId: string;
  deck: string;
  rating: number;
  prevState: number;
  ts: Date;
  durationMs?: number | null;
  source?: 'app' | 'mcp';
}
export interface ResultDoc {
  _id?: ObjectId;
  userId: ObjectId;
  kind: string;
  ref: string;
  score: number;
  total: number;
  detail?: unknown;
  ts: Date;
}
export interface KvDoc {
  userId: ObjectId;
  key: string;
  value: unknown;
}
export interface PasskeyDoc {
  _id: string; // credential id (base64url)
  userId: ObjectId;
  publicKey: Binary;
  counter: number;
  transports?: string[];
  name: string;
  createdAt: Date;
  lastUsed?: Date;
}
export interface TokenDoc {
  _id?: ObjectId;
  userId: ObjectId;
  name: string;
  tokenHash: string;
  prefix: string;
  createdAt: Date;
  lastUsed?: Date;
  useCount: number;
}
export interface IssueDoc {
  _id?: ObjectId;
  userId: ObjectId;
  lang: string;
  category: string;
  title: string;
  detail?: string;
  examples: string[];
  occurrences: number;
  status: 'open' | 'resolved';
  source: 'app' | 'mcp';
  createdAt: Date;
  updatedAt: Date;
}
export interface WritingDoc {
  _id?: ObjectId;
  userId: ObjectId;
  lang: string;
  mode: string;
  direction?: string;
  level?: string;
  score?: number;
  summary?: string;
  strengths: string[];
  mistakes: { original: string; correction: string; explanation?: string; category?: string }[];
  newWords: string[];
  exchanges?: number;
  ts: Date;
}
export interface DictCacheDoc {
  _id: string; // lang:word
  lang: string;
  word: string;
  entry: unknown | null;
  fetchedAt: Date;
}
export interface LemmaDoc {
  _id: string; // lang:word
  lang: string;
  word: string;
}
type Seeded<T> = Omit<T, 'id'> & { _id: string; source: 'seed' | 'admin'; updatedAt: Date };
export type VocabDoc = Seeded<VocabEntry>;
export type GrammarDoc = Seeded<GrammarPoint>;
export type ReadingDoc = Seeded<Reading>;
export interface CandoDoc {
  _id: string; // lang:level
  lang: 'de';
  level: CanDo['level'];
  items: string[];
  order: number;
}
export interface MetaDoc {
  _id: string;
  value: unknown;
  updatedAt: Date;
}

export const client = new MongoClient(config.mongoUrl, { serverSelectionTimeoutMS: 10_000 });
export let db: Db;

export const col = {
  users: () => db.collection<UserDoc>('users'),
  cards: () => db.collection<CardDoc>('cards'),
  reviews: () => db.collection<ReviewDoc>('reviews'),
  results: () => db.collection<ResultDoc>('results'),
  kv: () => db.collection<KvDoc>('kv'),
  passkeys: () => db.collection<PasskeyDoc>('passkeys'),
  tokens: () => db.collection<TokenDoc>('api_tokens'),
  issues: () => db.collection<IssueDoc>('issues'),
  writing: () => db.collection<WritingDoc>('writing_sessions'),
  dictCache: () => db.collection<DictCacheDoc>('dict_cache'),
  lemmas: () => db.collection<LemmaDoc>('dict_lemmas'),
  vocab: () => db.collection<VocabDoc>('vocab_de'),
  grammar: () => db.collection<GrammarDoc>('grammar'),
  readings: () => db.collection<ReadingDoc>('readings'),
  cando: () => db.collection<CandoDoc>('cando'),
  meta: () => db.collection<MetaDoc>('meta'),
};

export async function connectMongo() {
  await client.connect();
  db = client.db(config.mongoDb);
  await Promise.all([
    col.users().createIndex({ usernameLower: 1 }, { unique: true }),
    col.cards().createIndex({ userId: 1, cardId: 1 }, { unique: true }),
    col.cards().createIndex({ userId: 1, due: 1 }),
    col.reviews().createIndex({ userId: 1, ts: -1 }),
    col.reviews().createIndex({ userId: 1, cardId: 1, ts: -1 }),
    col.results().createIndex({ userId: 1, ts: 1 }),
    col.kv().createIndex({ userId: 1, key: 1 }, { unique: true }),
    col.passkeys().createIndex({ userId: 1 }),
    col.tokens().createIndex({ tokenHash: 1 }, { unique: true }),
    col.tokens().createIndex({ userId: 1 }),
    col.issues().createIndex({ userId: 1, status: 1, updatedAt: -1 }),
    col.writing().createIndex({ userId: 1, ts: -1 }),
    col.lemmas().createIndex({ lang: 1 }),
    col.vocab().createIndex({ order: 1 }),
    col.vocab().createIndex({ level: 1 }),
  ]);
  return db;
}
