/**
 * Amend a submitted catch record by giving a reason, changing an answer and resubmitting.
 * Traceability: UAT-14, G9 (CRAR ticket TBC).
 *
 * @author Randhir Patel
 * @since 2026-11-17
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type Favourites, type MultiDayCatchRecordData, daysAgo, reviewDate } from '../helpers/catchRecordFlow';
import {
  vessels,
  ports,
  gears,
  catchSpecies,
  checkAnswers,
  recordStatuses,
  amendReason,
  errorMessages
} from '../../../test-data/testData';

const testFavourites: Favourites = {
  ports: [ports.third, ports.fourth],
  gears: [gears.setLonglines.name],
  species: [catchSpecies.cod.name]
};

test.describe('Amend Catch Record', () => {
  test.use({ testFavourites, reuseExistingFavourites: true });

  let reference = '';
  let referenceDate: Date;
  let record: MultiDayCatchRecordData;

  test.beforeEach(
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
      test.slow();
      referenceDate = new Date();
      const departurePort = accountFavourites.port(0);
      const returnPort = accountFavourites.port(1);
      const gear = accountFavourites.gear(0);
      const species = accountFavourites.speciesCatch(0);
      record = {
        vesselName: vessels.testVessel,
        tripDates: { departureDate: daysAgo(2, referenceDate), returnDate: daysAgo(1, referenceDate) },
        departurePort,
        returnPort,
        gearCatches: [{ gear, species: [species] }]
      };

      await test.step('I have submitted a catch record', async () => {
        reference = await catchRecordFlow.completeRecordToReview(record);
        await checkAnswersPage.clickAcceptAndSubmit();
        await confirmationPage.expectOnPage();
        await navigationFlow.openRecords();
        await expect(
          recordsPage.recordStatus(reference),
          `Record status to have text ${recordStatuses.submitted}`
        ).toHaveText(recordStatuses.submitted);
      });
    }
  );

  test(
    'Amend a submitted catch record',
    {
      tag: ['@ui', '@regression', '@amendCatchRecord', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'CYR-27: I review my changes to a submitted record' },
        { type: 'Scenario', description: 'CONF-14: I am told my changes to a submitted record have been submitted' },
        { type: 'Scenario', description: 'AMEND-05: The record status is shown' },
        { type: 'Scenario', description: 'AMEND-07: I am asked why I am editing the record' },
        { type: 'Scenario', description: 'AMEND-11: I see my submitted record ready to edit' },
        { type: 'Scenario', description: 'AMEND-12: I change an answer' },
        { type: 'Scenario', description: 'AMEND-14: I resubmit my edited record' },
        { type: 'Scenario', description: 'AMEND-15: The record shows my changes after resubmitting' },
        { type: 'Scenario', description: 'E2E-04: A fisher corrects a submitted record' },
        { type: 'UAT', description: 'UAT-14' }
      ]
    },
    async ({
      checkAnswersPage,
      recordsPage,
      submittedRecordPage,
      editReasonPage,
      confirmationPage,
      tripReturnDatePage,
      navigationFlow
    }) => {
      const amendedReturnDate = daysAgo(0, referenceDate);

      await test.step('I select the record on the dashboard and choose Edit catch record', async () => {
        await recordsPage.openRecord(reference);
        await submittedRecordPage.clickEditCatchRecord();
        await expect(editReasonPage.pageHeading(), 'Page heading to be visible').toBeVisible();
        await expect(editReasonPage.recordReference(), `Edit reason shows reference ${reference}`).toContainText(
          reference
        );
        await expect(editReasonPage.notificationBanner(), 'Important trip banner to be visible').toBeVisible();
        await expect(editReasonPage.warningText(), 'Valid reason legal warning to be visible').toBeVisible();
      });

      await test.step('I enter the reason for the changes and save', async () => {
        await editReasonPage.enterReason(amendReason);
        await editReasonPage.clickSaveAndContinue();
        await expect(
          checkAnswersPage.amendmentHeading(record.vesselName),
          `Amendment heading for ${record.vesselName} to be visible`
        ).toBeVisible();
      });

      await test.step('I change the return date', async () => {
        await checkAnswersPage.changeLinkNamed(checkAnswers.changeLinks.amendmentReturnDate).click();
        await tripReturnDatePage.enterDateFrom(amendedReturnDate);
        await tripReturnDatePage.clickSaveAndContinue();
        await expect(
          checkAnswersPage.summaryValue(checkAnswers.summaryKeys.amendmentReturnDate),
          'Summary value to have text'
        ).toHaveText(reviewDate(amendedReturnDate));
      });

      await test.step('I confirm the declaration and submit the changes', async () => {
        await checkAnswersPage.clickAcceptAndSubmit();
        await confirmationPage.expectOnPage();
      });

      await test.step('The record should be displayed as amended', async () => {
        await navigationFlow.openRecords();
        await expect(
          recordsPage.recordStatus(reference),
          `Record status to have text ${recordStatuses.amended}`
        ).toHaveText(recordStatuses.amended);
      });

      await test.step('Opening the amended record shows Amended status, new return date and unchanged details', async () => {
        await recordsPage.openRecord(reference);
        await submittedRecordPage.expectOnPage();
        await expect(
          submittedRecordPage.recordStatus(),
          `Submitted record status tag to be ${recordStatuses.amended}`
        ).toHaveText(recordStatuses.amended);
        await expect(
          submittedRecordPage.summaryValue(checkAnswers.summaryKeys.amendmentReturnDate),
          `Updated return date to be ${reviewDate(amendedReturnDate)}`
        ).toHaveText(reviewDate(amendedReturnDate));
        await expect(
          submittedRecordPage.summaryValue(checkAnswers.summaryKeys.departurePort),
          `Departure port to remain ${record.departurePort}`
        ).toHaveText(record.departurePort);
      });
    }
  );

  test(
    'A reason is required to amend a record',
    {
      tag: ['@ui', '@regression', '@amendCatchRecord', '@e2e'],
      annotation: { type: 'Scenario', description: 'AMEND-08: I must give a reason' }
    },
    async ({ recordsPage, submittedRecordPage, editReasonPage }) => {
      await test.step('I choose Edit catch record', async () => {
        await recordsPage.openRecord(reference);
        await submittedRecordPage.clickEditCatchRecord();
        await editReasonPage.expectOnPage();
      });

      await test.step('I save without entering a reason', async () => {
        await editReasonPage.clickSaveAndContinue();
      });

      await test.step('I should be told to enter a reason for the changes', async () => {
        await editReasonPage.expectOnPage();
        await expect(
          editReasonPage.errorSummary(),
          `Edit reason error summary to contain ${errorMessages.editReason.required}`
        ).toContainText(errorMessages.editReason.required);
      });
    }
  );

  test(
    'Amend a record more than once',
    {
      tag: ['@ui', '@regression', '@amendCatchRecord', '@e2e'],
      annotation: { type: 'Scenario', description: 'AMEND-18: I edit a record that was already amended' }
    },
    async ({
      recordsPage,
      submittedRecordPage,
      editReasonPage,
      checkAnswersPage,
      tripReturnDatePage,
      confirmationPage,
      navigationFlow
    }) => {
      const firstAmendedDate = daysAgo(1, referenceDate);
      const secondAmendedDate = daysAgo(0, referenceDate);

      await test.step('I have amended the record once', async () => {
        await recordsPage.openRecord(reference);
        await submittedRecordPage.clickEditCatchRecord();
        await editReasonPage.enterReason(amendReason);
        await editReasonPage.clickSaveAndContinue();
        await checkAnswersPage.changeLinkNamed(checkAnswers.changeLinks.amendmentReturnDate).click();
        await tripReturnDatePage.enterDateFrom(firstAmendedDate);
        await tripReturnDatePage.clickSaveAndContinue();
        await checkAnswersPage.clickAcceptAndSubmit();
        await confirmationPage.expectOnPage();
        await navigationFlow.openRecords();
      });

      await test.step('I amend the record again', async () => {
        await recordsPage.openRecord(reference);
        await submittedRecordPage.clickEditCatchRecord();
        await editReasonPage.enterReason(amendReason);
        await editReasonPage.clickSaveAndContinue();
        await checkAnswersPage.changeLinkNamed(checkAnswers.changeLinks.amendmentReturnDate).click();
        await tripReturnDatePage.enterDateFrom(secondAmendedDate);
        await tripReturnDatePage.clickSaveAndContinue();
        await checkAnswersPage.clickAcceptAndSubmit();
        await confirmationPage.expectOnPage();
        await navigationFlow.openRecords();
      });

      await test.step('The record should be displayed as amended', async () => {
        await expect(
          recordsPage.recordStatus(reference),
          `Record status to have text ${recordStatuses.amended}`
        ).toHaveText(recordStatuses.amended);
      });

      await test.step('The latest changes should be shown', async () => {
        await recordsPage.openRecord(reference);
        await expect(
          submittedRecordPage.summaryValue(checkAnswers.summaryKeys.amendmentReturnDate),
          `Submitted return date to be ${reviewDate(secondAmendedDate)}`
        ).toHaveText(reviewDate(secondAmendedDate));
      });
    }
  );

  test(
    'Abandon an amendment',
    {
      tag: ['@ui', '@regression', '@amendCatchRecord', '@e2e'],
      annotation: {
        type: 'Scenario',
        description: 'AMEND-16: Leaving an edit without resubmitting keeps the submitted record'
      }
    },
    async ({
      recordsPage,
      submittedRecordPage,
      editReasonPage,
      checkAnswersPage,
      tripReturnDatePage,
      navigationFlow
    }) => {
      await test.step('I choose Edit catch record', async () => {
        await recordsPage.openRecord(reference);
        await submittedRecordPage.clickEditCatchRecord();
      });

      await test.step('I enter the reason for the changes and save', async () => {
        await editReasonPage.enterReason(amendReason);
        await editReasonPage.clickSaveAndContinue();
      });

      await test.step('I change the return date', async () => {
        await checkAnswersPage.changeLinkNamed(checkAnswers.changeLinks.amendmentReturnDate).click();
        await tripReturnDatePage.enterDateFrom(daysAgo(0, referenceDate));
        await tripReturnDatePage.clickSaveAndContinue();
      });

      await test.step('I leave without submitting the changes', async () => {
        await navigationFlow.openRecords();
      });

      await test.step('The submitted record should still show the original return date', async () => {
        await recordsPage.openRecord(reference);
        await expect(
          submittedRecordPage.summaryValue(checkAnswers.summaryKeys.amendmentReturnDate),
          `Submitted return date to remain ${reviewDate(record.tripDates.returnDate)}`
        ).toHaveText(reviewDate(record.tripDates.returnDate));
      });
    }
  );

  test(
    'Going back from the edit reason page returns to the submitted record unchanged',
    {
      tag: ['@ui', '@regression', '@amendCatchRecord', '@e2e'],
      annotation: { type: 'Scenario', description: 'AMEND-10: Going back from the reason page changes nothing' }
    },
    async ({ recordsPage, submittedRecordPage, editReasonPage }) => {
      await test.step('I open Edit catch record and reach the reason page', async () => {
        await recordsPage.openRecord(reference);
        await submittedRecordPage.clickEditCatchRecord();
        await editReasonPage.expectOnPage();
      });

      await test.step('I select Back without saving a reason', async () => {
        await editReasonPage.common.backLink().click();
      });

      await test.step('I return to the submitted record with its status and answers unchanged', async () => {
        await submittedRecordPage.expectOnPage();
        await expect(
          submittedRecordPage.recordStatus(),
          `Record status to remain ${recordStatuses.submitted}`
        ).toHaveText(recordStatuses.submitted);
        await expect(
          submittedRecordPage.summaryValue(checkAnswers.summaryKeys.amendmentReturnDate),
          `Return date to remain ${reviewDate(record.tripDates.returnDate)}`
        ).toHaveText(reviewDate(record.tripDates.returnDate));
      });
    }
  );

  test(
    'A long edit reason of 5000 characters is saved or shows the character limit error',
    {
      tag: ['@ui', '@regression', '@amendCatchRecord', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'AMEND-09: A long reason is saved in full or I am told the limit' },
        { type: 'Gap', description: 'GAP-M05: verify 2000-character limit behaviour on edit reason' }
      ]
    },
    async ({ recordsPage, submittedRecordPage, editReasonPage, checkAnswersPage }) => {
      const longReason = 'A'.repeat(5000);

      await test.step('I enter a 5000-character edit reason and continue', async () => {
        await recordsPage.openRecord(reference);
        await submittedRecordPage.clickEditCatchRecord();
        await editReasonPage.expectOnPage();
        await editReasonPage.enterReason(longReason);
        await editReasonPage.clickSaveAndContinue();
      });

      await test.step('Either the edit review opens or a clear maximum-length error is displayed', async () => {
        await expect(
          checkAnswersPage.amendmentHeading(record.vesselName).or(editReasonPage.errorSummary()),
          'Either advances to amendment review or shows length validation error'
        ).toBeVisible();
      });
    }
  );
});
