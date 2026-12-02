import express, { type NextFunction, type Request, type Response } from 'express';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { ObjectId } from 'mongodb';
import { config } from './config.ts';
import { client, col, connectMongo } from './infra/mongo.ts';
import { connectRedis, rateLimit, redis } from './infra/redis.ts';
import { ensureIndices, es, searchDictionary, searchVocabulary } from './infra/search.ts';
import {
  type AuthedRequest,
  createSession,
  createUser,
  destroyAllSessions,
  destroySession,
  hashPassword,
  registrationAllowed,
  requireAuth,
  sessionUser,
  validUsername,
  verifyPassword,
} from './auth.ts';
import { registerPasskeyRoutes } from './passkeys.ts';
import { cacheStats, lookup, randomEntry } from './dict.ts';
import { getBundle } from './content.ts';
import { seedContent } from './seed.ts';
import { newToken, registerMcp } from './mcp.ts';
import { listIssues, listWritingSessions, logIssue, updateIssue } from './learning.ts';

const app = express();
app.disable('x-powered-by');
if (config.trustProxy) app.set('trust proxy', config.trustProxy === 'true' ? true : config.trustProxy);
app.use(express.json({ limit: '20mb' }));
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});

type Handler = (req: AuthedRequest, res: Response) => Promise<unknown>;
const h = (fn: Handler) => (req: Request, res: Response, next: NextFunction) => fn(req as AuthedRequest, res).catch(next);
const uidOf = (req: AuthedRequest) => req.userOid!;

// ---------- Health ----------
app.get(
  '/api/health',
  h(async (_req, res) => {
    const checks = await Promise.allSettled([client.db('admin').command({ ping: 1 }), redis.ping(), config.esEnabled ? es.ping() : Promise.resolve(false)]);
    const [mongo, red, search] = checks.map((c) => c.status === 'fulfilled');
    res.status(mongo && red ? 200 : 503).json({ ok: mongo && red, mongo, redis: red, elasticsearch: search });
  }),
);

// ---------- Content (DB-backed, versioned, client-cacheable) ----------
app.get(
  '/api/content',
  h(async (req, res) => {
    const b = await getBundle();
    if (!b) {
      res.status(503).json({ error: 'Keine Inhalte – bitte Seed ausführen (npm run seed)' });
      return;
    }
    const etag = `"${b.version}"`;
    res.setHeader('ETag', etag);
    res.setHeader('Cache-Control', 'no-cache');
    if (req.headers['if-none-match'] === etag) {
      res.status(304).end();
      return;
    }
    res.json(b);
  }),
);

app.get(
  '/api/search',
  requireAuth,
  h(async (req, res) => {
    const q = String(req.query.q ?? '').trim().slice(0, 100);
    if (!q) {
      res.json({ vocab: [], dictionary: [] });
      return;
    }
    try {
      const [vocab, dictionary] = await Promise.all([searchVocabulary(q, 60), searchDictionary(q, 'de', 10).catch(() => [])]);
      res.json({ vocab, dictionary });
    } catch (e) {
      res.status(503).json({ error: `Suche nicht verfügbar: ${(e as Error).message}` });
    }
  }),
);

// ---------- Auth ----------
app.get(
  '/api/auth/status',
  h(async (req, res) => {
    res.json({ user: await sessionUser(req), registrationAllowed: await registrationAllowed() });
  }),
);

app.post(
  '/api/auth/register',
  h(async (req, res) => {
    if (!(await registrationAllowed())) return res.status(403).json({ error: 'Registrierung ist deaktiviert' });
    if (!(await rateLimit(`register:${req.ip}`, 10, 3600))) return res.status(429).json({ error: 'Zu viele Registrierungen von dieser Adresse. Bitte später erneut versuchen.' });
    const { username, password } = req.body ?? {};
    if (!validUsername(username)) return res.status(400).json({ error: 'Benutzername: 3–32 Zeichen (Buchstaben, Zahlen, . _ -)' });
    if (typeof password !== 'string' || password.length < 8) return res.status(400).json({ error: 'Passwort muss mindestens 8 Zeichen haben' });
    try {
      const user = await createUser(username, hashPassword(password));
      await createSession(res, req, user);
      res.json({ user });
    } catch {
      res.status(409).json({ error: 'Benutzername bereits vergeben' });
    }
  }),
);

