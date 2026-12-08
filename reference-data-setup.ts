/**
 * Global setup that calls the reference data service and picks random test data for this run:
 * the vessel (`vessels.testVessel`), five distinct ports (`ports`), the gears (`gears`)
 * and the species (`catchSpecies`) in test-data/testData.ts.
 * Each falls back to the static values in testData.ts when the API cannot be reached.
 *
 * @author Randhir Patel
 * @since 2026-11-25
 */
import { request } from '@playwright/test';
import { createApiContext } from './services/apiContext';
import { ReferenceDataApi, type ReferenceDatasetName, type ReferenceGear } from './services/referenceData.api';
import {
  type SelectedGears,
  type SelectedSpecies,
  selectedPortsCount,
  selectionEnv
} from './test-data/referenceDataSelection';
import { searchTermFor } from './utils/search';

type Selection = { env: string; value: unknown; log: string };

// The port and gear searches list at most 10 matches
const searchResultLimit = 10;

const shuffle = <T>(values: T[]): T[] => {
  const shuffled = [...values];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j] as T, shuffled[i] as T];
  }
  return shuffled;
};

const pickRandom = <T>(values: T[]): T | undefined => values[Math.floor(Math.random() * values.length)];

// Precompute 2-character substring frequencies across names so prefix-match lookups are O(1)
const indexTwoCharSubstrings = (lowerNames: string[]): Map<string, number> => {
  const counts = new Map<string, number>();
  for (const name of lowerNames) {
    const seenInName = new Set<string>();
    for (let i = 0; i <= name.length - 2; i++) {
      const slice = name.slice(i, i + 2);
      if (!seenInName.has(slice)) {
        seenInName.add(slice);
        counts.set(slice, (counts.get(slice) ?? 0) + 1);
      }
    }
  }
  return counts;
};

const countTermMatches = (counts: Map<string, number>, lowerNames: string[], searchTerm: string): number => {
  const lowerTerm = searchTerm.toLowerCase();
  if (lowerTerm.length === 2) {
    return counts.get(lowerTerm) ?? 0;
  }
  return lowerNames.filter((name) => name.includes(lowerTerm)).length;
};

type SearchIndex = {
  lowerNames: string[];
  substringCounts: Map<string, number>;
};

const createSearchIndex = (names: string[]): SearchIndex => {
  const lowerNames = names.map((name) => name.toLowerCase());
  return { lowerNames, substringCounts: indexTwoCharSubstrings(lowerNames) };
};

// Names no other name contains (result rows are matched by text) and that their search term can list
const searchableNames = (names: string[], index: SearchIndex = createSearchIndex(names)): string[] => {
  const { lowerNames, substringCounts } = index;
  return names.filter((name, itemIndex) => {
    const lowerName = lowerNames[itemIndex] as string;
    const isUniqueText = !lowerNames.some((other) => other !== lowerName && other.includes(lowerName));
    return isUniqueText && countTermMatches(substringCounts, lowerNames, searchTermFor(name)) <= searchResultLimit;
  });
};

const fetchItems = async <Dataset extends ReferenceDatasetName>(api: ReferenceDataApi, dataset: Dataset) => {
  try {
    return await api.getItems(dataset);
  } catch (error) {
    console.warn(`Could not load ${dataset} (${String(error)}); using the static ${dataset} from testData.ts`);
    return undefined;
  }
};

const selectVessel = async (api: ReferenceDataApi): Promise<Selection | undefined> => {
  const items = await fetchItems(api, 'vessels');
  if (!items) return undefined;

  const names = items.filter((vessel) => vessel.status === 'active').map((vessel) => vessel.name);
  const vessel = pickRandom(names);

  if (!vessel) {
    console.warn('No active vessels found; using the static vessel from testData.ts');
    return undefined;
  }

  return { env: selectionEnv.vessel, value: vessel, log: `vessel (${names.length} active): ${vessel}` };
};

const selectPorts = async (api: ReferenceDataApi): Promise<Selection | undefined> => {
  const items = await fetchItems(api, 'ports');
  if (!items) return undefined;

  const searchable = searchableNames(
    items.filter((port) => port.active && port.countryCode === 'GBR').map((port) => port.name)
  );

  if (searchable.length < selectedPortsCount) {
    console.warn(`Only ${searchable.length} searchable ports found; using the static ports from testData.ts`);
    return undefined;
  }

  const selected = shuffle(searchable).slice(0, selectedPortsCount);
  return {
    env: selectionEnv.ports,
    value: selected,
    log: `ports (${searchable.length} searchable): ${selected.join(', ')}`
  };
};

const fixedMeasurementCodes = (gear: ReferenceGear): string[] =>
  gear.applicableCharacteristics
    .filter((characteristic) => characteristic.fixed)
    .map((characteristic) => characteristic.measurement?.code)
    .filter((code): code is string => Boolean(code));

const hasExactFixedMeasurements = (gear: ReferenceGear, expectedCodes: string[]): boolean => {
  const codes = fixedMeasurementCodes(gear);
  return codes.length === expectedCodes.length && expectedCodes.every((code) => codes.includes(code));
};

