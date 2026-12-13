/**
 * Disposes of the integration stack, including every volume (Mongo, Redis, S3), so each run starts clean.
 * Set INTEGRATION_KEEP_STACK=1 to leave it running for debugging.
 *
 * @since 2026-12-13
 */
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { compose, oidcGeneratedDir, readRunState, removeRunState } from './support/stack';

export default function globalTeardown(): void {
  if (process.env.INTEGRATION_KEEP_STACK === '1') {
    return;
  }

  compose(['down', '-v', '--remove-orphans'], readRunState());
  rmSync(resolve(oidcGeneratedDir, 'integration-tenant'), { recursive: true, force: true });
  removeRunState();
}
