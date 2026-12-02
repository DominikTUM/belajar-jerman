// Passkey (WebAuthn) registration and login. Challenges live in Redis (5 min TTL).
import { randomBytes } from 'node:crypto';
import type { Express, Request } from 'express';
import { Binary, ObjectId } from 'mongodb';
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server';
import { config } from './config.ts';
import { col } from './infra/mongo.ts';
import { getJson, rateLimit, redis, setJson } from './infra/redis.ts';
import { createSession, createUser, registrationAllowed, sessionUser, validUsername } from './auth.ts';

interface Flow {
  challenge: string;
  kind: 'register' | 'login';
  userId?: string;
  username?: string;
}

async function newFlow(f: Flow) {
  const id = randomBytes(16).toString('base64url');
  await setJson(`wa:${id}`, f, 300);
  return id;
}
async function takeFlow(id: unknown, kind: Flow['kind']) {
  if (typeof id !== 'string') return null;
  const f = await getJson<Flow>(`wa:${id}`);
  await redis.del(`wa:${id}`);
  return f?.kind === kind ? f : null;
}

function rp(req: Request) {
  return { rpID: config.rpId ?? req.hostname, origin: config.origin ?? `${req.protocol}://${req.get('host')}` };
}

function deviceName(req: Request): string {
  const ua = req.get('user-agent') ?? '';
  const os = /iPhone|iPad/.test(ua) ? 'iPhone/iPad' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : 'Gerät';
  return `Passkey (${os})`;
}

const wrap =
  (fn: (req: Request, res: import('express').Response) => Promise<void>) =>
  (req: Request, res: import('express').Response, next: (e?: unknown) => void) =>
    fn(req, res).catch(next);

export function registerPasskeyRoutes(app: Express) {
  // Start registration – either add a passkey to the logged-in account or create a new account.
  app.post(
    '/api/auth/passkey/register-options',
    wrap(async (req, res) => {
      const current = await sessionUser(req);
      let username: string;
      if (current) username = current.username;
      else {
        if (!(await registrationAllowed())) {
          res.status(403).json({ error: 'Registrierung ist deaktiviert' });
          return;
        }
        if (!(await rateLimit(`register:${req.ip}`, 10, 3600))) {
          res.status(429).json({ error: 'Zu viele Registrierungen von dieser Adresse. Bitte später erneut versuchen.' });
          return;
        }
        username = String(req.body?.username ?? '').trim();
        if (!validUsername(username)) {
          res.status(400).json({ error: 'Benutzername: 3–32 Zeichen (Buchstaben, Zahlen, . _ -)' });
          return;
        }
        if (await col.users().findOne({ usernameLower: username.toLowerCase() })) {
          res.status(409).json({ error: 'Benutzername bereits vergeben' });
          return;
        }
      }
      const existing = current ? await col.passkeys().find({ userId: new ObjectId(current.id) }).toArray() : [];
      const options = await generateRegistrationOptions({
        rpName: 'Belajar',
        rpID: rp(req).rpID,
        userName: username,
        userDisplayName: username,
        attestationType: 'none',
        excludeCredentials: existing.map((c) => ({ id: c._id, transports: c.transports })),
        authenticatorSelection: { residentKey: 'required', userVerification: 'preferred' },
      });
      const flowId = await newFlow({ challenge: options.challenge, kind: 'register', userId: current?.id, username });
      res.json({ flowId, options });
    }),
  );

  app.post(
    '/api/auth/passkey/register-verify',
    wrap(async (req, res) => {
      const flow = await takeFlow(req.body?.flowId, 'register');
      if (!flow) {
        res.status(400).json({ error: 'Vorgang abgelaufen – bitte erneut versuchen' });
        return;
      }
      const { rpID, origin } = rp(req);
      try {
        const v = await verifyRegistrationResponse({ response: req.body.response, expectedChallenge: flow.challenge, expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: false });
        if (!v.verified) throw new Error('Passkey konnte nicht verifiziert werden');
        const cred = v.registrationInfo.credential;
        let user = flow.userId ? { id: flow.userId, username: flow.username! } : null;
        if (!user) {
          if (!(await registrationAllowed())) throw new Error('Registrierung ist deaktiviert');
          user = await createUser(flow.username!, '');
        }
        const name = typeof req.body?.name === 'string' && req.body.name.trim() ? req.body.name.trim().slice(0, 60) : deviceName(req);
        await col.passkeys().insertOne({
          _id: cred.id,
          userId: new ObjectId(user.id),
          publicKey: new Binary(Buffer.from(cred.publicKey)),
          counter: cred.counter,
          transports: cred.transports,
          name,
          createdAt: new Date(),
        });
        if (!flow.userId) await createSession(res, req, user);
        res.json({ ok: true, user });
      } catch (e) {
        res.status(400).json({ error: (e as Error).message });
      }
    }),
  );

  app.post(
    '/api/auth/passkey/login-options',
    wrap(async (req, res) => {
      const options = await generateAuthenticationOptions({ rpID: rp(req).rpID, userVerification: 'preferred' });
      res.json({ flowId: await newFlow({ challenge: options.challenge, kind: 'login' }), options });
    }),
  );

  app.post(
    '/api/auth/passkey/login-verify',
    wrap(async (req, res) => {
      const flow = await takeFlow(req.body?.flowId, 'login');
      const response = req.body?.response;
      if (!flow || !response?.id) {
        res.status(400).json({ error: 'Vorgang abgelaufen – bitte erneut versuchen' });
        return;
      }
      const pk = await col.passkeys().findOne({ _id: String(response.id) });
      const user = pk && (await col.users().findOne({ _id: pk.userId }));
      if (!pk || !user) {
        res.status(401).json({ error: 'Unbekannter Passkey' });
        return;
      }
      const { rpID, origin } = rp(req);
      try {
        const v = await verifyAuthenticationResponse({
          response,
          expectedChallenge: flow.challenge,
          expectedOrigin: origin,
          expectedRPID: rpID,
          credential: { id: pk._id, publicKey: new Uint8Array(pk.publicKey.buffer), counter: pk.counter, transports: pk.transports },
          requireUserVerification: false,
        });
        if (!v.verified) throw new Error('Anmeldung fehlgeschlagen');
        await col.passkeys().updateOne({ _id: pk._id }, { $set: { counter: v.authenticationInfo.newCounter, lastUsed: new Date() } });
        const su = { id: user._id.toHexString(), username: user.username };
        await createSession(res, req, su);
        res.json({ user: su });
      } catch (e) {
        res.status(401).json({ error: (e as Error).message });
      }
    }),
  );
}
