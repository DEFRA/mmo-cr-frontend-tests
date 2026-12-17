/**
 * Resume, delete and keep separate unfinished (draft) catch records.
 * Traceability: UAT-19, UAT-20, UAT-28 (CRAR ticket TBC).
 *
 * @author Randhir Patel
 * @since 2026-11-17
 */
import { expect, test } from '../../../fixtures/commonfixture';
import {
  type CatchRecordData,
  type Favourites,
  type MultiDayCatchRecordData,
  daysAgo,
  recordsListDate,
  reviewDate
} from '../helpers/catchRecordFlow';
import {
  vessels,
  ports,
  gears,
  catchSpecies,
  checkAnswers,
  recordStatuses,
  errorMessages
} from '../../../test-data/testData';

const testFavourites: Favourites = {
  ports: [ports.first, ports.second],
  gears: [gears.setLonglines.name],
  species: [catchSpecies.cod.name]
};

test.describe('Unfinished Records', () => {
  test.use({ testFavourites, reuseExistingFavourites: true });

  let firstDraft: MultiDayCatchRecordData;
  let secondDraft: CatchRecordData;

  test.beforeEach(({ accountFavourites }) => {
    // Completing one or two drafts to review exceeds the default 30s test timeout
    test.slow();
    const departurePort = accountFavourites.port(0);
    const returnPort = accountFavourites.port(1);
    const gear = accountFavourites.gear(0);
    const species = accountFavourites.speciesCatch(0);
    firstDraft = {
      vesselName: vessels.testVessel,
      tripDates: { departureDate: daysAgo(2), returnDate: daysAgo(1) },
      departurePort,
      returnPort,
      gearCatches: [{ gear, species: [species] }]
    };
    secondDraft = {
      vesselName: vessels.testVessel,
      departurePort,
      returnPort: departurePort,
      gearCatches: [{ gear, species: [species] }]
    };
  });

  test(
    'Resume unfinished catch record',
    {
      tag: ['@ui', '@regression', '@draftRecords', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'DASH-08: Opening a draft lets me decide what to do with it' },
        { type: 'Scenario', description: 'DRAFT-01: Draft record page shows my two choices' },
        { type: 'Scenario', description: 'DRAFT-02: I can see which draft I am working on' },
        { type: 'Scenario', description: 'DRAFT-04: I can continue a draft with my answers kept' },
        { type: 'Scenario', description: 'DRAFT-05: I continue from where I left off' },
        { type: 'Scenario', description: 'E2E-03: A fisher leaves part way and finishes later' },
        { type: 'UAT', description: 'UAT-19' }
      ]
    },
    async ({
      createdRecords,
      accountFavourites,
      catchRecordFlow,
      recordsPage,
      draftRecordPage,
      checkAnswersPage,
      tripDatePage,
      navigationFlow
    }) => {
      const gear = accountFavourites.gear(0);
      const species = accountFavourites.speciesCatch(0);
      let reference = '';

      await test.step('I started a catch record', async () => {
        void createdRecords;
        reference = await catchRecordFlow.completeRecordToReview(firstDraft);
      });

      await test.step('I left it before completion', async () => {
        await navigationFlow.openRecords();
      });

      await test.step('I open the Unsent record', async () => {
        await recordsPage.openRecord(reference);
      });

      await test.step('I choose to complete it', async () => {
        await draftRecordPage.completeCatchRecordRadio().check();
        await draftRecordPage.clickSaveAndContinue();
      });

      await test.step('My previously entered information should be retained', async () => {
        await catchRecordFlow.continueSavedAnswersToReview();
        await expect(
          checkAnswersPage.summaryValue(checkAnswers.summaryKeys.departureDate),
          'Summary value to have text'
        ).toHaveText(reviewDate(firstDraft.tripDates.departureDate));
        await expect(
          checkAnswersPage.summaryValue(checkAnswers.summaryKeys.returnDate),
          'Summary value to have text'
        ).toHaveText(reviewDate(firstDraft.tripDates.returnDate));
        await expect(
          checkAnswersPage.summaryValue(checkAnswers.summaryKeys.departurePort),
          `Summary value to have text ${firstDraft.departurePort}`
        ).toHaveText(firstDraft.departurePort);
        await expect(
          checkAnswersPage.summaryValue(checkAnswers.summaryKeys.returnPort),
          `Summary value to have text ${firstDraft.returnPort}`
        ).toHaveText(firstDraft.returnPort);
        await expect(
          checkAnswersPage.speciesSummaryValue(species.name, gear.name, checkAnswers.summaryKeys.weightRetained),
          'Species summary value to have text'
        ).toHaveText(species.weight);
      });

      // The service resumes at the trip-date question with the earlier answer selected (OQ-17)
      await test.step('I should continue from the appropriate point', async () => {
        await navigationFlow.openRecords();
        await recordsPage.openRecord(reference);
        await draftRecordPage.completeCatchRecordRadio().check();
        await draftRecordPage.clickSaveAndContinue();
        await tripDatePage.expectOnPage();
        await expect(tripDatePage.pageHeading(), `Page heading to contain text ${reference}`).toContainText(reference);
        await expect(tripDatePage.noRadio(), 'No radio to be checked').toBeChecked();
      });
    }
  );

  test(
    'Delete unwanted draft',
    {
      tag: ['@ui', '@regression', '@draftRecords', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'DRAFT-08: I can delete a draft I no longer need' },
        { type: 'Scenario', description: 'E2E-05: A fisher deletes a draft they no longer need' },
        { type: 'UAT', description: 'UAT-20' }
      ]
    },
    async ({ createdRecords, catchRecordFlow, recordsPage, draftRecordPage, navigationFlow }) => {
      let reference = '';

      await test.step('I have an Unsent catch record', async () => {
        void createdRecords;
        reference = await catchRecordFlow.completeRecordToReview(firstDraft);
        await navigationFlow.openRecords();
      });

      await test.step('I open the record', async () => {
        await recordsPage.openRecord(reference);
      });

      await test.step('I choose to delete it', async () => {
        await draftRecordPage.deleteCatchRecordRadio().check();
      });

      await test.step('I confirm the deletion', async () => {
        await draftRecordPage.clickSaveAndContinue();
      });

      await test.step('The draft should be removed', async () => {
        await recordsPage.expectOnPage();
        await expect(recordsPage.recordRow(reference), 'Record row to have count').toHaveCount(0);
      });

      await test.step('It should no longer appear in my catch records', async () => {
        await recordsPage.reload();
        await expect(recordsPage.recordRow(reference), 'Record row to have count').toHaveCount(0);
      });
    }
  );

  test(
    'Multiple drafts remain independent',
    {
      tag: ['@ui', '@regression', '@draftRecords', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'DRAFT-02: I can see which draft I am working on' },
        { type: 'Scenario', description: 'DRAFT-06: Opening one draft does not change another' },
        { type: 'Scenario', description: 'E2E-06: Several drafts are kept separate' },
        { type: 'UAT', description: 'UAT-28' }
      ]
    },
    async ({
      createdRecords,
      catchRecordFlow,
      recordsPage,
      draftRecordPage,
      tripDatePage,
      checkAnswersPage,
      navigationFlow
    }) => {
      const secondDraftTripEnd = daysAgo(0);
      let firstReference = '';
      let secondReference = '';

      await test.step('I have multiple Unsent catch records', async () => {
        void createdRecords;
        firstReference = await catchRecordFlow.completeRecordToReview(firstDraft);
        secondReference = await catchRecordFlow.completeRecordToReview(secondDraft);
        await navigationFlow.openRecords();
      });

      await test.step('I open one Unsent record', async () => {
        await recordsPage.openRecord(firstReference);
        await draftRecordPage.completeCatchRecordRadio().check();
        await draftRecordPage.clickSaveAndContinue();
      });

      await test.step('Only the information for that record should be displayed', async () => {
        await expect(tripDatePage.pageHeading(), `Page heading to contain text ${firstReference}`).toContainText(
          firstReference
        );
        await expect(
          tripDatePage.pageHeading(),
          `Page heading not to contain text ${secondReference}`
        ).not.toContainText(secondReference);
        await catchRecordFlow.continueSavedAnswersToReview();
        await expect(
          checkAnswersPage.summaryValue(checkAnswers.summaryKeys.returnDate),
          'Summary value to have text'
        ).toHaveText(reviewDate(firstDraft.tripDates.returnDate));
        await expect(
          checkAnswersPage.summaryValue(checkAnswers.summaryKeys.returnPort),
          `Summary value to have text ${firstDraft.returnPort}`
        ).toHaveText(firstDraft.returnPort);
      });

      await test.step('The other records should remain unchanged', async () => {
        await navigationFlow.openRecords();
        await expect(
          recordsPage.recordStatus(secondReference),
          `Record status to have text ${recordStatuses.draft}`
        ).toHaveText(recordStatuses.draft);
        await expect(recordsPage.recordRow(secondReference), 'Record row to contain text').toContainText(
          recordsListDate(secondDraftTripEnd)
        );
      });
    }
  );

  test(
    'Draft action selection is required and Back returns to catch records without changing the draft',
    {
      tag: ['@ui', '@regression', '@draftRecords', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'DRAFT-03: I must choose an option' },
        { type: 'Scenario', description: 'DRAFT-12: Back link returns me to my catch records' }
      ]
    },
    async ({ createdRecords, catchRecordFlow, recordsPage, draftRecordPage, navigationFlow }) => {
      let reference = '';

      await test.step('I have a draft catch record', async () => {
        void createdRecords;
        reference = await catchRecordFlow.startRecord(vessels.testVessel);
        await navigationFlow.openRecords();
      });

      await test.step('I open the draft and submit without choosing an option', async () => {
        await recordsPage.openRecord(reference);
        await draftRecordPage.expectOnPage();
        await draftRecordPage.clickSaveAndContinue();
      });

      await test.step('I should be told to select what I want to do with the draft', async () => {
        await draftRecordPage.expectOnPage();
        await expect(
          draftRecordPage.errorSummary(),
          `Error summary to contain ${errorMessages.draftRecord.selectionRequired}`
        ).toContainText(errorMessages.draftRecord.selectionRequired);
        await expect(
          draftRecordPage.errorSummary().getByRole('link', { name: errorMessages.draftRecord.selectionRequired }),
          'Error summary link to target draftAction field'
        ).toHaveAttribute('href', '#draftAction');
        await expect(
          draftRecordPage.errorMessage(),
          `Inline error message to contain ${errorMessages.draftRecord.selectionRequired}`
        ).toContainText(errorMessages.draftRecord.selectionRequired);
      });

      await test.step('Selecting Back returns to catch records with the draft unchanged', async () => {
        await draftRecordPage.common.backLink().click();
        await recordsPage.expectOnPage();
        await expect(
          recordsPage.recordStatus(reference),
          `Draft ${reference} status to remain ${recordStatuses.draft}`
        ).toHaveText(recordStatuses.draft);
      });
    }
  );

  test(
    'Selecting an option after the inline validation error resumes the draft',
    {
      tag: ['@ui', '@regression', '@draftRecords', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'DRAFT-03: I must choose an option' },
        { type: 'Scenario', description: 'DRAFT-04: I can continue a draft with my answers kept' }
      ]
    },
    async ({ createdRecords, catchRecordFlow, recordsPage, draftRecordPage, tripDatePage, navigationFlow }) => {
      let reference = '';

      await test.step('I have a draft catch record', async () => {
        void createdRecords;
        reference = await catchRecordFlow.startRecord(vessels.testVessel);
        await navigationFlow.openRecords();
      });

      await test.step('I open the draft and submit without choosing an option', async () => {
        await recordsPage.openRecord(reference);
        await draftRecordPage.expectOnPage();
        await draftRecordPage.clickSaveAndContinue();
        await expect(
          draftRecordPage.errorMessage(),
          `Inline error message to contain ${errorMessages.draftRecord.selectionRequired}`
        ).toContainText(errorMessages.draftRecord.selectionRequired);
      });

      await test.step('I select Complete catch record and continue to trip date', async () => {
        await draftRecordPage.completeCatchRecordRadio().check();
        await draftRecordPage.clickSaveAndContinue();
        await tripDatePage.expectOnPage();
        await expect(tripDatePage.pageHeading(), `Page heading to contain ${reference}`).toContainText(reference);
      });
    }
  );

  test(
    'Trip dates and both ports are preserved when leaving a partial draft after port selection',
    {
      tag: ['@ui', '@regression', '@draftRecords', '@tripDetails', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'DRAFT-04: I can continue a draft with my answers kept' },
        { type: 'Scenario', description: 'TRIP-19: My trip dates are kept when I return to the record' },
        { type: 'Scenario', description: 'DEP-14: My departure port is kept when I return to the record' },
        { type: 'Scenario', description: 'RET-15: Trip details are saved once both ports are chosen' }
      ]
    },
    async ({
      createdRecords,
      catchRecordFlow,
      recordsPage,
      draftRecordPage,
      tripDatePage,
      tripDepartureDatePage,
      tripReturnDatePage,
      departurePortPage,
      returnPortPage,
      navigationFlow
    }) => {
      let reference = '';

      await test.step('I enter trip dates and both ports then leave the draft', async () => {
        void createdRecords;
        reference = await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterMultiDayTrip(firstDraft.tripDates);
        await catchRecordFlow.selectPorts(firstDraft.departurePort, firstDraft.returnPort);
        await navigationFlow.openRecords();
      });

      await test.step('The dashboard shows the trip end date for the draft', async () => {
        await expect(recordsPage.recordRow(reference), 'Draft row to show trip end date').toContainText(
          recordsListDate(firstDraft.tripDates.returnDate)
        );
      });

      await test.step('Resuming the draft retains the trip dates and ports', async () => {
        await recordsPage.openRecord(reference);
        await draftRecordPage.completeCatchRecordRadio().check();
        await draftRecordPage.clickSaveAndContinue();
        await tripDatePage.expectOnPage();
        await expect(tripDatePage.noRadio(), 'Multi-day trip radio to remain selected').toBeChecked();
        await tripDatePage.clickSaveAndContinue();
        await tripDepartureDatePage.expectOnPage();
        await tripDepartureDatePage.clickSaveAndContinue();
        await tripReturnDatePage.expectOnPage();
        await tripReturnDatePage.clickSaveAndContinue();
        await departurePortPage.expectOnPage();
        await expect(
          departurePortPage.portRadio(firstDraft.departurePort),
          `Departure port ${firstDraft.departurePort} to remain checked`
        ).toBeChecked();
        await departurePortPage.clickSaveAndContinue();
        await returnPortPage.expectOnPage();
        await expect(
          returnPortPage.portRadio(firstDraft.returnPort),
          `Return port ${firstDraft.returnPort} to remain checked`
        ).toBeChecked();
      });
    }
  );
});
