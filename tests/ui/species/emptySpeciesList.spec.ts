/**
 * Verify behaviour when a vessel has no saved favourite species when recording a catch.
 * Traceability: SPEC-04.
 *
 * @author Randhir Patel
 * @since 2026-12-17
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type Favourites, noFavourites } from '../helpers/catchRecordFlow';
import { areas, gears, ports, vessels } from '../../../test-data/testData';

const testFavourites: Favourites = { ...noFavourites, ports: [ports.first], gears: [gears.setLonglines.name] };

test.describe('Species selection with no saved species', () => {
  test.use({ testFavourites, reuseExistingFavourites: true });

  test(
    'Allows adding species when no species are saved for my vessel',
    {
      tag: ['@ui', '@regression', '@addSpecies'],
      annotation: [
        { type: 'Scenario', description: 'SPEC-04: No species saved for my vessel' },
        { type: 'Gap', description: 'GAP-S06: first-time empty species state to be confirmed' }
      ]
    },
    async ({
      createdRecords,
      navigationFlow,
      accountPage,
      favouritesFlow,
      catchRecordFlow,
      speciesSelectionPage,
      addSpeciesPage
    }) => {
      void createdRecords;
      let removedSpecies: string[] = [];

      await test.step('My vessel has no saved species', async () => {
        await navigationFlow.openAccount();
        removedSpecies = await accountPage.getSpeciesCaught();
        await favouritesFlow.removeSpeciesListFromAccount(removedSpecies);
      });

      try {
        await test.step('I reach the species question in a new catch record', async () => {
          await catchRecordFlow.startRecord(vessels.testVessel);
          await catchRecordFlow.enterSameDayTrip();
          await catchRecordFlow.selectPorts(ports.first, ports.first);
          await catchRecordFlow.selectGears([{ name: gears.setLonglines.name }]);
          await catchRecordFlow.selectAreaForCurrentGear(areas.validCode);
        });

        await test.step('I can search and add species caught', async () => {
          await expect(
            addSpeciesPage.speciesInput().or(speciesSelectionPage.addSpeciesLink()),
            'Species search input or Add species link to be visible'
          ).toBeVisible();
        });
      } finally {
        await navigationFlow.openAccount();
        for (const speciesName of removedSpecies) {
          await favouritesFlow.ensureSpeciesAdded(speciesName);
        }
      }
    }
  );
});
