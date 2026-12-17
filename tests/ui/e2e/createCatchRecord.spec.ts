/**
 * Create and submit same-day and multi-day catch records end to end.
 * Traceability: UAT-04, UAT-05 (CRAR ticket TBC).
 *
 * @author Randhir Patel
 * @since 2026-11-17
 */
import { expect, test } from '../../../fixtures/commonfixture';
import {
  type Favourites,
  type GearCatch,
  type TripDates,
  daysAgo,
  recordReferencePattern,
  recordsListDate
} from '../helpers/catchRecordFlow';
import { vessels, ports, gears, catchSpecies, recordStatuses, errorMessages } from '../../../test-data/testData';

const testFavourites: Favourites = {
  ports: [ports.third, ports.fourth],
  gears: [gears.setLonglines.name, gears.trollingLines.name],
  species: [catchSpecies.cod.name, catchSpecies.mackerel.name]
};

type TripScenario = {
  tripType: string;
  uat: string;
  scenario: string;
  multiDayOffsets?: { departure: number; return: number };
  tripStepTitle: string;
};

const tripScenarios: TripScenario[] = [
  {
    tripType: 'same-day',
    uat: 'UAT-04',
    scenario:
      'VES-01: Vessel question shows the vessels I can record for; VES-02: I can choose my vessel and continue; VES-10: Choosing a vessel creates a draft with a reference; VES-11: Record reference has the agreed format; CYR-03: A same-day trip shows the same date for leaving and returning; CONF-01: I am told my record has been submitted; CONF-03: Same-day and multi-day trips are both submitted; E2E-01: A fisher records and submits a same-day trip',
    tripStepTitle: 'My trip started and finished today'
  },
  {
    tripType: 'multi-day',
    uat: 'UAT-05',
    scenario:
      'VES-01: Vessel question shows the vessels I can record for; VES-02: I can choose my vessel and continue; VES-10: Choosing a vessel creates a draft with a reference; VES-11: Record reference has the agreed format; CONF-01: I am told my record has been submitted; CONF-03: Same-day and multi-day trips are both submitted',
    // Departure two days ago, return yesterday
    multiDayOffsets: { departure: 2, return: 1 },
    tripStepTitle: 'My trip did not start and finish today'
  }
];

