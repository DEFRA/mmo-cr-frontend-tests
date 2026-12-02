/**
 * Validate trip start and end dates against reporting-period and trip-length rules.
 * @author Hemasrivani07
 * @since 2026-11-17
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { daysAgo } from '../helpers/catchRecordFlow';
import { vessels } from '../../../test-data/testData';

type DateParts = { day: string; month: string; year: string };
type TripDateOffsets = { start: number; end: number };

type TripDateCase = {
  title: string;
  offsets: TripDateOffsets;
  outcome: 'accepted' | 'departureError' | 'returnError';
  expectedError?: RegExp | string;
};

const datePartsAtOffset = (offset: number, referenceDate: Date): DateParts => {
  const date = daysAgo(-offset, referenceDate);
  return {
    day: String(date.getDate()),
    month: String(date.getMonth() + 1),
    year: String(date.getFullYear())
  };
};

const validationCases: TripDateCase[] = [
  { title: 'Accepts a valid trip', offsets: { start: -10, end: -5 }, outcome: 'accepted' },
  { title: 'Accepts the 365-day boundary', offsets: { start: -365, end: -365 }, outcome: 'accepted' },
  { title: 'Accepts the 30-day boundary', offsets: { start: -40, end: -10 }, outcome: 'accepted' },
  { title: 'Accepts a same-day trip', offsets: { start: -3, end: -3 }, outcome: 'accepted' },
  {
    title: 'Rejects a trip start date more than 365 days ago',
    offsets: { start: -366, end: -366 },
    outcome: 'departureError',
    expectedError: /365|year/i
  },
  {
    title: 'Rejects a future trip start date',
    offsets: { start: 1, end: 1 },
    outcome: 'departureError',
    expectedError: 'Date you left for your trip must be today or in the past'
  },
  {
    title: 'Rejects a trip longer than 30 days',
    offsets: { start: -40, end: -9 },
    outcome: 'returnError',
    expectedError: /30 days/i
  },
  {
    title: 'Rejects an end date before the start date',
    offsets: { start: -5, end: -6 },
    outcome: 'returnError',
    expectedError: /before|earlier|after/i
  },
  {
    title: 'Rejects a future trip end date',
    offsets: { start: 0, end: 1 },
    outcome: 'returnError',
    expectedError: 'Date you returned from your trip must be today or in the past'
  }
];

test.describe('Trip date validation', () => {
  let referenceDate: Date;

  test.beforeEach(async ({ createdRecords, catchRecordFlow, tripDatePage }) => {
    void createdRecords;
    referenceDate = new Date();

    await test.step('The user starts a new catch record and chooses separate trip dates', async () => {
      await catchRecordFlow.startRecord(vessels.testVessel);
      await tripDatePage.selectSameDate(false);
      await tripDatePage.clickSaveAndContinue();
    });
  });

  for (const { title, offsets, outcome, expectedError } of validationCases) {
    test(
      title,
      { tag: ['@ui', '@regression', '@tripDateValidation'] },
      async ({ tripDepartureDatePage, tripReturnDatePage, departurePortPage, addPortPage }) => {
        const start = datePartsAtOffset(offsets.start, referenceDate);
        const end = datePartsAtOffset(offsets.end, referenceDate);

        await test.step('The user enters the departure date and continues', async () => {
          await tripDepartureDatePage.enterDate(start.day, start.month, start.year);
          await tripDepartureDatePage.clickSaveAndContinue();
        });

        if (outcome === 'departureError') {
          await test.step('Progression is prevented with a departure date validation error', async () => {
            await tripDepartureDatePage.expectOnPage();
            await expect(tripDepartureDatePage.errorSummary(), 'Error summary to be visible').toBeVisible();
            await expect(tripDepartureDatePage.errorSummaryLink(), 'Error summary link to match').toContainText(
              expectedError!
            );
          });
          return;
        }

        await test.step('The user enters the return date and continues', async () => {
          await tripReturnDatePage.enterDate(end.day, end.month, end.year);
          await tripReturnDatePage.clickSaveAndContinue();
        });

        if (outcome === 'returnError') {
          await test.step('Progression is prevented with a return date validation error', async () => {
            await tripReturnDatePage.expectOnPage();
            await expect(tripReturnDatePage.errorSummary(), 'Error summary to be visible').toBeVisible();
            await expect(tripReturnDatePage.errorSummaryLink(), 'Error summary link to match').toContainText(
              expectedError!
            );
          });
          return;
        }

        await test.step('The trip dates are accepted and the user can proceed', async () => {
          await expect(tripReturnDatePage.errorSummary(), 'Error summary to be hidden').toBeHidden();
          await expect(
            departurePortPage.pageHeading().or(addPortPage.pageHeading()),
            'Departure port heading to be visible'
          ).toBeVisible();
        });
      }
    );
  }
});
