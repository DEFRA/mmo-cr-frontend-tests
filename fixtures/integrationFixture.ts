/**
 * Fixtures for the web frontend integration suite (tests/integration).
 * Reuses every page object and flow from commonfixture, but signs in by injecting a session for the
 * seeded test user instead of using a CDP test account, and adds direct MongoDB access for assertions.
 *
 * @since 2026-12-13
 */
import { type Collection, type Document, MongoClient } from 'mongodb';
import { expect, test as common } from './commonfixture';
import { injectSignedInSession } from '../tests/integration/support/session';
import {
  apiAudience,
  catchRecordingDatabase,
  mongoUri,
  readRunState,
  testUser
} from '../tests/integration/support/stack';
import { signAccessToken } from '../tests/integration/support/tokens';

type CatchRecordingDb = {
  catchRecords: Collection<Document>;
  catchRecordHistory: Collection<Document>;
};

type IntegrationFixtures = {
  catchRecordingDb: CatchRecordingDb;
};

export const test = common.extend<IntegrationFixtures>({
  // No CDP auth files: every context starts signed in as the seeded test user.
  storageState: async ({}, use) => {
    await use(undefined);
  },
  context: async ({ context }, use) => {
    const accessToken = signAccessToken(readRunState(), { audience: apiAudience, objectId: testUser.objectId });
    await injectSignedInSession(context, testUser, accessToken);
    await use(context);
  },
  catchRecordingDb: async ({}, use) => {
    const client = await MongoClient.connect(mongoUri);
    const db = client.db(catchRecordingDatabase);
    try {
      await use({
        catchRecords: db.collection('catch-records'),
        catchRecordHistory: db.collection('catch-record-history')
      });
    } finally {
      await client.close();
    }
  }
});

export { expect };