test.describe('Create Catch Record', () => {
  test.use({ testFavourites, reuseExistingFavourites: true });

  test.beforeEach(() => {
    test.slow();
  });

  for (const { tripType, uat, scenario, multiDayOffsets, tripStepTitle } of tripScenarios) {
    test(
      `Submit a ${tripType} trip`,
      {
        tag: ['@ui', '@smoke', '@createCatchRecord', '@e2e'],
        annotation: [
          { type: 'Scenario', description: scenario },
          { type: 'UAT', description: uat }
        ]
      },
      async ({
        createdRecords,
        accountFavourites,
        catchRecordFlow,
        checkAnswersPage,
        confirmationPage,
        recordsPage,
        submittedRecordPage,
        navigationFlow
      }) => {
        const departurePort = accountFavourites.port(0);
        const returnPort = accountFavourites.port(1);
        const gear = accountFavourites.gear(0);
        const species = accountFavourites.speciesCatch(0);
        const gearCatches: GearCatch[] = [{ gear, species: [species] }];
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
        });

        await test.step('I enter the trip dates', async () => {
          if (resolvedTripDates) {
            await catchRecordFlow.enterMultiDayTrip(resolvedTripDates);
          } else {
            await catchRecordFlow.enterSameDayTrip();
          }
        });

        await test.step('I enter ports and catch details', async () => {
          await catchRecordFlow.selectPorts(departurePort, returnPort);
          await catchRecordFlow.completeCatchToReview(gearCatches);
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

  test(
    'Submit a multi-day trip with two gears and catch not landed end to end',
    {
      tag: ['@ui', '@regression', '@createCatchRecord', '@e2e'],
      annotation: {
        type: 'Scenario',
        description: 'E2E-02: A fisher submits a multi-day trip with two gears and catch not landed'
      }
    },
    async ({
      createdRecords,
      accountFavourites,
      catchRecordFlow,
      catchNotLandedPage,
      speciesNotLandedPage,
      checkAnswersPage,
      confirmationPage,
      navigationFlow,
      recordsPage,
      submittedRecordPage
    }) => {
      void createdRecords;
      const referenceDate = new Date();
      const departurePort = accountFavourites.port(0);
      const returnPort = accountFavourites.port(1);
      const firstGear = accountFavourites.gear(0);
      const secondGear = accountFavourites.gear(1);
      const cod = accountFavourites.speciesCatch(0);
      const mackerel = { ...accountFavourites.speciesCatch(1), weight: catchSpecies.mackerel.weight };
      let reference = '';

      await test.step('I create a multi-day catch record with two gears and species weights', async () => {
        reference = await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterMultiDayTrip({
          departureDate: daysAgo(2, referenceDate),
          returnDate: daysAgo(1, referenceDate)
        });
        await catchRecordFlow.selectPorts(departurePort, returnPort);
        await catchRecordFlow.selectGears([firstGear, secondGear]);
        await catchRecordFlow.enterCatchDetailsForEachGear([
          { gear: firstGear, species: [cod] },
          { gear: secondGear, species: [mackerel] }
        ]);
      });

      await test.step('I record catch kept onboard and submit the record', async () => {
        await catchNotLandedPage.selectCatchNotLanded(true);
        await catchNotLandedPage.clickSaveAndContinue();
        await speciesNotLandedPage.selectSpecies(cod.name);
        await speciesNotLandedPage.enterWeightKeptOnboardFor(cod.code, catchSpecies.weights.keptOnboard);
        await speciesNotLandedPage.clickSaveAndContinue();
        await checkAnswersPage.expectOnPage();
        await checkAnswersPage.clickAcceptAndSubmit();
        await confirmationPage.expectOnPage();
      });

      await test.step('The submitted record shows both gears, species, weights and catch kept onboard', async () => {
        await navigationFlow.openRecords();
        await expect(recordsPage.recordStatus(reference), `Record status to be ${recordStatuses.submitted}`).toHaveText(
          recordStatuses.submitted
        );
        await recordsPage.openRecord(reference);
        await submittedRecordPage.expectOnPage();
        await expect(submittedRecordPage.mainContent(), `Shows ${firstGear.name}`).toContainText(firstGear.name);
        await expect(submittedRecordPage.mainContent(), `Shows ${secondGear.name}`).toContainText(secondGear.name);
        await expect(submittedRecordPage.mainContent(), `Shows ${cod.name}`).toContainText(cod.name);
        await expect(submittedRecordPage.mainContent(), `Shows ${mackerel.name}`).toContainText(mackerel.name);
        await expect(
          submittedRecordPage.mainContent(),
          `Shows kept onboard weight ${catchSpecies.weights.keptOnboard}`
        ).toContainText(catchSpecies.weights.keptOnboard);
      });
    }
  );

  test.describe('Multi-vessel account selection', () => {
    test.use({ testFavourites, reuseExistingFavourites: true });

    // UNVERIFIED (OQ-G7): requires a test account linked to more than one vessel and secondaryVessel in testData.ts
    test.fixme(
      'Create a catch record for one of several vessels',
      {
        tag: ['@ui', '@regression', '@createCatchRecord', '@e2e'],
        annotation: [
          { type: 'Scenario', description: 'VES-01: Vessel question shows the vessels I can record for' },
          { type: 'Scenario', description: 'VES-02: I can choose my vessel and continue' }
        ]
      },
      async ({
        createdRecords,
        accountFavourites,
        navigationFlow,
        recordsPage,
        selectVesselPage,
        tripDatePage,
        catchRecordFlow,
        checkAnswersPage,
        confirmationPage,
        submittedRecordPage
      }) => {
        void createdRecords;
        let reference = '';
        const selectedVessel = vessels.testVessel;

        await test.step('My account is linked to more than one vessel', async () => {
          await navigationFlow.openRecords();
        });

        await test.step('I create a new catch record', async () => {
          await recordsPage.createNewRecordButton().click();
          await selectVesselPage.expectOnPage();
        });

        await test.step('I select a vessel', async () => {
          await selectVesselPage.selectVessel(selectedVessel);
          await selectVesselPage.clickSaveAndContinue();
          await tripDatePage.expectOnPage();
          reference = await tripDatePage.getRecordReference();
        });

        await test.step('I complete and submit the record', async () => {
          await catchRecordFlow.enterSameDayTrip();
          await catchRecordFlow.selectPorts(accountFavourites.port(0), accountFavourites.port(1));
          await catchRecordFlow.completeCatchToReview([
            { gear: accountFavourites.gear(0), species: [accountFavourites.speciesCatch(0)] }
          ]);
          await checkAnswersPage.clickAcceptAndSubmit();
          await confirmationPage.expectOnPage();
        });

        await test.step('The submitted record should show the selected vessel', async () => {
          await navigationFlow.openRecords();
          await recordsPage.openRecord(reference);
          await expect(
            submittedRecordPage.pageHeading(),
            `Submitted record heading to include ${selectedVessel}`
          ).toContainText(selectedVessel);
        });
      }
    );
  });

  test.describe('Select vessel validation and navigation', () => {
    test(
      'Vessel selection is required and leaving via Back creates no draft',
      {
        tag: ['@ui', '@regression', '@createCatchRecord', '@e2e'],
        annotation: [
          { type: 'Scenario', description: 'VES-03: I must choose a vessel' },
          { type: 'Scenario', description: 'VES-12: Leaving before choosing a vessel does not create a record' }
        ]
      },
      async ({ createdRecords, navigationFlow, recordsPage, selectVesselPage }) => {
        void createdRecords;
        let initialRowCount = 0;

        await test.step('I open Create a new catch record from the dashboard', async () => {
          await navigationFlow.openRecords();
          initialRowCount =
            (await recordsPage.catchRecordsTable().count()) > 0 ? await recordsPage.recordRows().count() : 0;
          await recordsPage.createNewRecordButton().click();
          await selectVesselPage.expectOnPage();
        });

        await test.step('I continue without selecting a vessel', async () => {
          await selectVesselPage.clickSaveAndContinue();
          await selectVesselPage.expectOnPage();
          await expect(
            selectVesselPage.errorSummary(),
            `Error summary to contain ${errorMessages.selectVessel.vesselRequired}`
          ).toContainText(errorMessages.selectVessel.vesselRequired);
          await expect(
            selectVesselPage.errorSummary().getByRole('link', { name: errorMessages.selectVessel.vesselRequired }),
            'Error summary link to target vessel field'
          ).toHaveAttribute('href', '#vesselId');
          await expect(
            selectVesselPage.errorMessage(),
            `Inline error message to contain ${errorMessages.selectVessel.vesselRequired}`
          ).toContainText(errorMessages.selectVessel.vesselRequired);
        });

        await test.step('I select Back without choosing a vessel and no draft is created', async () => {
          await selectVesselPage.common.backLink().click();
          await recordsPage.expectOnPage();
          const currentRowCount =
            (await recordsPage.catchRecordsTable().count()) > 0 ? await recordsPage.recordRows().count() : 0;
          expect(currentRowCount, 'No new draft record should be created').toBe(initialRowCount);
        });
      }
    );

    test(
      'Selecting a vessel after the inline validation error continues to trip date',
      {
        tag: ['@ui', '@regression', '@createCatchRecord', '@e2e'],
        annotation: [
          { type: 'Scenario', description: 'VES-02: I can choose my vessel and continue' },
          { type: 'Scenario', description: 'VES-03: I must choose a vessel' }
        ]
      },
      async ({ createdRecords, navigationFlow, recordsPage, selectVesselPage, tripDatePage }) => {
        await test.step('I attempt to continue from Select vessel without choosing a vessel', async () => {
          await navigationFlow.openRecords();
          await recordsPage.createNewRecordButton().click();
          await selectVesselPage.expectOnPage();
          await selectVesselPage.clickSaveAndContinue();
          await expect(
            selectVesselPage.errorMessage(),
            `Inline error message to contain ${errorMessages.selectVessel.vesselRequired}`
          ).toContainText(errorMessages.selectVessel.vesselRequired);
        });

        await test.step(`I select "${vessels.testVessel}" and continue to trip date`, async () => {
          await selectVesselPage.selectVessel(vessels.testVessel);
          await selectVesselPage.clickSaveAndContinue();
          await tripDatePage.expectOnPage();
          createdRecords.push(await tripDatePage.getRecordReference());
        });
      }
    );

    test(
      'Only one vessel can be chosen',
      {
        tag: ['@ui', '@regression', '@createCatchRecord', '@e2e'],
        annotation: { type: 'Scenario', description: 'VES-04: Only one vessel can be chosen' }
      },
      async ({ createdRecords, navigationFlow, recordsPage, selectVesselPage }) => {
        void createdRecords;
        let vesselNames: string[] = [];

        await test.step('I am linked to more than one vessel', async () => {
          await navigationFlow.openRecords();
          await recordsPage.createNewRecordButton().click();
          await selectVesselPage.expectOnPage();
          vesselNames = await selectVesselPage.getVesselNames();
          test.skip(vesselNames.length < 2, 'Test account must be linked to at least two vessels');
        });

        await test.step('I select one vessel and then another', async () => {
          await selectVesselPage.selectVessel(vesselNames[0]!);
          await selectVesselPage.selectVessel(vesselNames[1]!);
        });

        await test.step('Only the last vessel I selected should be chosen', async () => {
          await expect(selectVesselPage.vesselRadio(vesselNames[1]!), `${vesselNames[1]} to be selected`).toBeChecked();
          await expect(
            selectVesselPage.vesselRadio(vesselNames[0]!),
            `${vesselNames[0]} not to be selected`
          ).not.toBeChecked();
        });
      }
    );

    test(
      'Only vessels I am linked to are offered',
      {
        tag: ['@ui', '@regression', '@createCatchRecord', '@e2e'],
        annotation: { type: 'Scenario', description: 'VES-05: Only vessels I am linked to are offered' }
      },
      async ({ createdRecords, navigationFlow, accountPage, recordsPage, selectVesselPage }) => {
        void createdRecords;
        let accountVessels: string[] = [];

        await test.step('I am linked to some vessels in "Your account"', async () => {
          await navigationFlow.openRecords();
          await navigationFlow.openAccount();
          accountVessels = await accountPage.getVesselNames();
        });

        await test.step('I am asked "Which vessel did you use?"', async () => {
          await navigationFlow.openRecords();
          await recordsPage.createNewRecordButton().click();
          await selectVesselPage.expectOnPage();
        });

        await test.step("I should only see the vessels listed in my account's vessel details", async () => {
          expect(accountVessels.length, 'Account to list at least one vessel').toBeGreaterThan(0);
          const displayedVessels = await selectVesselPage.getVesselNames();
          expect(displayedVessels.sort(), `Vessel options to be ${accountVessels.join(', ')}`).toEqual(
            [...accountVessels].sort()
          );
        });
      }
    );

    test(
      'Vessels are listed in alphabetical order',
      {
        tag: ['@ui', '@regression', '@createCatchRecord', '@e2e'],
        annotation: { type: 'Scenario', description: 'VES-09: Vessels are listed in a clear order' }
      },
      async ({ createdRecords, navigationFlow, recordsPage, selectVesselPage }) => {
        void createdRecords;

        await test.step('I open "Which vessel did you use?"', async () => {
          await navigationFlow.openRecords();
          await recordsPage.createNewRecordButton().click();
          await selectVesselPage.expectOnPage();
        });

        await test.step('The vessels should be listed in alphabetical order', async () => {
          const displayedVessels = await selectVesselPage.getVesselNames();
          expect(displayedVessels.length, 'At least one vessel option to be listed').toBeGreaterThan(0);
          const alphabetical = [...displayedVessels].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
          expect(displayedVessels, `Vessels to be listed alphabetically as ${alphabetical.join(', ')}`).toEqual(
            alphabetical
          );
        });
      }
    );

    test(
      'Vessel error takes me to the first vessel option',
      {
        tag: ['@ui', '@regression', '@createCatchRecord', '@e2e', '@accessibility'],
        annotation: { type: 'Scenario', description: 'VES-16: Vessel question meets accessibility standards' }
      },
      async ({ createdRecords, navigationFlow, recordsPage, selectVesselPage }) => {
        void createdRecords;

        await test.step('I am on "Which vessel did you use?"', async () => {
          await navigationFlow.openRecords();
          await recordsPage.createNewRecordButton().click();
          await selectVesselPage.expectOnPage();
        });

        await test.step('I select "Save and continue" without choosing a vessel', async () => {
          await selectVesselPage.clickSaveAndContinue();
        });

        await test.step('I select the error in the error summary', async () => {
          await selectVesselPage.errorSummaryLinks().first().click();
        });

        await test.step('The first vessel option should be focused', async () => {
          await expect(selectVesselPage.vesselRadios().first(), 'First vessel option to be focused').toBeFocused();
        });
      }
    );

    test(
      'Cannot change vessel after a draft has been created',
      {
        tag: ['@ui', '@regression', '@createCatchRecord', '@e2e'],
        annotation: { type: 'Scenario', description: 'VES-13: Changing the vessel does not create a second record' }
      },
      async ({ createdRecords, catchRecordFlow, selectVesselPage, tripDatePage }) => {
        await test.step('I select a vessel to create a draft', async () => {
          void createdRecords;
          await catchRecordFlow.startRecord(vessels.testVessel);
          await tripDatePage.expectOnPage();
        });

        await test.step('I go back to Select vessel', async () => {
          await tripDatePage.common.backLink().click();
          await selectVesselPage.expectOnPage();
        });

        await test.step('Attempting to choose a different vessel is blocked', async () => {
          const radios = selectVesselPage.vesselRadios();
          const count = await radios.count();
          test.skip(count < 2, 'Test account must be linked to at least two vessels to verify vessel switching');
          for (let i = 0; i < count; i++) {
            const radio = radios.nth(i);
            if (!(await radio.isChecked())) {
              await radio.check();
              break;
            }
          }
          await selectVesselPage.clickSaveAndContinue();
          await expect(
            selectVesselPage.errorSummary(),
            `Error summary to contain ${errorMessages.selectVessel.cannotChangeVessel}`
          ).toContainText(errorMessages.selectVessel.cannotChangeVessel);
        });
      }
    );
  });
});
