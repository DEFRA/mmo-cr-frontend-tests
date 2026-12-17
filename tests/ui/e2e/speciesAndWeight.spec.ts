/**
 * Record species and catch weights against the gear they were caught with.
 * Traceability: UAT-09, UAT-10 (CRAR ticket TBC).
 *
 * @author Randhir Patel
 * @since 2026-11-17
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type Favourites, type GearCatch } from '../helpers/catchRecordFlow';
import { vessels, ports, gears, catchSpecies, areas, checkAnswers } from '../../../test-data/testData';

const testFavourites: Favourites = {
  ports: [ports.first],
  gears: [gears.setLonglines.name, gears.trollingLines.name],
  species: [catchSpecies.cod.name]
};

test.describe('Species and Weight', () => {
  test.use({ testFavourites, reuseExistingFavourites: true });

  test.beforeEach(() => {
    test.slow();
  });

  test(
    'Record species and catch weight',
    {
      tag: ['@ui', '@regression', '@catchWeightRecording', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'SPEC-06: I can record a species and its weight' },
        { type: 'UAT', description: 'UAT-09' }
      ]
    },
    async ({ createdRecords, accountFavourites, catchRecordFlow, speciesSelectionPage, checkAnswersPage }) => {
      const port = accountFavourites.port(0);
      const firstGear = accountFavourites.gear(0);
      const species = accountFavourites.speciesCatch(0);

      await test.step('I have recorded the fishing gear and catch area', async () => {
        void createdRecords;
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterSameDayTrip();
        await catchRecordFlow.selectPorts(port, port);
        await catchRecordFlow.selectGears([firstGear]);
        await catchRecordFlow.selectAreaForCurrentGear(areas.validCode);
      });

      await test.step('I select a species', async () => {
        await speciesSelectionPage.selectSpecies(species.name);
      });

      await test.step('I enter its catch weight', async () => {
        await speciesSelectionPage.enterSpeciesWeights(species.code, species.weight);
        await speciesSelectionPage.clickSaveAndContinue();
        await catchRecordFlow.confirmAllCatchLanded();
      });

      await test.step('The species and weight should be recorded', async () => {
        await checkAnswersPage.expectOnPage();
        await expect(
          checkAnswersPage.speciesSummaryValue(species.name, firstGear.name, checkAnswers.summaryKeys.weightRetained),
          'Species summary value to have text'
        ).toHaveText(species.weight);
      });

      await test.step('They should be linked to the correct fishing gear', async () => {
        await expect(
          checkAnswersPage.gearSummaryValue(firstGear.name, checkAnswers.summaryKeys.speciesCaught),
          `Gear summary value to contain text ${species.name}`
        ).toContainText(species.name);
        await expect(
          checkAnswersPage.speciesSection(species.name, firstGear.name),
          'Species section to be visible'
        ).toBeVisible();
      });
    }
  );

  test(
    'Same species against multiple gears',
    {
      tag: ['@ui', '@regression', '@catchWeightRecording', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'SPEC-18: The same species can be recorded against two gears' },
        { type: 'Scenario', description: 'CYR-09: The same species caught with two gears is shown for each gear' },
        { type: 'UAT', description: 'UAT-10' }
      ]
    },
    async ({ createdRecords, accountFavourites, catchRecordFlow, checkAnswersPage }) => {
      const port = accountFavourites.port(0);
      const firstGear = accountFavourites.gear(0);
      const secondGear = accountFavourites.gear(1);
      const species = accountFavourites.speciesCatch(0);
      const sameSpeciesCatches: GearCatch[] = [
        { gear: firstGear, areaCode: areas.validCode, species: [species] },
        {
          gear: secondGear,
          areaCode: areas.validCode,
          species: [{ ...species, weight: catchSpecies.codWithTrollingLines.weight }]
        }
      ];

      await test.step('I used more than one fishing gear', async () => {
        void createdRecords;
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterSameDayTrip();
        await catchRecordFlow.selectPorts(port, port);
        await catchRecordFlow.selectGears(sameSpeciesCatches.map(({ gear }) => gear));
      });

      await test.step('I record the same species with the relevant weight against each gear', async () => {
        await catchRecordFlow.enterCatchDetailsForEachGear(sameSpeciesCatches);
        await catchRecordFlow.confirmAllCatchLanded();
      });

      await test.step('Each weight should remain linked to the correct gear', async () => {
        for (const { gear, species } of sameSpeciesCatches) {
          for (const caught of species) {
            await expect(
              checkAnswersPage.speciesSummaryValue(caught.name, gear.name, checkAnswers.summaryKeys.weightRetained),
              'Species summary value to have text'
            ).toHaveText(caught.weight);
          }
        }
      });

      await test.step('The review should display the correct values', async () => {
        for (const { gear, species } of sameSpeciesCatches) {
          await expect(
            checkAnswersPage.gearSummaryValue(gear.name, checkAnswers.summaryKeys.areaMajorityCaught),
            `Gear summary value to have text ${areas.validCode}`
          ).toHaveText(areas.validCode);
          for (const caught of species) {
            await expect(
              checkAnswersPage.gearSummaryValue(gear.name, checkAnswers.summaryKeys.speciesCaught),
              `Gear summary value to contain text ${caught.name}`
            ).toContainText(caught.name);
          }
        }
      });
    }
  );
});