const selectGears = async (api: ReferenceDataApi): Promise<Selection | undefined> => {
  const items = await fetchItems(api, 'gears');
  if (!items) return undefined;

  const activeGears = items.filter((gear) => gear.active);
  const searchableSet = new Set(searchableNames(activeGears.map((gear) => gear.name)));
  const searchableGears = activeGears.filter((gear) => searchableSet.has(gear.name));
  const used = new Set<string>();

  const take = (pool: ReferenceGear[], fallbackPool: ReferenceGear[] = activeGears): ReferenceGear | undefined => {
    const chosen =
      pickRandom(pool.filter((gear) => !used.has(gear.name))) ??
      pickRandom(fallbackPool.filter((gear) => !used.has(gear.name)));
    if (chosen) used.add(chosen.name);
    return chosen;
  };

  // Single-GN gear for Gear dimension by number tests;
  // seineNets requires GM + ME fixed measurements; traps prefers TRAPS category for trip traps details
  const setLonglines = take(
    searchableGears.filter((gear) => hasExactFixedMeasurements(gear, ['GN'])),
    activeGears.filter((gear) => hasExactFixedMeasurements(gear, ['GN']))
  );
  const seineNets = take(
    searchableGears.filter((gear) => hasExactFixedMeasurements(gear, ['GM', 'ME'])),
    activeGears.filter((gear) => hasExactFixedMeasurements(gear, ['GM', 'ME']))
  );
  const traps = take(
    activeGears.filter((gear) => gear.category?.code === 'TRAPS'),
    searchableGears.filter((gear) => gear.applicableCharacteristics.every((characteristic) => !characteristic.fixed))
  );
  const trollingLines = take(searchableGears);
  const searchable = take(searchableGears);

  if (!traps || !seineNets || !setLonglines || !trollingLines || !searchable) {
    console.warn('Not enough active gears found; using the static gears from testData.ts');
    return undefined;
  }

  // Random positive whole number distinct from measurements.valid ('1') and replacementDimension ('90')
  const setLonglinesDimension = String(Math.floor(Math.random() * 80) + 10);

  const value: SelectedGears = {
    searchable: searchable.name,
    traps: traps.name,
    seineNets: seineNets.name,
    setLonglines: setLonglines.name,
    setLonglinesDimension,
    trollingLines: trollingLines.name
  };

  return {
    env: selectionEnv.gears,
    value,
    log: `gears (${searchableGears.length} searchable): setLonglines=${setLonglines.name} (${setLonglinesDimension}), traps=${traps.name}, seineNets=${seineNets.name}, trollingLines=${trollingLines.name}, searchable=${searchable.name}`
  };
};

const selectSpecies = async (api: ReferenceDataApi): Promise<Selection | undefined> => {
  const items = await fetchItems(api, 'species');
  if (!items) return undefined;

  const entries = items.flatMap((species) => {
    const commonName = species.commonNames.find((name) => name.countryCode === 'GBR')?.name;
    return species.active && commonName ? [{ name: `${commonName} (${species.faoCode})`, code: species.faoCode }] : [];
  });
  const names = entries.map((entry) => entry.name);
  const searchIndex = createSearchIndex(names);
  const searchableSet = new Set(searchableNames(names, searchIndex));
  const searchableEntries = shuffle(entries.filter((entry) => searchableSet.has(entry.name)));

  const [cod, mackerel, shads] = searchableEntries;

  // The tests pick a different species for the second search term, so it must match at least two species
  const first = pickRandom(searchableEntries)?.name ?? pickRandom(names);
  const firstTerm = first ? searchTermFor(first).toLowerCase() : undefined;
  const matchesSecondSearch = (name: string): boolean => {
    const term = searchTermFor(name);
    return (
      term.toLowerCase() !== firstTerm &&
      countTermMatches(searchIndex.substringCounts, searchIndex.lowerNames, term) >= 2
    );
  };
  const second =
    searchableEntries.find((entry) => matchesSecondSearch(entry.name))?.name ??
    shuffle(names).find(matchesSecondSearch);

  if (!cod || !mackerel || !shads || !first || !second) {
    console.warn('Not enough active species found; using the static species from testData.ts');
    return undefined;
  }

  const value: SelectedSpecies = {
    cod,
    mackerel,
    shads,
    searchTerms: [first, second]
  };

  return {
    env: selectionEnv.species,
    value,
    log: `species (${searchableEntries.length} searchable): cod=${cod.name}, mackerel=${mackerel.name}, shads=${shads.name}; search terms: "${searchTermFor(first)}" (${first}), "${searchTermFor(second)}" (${second})`
  };
};

export default async function selectReferenceData(): Promise<void> {
  // Always resolve the data from the API; never reuse values from .env or the shell
  for (const envName of Object.values(selectionEnv)) {
    delete process.env[envName];
  }

  const apiBaseURL = process.env.CATCH_RECORDING_API_BASE_URL;

  if (!apiBaseURL) {
    console.warn('CATCH_RECORDING_API_BASE_URL is not set; using the static reference data from testData.ts');
    return;
  }

  const apiRequest = await createApiContext(request, apiBaseURL);
  const api = new ReferenceDataApi(apiRequest);

  try {
    const selections = await Promise.all([selectVessel(api), selectPorts(api), selectGears(api), selectSpecies(api)]);

    for (const selection of selections) {
      if (!selection) continue;
      process.env[selection.env] = JSON.stringify(selection.value);
      console.log(`Using ${selection.log}`);
    }
  } finally {
    await apiRequest.dispose();
  }
}
