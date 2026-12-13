/**
 * Reference data the integration stack is seeded with: the reference-data service's committed seed files
 * (resources/reference-data/seed), loaded into S3 by the reference-data-bootstrap container.
 * The CDP-oriented values in test-data/testData.ts do not exist in this seed.
 *
 * @since 2026-12-13
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { repoRoot } from '../tests/integration/support/stack';

type SeededVessel = { id: string; name: string; status: string };

const seedDir = resolve(
  repoRoot,
  process.env.REFERENCE_DATA_REPO ?? '../../backend/mmo-cr-reference-data-service',
  'resources/reference-data/seed'
);

const readItems = <T>(file: string): T[] =>
  (JSON.parse(readFileSync(resolve(seedDir, file), 'utf-8')) as { items: T[] }).items;

export const seededReferenceData = {
  vessels: (): SeededVessel[] => readItems<SeededVessel>('vessels.json')
};

// The integration test user owns ACHILLES (mmo-cr-user-profile-service user-role-assignments.json).
export const integrationData = {
  ownedVessel: { id: '00000000-0000-4000-8000-000000000011', name: 'ACHILLES' },
  port: 'Plymouth',
  // GearFlow enters '1' for every measurement: valid for Set gillnet twine thickness (1-10 mm).
  gear: { name: 'Set gillnet', code: 'GNS' },
  areaCode: '27D86',
  species: { name: 'Cod (COD)', code: 'COD' }
} as const;
