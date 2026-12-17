/**
 * Submit a completed catch record, enforce declaration confirmation, and prevent duplicate submission on Back.
 * Traceability: UAT-15 (G2), UAT-16 (G3), G14 (CRAR ticket TBC).
 *
 * @author Randhir Patel
 * @since 2026-11-17
 */
import { expect, test } from '../../../fixtures/commonfixture';
import {
  type CatchRecordData,
  type Favourites,
  recordReferencePattern,
  type ResolvedFavourites
} from '../helpers/catchRecordFlow';
import { areas, catchSpecies, gears, ports, recordStatuses, vessels } from '../../../test-data/testData';

const testFavourites: Favourites = {
  ports: [ports.first],
  gears: [gears.setLonglines.name],
  species: [catchSpecies.cod.name]
};

const buildReviewRecord = (accountFavourites: ResolvedFavourites): CatchRecordData => ({
  vesselName: vessels.testVessel,
  departurePort: accountFavourites.port(0),
  returnPort: accountFavourites.port(0),
  gearCatches: [
    {
      gear: accountFavourites.gear(0),
      areaCode: areas.validCode,
      species: [accountFavourites.speciesCatch(0)]
    }
  ]
});

test.describe('Submit Catch Record', () => {
  test.use({ testFavourites, reuseExistingFavourites: true });

  test(
    'Confirm and submit completed record',
    {
      tag: ['@ui', '@regression', '@submitCatchRecord', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'CYR-19: I submit my completed record' },
        { type: 'Scenario', description: 'CONF-01: I am told my record has been submitted' },
        { type: 'Scenario', description: 'CONF-03: Same-day and multi-day trips are both submitted' },
        { type: 'Scenario', description: 'CONF-12: A submitted record is no longer a draft' },
        { type: 'UAT', description: 'UAT-15' }
      ]
    },
    async ({
      createdRecords,
      accountFavourites,
      catchRecordFlow,
      checkAnswersPage,
      confirmationPage,
      navigationFlow,
      recordsPage,
      submittedRecordPage
    }) => {
      void createdRecords;
      const reviewRecord = buildReviewRecord(accountFavourites);
      let reference = '';

      await test.step('I have reviewed my completed catch record', async () => {
        reference = await catchRecordFlow.completeRecordToReview(reviewRecord);
        await checkAnswersPage.expectOnPage();
      });

      await test.step('I accept the declaration and submit the record', async () => {
        await checkAnswersPage.clickAcceptAndSubmit();
      });

      await test.step('The submission should succeed', async () => {
        await confirmationPage.expectOnPage();
      });

      await test.step('I should see a confirmation message', async () => {
        await expect(confirmationPage.pageHeading(), 'Confirmation heading to be visible').toBeVisible();
      });

      await test.step('I should receive a catch record reference', async () => {
        expect(reference, `Reference to match ${recordReferencePattern}`).toMatch(recordReferencePattern);
        await navigationFlow.openRecords();
        await recordsPage.openRecord(reference);
        await expect(submittedRecordPage.recordReference(), `Record reference to have text ${reference}`).toHaveText(
          reference
        );
      });

      await test.step('The record should be shown as Submitted in my catch records', async () => {
        await navigationFlow.openRecords();
        await expect(
          recordsPage.recordStatus(reference),
          `Record status to have text ${recordStatuses.submitted}`
        ).toHaveText(recordStatuses.submitted);
      });
    }
  );

  test(
    'Cannot submit without confirming the declaration',
    {
      tag: ['@ui', '@regression', '@submitCatchRecord', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'CYR-18: I see the declaration before submitting' },
        { type: 'UAT', description: 'UAT-16' }
      ]
    },
    async ({ createdRecords, accountFavourites, catchRecordFlow, checkAnswersPage, confirmationPage }) => {
      void createdRecords;
      const reviewRecord = buildReviewRecord(accountFavourites);

      await test.step('I have reviewed my completed catch record', async () => {
        await catchRecordFlow.completeRecordToReview(reviewRecord);
        await checkAnswersPage.expectOnPage();
      });

      await test.step('I submit without confirming that the information is complete and accurate', async () => {
        await checkAnswersPage.submitButton().click();
      });

      await test.step('The record should not be submitted', async () => {
        await checkAnswersPage.expectOnPage();
        await expect(confirmationPage.pageHeading(), 'Confirmation heading to remain hidden').toBeHidden();
      });

      await test.step('I should be told that I must confirm the declaration', async () => {
        await expect(checkAnswersPage.errorSummary(), 'Declaration error summary to be visible').toBeVisible();
      });
    }
  );

  test(
    'Going back after submitting does not create a duplicate',
    {
      tag: ['@ui', '@regression', '@submitCatchRecord', '@e2e'],
      annotation: [
        {
          type: 'Scenario',
          description: 'CYR-22: A submitted record cannot be submitted again from my browser history'
        },
        { type: 'Scenario', description: 'CONF-09: Back does not let me submit the record again' }
      ]
    },
    async ({
      createdRecords,
      accountFavourites,
      catchRecordFlow,
      checkAnswersPage,
      confirmationPage,
      navigationFlow,
      recordsPage
    }) => {
      void createdRecords;
      const reviewRecord = buildReviewRecord(accountFavourites);
      let reference = '';

      await test.step('I have submitted a catch record', async () => {
        reference = await catchRecordFlow.completeRecordToReview(reviewRecord);
        await checkAnswersPage.clickAcceptAndSubmit();
        await confirmationPage.expectOnPage();
      });

      await test.step('I go back in the browser', async () => {
        await confirmationPage.goBack();
      });

      await test.step('I attempt to submit again', async () => {
        if (await checkAnswersPage.submitButton().isVisible()) {
          await checkAnswersPage.clickAcceptAndSubmit();
        }
      });

      await test.step('No duplicate record should be created', async () => {
        await navigationFlow.openRecords();
      });

      await test.step('My catch records should show the record once', async () => {
        await expect(recordsPage.recordRow(reference), `Record ${reference} to appear once`).toHaveCount(1);
      });
    }
  );

  test(
    'Double-clicking Accept and submit trip details submits only one record',
    {
      tag: ['@ui', '@regression', '@submitCatchRecord', '@e2e'],
      annotation: { type: 'Scenario', description: 'CYR-21: Selecting submit twice sends one record' }
    },
    async ({
      createdRecords,
      accountFavourites,
      catchRecordFlow,
      checkAnswersPage,
      confirmationPage,
      navigationFlow,
      recordsPage
    }) => {
      void createdRecords;
      let reference = '';

      await test.step('I have reviewed my completed catch record', async () => {
        reference = await catchRecordFlow.completeRecordToReview(buildReviewRecord(accountFavourites));
        await checkAnswersPage.expectOnPage();
      });

      await test.step('I double-click Accept and submit trip details', async () => {
        await checkAnswersPage.submitButton().dblclick();
        await confirmationPage.expectOnPage();
      });

      await test.step('Only one record appears in my catch records', async () => {
        await navigationFlow.openRecords();
        await expect(recordsPage.recordRow(reference), `Record ${reference} to appear once`).toHaveCount(1);
      });
    }
  );

  test(
    'Submission failure preserves the catch record as a draft',
    {
      tag: ['@ui', '@regression', '@submitCatchRecord', '@e2e'],
      annotation: { type: 'Scenario', description: 'CYR-23: Submission fails' }
    },
    async ({
      createdRecords,
      accountFavourites,
      catchRecordFlow,
      checkAnswersPage,
      confirmationPage,
      navigationFlow,
      recordsPage
    }) => {
      let reference = '';

      await test.step('I have reviewed my completed catch record', async () => {
        void createdRecords;
        reference = await catchRecordFlow.completeRecordToReview(buildReviewRecord(accountFavourites));
      });

      await test.step('The submission request fails', async () => {
        await checkAnswersPage.failNextSubmission();
        await checkAnswersPage.clickAcceptAndSubmit();
      });

      await test.step('The confirmation page is not reached and the record remains a draft', async () => {
        await expect(confirmationPage.pageHeading(), 'Confirmation heading should not appear').toBeHidden();
        await navigationFlow.openRecords();
        await expect(recordsPage.recordStatus(reference), `Record ${reference} should remain a Draft`).toHaveText(
          recordStatuses.draft
        );
      });
    }
  );

  test(
    'Confirmation displays matching reference, guidance, PDF download, and navigation links',
    {
      tag: ['@ui', '@regression', '@submitCatchRecord', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'CONF-01: I am told my record has been submitted' },
        { type: 'Scenario', description: 'CONF-02: The reference matches the record I submitted' },
        { type: 'Scenario', description: 'CONF-04: I am told what happens next' },
        { type: 'Scenario', description: 'CONF-07: I can go to my catch records' },
        { type: 'Scenario', description: 'CONF-08: I can download a PDF of my record' },
        { type: 'Scenario', description: 'CONF-10: Refreshing the confirmation does not submit again' },
        { type: 'Scenario', description: 'CONF-11: The header links work after submitting' }
      ]
    },
    async ({
      createdRecords,
      accountFavourites,
      catchRecordFlow,
      checkAnswersPage,
      confirmationPage,
      recordsPage,
      accountPage
    }) => {
      void createdRecords;
      test.slow();
      const reviewRecord = buildReviewRecord(accountFavourites);
      let reference = '';

      await test.step('I complete and submit a catch record', async () => {
        reference = await catchRecordFlow.completeRecordToReview(reviewRecord);
        await checkAnswersPage.clickAcceptAndSubmit();
        await confirmationPage.expectOnPage();
      });

      await test.step('Confirmation panel shows the matching record reference and What happens next', async () => {
        await expect(confirmationPage.confirmationPanel(), 'Confirmation panel to be visible').toBeVisible();
        await expect(
          confirmationPage.referenceText(),
          `Confirmation panel reference to contain ${reference}`
        ).toContainText(reference);
        await expect(
          confirmationPage.whatHappensNextHeading(),
          'What happens next heading to be visible'
        ).toBeVisible();
        await expect(confirmationPage.whatHappensNextList(), 'What happens next guidance to be visible').toBeVisible();
      });

      await test.step('I can download a PDF of my submitted record from confirmation', async () => {
        const download = await confirmationPage.downloadPdfAndWait();
        expect(download.suggestedFilename(), 'Downloaded confirmation PDF filename to end with .pdf').toMatch(
          /\.pdf$/i
        );
      });

      await test.step('Refreshing the confirmation page does not create a duplicate record', async () => {
        await confirmationPage.reload();
        await confirmationPage.expectOnPage();
      });

      await test.step('Header links and View your catch records navigate cleanly and show a single Submitted row', async () => {
        await expect(confirmationPage.header.homeLink(), 'Home header link to be visible').toBeVisible();
        await expect(confirmationPage.header.accountLink(), 'Your account header link to be visible').toBeVisible();
        await confirmationPage.header.accountLink().click();
        await accountPage.expectOnPage();
        await confirmationPage.goBack();
        await confirmationPage.expectOnPage();

        await confirmationPage.viewCatchRecordsAction().click();
        await recordsPage.expectOnPage();
        await expect(recordsPage.recordRow(reference), `Record ${reference} appears once`).toHaveCount(1);
        await expect(
          recordsPage.recordStatus(reference),
          `Record ${reference} status is ${recordStatuses.submitted}`
        ).toHaveText(recordStatuses.submitted);
      });
    }
  );

  test(
    'Starting a new catch record after submitting starts empty without previous answers',
    {
      tag: ['@ui', '@regression', '@submitCatchRecord', '@e2e'],
      annotation: { type: 'Scenario', description: 'CONF-13: My next record starts empty' }
    },
    async ({
      createdRecords,
      accountFavourites,
      catchRecordFlow,
      checkAnswersPage,
      confirmationPage,
      tripDatePage,
      departurePortPage,
      returnPortPage,
      gearSelectionPage
    }) => {
      void createdRecords;
      test.slow();
      const reviewRecord = buildReviewRecord(accountFavourites);

      await test.step('I complete and submit a first catch record', async () => {
        await catchRecordFlow.completeRecordToReview(reviewRecord);
        await checkAnswersPage.clickAcceptAndSubmit();
        await confirmationPage.expectOnPage();
      });

      await test.step('I start a second catch record', async () => {
        await catchRecordFlow.startRecord(vessels.testVessel);
        await tripDatePage.expectOnPage();
      });

      await test.step('Previous answers are not pre-filled in the new record', async () => {
        await expect(tripDatePage.yesRadio(), 'Same-day Yes radio should start unchecked').not.toBeChecked();
        await expect(tripDatePage.noRadio(), 'Same-day No radio should start unchecked').not.toBeChecked();
        await catchRecordFlow.enterSameDayTrip();
        await expect(departurePortPage.checkedPortRadios(), 'No departure port should be pre-selected').toHaveCount(0);
        await catchRecordFlow.selectDeparturePort(reviewRecord.departurePort);
        await returnPortPage.expectOnPage();
        await expect(returnPortPage.checkedPortRadios(), 'No return port should be pre-selected').toHaveCount(0);
        await returnPortPage.selectPort(reviewRecord.returnPort);
        await returnPortPage.clickSaveAndContinue();
        await gearSelectionPage.expectOnPage();
        await expect(
          gearSelectionPage.gearCheckbox(reviewRecord.gearCatches[0]!.gear.name),
          'Previously used gear should start unchecked'
        ).not.toBeChecked();
      });
    }
  );

  test(
    'Confirmation page cannot be opened directly for an unsubmitted draft',
    {
      tag: ['@ui', '@regression', '@submitCatchRecord', '@e2e'],
      annotation: { type: 'Scenario', description: 'CONF-16: The confirmation cannot be opened without submitting' }
    },
    async ({ createdRecords, catchRecordFlow, navigationFlow, confirmationPage }) => {
      void createdRecords;

      await test.step('I have started a draft record without submitting it', async () => {
        await catchRecordFlow.startRecord(vessels.testVessel);
      });

      await test.step('I open the confirmation address directly', async () => {
        await navigationFlow.openPath('/confirmation');
      });

      await test.step('I should not be told the record has been submitted', async () => {
        await expect(confirmationPage.pageHeading(), 'Confirmation heading must not appear for a draft').toBeHidden();
      });
    }
  );
});
