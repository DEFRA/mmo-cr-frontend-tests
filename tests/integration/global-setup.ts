/**
 * Starts the disposable integration stack: generates a per-run signing key, publishes it via the
 * OIDC stub, then brings every container up and waits for its health check.
 *
 * @since 2026-12-13
 */
import { randomBytes } from 'node:crypto';
import { compose, apiAudience, serviceIdentityObjectId, writeRunState, type RunState } from './support/stack';
import { generateSigningKey, publishOidcDocuments, signAccessToken } from './support/tokens';

export default function globalSetup(): void {
  const signingKey = generateSigningKey();
  const state: RunState = {
    ...signingKey,
    sessionCookiePassword: randomBytes(32).toString('hex'),
    referenceDataToken: signAccessToken(signingKey, {
      audience: apiAudience,
      objectId: serviceIdentityObjectId
    })
  };

  publishOidcDocuments(signingKey);
  writeRunState(state);

  const build = process.env.INTEGRATION_BUILD === 'local' ? ['--build'] : [];
  try {
    compose(['up', '-d', '--wait', '--wait-timeout', '300', ...build], state);
  } catch (error) {
    compose(['logs', '--no-color', '--tail', '80'], state);
    throw error;
  }
}
