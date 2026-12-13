/**
 * Mints RS256 access tokens the backends accept, standing in for Entra ID.
 * The public key is published by the oidc-stub container; the private key never leaves the test runner.
 *
 * @since 2026-12-13
 */
import { createPrivateKey, createPublicKey, generateKeyPairSync, randomUUID, sign } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { entraIssuer, entraJwksUrl, oidcGeneratedDir } from './stack';

export type SigningKey = { signingKeyPem: string; keyId: string };

export function generateSigningKey(): SigningKey {
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  return {
    signingKeyPem: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
    keyId: randomUUID()
  };
}

/** Writes the discovery document and JWKS served by the oidc-stub container. */
export function publishOidcDocuments({ signingKeyPem, keyId }: SigningKey): void {
  const publicJwk = createPublicKey(signingKeyPem).export({ format: 'jwk' });
  const discoveryDir = resolve(oidcGeneratedDir, 'integration-tenant/v2.0/.well-known');
  const jwksDir = resolve(oidcGeneratedDir, 'integration-tenant/discovery/v2.0');
  mkdirSync(discoveryDir, { recursive: true });
  mkdirSync(jwksDir, { recursive: true });

  writeFileSync(
    resolve(discoveryDir, 'openid-configuration'),
    JSON.stringify({ issuer: entraIssuer, jwks_uri: entraJwksUrl, id_token_signing_alg_values_supported: ['RS256'] })
  );
  writeFileSync(
    resolve(jwksDir, 'keys'),
    JSON.stringify({ keys: [{ ...publicJwk, kid: keyId, use: 'sig', alg: 'RS256' }] })
  );
}

const base64Url = (value: object): string => Buffer.from(JSON.stringify(value)).toString('base64url');

export function signAccessToken(
  { signingKeyPem, keyId }: SigningKey,
  {
    audience,
    objectId,
    lifetimeSeconds = 4 * 60 * 60
  }: { audience: string; objectId: string; lifetimeSeconds?: number }
): string {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', typ: 'JWT', kid: keyId };
  const claims = {
    iss: entraIssuer,
    aud: audience,
    oid: objectId,
    sub: objectId,
    ver: '2.0',
    iat: now,
    nbf: now - 5,
    exp: now + lifetimeSeconds
  };
  const unsigned = `${base64Url(header)}.${base64Url(claims)}`;
  const signature = sign('RSA-SHA256', Buffer.from(unsigned), createPrivateKey(signingKeyPem));
  return `${unsigned}.${signature.toString('base64url')}`;
}
