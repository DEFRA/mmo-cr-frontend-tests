/**
 * Record catch for more than one fishing gear and keep each catch linked to its gear.
 * Traceability: UAT-07 (CRAR ticket TBC).
 *
 * @author Randhir Patel
 * @since 2026-11-17
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type Favourites, type GearCatch } from '../helpers/catchRecordFlow';
import { vessels, ports, gears, catchSpecies, areas, checkAnswers } from '../../../test-data/testData';

const testFavourites: Favourites = {
  ports: [ports.first],
  gears: [gears.pots.name, gears.trollingLines.name],
  species: [catchSpecies.cod.name, catchSpecies.mackerel.name]
};

test.describe('Fishing Gear', () => {
  test.use({ testFavourites, reuseExistingFavourites: true });

  test.beforeEach(() => {
    test.slow();
  });

  test(
    'Catch using multiple gears',
    {
      tag: ['@ui', '@regression', '@fishingGear', '@e2e'],
      annotation: { type: 'UAT', description: 'UAT-07' }
    },
    async ({ createdRecords, accountFavourites, catchRecordFlow, checkAnswersPage }) => {
      const port = accountFavourites.port(0);
      const firstGear = accountFavourites.gear(0);
      const secondGear = accountFavourites.gear(1);
      const firstSpecies = accountFavourites.speciesCatch(0);
      const secondSpecies = accountFavourites.speciesCatch(1);
      const multiGearCatches: GearCatch[] = [
        { gear: firstGear, areaCode: areas.validCode, species: [firstSpecies] },
        {
          gear: secondGear,
          areaCode: areas.validCode,
          species: [{ ...secondSpecies, weight: catchSpecies.mackerel.weight }]
        }
      ];

      await test.step('I am creating a catch record', async () => {
        createdRecords.push(await catchRecordFlow.startRecord(vessels.testVessel));
        await catchRecordFlow.enterSameDayTrip();
        await catchRecordFlow.selectPorts(port, port);
      });

      await test.step('I select more than one fishing gear', async () => {
        await catchRecordFlow.selectGears(multiGearCatches.map(({ gear }) => gear));
      });

      await test.step('I enter the catch details for each gear', async () => {
        await catchRecordFlow.enterCatchDetailsForEachGear(multiGearCatches);
        await catchRecordFlow.confirmAllCatchLanded();
      });

      await test.step('Each gear should be recorded separately', async () => {
        await checkAnswersPage.expectOnPage();
        for (const { gear } of multiGearCatches) {
          await expect(checkAnswersPage.gearSection(gear.name), 'Gear section to be visible').toBeVisible();
        }
      });

      await test.step('Each catch should remain linked to the correct gear', async () => {
        for (const { gear, species } of multiGearCatches) {
          for (const caught of species) {
            await expect(
              checkAnswersPage.gearSummaryValue(gear.name, checkAnswers.summaryKeys.speciesCaught),
              `Gear summary value to contain text ${caught.name}`
            ).toContainText(caught.name);
            await expect(
              checkAnswersPage.speciesSummaryValue(caught.name, gear.name, checkAnswers.summaryKeys.weightRetained),
              'Species summary value to have text'
            ).toHaveText(caught.weight);
          }
        }
      });
    }
  );
});
