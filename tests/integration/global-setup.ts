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

  // A previous run that crashed before teardown leaves data behind (for example S3 seed versions)
  compose(['down', '-v', '--remove-orphans'], state);

  // Always pull published images unless building locally, so a stale local cache can't hide a regression.
  // INTEGRATION_PULL=0 skips the pull when working offline.
  const local = process.env.INTEGRATION_BUILD === 'local';
  const imageSource = local ? ['--build'] : process.env.INTEGRATION_PULL === '0' ? [] : ['--pull', 'always'];
  try {
    compose(['up', '-d', '--wait', '--wait-timeout', '300', ...imageSource], state);
  } catch (error) {
    compose(['logs', '--no-color', '--tail', '80'], state);
    if (process.env.INTEGRATION_KEEP_STACK !== '1') {
      compose(['down', '-v', '--remove-orphans'], state);
    }
    throw error;
  }
}