app.post(
  '/api/auth/login',
  h(async (req, res) => {
    const { username, password } = req.body ?? {};
    const key = `login:${req.ip}:${String(username).toLowerCase()}`;
    if (!(await rateLimit(key, 8, 900))) return res.status(429).json({ error: 'Zu viele Versuche. Bitte in 15 Minuten erneut versuchen.' });
    const u = await col.users().findOne({ usernameLower: String(username ?? '').toLowerCase() });
    if (!u || typeof password !== 'string' || !u.pwHash || !verifyPassword(password, u.pwHash))
      return res.status(401).json({ error: 'Benutzername oder Passwort falsch' });
    await redis.del(`rl:${key}`);
    const user = { id: u._id.toHexString(), username: u.username };
    await createSession(res, req, user);
    res.json({ user });
  }),
);

app.post(
  '/api/auth/logout',
  h(async (req, res) => {
    await destroySession(req, res);
    res.json({ ok: true });
  }),
);

registerPasskeyRoutes(app);

// ---------- Account ----------
app.get(
  '/api/account',
  requireAuth,
  h(async (req, res) => {
    const uid = uidOf(req);
    const [u, passkeys, tokens] = await Promise.all([
      col.users().findOne({ _id: uid }),
      col.passkeys().find({ userId: uid }).sort({ createdAt: 1 }).toArray(),
      col.tokens().find({ userId: uid }).sort({ createdAt: -1 }).toArray(),
    ]);
    res.json({
      user: { id: uid.toHexString(), username: u!.username, createdAt: u!.createdAt.getTime(), hasPassword: !!u!.pwHash },
      passkeys: passkeys.map((p) => ({ id: p._id, name: p.name, createdAt: p.createdAt.getTime(), lastUsed: p.lastUsed?.getTime() ?? null })),
      tokens: tokens.map((t) => ({ id: t._id!.toHexString(), name: t.name, prefix: t.prefix, createdAt: t.createdAt.getTime(), lastUsed: t.lastUsed?.getTime() ?? null, useCount: t.useCount })),
      mcpUrl: `${config.publicUrl ?? `${req.protocol}://${req.get('host')}`}/mcp`,
    });
  }),
);

app.post(
  '/api/account/password',
  requireAuth,
  h(async (req, res) => {
    const { oldPassword, newPassword } = req.body ?? {};
    const u = await col.users().findOne({ _id: uidOf(req) });
    if (u!.pwHash && (typeof oldPassword !== 'string' || !verifyPassword(oldPassword, u!.pwHash))) return res.status(400).json({ error: 'Altes Passwort ist falsch' });
    if (typeof newPassword !== 'string' || newPassword.length < 8) return res.status(400).json({ error: 'Neues Passwort muss mindestens 8 Zeichen haben' });
    await col.users().updateOne({ _id: uidOf(req) }, { $set: { pwHash: hashPassword(newPassword) } });
    res.json({ ok: true });
  }),
);

app.patch(
  '/api/account/passkeys/:id',
  requireAuth,
  h(async (req, res) => {
    const name = String(req.body?.name ?? '').trim().slice(0, 60);
    if (!name) return res.status(400).json({ error: 'Name fehlt' });
    await col.passkeys().updateOne({ _id: String(req.params.id), userId: uidOf(req) }, { $set: { name } });
    res.json({ ok: true });
  }),
);

app.delete(
  '/api/account/passkeys/:id',
  requireAuth,
  h(async (req, res) => {
    const uid = uidOf(req);
    const [u, count] = await Promise.all([col.users().findOne({ _id: uid }), col.passkeys().countDocuments({ userId: uid })]);
    if (!u!.pwHash && count <= 1) return res.status(400).json({ error: 'Das ist dein einziger Anmeldeweg. Lege zuerst ein Passwort oder einen weiteren Passkey an.' });
    await col.passkeys().deleteOne({ _id: String(req.params.id), userId: uid });
    res.json({ ok: true });
  }),
);

