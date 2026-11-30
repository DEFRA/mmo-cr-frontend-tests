/**
 * Create and submit same-day and multi-day catch records end to end.
 * Traceability: UAT-04, UAT-05 (CRAR ticket TBC).
 *
 * @author Randhir Patel
 * @since 2026-11-17
 */
import { expect, test, user1 } from '../../../fixtures/commonfixture';
import {
  type Favourites,
  type GearCatch,
  type TripDates,
  daysAgo,
  recordReferencePattern,
  recordsListDate
} from '../helpers/catchRecordFlow';
import { vessels, ports, gears, catchSpecies, recordStatuses } from '../../../test-data/testData';

const gearCatches: GearCatch[] = [{ gear: gears.setLonglines, species: [catchSpecies.cod] }];
const testFavourites: Favourites = {
  ports: [ports.third, ports.fourth],
  gears: [gears.setLonglines.name],
  species: [catchSpecies.cod.name]
};

type TripScenario = {
  tripType: string;
  uat: string;
  multiDayOffsets?: { departure: number; return: number };
  tripStepTitle: string;
};

const tripScenarios: TripScenario[] = [
  { tripType: 'same-day', uat: 'UAT-04', tripStepTitle: 'My trip started and finished today' },
  {
    tripType: 'multi-day',
    uat: 'UAT-05',
    // Departure two days ago, return yesterday
    multiDayOffsets: { departure: 2, return: 1 },
    tripStepTitle: 'My trip did not start and finish today'
  }
];

test.describe('Create Catch Record', () => {
  test.use(user1);
  test.use({ testFavourites });

  test.beforeEach(() => {
    test.slow();
  });

  for (const { tripType, uat, multiDayOffsets, tripStepTitle } of tripScenarios) {
    test(
      `Submit a ${tripType} trip`,
      {
        tag: ['@ui', '@smoke', '@createCatchRecord', '@e2e'],
        annotation: { type: 'UAT', description: uat }
      },
      async ({
        createdRecords,
        catchRecordFlow,
        checkAnswersPage,
        confirmationPage,
        recordsPage,
        submittedRecordPage,
        navigationFlow
      }) => {
        const referenceDate = new Date();
        const resolvedTripDates: TripDates | undefined = multiDayOffsets
          ? {
              departureDate: daysAgo(multiDayOffsets.departure, referenceDate),
              returnDate: daysAgo(multiDayOffsets.return, referenceDate)
            }
          : undefined;
        let reference = '';

        await test.step('I am signed in', async () => {
          // Signed in with the test favourites saved by the createdRecords fixture
          void createdRecords;
        });

        await test.step(tripStepTitle, async () => {
          // Trip dates are anchored to a single UK-time snapshot per test
        });

        await test.step('I create a new catch record', async () => {
          reference = await catchRecordFlow.startRecord(vessels.testVessel);
          createdRecords.push(reference);
        });

        await test.step('I enter the trip dates', async () => {
          if (resolvedTripDates) {
            await catchRecordFlow.enterMultiDayTrip(resolvedTripDates);
          } else {
            await catchRecordFlow.enterSameDayTrip();
          }
        });

        await test.step('I enter ports and catch details', async () => {
          await catchRecordFlow.selectPorts(ports.third, ports.fourth);
          await catchRecordFlow.selectGears(gearCatches.map(({ gear }) => gear));
          await catchRecordFlow.enterCatchDetailsForEachGear(gearCatches);
          await catchRecordFlow.confirmAllCatchLanded();
        });

        await test.step('I review and submit the record', async () => {
          await checkAnswersPage.clickAcceptAndSubmit();
          await confirmationPage.expectOnPage();
        });

        await test.step(`The ${tripType} trip should be recorded successfully`, async () => {
          const tripEndDate = resolvedTripDates?.returnDate ?? daysAgo(0, referenceDate);
          await navigationFlow.openRecords();
          await expect(
            recordsPage.recordStatus(reference),
            `Record status to have text ${recordStatuses.submitted}`
          ).toHaveText(recordStatuses.submitted);
          await expect(recordsPage.recordRow(reference), 'Record row to contain text').toContainText(
            recordsListDate(tripEndDate)
          );
        });

        await test.step('I should receive a catch record reference', async () => {
          expect(reference, `Reference to match ${recordReferencePattern}`).toMatch(recordReferencePattern);
          await recordsPage.openRecord(reference);
          await expect(submittedRecordPage.recordReference(), `Record reference to have text ${reference}`).toHaveText(
            reference
          );
        });
      }
    );
  }
});
