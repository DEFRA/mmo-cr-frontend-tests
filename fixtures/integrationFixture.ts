/**
 * Fixtures for the web frontend integration suite (tests/integration).
 * Independent of commonfixture, which signs in real accounts against CDP environments.
 *
 * @since 2026-12-13
 */
import { test as base, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SelectVesselPage } from '../pages/trip/selectVesselPage';
import { defaultTestI18n } from '../utils/i18n';
import { injectSignedInSession } from '../tests/integration/support/session';
import { apiAudience, readRunState, repoRoot, testUser } from '../tests/integration/support/stack';
import { signAccessToken } from '../tests/integration/support/tokens';

type SeededVessel = { id: string; name: string; status: string };

const referenceDataSeedDir = resolve(
  repoRoot,
  process.env.REFERENCE_DATA_REPO ?? '../../backend/mmo-cr-reference-data-service',
  'resources/reference-data/seed'
);

/** The reference data the stack was seeded with (the same files the bootstrap container loads). */
export const seededReferenceData = {
  vessels: (): SeededVessel[] =>
    (JSON.parse(readFileSync(resolve(referenceDataSeedDir, 'vessels.json'), 'utf-8')) as { items: SeededVessel[] })
      .items
};

type IntegrationFixtures = {
  signedInPage: Page;
  selectVesselPage: SelectVesselPage;
};

export const test = base.extend<IntegrationFixtures>({
  signedInPage: async ({ page, context }, use) => {
    const accessToken = signAccessToken(readRunState(), {
      audience: apiAudience,
      objectId: testUser.objectId
    });
    await injectSignedInSession(context, testUser, accessToken);
    await use(page);
  },
  selectVesselPage: async ({ signedInPage }, use) => {
    await use(new SelectVesselPage(signedInPage, defaultTestI18n));
  }
});

export { expect };