app.post(
  '/api/account/tokens',
  requireAuth,
  h(async (req, res) => {
    const name = String(req.body?.name ?? '').trim().slice(0, 60) || 'MCP-Verbindung';
    if ((await col.tokens().countDocuments({ userId: uidOf(req) })) >= 20) return res.status(400).json({ error: 'Maximal 20 Tokens' });
    const t = newToken();
    const r = await col.tokens().insertOne({ userId: uidOf(req), name, tokenHash: t.hash, prefix: t.prefix, createdAt: new Date(), useCount: 0 });
    res.json({ id: r.insertedId.toHexString(), name, token: t.token, prefix: t.prefix });
  }),
);

app.delete(
  '/api/account/tokens/:id',
  requireAuth,
  h(async (req, res) => {
    if (!ObjectId.isValid(String(req.params.id))) return res.status(400).json({ error: 'Ungültige ID' });
    await col.tokens().deleteOne({ _id: new ObjectId(String(req.params.id)), userId: uidOf(req) });
    res.json({ ok: true });
  }),
);

app.post(
  '/api/account/logout-all',
  requireAuth,
  h(async (req, res) => {
    await destroyAllSessions(req.user!.id);
    res.clearCookie('belajar_session', { path: '/' });
    res.json({ ok: true });
  }),
);

// ---------- Learning data ----------
app.get(
  '/api/sync',
  requireAuth,
  h(async (req, res) => {
    const uid = uidOf(req);
    const tz = Math.max(-840, Math.min(840, Number(req.query.tz ?? 0) || 0)); // Date.getTimezoneOffset()
    const off = -tz;
    const tzStr = `${off >= 0 ? '+' : '-'}${String(Math.floor(Math.abs(off) / 60)).padStart(2, '0')}:${String(Math.abs(off) % 60).padStart(2, '0')}`;
    const [cards, kvDocs, days, results] = await Promise.all([
      col.cards().find({ userId: uid }).toArray(),
      col.kv().find({ userId: uid }).toArray(),
      col
        .reviews()
        .aggregate<{ _id: { day: string; deck: string }; n: number; ok: number }>([
          { $match: { userId: uid } },
          {
            $group: {
              _id: { day: { $dateToString: { format: '%Y-%m-%d', date: '$ts', timezone: tzStr } }, deck: '$deck' },
              n: { $sum: 1 },
              ok: { $sum: { $cond: [{ $gt: ['$rating', 1] }, 1, 0] } },
            },
          },
          { $sort: { '_id.day': 1 } },
        ])
        .toArray(),
      col.results().find({ userId: uid }, { projection: { detail: 0 } }).sort({ ts: 1 }).toArray(),
    ]);
    const kv: Record<string, unknown> = {};
    for (const d of kvDocs) kv[d.key] = d.value;
    res.json({
      user: req.user,
      cards: cards.map((c) => ({ id: c.cardId, deck: c.deck, state: c.state, introducedAt: c.introducedAt.getTime() })),
      kv,
      days: days.map((d) => ({ day: d._id.day, deck: d._id.deck, n: d.n, ok: d.ok })),
      results: results.map((r) => ({ id: r._id!.toHexString(), kind: r.kind, ref: r.ref, score: r.score, total: r.total, ts: r.ts.getTime() })),
    });
  }),
);

async function upsertCard(uid: ObjectId, c: { id: string; deck: string; state: { dueAt: string }; introducedAt?: number }) {
  const now = new Date();
  await col.cards().updateOne(
    { userId: uid, cardId: c.id },
    {
      $set: { deck: c.deck, state: c.state as never, due: new Date(c.state.dueAt), updatedAt: now },
      $setOnInsert: { introducedAt: c.introducedAt ? new Date(c.introducedAt) : now },
    },
    { upsert: true },
  );
}

app.post(
  '/api/review',
  requireAuth,
  h(async (req, res) => {
    const { id, deck, state, rating, prevState, durationMs, introducedAt } = req.body ?? {};
    if (typeof id !== 'string' || typeof deck !== 'string' || !state?.dueAt || typeof rating !== 'number') return res.status(400).json({ error: 'Ungültige Daten' });
    await upsertCard(uidOf(req), { id, deck, state, introducedAt });
    await col.reviews().insertOne({ userId: uidOf(req), cardId: id, deck, rating, prevState: Number(prevState ?? 0), ts: new Date(), durationMs: Number(durationMs) || null, source: 'app' });
    res.json({ ok: true });
  }),
);

