/**
 * Submit a completed catch record, enforce declaration confirmation, and prevent duplicate submission on Back.
 * Traceability: UAT-15 (G2), UAT-16 (G3), G14 (CRAR ticket TBC).
 *
 * @author Randhir Patel
 * @since 2026-11-17
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type CatchRecordData, type Favourites, recordReferencePattern } from '../helpers/catchRecordFlow';
import { areas, catchSpecies, gears, ports, recordStatuses, vessels } from '../../../test-data/testData';

const testFavourites: Favourites = {
  ports: [ports.first],
  gears: [gears.pots.name],
  species: [catchSpecies.cod.name]
};

test.describe('Submit Catch Record', () => {
  test.use({ testFavourites, reuseExistingFavourites: true });

  test(
    'Confirm and submit completed record',
    {
      tag: ['@ui', '@regression', '@submitCatchRecord', '@e2e'],
      annotation: { type: 'UAT', description: 'UAT-15' }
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
      const reviewRecord: CatchRecordData = {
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
      };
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
      annotation: { type: 'UAT', description: 'UAT-16' }
    },
    async ({ createdRecords, accountFavourites, catchRecordFlow, checkAnswersPage, confirmationPage }) => {
      void createdRecords;
      const reviewRecord: CatchRecordData = {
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
      };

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
    { tag: ['@ui', '@regression', '@submitCatchRecord', '@e2e'] },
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
      const reviewRecord: CatchRecordData = {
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
      };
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
    { tag: ['@ui', '@regression', '@submitCatchRecord', '@e2e'] },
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
        reference = await catchRecordFlow.completeRecordToReview({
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
    { tag: ['@ui', '@regression', '@submitCatchRecord', '@e2e'] },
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
        reference = await catchRecordFlow.completeRecordToReview({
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
        createdRecords.push(reference);
      });

      await test.step('The submission request fails', async () => {
        await checkAnswersPage.page.route('**/check-answers*', async (route) => {
          if (route.request().method() === 'POST') {
            await route.fulfill({ status: 500, body: 'Service unavailable' });
            return;
          }
          await route.continue();
        });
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
});
