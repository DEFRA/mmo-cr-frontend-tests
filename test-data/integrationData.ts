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

type SeededVessel = { id: string; name: string; status: string; identifiers: { externalMark: string } };

const seedDir = resolve(
  repoRoot,
  process.env.REFERENCE_DATA_REPO ?? '../../backend/mmo-cr-reference-data-service',
  'resources/reference-data/seed'
);

const readItems = <T>(file: string): T[] =>
  (JSON.parse(readFileSync(resolve(seedDir, file), 'utf-8')) as { items: T[] }).items;

type SeededPort = {
  id: string;
  code: string;
  name: string;
  coordinate: { latitude: number; longitude: number } | null;
};
type GeoJson<P> = { features: { properties: P }[] };

const readGeoJson = <P>(file: string): GeoJson<P> =>
  JSON.parse(readFileSync(resolve(seedDir, file), 'utf-8')) as GeoJson<P>;

export const seededReferenceData = {
  vessels: (): SeededVessel[] => readItems<SeededVessel>('vessels.json'),
  ports: (): SeededPort[] => readItems<SeededPort>('ports.json'),
  statisticalAreas: () => readGeoJson<{ sub_code: string; ICESNAME: string }>('map-statistical-areas.geojson'),
  land: () => readGeoJson<{ name: string }>('map-land.geojson')
};

// The integration test user owns ACHILLES and is only a Skipper of SEA SPRAY
// (mmo-cr-user-profile-service user-role-assignments.json).
export const integrationData = {
  ownedVessel: { id: '00000000-0000-4000-8000-000000000011', name: 'ACHILLES' },
  skipperOnlyVessel: { id: '00000000-0000-4000-8000-000000000012', name: 'SEA SPRAY' },
  port: 'Plymouth',
  ports: {
    plymouth: { id: '00000000-0000-4000-8000-000000000031', code: 'GBPLY', name: 'Plymouth' },
    newlyn: { id: '00000000-0000-4000-8000-000000000032', code: 'GB007', name: 'Newlyn' },
    padstow: { id: '00000000-0000-4000-8000-000000000033', code: 'GBNQY', name: 'Padstow' }
  },
  // GearFlow enters '1' for every measurement: valid for Set gillnet twine thickness (1-10 mm).
  gear: { name: 'Set gillnet', code: 'GNS' },
  gears: {
    otterTrawl: {
      id: '00000000-0000-4000-8000-000000000025',
      code: 'OTB',
      name: 'Otter trawl',
      measurement: { name: 'Mesh size', unit: 'mm', min: 20, max: 300 }
    },
    setGillnet: {
      id: '00000000-0000-4000-8000-000000000027',
      code: 'GNS',
      name: 'Set gillnet',
      measurement: { name: 'Twine thickness', unit: 'mm', min: 1, max: 10 }
    }
  },
  areaCode: '27D86',
  area: { id: '25719', code: '27D86', name: '27D8' },
  species: { name: 'Cod (COD)', code: 'COD' },
  speciesList: {
    cod: { id: '00000000-0000-4000-8000-000000000041', code: 'COD', name: 'Cod (COD)' },
    haddock: { id: '00000000-0000-4000-8000-000000000042', code: 'HAD', name: 'Haddock (HAD)' }
  }
} as const;

const londonIsoDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' });

/** The UK calendar date as stored by catch-recording (YYYY-MM-DD). */
export const isoDate = (date: Date): string => londonIsoDate.format(date);
