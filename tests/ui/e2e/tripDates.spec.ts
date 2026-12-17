/**
 * Enter permitted departure and return dates for a trip that did not start and finish today.
 * Traceability: UAT-26 (CRAR ticket TBC).
 *
 * @author Randhir Patel
 * @since 2026-11-17
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type DateInputPage } from '../../../pages/shared/basePage';
import { type Favourites, daysAgo } from '../helpers/catchRecordFlow';
import { vessels, ports, errorMessages } from '../../../test-data/testData';

const testFavourites: Favourites = { ports: [ports.first], gears: [], species: [] };

const expectDateError = async (datePage: DateInputPage, message: string): Promise<void> => {
  await datePage.expectOnPage();
  await expect(datePage.common.errorSummary(), `Error summary to contain text ${message}`).toContainText(message);
  await expect(datePage.common.errorMessage(), `Error message to contain text ${message}`).toContainText(message);
};

test.describe('Trip Dates', () => {
  test.use({ testFavourites, reuseExistingFavourites: true });

  test.beforeEach(async ({ createdRecords, catchRecordFlow, tripDatePage }) => {
    void createdRecords;
    await test.step('My trip did not start and finish today', async () => {
      await catchRecordFlow.startRecord(vessels.testVessel);
      await tripDatePage.selectSameDate(false);
      await tripDatePage.clickSaveAndContinue();
    });
  });

  test(
    'Record valid trip dates',
    {
      tag: ['@ui', '@regression', '@tripDates', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'TRIP-07: I can enter the date I set off' },
        { type: 'Scenario', description: 'TRIP-12: I can enter the date I returned' },
        { type: 'UAT', description: 'UAT-26' }
      ]
    },
    async ({ tripDepartureDatePage, tripReturnDatePage, departurePortPage }) => {
      const referenceDate = new Date();
      const departureDate = daysAgo(2, referenceDate);
      const returnDate = daysAgo(1, referenceDate);

      await test.step('I enter the departure and return dates', async () => {
        await tripDepartureDatePage.enterDateFrom(departureDate);
        await tripDepartureDatePage.clickSaveAndContinue();
        await tripReturnDatePage.enterDateFrom(returnDate);
        await tripReturnDatePage.clickSaveAndContinue();
      });

      await test.step('Only permitted dates should be accepted', async () => {
        await departurePortPage.expectOnPage();
      });
    }
  );

  test(
    'A future departure date is not accepted',
    {
      tag: ['@ui', '@regression', '@tripDates', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'TRIP-10: Date set off cannot be in the future' },
        { type: 'UAT', description: 'UAT-26' }
      ]
    },
    async ({ tripDepartureDatePage }) => {
      const tomorrow = daysAgo(-1);

      await test.step('I enter a departure date in the future', async () => {
        await tripDepartureDatePage.enterDateFrom(tomorrow);
        await tripDepartureDatePage.clickSaveAndContinue();
      });

      await test.step('A future date should not be accepted', async () => {
        await expectDateError(tripDepartureDatePage, errorMessages.tripDates.futureDeparture);
      });
    }
  );

  test(
    'A return date before the departure date is not accepted',
    {
      tag: ['@ui', '@regression', '@tripDates', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'TRIP-15: Date returned cannot be before the date I set off' },
        { type: 'UAT', description: 'UAT-26' }
      ]
    },
    async ({ tripDepartureDatePage, tripReturnDatePage }) => {
      const referenceDate = new Date();
      const departureDate = daysAgo(2, referenceDate);
      const earlierReturnDate = daysAgo(3, referenceDate);

      await test.step('I have entered a departure date', async () => {
        await tripDepartureDatePage.enterDateFrom(departureDate);
        await tripDepartureDatePage.clickSaveAndContinue();
      });

      await test.step('I enter a return date before the departure date', async () => {
        await tripReturnDatePage.enterDateFrom(earlierReturnDate);
        await tripReturnDatePage.clickSaveAndContinue();
      });

      await test.step('The return date should not be before the departure date', async () => {
        await expectDateError(tripReturnDatePage, errorMessages.tripDates.returnBeforeDeparture);
      });
    }
  );
});
