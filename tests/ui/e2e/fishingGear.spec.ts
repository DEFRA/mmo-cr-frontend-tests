/**
 * Record catch for more than one fishing gear and keep each catch linked to its gear.
 * Traceability: UAT-07 (CRAR ticket TBC).
 *
 * @author Randhir Patel
 * @since 2026-11-17
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type Favourites, type GearCatch } from '../helpers/catchRecordFlow';
import { vessels, ports, gears, catchSpecies, areas, checkAnswers, errorMessages } from '../../../test-data/testData';

const testFavourites: Favourites = {
  ports: [ports.first],
  gears: [gears.setLonglines.name, gears.trollingLines.name],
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
        void createdRecords;
        await catchRecordFlow.startRecord(vessels.testVessel);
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

  test(
    'Requires at least one gear and Back returns to return port with selection preserved',
    { tag: ['@ui', '@regression', '@fishingGear', '@e2e'] },
    async ({ createdRecords, accountFavourites, catchRecordFlow, gearSelectionPage, returnPortPage }) => {
      const port = accountFavourites.port(0);

      await test.step('I reach gear selection after selecting ports', async () => {
        void createdRecords;
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterSameDayTrip();
        await catchRecordFlow.selectPorts(port, port);
      });

      await test.step('Submitting without choosing any gear displays an error', async () => {
        await gearSelectionPage.clickSaveAndContinue();
        await gearSelectionPage.expectOnPage();
        await expect(
          gearSelectionPage.errorSummary(),
          `Error summary to contain ${errorMessages.gears.selectionRequired}`
        ).toContainText(errorMessages.gears.selectionRequired);
      });

      await test.step('Selecting Back returns to return port with the return port kept', async () => {
        await gearSelectionPage.common.backLink().click();
        await returnPortPage.expectOnPage();
        await expect(returnPortPage.portRadio(port), `Return port ${port} to remain selected`).toBeChecked();
      });
    }
  );

  test(
    'Two gears keep distinct catch areas and unticking a gear removes its catch from review',
    { tag: ['@ui', '@regression', '@fishingGear', '@catchLocation', '@e2e'] },
    async ({ createdRecords, accountFavourites, catchRecordFlow, gearSelectionPage, checkAnswersPage }) => {
      const port = accountFavourites.port(0);
      const firstGear = accountFavourites.gear(0);
      const secondGear = accountFavourites.gear(1);
      const firstSpecies = accountFavourites.speciesCatch(0);
      const secondSpecies = { ...accountFavourites.speciesCatch(1), weight: catchSpecies.mackerel.weight };
      let mapAreaCode = '';

      await test.step('I select two gears and record different catch areas for each', async () => {
        void createdRecords;
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterSameDayTrip();
        await catchRecordFlow.selectPorts(port, port);
        await catchRecordFlow.selectGears([firstGear, secondGear]);

        // First gear via map, second gear via Other (46D86)
        mapAreaCode = await catchRecordFlow.selectAreaFromMapForCurrentGear();
        await catchRecordFlow.enterSpeciesForCurrentGear([firstSpecies]);
        await catchRecordFlow.selectAreaForCurrentGear(areas.validCode);
        await catchRecordFlow.enterSpeciesForCurrentGear([secondSpecies]);
        await catchRecordFlow.confirmAllCatchLanded();
      });

      await test.step('Check your details shows each gear with its own area', async () => {
        await expect(
          checkAnswersPage.gearSummaryValue(firstGear.name, checkAnswers.summaryKeys.areaMajorityCaught),
          `First gear area to be ${mapAreaCode}`
        ).toHaveText(mapAreaCode);
        await expect(
          checkAnswersPage.gearSummaryValue(secondGear.name, checkAnswers.summaryKeys.areaMajorityCaught),
          `Second gear area to be ${areas.validCode}`
        ).toHaveText(areas.validCode);
      });

      await test.step('I go back and untick the second gear', async () => {
        await checkAnswersPage.clickChangeLinkFor(checkAnswers.summaryKeys.gearType);
        await gearSelectionPage.expectOnPage();
        await gearSelectionPage.gearCheckbox(secondGear.name).uncheck();
        await gearSelectionPage.clickSaveAndContinue();
        await catchRecordFlow.continueSavedAnswersToReview();
      });

      await test.step('Check your details no longer shows the unticked gear or its catch', async () => {
        await expect(
          checkAnswersPage.gearSection(firstGear.name),
          'First gear section to remain visible'
        ).toBeVisible();
        await expect(checkAnswersPage.gearSection(secondGear.name), 'Unticked gear section to be removed').toHaveCount(
          0
        );
        await expect(
          checkAnswersPage.speciesSection(secondSpecies.name, secondGear.name),
          'Unticked gear species section to be removed'
        ).toHaveCount(0);
      });
    }
  );
});

test.describe('Traps trip gear details', () => {
  // Ensure a TRAPS gear is saved so #traps-totalHauled and #traps-totalInWater are always rendered
  test.use({
    testFavourites: { ports: [ports.first], gears: [gears.traps.name], species: [catchSpecies.cod.name] },
    reuseExistingFavourites: false
  });

  test(
    'Traps hauled and left in water are retained on return and displayed on review',
    { tag: ['@ui', '@regression', '@fishingGear', '@e2e'] },
    async ({ createdRecords, catchRecordFlow, gearSelectionPage, statisticalAreaPage, checkAnswersPage }) => {
      test.slow();

      await test.step('I reach gear selection and enter traps hauled and left in water', async () => {
        void createdRecords;
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterSameDayTrip();
        await catchRecordFlow.selectPorts(ports.first, ports.first);
        await gearSelectionPage.gearCheckbox(gears.traps.name).check();
        await gearSelectionPage.enterTrapsDetails('5', '4');
        await gearSelectionPage.clickSaveAndContinue();
        await statisticalAreaPage.expectOnPage();
      });

      await test.step('Returning to gear selection preserves the traps numbers', async () => {
        await statisticalAreaPage.common.backLink().click();
        await gearSelectionPage.expectOnPage();
        await expect(
          gearSelectionPage.gearCheckbox(gears.traps.name),
          'Traps gear checkbox to remain checked'
        ).toBeChecked();
        await expect(gearSelectionPage.gearInputs.traps.hauled(), 'Traps hauled value to remain 5').toHaveValue('5');
        await expect(gearSelectionPage.gearInputs.traps.inWater(), 'Traps in water value to remain 4').toHaveValue('4');
      });

      await test.step('Continuing to review displays both traps counts', async () => {
        await gearSelectionPage.clickSaveAndContinue();
        await catchRecordFlow.enterCatchDetailsForEachGear([
          { gear: { name: gears.traps.name }, areaCode: areas.validCode, species: [catchSpecies.cod] }
        ]);
        await catchRecordFlow.confirmAllCatchLanded();
        await expect(
          checkAnswersPage.gearSummaryValue(gears.traps.name, checkAnswers.summaryKeys.potsHauled),
          'Review shows 5 pots or traps hauled'
        ).toHaveText('5');
        await expect(
          checkAnswersPage.gearSummaryValue(gears.traps.name, checkAnswers.summaryKeys.potsInWater),
          'Review shows 4 pots or traps left in water'
        ).toHaveText('4');
      });
    }
  );
});
