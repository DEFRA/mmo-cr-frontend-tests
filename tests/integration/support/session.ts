/**
 * Creates a signed-in frontend session without the Entra sign-in UI (which cannot run offline).
 * Mirrors what the frontend's sign-in controller stores: it writes the @hapi/yar session to Redis
 * through the same @hapi/catbox-redis envelope and sets the Iron-sealed `session` cookie.
 *
 * If the frontend changes its session keys, cache name or Redis prefix, update this file.
 *
 * @since 2026-12-13
 */
import Iron from '@hapi/iron';
import { type BrowserContext } from '@playwright/test';
import Redis from 'ioredis';
import { randomUUID } from 'node:crypto';
import { frontendBaseUrl, readRunState, redisPort, sessionCookieName, sessionRedisKeyPrefix } from './stack';

const sessionTtlMs = 4 * 60 * 60 * 1000;

export type SessionAccount = { objectId: string; email: string; name: string };

export async function injectSignedInSession(
  context: BrowserContext,
  account: SessionAccount,
  accessToken: string,
  sessionId: string = randomUUID()
): Promise<string> {
  const { sessionCookiePassword } = readRunState();
  const now = Date.now();

  // Keys from mmo-cr-external-frontend src/server/common/helpers/auth/session.js and entra.js.
  const store = {
    signedInAccount: { userId: account.objectId, email: account.email, name: account.name, method: 'native' },
    signedIn: true,
    signedInAt: now,
    entraApiTokens: { accessToken, refreshToken: null, expiresAt: now + sessionTtlMs }
  };

  await withRedis((redis) =>
    redis.psetex(sessionKey(sessionId), sessionTtlMs, JSON.stringify({ item: store, stored: now, ttl: sessionTtlMs }))
  );

  const cookieValue = await Iron.seal({ id: sessionId }, sessionCookiePassword, Iron.defaults);
  await context.addCookies([
    { name: sessionCookieName, value: cookieValue, url: frontendBaseUrl, httpOnly: true, sameSite: 'Lax' }
  ]);
  return sessionId;
}

const sessionKey = (sessionId: string): string => `${sessionRedisKeyPrefix}${encodeURIComponent(sessionId)}`;

async function withRedis<T>(action: (redis: Redis) => Promise<T>): Promise<T> {
  const redis = new Redis({ host: '127.0.0.1', port: redisPort, lazyConnect: true });
  try {
    await redis.connect();
    return await action(redis);
  } finally {
    redis.disconnect();
  }
}

/** Reads the frontend's server-side session, or null when it no longer exists. */
export async function readSession(sessionId: string): Promise<Record<string, unknown> | null> {
  const raw = await withRedis((redis) => redis.get(sessionKey(sessionId)));
  return raw ? ((JSON.parse(raw) as { item: Record<string, unknown> }).item ?? null) : null;
}