app.post(
  '/api/cards',
  requireAuth,
  h(async (req, res) => {
    const cards = req.body?.cards;
    if (!Array.isArray(cards)) return res.status(400).json({ error: 'Ungültige Daten' });
    for (const c of cards) if (c && typeof c.id === 'string' && c.state?.dueAt) await upsertCard(uidOf(req), c);
    res.json({ ok: true });
  }),
);

app.post(
  '/api/cards/reset',
  requireAuth,
  h(async (req, res) => {
    const ids = req.body?.ids;
    if (!Array.isArray(ids)) return res.status(400).json({ error: 'Ungültige Daten' });
    await col.cards().deleteMany({ userId: uidOf(req), cardId: { $in: ids.map(String) } });
    res.json({ ok: true });
  }),
);

app.put(
  '/api/kv/:key',
  requireAuth,
  h(async (req, res) => {
    const key = String(req.params.key);
    if (key.length > 200) return res.status(400).json({ error: 'Schlüssel zu lang' });
    await col.kv().updateOne({ userId: uidOf(req), key }, { $set: { value: req.body?.value ?? null } }, { upsert: true });
    res.json({ ok: true });
  }),
);

app.post(
  '/api/results',
  requireAuth,
  h(async (req, res) => {
    const { kind, ref, score, total, detail } = req.body ?? {};
    if (typeof kind !== 'string' || typeof ref !== 'string' || typeof score !== 'number' || typeof total !== 'number') return res.status(400).json({ error: 'Ungültige Daten' });
    const ts = new Date();
    const r = await col.results().insertOne({ userId: uidOf(req), kind, ref, score, total, detail, ts });
    res.json({ id: r.insertedId.toHexString(), kind, ref, score, total, ts: ts.getTime() });
  }),
);

// ---------- Journal: issues & writing sessions ----------
app.get(
  '/api/journal',
  requireAuth,
  h(async (req, res) => {
    const [issues, sessions, tokenCount, assessments] = await Promise.all([
      listIssues(uidOf(req)),
      listWritingSessions(uidOf(req), 50),
      col.tokens().countDocuments({ userId: uidOf(req) }),
      col.results().find({ userId: uidOf(req), kind: 'assessment' }).sort({ ts: -1 }).limit(30).toArray(),
    ]);
    res.json({
      issues,
      sessions,
      mcpConnected: tokenCount > 0,
      assessments: assessments.map((a) => ({ id: a._id!.toHexString(), ref: a.ref, score: a.score, total: a.total, detail: a.detail, ts: a.ts.getTime() })),
    });
  }),
);

app.post(
  '/api/issues',
  requireAuth,
  h(async (req, res) => {
    const { category, title, detail, example } = req.body ?? {};
    const lang = 'de';
    if (typeof title !== 'string' || title.trim().length < 3) return res.status(400).json({ error: 'Titel (min. 3 Zeichen) nötig' });
    res.json(await logIssue(uidOf(req), { lang, category: typeof category === 'string' ? category : 'other', title: title.trim(), detail, example }, 'app'));
  }),
);

app.patch(
  '/api/issues/:id',
  requireAuth,
  h(async (req, res) => {
    const status = req.body?.status === 'resolved' ? 'resolved' : req.body?.status === 'open' ? 'open' : undefined;
    res.json({ ok: await updateIssue(uidOf(req), String(req.params.id), { status, detail: req.body?.detail }) });
  }),
);

app.delete(
  '/api/issues/:id',
  requireAuth,
  h(async (req, res) => {
    if (ObjectId.isValid(String(req.params.id))) await col.issues().deleteOne({ _id: new ObjectId(String(req.params.id)), userId: uidOf(req) });
    res.json({ ok: true });
  }),
);

app.delete(
  '/api/writing/:id',
  requireAuth,
  h(async (req, res) => {
    if (ObjectId.isValid(String(req.params.id))) await col.writing().deleteOne({ _id: new ObjectId(String(req.params.id)), userId: uidOf(req) });
    res.json({ ok: true });
  }),
);

