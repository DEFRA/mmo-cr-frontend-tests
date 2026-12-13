/**
 * Fixtures for the web frontend integration suite (tests/integration).
 * Reuses every page object and flow from commonfixture, but signs in by injecting a session for the
 * seeded test user instead of using a CDP test account, and adds direct MongoDB access for assertions.
 *
 * @since 2026-12-13
 */
import { randomUUID } from 'node:crypto';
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
import { generateSigningKey, signAccessToken } from '../tests/integration/support/tokens';

export type CatchRecordingDb = {
  catchRecords: Collection<Document>;
  catchRecordHistory: Collection<Document>;
  vesselProfiles: Collection<Document>;
  findRecord: (catchRecordReference: string) => Promise<Document | null>;
};

type IntegrationOptions = {
  // false starts the test signed out (no session cookie)
  signedIn: boolean;
  // 'untrusted' signs the session's API token with a key the backends do not trust
  sessionToken: 'valid' | 'untrusted';
};

type IntegrationFixtures = IntegrationOptions & {
  // Id of the frontend session injected for this test, for Redis assertions
  sessionId: string;
  catchRecordingDb: CatchRecordingDb;
};

type IntegrationWorkerFixtures = {
  mongoClient: MongoClient;
};

export const test = common.extend<IntegrationFixtures, IntegrationWorkerFixtures>({
  signedIn: [true, { option: true }],
  sessionToken: ['valid', { option: true }],
  // No CDP auth files: the context fixture below decides the signed-in state.
  storageState: async ({}, use) => {
    await use(undefined);
  },
  sessionId: async ({}, use) => {
    await use(randomUUID());
  },
  // Every test starts from vessels with no favourites or skippers, so tests are order-independent.
  // Runs before any page is opened because every page depends on the context.
  context: async ({ context, signedIn, sessionToken, sessionId, catchRecordingDb }, use) => {
    await catchRecordingDb.vesselProfiles.updateMany(
      {},
      { $set: { favouritePortIds: [], favouriteGearIds: [], favouriteSpeciesIds: [], skippers: [] } }
    );
    if (signedIn) {
      const signingKey = sessionToken === 'valid' ? readRunState() : generateSigningKey();
      const accessToken = signAccessToken(signingKey, { audience: apiAudience, objectId: testUser.objectId });
      await injectSignedInSession(context, testUser, accessToken, sessionId);
    }
    await use(context);
  },
  mongoClient: [
    async ({}, use) => {
      const client = await MongoClient.connect(mongoUri);
      try {
        await use(client);
      } finally {
        await client.close();
      }
    },
    { scope: 'worker' }
  ],
  catchRecordingDb: async ({ mongoClient }, use) => {
    const db = mongoClient.db(catchRecordingDatabase);
    const catchRecords = db.collection('catch-records');
    await use({
      catchRecords,
      catchRecordHistory: db.collection('catch-record-history'),
      vesselProfiles: db.collection('vessel-profiles'),
      findRecord: (catchRecordReference) => catchRecords.findOne({ catchRecordReference })
    });
  }
});

export { expect };
