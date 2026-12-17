/**
 * Record different departure and return ports for a trip.
 * Traceability: UAT-06 (CRAR ticket TBC).
 *
 * @author Randhir Patel
 * @since 2026-11-17
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type Favourites } from '../helpers/catchRecordFlow';
import { vessels, ports, gears, catchSpecies, areas, checkAnswers } from '../../../test-data/testData';

const testFavourites: Favourites = {
  ports: [ports.first, ports.second],
  gears: [gears.setLonglines.name],
  species: [catchSpecies.cod.name]
};

test.describe('Trip Information', () => {
  test.use({ testFavourites, reuseExistingFavourites: true });

  test(
    'Different departure and return ports',
    {
      tag: ['@ui', '@regression', '@tripDetails', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'RET-10: I can choose a different port from the one I set off from' },
        { type: 'UAT', description: 'UAT-06' }
      ]
    },
    async ({
      createdRecords,
      accountFavourites,
      catchRecordFlow,
      departurePortPage,
      returnPortPage,
      checkAnswersPage,
      gearSelectionPage
    }) => {
      const departurePort = accountFavourites.port(0);
      const returnPort = accountFavourites.port(1);
      const gear = accountFavourites.gear(0);
      const species = accountFavourites.speciesCatch(0);

      await test.step('I am creating a catch record', async () => {
        void createdRecords;
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterSameDayTrip();
      });

      await test.step('I select a departure port', async () => {
        await departurePortPage.selectPort(departurePort);
        await departurePortPage.clickSaveAndContinue();
      });

      await test.step('I select a different return port', async () => {
        await returnPortPage.selectPort(returnPort);
        await returnPortPage.clickSaveAndContinue();
      });

      await test.step('I should be able to continue', async () => {
        await gearSelectionPage.expectOnPage();
      });

      await test.step('Both ports should be saved against the trip', async () => {
        await catchRecordFlow.completeCatchToReview([{ gear, areaCode: areas.validCode, species: [species] }]);
        await expect(
          checkAnswersPage.summaryValue(checkAnswers.summaryKeys.departurePort),
          `Summary value to have text ${departurePort}`
        ).toHaveText(departurePort);
        await expect(
          checkAnswersPage.summaryValue(checkAnswers.summaryKeys.returnPort),
          `Summary value to have text ${returnPort}`
        ).toHaveText(returnPort);
      });
    }
  );

  test.describe('Same departure and return port when adding a new port', () => {
    test.use({
      testFavourites,
      reuseExistingFavourites: true,
      absentFavourites: { ports: [ports.fifth], gears: [], species: [] }
    });

    test(
      'Same departure and return port',
      {
        tag: ['@ui', '@regression', '@tripDetails', '@e2e'],
        annotation: [
          { type: 'Scenario', description: 'DEP-03: I can save the port I set off from' },
          { type: 'Scenario', description: 'RET-11: I can choose the same port I set off from' }
        ]
      },
      async ({
        createdRecords,
        accountFavourites,
        catchRecordFlow,
        departurePortPage,
        addPortPage,
        returnPortPage,
        gearSelectionPage,
        checkAnswersPage
      }) => {
        void createdRecords;
        const gear = accountFavourites.gear(0);
        const species = accountFavourites.speciesCatch(0);

        await test.step('I am creating a catch record', async () => {
          await catchRecordFlow.startRecord(vessels.testVessel);
          await catchRecordFlow.enterSameDayTrip();
        });

        await test.step('I select a departure port', async () => {
          if (await departurePortPage.pageHeading().isVisible()) {
            await departurePortPage.clickAddPort();
          }
          await addPortPage.expectOnPage();
          await addPortPage.searchAndSelectPort(ports.fifth);
          await addPortPage.clickSaveAndContinue();
        });

        await test.step('I select the same port on return port selection', async () => {
          await returnPortPage.expectOnPage();
          await returnPortPage.selectPort(ports.fifth);
          await returnPortPage.clickSaveAndContinue();
        });

        await test.step('I should be able to continue', async () => {
          await gearSelectionPage.expectOnPage();
        });

        await test.step('The departure port should be saved as both the departure and return port', async () => {
          await catchRecordFlow.completeCatchToReview([{ gear, areaCode: areas.validCode, species: [species] }]);
          await expect(
            checkAnswersPage.summaryValue(checkAnswers.summaryKeys.departurePort),
            `Departure port summary to have text ${ports.fifth}`
          ).toHaveText(ports.fifth);
          await expect(
            checkAnswersPage.summaryValue(checkAnswers.summaryKeys.returnPort),
            `Return port summary to have text ${ports.fifth}`
          ).toHaveText(ports.fifth);
        });
      }
    );
  });
});
