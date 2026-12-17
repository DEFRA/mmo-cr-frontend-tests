/**
 * Validate trip start and end dates against reporting-period and trip-length rules.
 * @author Hemasrivani07
 * @since 2026-11-17
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type DateInputPage } from '../../../pages/shared/basePage';
import { daysAgo, reviewDate } from '../helpers/catchRecordFlow';
import { vessels, ports, gears, catchSpecies, areas, checkAnswers, errorMessages } from '../../../test-data/testData';

type DateParts = { day: string; month: string; year: string };
type TripDateOffsets = { start: number; end: number };

type TripDateCase = {
  title: string;
  offsets: TripDateOffsets;
  outcome: 'accepted' | 'departureError' | 'returnError';
  expectedError?: RegExp | string;
  scenario: string;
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
  {
    title: 'Accepts a valid trip',
    offsets: { start: -10, end: -5 },
    outcome: 'accepted',
    scenario: 'TRIP-07: I can enter the date I set off; TRIP-12: I can enter the date I returned'
  },
  {
    title: 'Accepts the 365-day boundary',
    offsets: { start: -365, end: -365 },
    outcome: 'accepted',
    scenario: 'TRIP-11: Date set off can be up to 365 days ago'
  },
  {
    title: 'Accepts the 30-day boundary',
    offsets: { start: -40, end: -10 },
    outcome: 'accepted',
    scenario: 'TRIP-16: Trip can be up to 30 days long'
  },
  {
    title: 'Accepts a same-day trip',
    offsets: { start: -3, end: -3 },
    outcome: 'accepted',
    scenario: 'TRIP-16: Trip can be up to 30 days long'
  },
  {
    title: 'Rejects a trip start date more than 365 days ago',
    offsets: { start: -366, end: -366 },
    outcome: 'departureError',
    expectedError: /365|year/i,
    scenario: 'TRIP-11: Date set off can be up to 365 days ago'
  },
  {
    title: 'Rejects a future trip start date',
    offsets: { start: 1, end: 1 },
    outcome: 'departureError',
    expectedError: 'Date you left for your trip must be today or in the past',
    scenario: 'TRIP-10: Date set off cannot be in the future'
  },
  {
    title: 'Rejects a trip longer than 30 days',
    offsets: { start: -40, end: -9 },
    outcome: 'returnError',
    expectedError: /30 days/i,
    scenario: 'TRIP-16: Trip can be up to 30 days long'
  },
  {
    title: 'Rejects an end date before the start date',
    offsets: { start: -5, end: -6 },
    outcome: 'returnError',
    expectedError: /before|earlier|after/i,
    scenario: 'TRIP-15: Date returned cannot be before the date I set off'
  },
  {
    title: 'Rejects a future trip end date',
    offsets: { start: 0, end: 1 },
    outcome: 'returnError',
    expectedError: 'Date you returned from your trip must be today or in the past',
    scenario: 'TRIP-14: Date returned cannot be in the future'
  }
];

const tripDateFieldAnchor = '#tripSameDate';

const expectDateValidationError = async (datePage: DateInputPage, expected: RegExp | string): Promise<void> => {
  await datePage.expectOnPage();
  await expect(datePage.errorSummary(), 'Error summary to be visible').toBeVisible();
  await expect(datePage.errorSummaryLink(), `Error summary link to contain "${expected}"`).toContainText(expected);
  await expect(datePage.errorMessage(), `Inline error message to contain "${expected}"`).toContainText(expected);
};

test.describe('Same-day trip question validation', () => {
  test(
    'Same-day trip question requires an answer before continuing',
    {
      tag: ['@ui', '@regression', '@tripDateValidation'],
      annotation: { type: 'Scenario', description: 'TRIP-04: I must answer the same-day question' }
    },
    async ({ createdRecords, catchRecordFlow, tripDatePage, departurePortPage, addPortPage }) => {
      void createdRecords;
      await test.step('I start a new catch record and reach the same-day trip question', async () => {
        await catchRecordFlow.startRecord(vessels.testVessel);
        await tripDatePage.expectOnPage();
      });

      await test.step('I continue without selecting Yes or No', async () => {
        await tripDatePage.clickSaveAndContinue();
        await tripDatePage.expectOnPage();
        await expect(
          tripDatePage.errorSummary(),
          `Error summary to contain ${errorMessages.tripDates.sameDayRequired}`
        ).toContainText(errorMessages.tripDates.sameDayRequired);
        await expect(
          tripDatePage.errorSummary().getByRole('link', { name: errorMessages.tripDates.sameDayRequired }),
          'Error summary link to target tripSameDate field'
        ).toHaveAttribute('href', tripDateFieldAnchor);
        await expect(
          tripDatePage.errorMessage(),
          `Inline error message to contain ${errorMessages.tripDates.sameDayRequired}`
        ).toContainText(errorMessages.tripDates.sameDayRequired);
      });

      await test.step('Selecting Yes after the error continues to departure port', async () => {
        await tripDatePage.selectSameDate(true);
        await tripDatePage.clickSaveAndContinue();
        await expect(
          departurePortPage.pageHeading().or(addPortPage.pageHeading()),
          'Departure port heading to be visible'
        ).toBeVisible();
      });
    }
  );
});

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

  for (const { title, offsets, outcome, expectedError, scenario } of validationCases) {
    test(
      title,
      {
        tag: ['@ui', '@regression', '@tripDateValidation'],
        annotation: { type: 'Scenario', description: scenario }
      },
      async ({ tripDepartureDatePage, tripReturnDatePage, departurePortPage, addPortPage }) => {
        const start = datePartsAtOffset(offsets.start, referenceDate);
        const end = datePartsAtOffset(offsets.end, referenceDate);

        await test.step('The user enters the departure date and continues', async () => {
          await tripDepartureDatePage.enterDate(start.day, start.month, start.year);
          await tripDepartureDatePage.clickSaveAndContinue();
        });

        if (outcome === 'departureError') {
          await test.step('Progression is prevented with a departure date validation error', async () => {
            await expectDateValidationError(tripDepartureDatePage, expectedError!);
          });
          return;
        }

        await test.step('The user enters the return date and continues', async () => {
          await tripReturnDatePage.enterDate(end.day, end.month, end.year);
          await tripReturnDatePage.clickSaveAndContinue();
        });

        if (outcome === 'returnError') {
          await test.step('Progression is prevented with a return date validation error', async () => {
            await expectDateValidationError(tripReturnDatePage, expectedError!);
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

  test(
    'Displays Day, Month and Year fields with example hint and supports Back to vessel selection',
    {
      tag: ['@ui', '@regression', '@tripDateValidation'],
      annotation: [
        { type: 'Scenario', description: 'TRIP-05: Back from the same-day question returns to the vessel question' },
        { type: 'Scenario', description: 'TRIP-06: Date set off question explains the format' }
      ]
    },
    async ({ tripDepartureDatePage, tripDatePage, selectVesselPage }) => {
      await test.step('Departure date page displays Day, Month and Year fields', async () => {
        await tripDepartureDatePage.expectOnPage();
        await expect(tripDepartureDatePage.dayInput(), 'Day input to be visible').toBeVisible();
        await expect(tripDepartureDatePage.monthInput(), 'Month input to be visible').toBeVisible();
        await expect(tripDepartureDatePage.yearInput(), 'Year input to be visible').toBeVisible();
        await expect(tripDepartureDatePage.hint().first(), 'Date hint to show example').toContainText(/For example/i);
      });

      await test.step('Back from same-day question returns to vessel selection with the vessel kept', async () => {
        await tripDepartureDatePage.common.backLink().click();
        await tripDatePage.expectOnPage();
        await tripDatePage.common.backLink().click();
        await selectVesselPage.expectOnPage();
        await expect(
          selectVesselPage.vesselRadio(vessels.testVessel),
          `Vessel ${vessels.testVessel} to remain selected`
        ).toBeChecked();
      });
    }
  );

  const missingDepartureCases = [
    {
      name: 'all fields empty',
      parts: () => ({ day: '', month: '', year: '' }),
      expected: errorMessages.tripDates.departureRequired
    },
    {
      name: 'day missing',
      parts: (valid: DateParts) => ({ ...valid, day: '' }),
      expected: errorMessages.tripDates.departureMissingDay
    },
    {
      name: 'month missing',
      parts: (valid: DateParts) => ({ ...valid, month: '' }),
      expected: errorMessages.tripDates.departureMissingMonth
    },
    {
      name: 'year missing',
      parts: (valid: DateParts) => ({ ...valid, year: '' }),
      expected: errorMessages.tripDates.departureMissingYear
    }
  ];

  for (const { name, parts, expected } of missingDepartureCases) {
    test(
      `Rejects incomplete departure date with ${name}`,
      {
        tag: ['@ui', '@regression', '@tripDateValidation'],
        annotation: { type: 'Scenario', description: 'TRIP-08: Date set off must be complete' }
      },
      async ({ tripDepartureDatePage }) => {
        const valid = datePartsAtOffset(-5, referenceDate);
        const { day, month, year } = parts(valid);
        await tripDepartureDatePage.enterDate(day, month, year);
        await tripDepartureDatePage.clickSaveAndContinue();
        await expectDateValidationError(tripDepartureDatePage, expected);
      }
    );
  }

  const invalidDateFormats = [
    { name: 'impossible calendar date', parts: (valid: DateParts) => ({ day: '31', month: '02', year: valid.year }) },
    { name: 'month out of range', parts: (valid: DateParts) => ({ day: '10', month: '13', year: valid.year }) },
    { name: 'non-numeric characters', parts: () => ({ day: 'aa', month: 'bb', year: 'cccc' }) },
    { name: 'two-digit year', parts: (valid: DateParts) => ({ day: '10', month: '11', year: valid.year.slice(-2) }) }
  ];

  for (const { name, parts } of invalidDateFormats) {
    test(
      `Rejects invalid departure date format (${name})`,
      {
        tag: ['@ui', '@regression', '@tripDateValidation'],
        annotation: { type: 'Scenario', description: 'TRIP-09: Date set off must be a real date' }
      },
      async ({ tripDepartureDatePage }) => {
        const valid = datePartsAtOffset(-5, referenceDate);
        const { day, month, year } = parts(valid);
        await tripDepartureDatePage.enterDate(day, month, year);
        await tripDepartureDatePage.clickSaveAndContinue();
        await expectDateValidationError(tripDepartureDatePage, errorMessages.tripDates.invalidFormat);
      }
    );
  }

  for (const { name, parts } of invalidDateFormats) {
    test(
      `Rejects invalid return date format (${name})`,
      {
        tag: ['@ui', '@regression', '@tripDateValidation'],
        annotation: { type: 'Scenario', description: 'TRIP-09: Date set off must be a real date' }
      },
      async ({ tripDepartureDatePage, tripReturnDatePage }) => {
        const validStart = datePartsAtOffset(-5, referenceDate);
        await tripDepartureDatePage.enterDate(validStart.day, validStart.month, validStart.year);
        await tripDepartureDatePage.clickSaveAndContinue();
        await tripReturnDatePage.expectOnPage();

        const { day, month, year } = parts(validStart);
        await tripReturnDatePage.enterDate(day, month, year);
        await tripReturnDatePage.clickSaveAndContinue();
        await expectDateValidationError(tripReturnDatePage, errorMessages.tripDates.returnInvalidFormat);
      }
    );
  }

  const missingReturnCases = [
    {
      name: 'all fields empty',
      parts: () => ({ day: '', month: '', year: '' }),
      pattern: /Enter the date you (left|returned)/i
    },
    { name: 'day missing', parts: (valid: DateParts) => ({ ...valid, day: '' }), pattern: /must include a day/i },
    { name: 'month missing', parts: (valid: DateParts) => ({ ...valid, month: '' }), pattern: /must include a month/i },
    { name: 'year missing', parts: (valid: DateParts) => ({ ...valid, year: '' }), pattern: /must include a year/i }
  ];

  for (const { name, parts, pattern } of missingReturnCases) {
    test(
      `Rejects return date with ${name}`,
      {
        tag: ['@ui', '@regression', '@tripDateValidation'],
        annotation: { type: 'Scenario', description: 'TRIP-13: Date returned must be complete' }
      },
      async ({ tripDepartureDatePage, tripReturnDatePage }) => {
        const validStart = datePartsAtOffset(-5, referenceDate);
        await tripDepartureDatePage.enterDate(validStart.day, validStart.month, validStart.year);
        await tripDepartureDatePage.clickSaveAndContinue();
        await tripReturnDatePage.expectOnPage();

        const { day, month, year } = parts(validStart);
        await tripReturnDatePage.enterDate(day, month, year);
        await tripReturnDatePage.clickSaveAndContinue();
        // Matches both departure and return wording while GAP-T01 is open
        await expectDateValidationError(tripReturnDatePage, pattern);
      }
    );
  }
});

test.describe('Changing same-day trip answer after entering multi-day dates', () => {
  test.use({
    testFavourites: { ports: [ports.first], gears: [gears.setLonglines.name], species: [catchSpecies.cod.name] },
    reuseExistingFavourites: true
  });

  test(
    'Switching from multi-day dates back to Yes records today for both dates on review',
    {
      tag: ['@ui', '@regression', '@tripDateValidation'],
      annotation: { type: 'Scenario', description: 'TRIP-18: Changing my answer to the same-day question' }
    },
    async ({
      createdRecords,
      accountFavourites,
      catchRecordFlow,
      tripDatePage,
      tripDepartureDatePage,
      tripReturnDatePage,
      departurePortPage,
      checkAnswersPage
    }) => {
      test.slow();
      const referenceDate = new Date();
      const port = accountFavourites.port(0);
      const gear = accountFavourites.gear(0);
      const species = accountFavourites.speciesCatch(0);

      await test.step('I enter multi-day trip dates and reach departure port', async () => {
        void createdRecords;
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterMultiDayTrip({
          departureDate: daysAgo(3, referenceDate),
          returnDate: daysAgo(2, referenceDate)
        });
      });

      await test.step('I go back to the same-day question and change my answer to Yes', async () => {
        await departurePortPage.common.backLink().click();
        await tripReturnDatePage.expectOnPage();
        await tripReturnDatePage.common.backLink().click();
        await tripDepartureDatePage.expectOnPage();
        await tripDepartureDatePage.common.backLink().click();
        await tripDatePage.expectOnPage();
        await tripDatePage.selectSameDate(true);
        await tripDatePage.clickSaveAndContinue();
      });

      await test.step('Check your details shows today for both Date left and Date returned', async () => {
        await catchRecordFlow.selectPorts(port, port);
        await catchRecordFlow.completeCatchToReview([{ gear, areaCode: areas.validCode, species: [species] }]);
        const todayText = reviewDate(daysAgo(0, referenceDate));
        await expect(
          checkAnswersPage.summaryValue(checkAnswers.summaryKeys.departureDate),
          `Date left to be ${todayText}`
        ).toHaveText(todayText);
        await expect(
          checkAnswersPage.summaryValue(checkAnswers.summaryKeys.returnDate),
          `Date returned to be ${todayText}`
        ).toHaveText(todayText);
      });
    }
  );
});