// ---------- Online dictionary ----------
app.get(
  '/api/dict/lookup',
  requireAuth,
  h(async (req, res) => {
    try {
      res.setHeader('Cache-Control', 'private, max-age=86400');
      res.json({ entry: await lookup('de', String(req.query.word ?? '')) });
    } catch (e) {
      res.status(502).json({ error: `Wörterbuch nicht erreichbar: ${(e as Error).message}` });
    }
  }),
);

app.get(
  '/api/dict/random',
  requireAuth,
  h(async (req, res) => {
    try {
      const exclude = new Set(String(req.query.exclude ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean));
      res.json({ entry: await randomEntry('de', exclude), stats: await cacheStats('de') });
    } catch (e) {
      res.status(502).json({ error: `Wörterbuch nicht erreichbar: ${(e as Error).message}` });
    }
  }),
);

// ---------- Backup ----------
const USER_COLLECTIONS = ['cards', 'reviews', 'results', 'kv', 'issues', 'writing'] as const;

app.get(
  '/api/export',
  requireAuth,
  h(async (req, res) => {
    const uid = uidOf(req);
    const data: Record<string, unknown> = { format: 'belajar-backup', version: 2, exportedAt: new Date().toISOString() };
    for (const c of USER_COLLECTIONS) data[c] = (await col[c]().find({ userId: uid }, { projection: { _id: 0, userId: 0 } }).toArray()) as unknown[];
    res.setHeader('Content-Disposition', `attachment; filename="belajar-backup-${new Date().toISOString().slice(0, 10)}.json"`);
    res.json(data);
  }),
);

const revive = (v: unknown): unknown => {
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/.test(v)) return new Date(v);
  if (Array.isArray(v)) return v.map(revive);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'state' ? x : revive(x)]));
  return v;
};

app.post(
  '/api/import',
  requireAuth,
  h(async (req, res) => {
    const d = req.body;
    if (!d || d.format !== 'belajar-backup' || d.version !== 2) return res.status(400).json({ error: 'Keine gültige Sicherungsdatei (Version 2)' });
    const uid = uidOf(req);
    for (const c of USER_COLLECTIONS) {
      await col[c]().deleteMany({ userId: uid });
      const docs = (Array.isArray(d[c]) ? d[c] : []).map((x: Record<string, unknown>) => ({ ...(revive(x) as object), userId: uid }));
      if (docs.length) await col[c]().insertMany(docs as never[]);
    }
    res.json({ ok: true });
  }),
);

// ---------- MCP ----------
registerMcp(app);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Nicht gefunden' });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  void _next;
  console.error(err);
  if (!res.headersSent) res.status(500).json({ error: 'Interner Serverfehler' });
});

// ---------- Static frontend ----------
const dist = resolve('dist');
if (existsSync(dist)) {
  app.use(
    express.static(dist, {
      index: false,
      setHeaders(res, path) {
        if (/[\\/]assets[\\/]/.test(path)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        else res.setHeader('Cache-Control', 'no-cache');
      },
    }),
  );
  app.get('/{*splat}', (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(resolve(dist, 'index.html'));
  });
}

// ---------- Start ----------
async function start() {
  await connectMongo();
  await connectRedis();
  try {
    await ensureIndices();
  } catch (e) {
    console.warn('[elasticsearch] nicht erreichbar – Suche deaktiviert:', (e as Error).message);
  }
  if (!(await getBundle())) {
    if (config.autoSeed) {
      console.log('Keine Inhalte gefunden – AUTO_SEED aktiv, starte Seed …');
      await seedContent();
      await getBundle();
    } else console.warn('Keine Inhalte in der Datenbank. Bitte `npm run seed` ausführen.');
  }
  app.listen(config.port, () => console.log(`Belajar läuft auf http://localhost:${config.port}`));
}

start().catch((e) => {
  console.error('Start fehlgeschlagen:', e);
  process.exit(1);
});

const shutdown = async () => {
  await Promise.allSettled([client.close(), redis.quit(), es.close()]);
  process.exit(0);
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
