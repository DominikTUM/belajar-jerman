import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { ObjectId } from 'mongodb';
import { config } from './config.ts';
import { col } from './infra/mongo.ts';
import { getJson, redis, setJson } from './infra/redis.ts';

const SESSION_DAYS = 90;
const COOKIE = 'belajar_session';

export interface SessionUser {
  id: string;
  username: string;
}

export function hashPassword(pw: string): string {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString('hex')}$${scryptSync(pw, salt, 64).toString('hex')}`;
}

export function verifyPassword(pw: string, stored: string): boolean {
  const [alg, saltHex, hashHex] = stored.split('$');
  if (alg !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  return timingSafeEqual(expected, scryptSync(pw, Buffer.from(saltHex, 'hex'), expected.length));
}

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of header?.split(';') ?? []) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

const sessKey = (token: string) => `sess:${createHash('sha256').update(token).digest('hex')}`;

/** Sessions live in Redis (token hash → user) with sliding expiry. */
export async function createSession(res: Response, req: Request, user: SessionUser) {
  const token = randomBytes(32).toString('base64url');
  await setJson(sessKey(token), user, SESSION_DAYS * 86400);
  await redis.sAdd(`user-sessions:${user.id}`, sessKey(token));
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: config.cookieSecure || req.secure, maxAge: SESSION_DAYS * 86400_000, path: '/' });
}

export async function destroySession(req: Request, res: Response) {
  const token = parseCookies(req.headers.cookie)[COOKIE];
  if (token) await redis.del(sessKey(token));
  res.clearCookie(COOKIE, { path: '/' });
}

export async function destroyAllSessions(userId: string) {
  const keys = await redis.sMembers(`user-sessions:${userId}`);
  if (keys.length) await redis.del(keys);
  await redis.del(`user-sessions:${userId}`);
}

export async function sessionUser(req: Request): Promise<SessionUser | null> {
  const token = parseCookies(req.headers.cookie)[COOKIE];
  if (!token) return null;
  const key = sessKey(token);
  const u = await getJson<SessionUser>(key);
  if (u) redis.expire(key, SESSION_DAYS * 86400).catch(() => {});
  return u;
}

export interface AuthedRequest extends Request {
  user?: SessionUser;
  userOid?: ObjectId;
}

export async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const u = await sessionUser(req);
    if (!u) {
      res.status(401).json({ error: 'Nicht angemeldet' });
      return;
    }
    req.user = u;
    req.userOid = new ObjectId(u.id);
    next();
  } catch (e) {
    next(e);
  }
}

export async function registrationAllowed() {
  return config.allowRegistration || (await col.users().estimatedDocumentCount()) === 0;
}

export async function createUser(username: string, pwHash: string) {
  const r = await col.users().insertOne({ _id: new ObjectId(), username, usernameLower: username.toLowerCase(), pwHash, createdAt: new Date() });
  return { id: r.insertedId.toHexString(), username };
}

export const validUsername = (u: unknown): u is string => typeof u === 'string' && /^[\w.-]{3,32}$/.test(u);
