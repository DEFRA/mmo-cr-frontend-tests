/**
 * Display Draft, Submitted and Amended catch record statuses on the All Records dashboard.
 * Traceability: CRAR-400.
 *
 * @author Randhir Patel
 * @since 2026-12-08
 */
import { expect, test, user1 } from '../../../fixtures/commonfixture';
import {
  type Favourites,
  type MultiDayCatchRecordData,
  type ResolvedFavourites,
  daysAgo
} from '../helpers/catchRecordFlow';
import {
  amendReason,
  catchSpecies,
  checkAnswers,
  gears,
  ports,
  recordStatuses,
  vessels
} from '../../../test-data/testData';

const testFavourites: Favourites = {
  ports: [ports.third, ports.fourth],
  gears: [gears.setLonglines.name],
  species: [catchSpecies.cod.name]
};

// AC8 web statuses (Complete/Pending are mobile only); the tag text is wrapped in line breaks
const webStatusPattern = new RegExp(`^\\s*(${Object.values(recordStatuses).join('|')})\\s*$`);

const buildRecord = (accountFavourites: ResolvedFavourites, referenceDate: Date): MultiDayCatchRecordData => ({
  vesselName: vessels.testVessel,
  tripDates: { departureDate: daysAgo(2, referenceDate), returnDate: daysAgo(1, referenceDate) },
  departurePort: accountFavourites.port(0),
  returnPort: accountFavourites.port(1),
  gearCatches: [{ gear: accountFavourites.gear(0), species: [accountFavourites.speciesCatch(0)] }]
});

test.describe('Catch Record Statuses', () => {
  test.use(user1);
  test.use({ testFavourites, reuseExistingFavourites: true });

  test.beforeEach(async ({ createdRecords, navigationFlow }) => {
    await test.step('I am signed in', async () => {
      void createdRecords;
      await navigationFlow.openRecords();
    });
  });

  test(
    'A started catch record that has not been submitted is displayed as Draft',
    {
      tag: ['@ui', '@regression', '@catchRecords', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'DASH-03: Each record shows a recognised status' },
        { type: 'Jira', description: 'CRAR-400 AC1' }
      ]
    },
    async ({ catchRecordFlow, navigationFlow, recordsPage }) => {
      let reference = '';

      await test.step('I have started a catch record without submitting it', async () => {
        reference = await catchRecordFlow.startRecord(vessels.testVessel);
      });

      await test.step('I view my catch records dashboard', async () => {
        await navigationFlow.openRecords();
      });

      await test.step('The record status should be displayed as "Draft"', async () => {
        await expect(
          recordsPage.recordStatus(reference),
          `Record ${reference} status to be ${recordStatuses.draft}`
        ).toHaveText(recordStatuses.draft);
      });
    }
  );

  test(
    'A completed catch record that has not been submitted is displayed as Draft',
    {
      tag: ['@ui', '@regression', '@catchRecords', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'DASH-03: Each record shows a recognised status' },
        { type: 'Scenario', description: 'CYR-26: The record stays a draft until I submit it' },
        { type: 'Jira', description: 'CRAR-400 AC1' }
      ]
    },
    async ({ accountFavourites, catchRecordFlow, checkAnswersPage, navigationFlow, recordsPage }) => {
      const referenceDate = new Date();
      let reference = '';

      await test.step('I have answered every question for a catch record without submitting it', async () => {
        reference = await catchRecordFlow.completeRecordToReview(buildRecord(accountFavourites, referenceDate));
        await checkAnswersPage.expectOnPage();
      });

      await test.step('I view my catch records dashboard', async () => {
        await navigationFlow.openRecords();
      });

      await test.step('The record status should be displayed as "Draft"', async () => {
        await expect(
          recordsPage.recordStatus(reference),
          `Record ${reference} status to be ${recordStatuses.draft}`
        ).toHaveText(recordStatuses.draft);
      });
    }
  );

  test(
    'A successfully submitted catch record is displayed as Submitted',
    {
      tag: ['@ui', '@regression', '@catchRecords', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'DASH-03: Each record shows a recognised status' },
        { type: 'Scenario', description: 'DASH-17: A newly submitted record appears with the right status' },
        { type: 'Scenario', description: 'CONF-12: A submitted record is no longer a draft' },
        { type: 'Jira', description: 'CRAR-400 AC2' }
      ]
    },
    async ({ accountFavourites, catchRecordFlow, checkAnswersPage, confirmationPage, navigationFlow, recordsPage }) => {
      test.slow();
      const referenceDate = new Date();
      let reference = '';

      await test.step('I have submitted a catch record', async () => {
        reference = await catchRecordFlow.completeRecordToReview(buildRecord(accountFavourites, referenceDate));
        await checkAnswersPage.clickAcceptAndSubmit();
      });

      await test.step('The submission has been confirmed', async () => {
        await confirmationPage.expectOnPage();
      });

      await test.step('I view my catch records dashboard', async () => {
        await navigationFlow.openRecords();
      });

      await test.step('The record status should be displayed as "Submitted"', async () => {
        await expect(
          recordsPage.recordStatus(reference),
          `Record ${reference} status to be ${recordStatuses.submitted}`
        ).toHaveText(recordStatuses.submitted);
      });
    }
  );

  test(
    'A submitted catch record that has been edited and re-submitted is displayed as Amended',
    {
      tag: ['@ui', '@regression', '@catchRecords', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'DASH-03: Each record shows a recognised status' },
        { type: 'Scenario', description: 'AMEND-14: I resubmit my edited record' },
        { type: 'Jira', description: 'CRAR-400 AC5' }
      ]
    },
    async ({
      accountFavourites,
      catchRecordFlow,
      checkAnswersPage,
      confirmationPage,
      editReasonPage,
      navigationFlow,
      recordsPage,
      submittedRecordPage,
      tripReturnDatePage
    }) => {
      test.slow();
      const referenceDate = new Date();
      let reference = '';

      await test.step('I have submitted a catch record', async () => {
        reference = await catchRecordFlow.completeRecordToReview(buildRecord(accountFavourites, referenceDate));
        await checkAnswersPage.clickAcceptAndSubmit();
        await confirmationPage.expectOnPage();
      });

      await test.step('I have edited the submitted record', async () => {
        await navigationFlow.openRecords();
        await recordsPage.openRecord(reference);
        await submittedRecordPage.clickEditCatchRecord();
        await editReasonPage.expectOnPage();
        await editReasonPage.enterReason(amendReason);
        await editReasonPage.clickSaveAndContinue();
        await checkAnswersPage.changeLinkNamed(checkAnswers.changeLinks.amendmentReturnDate).click();
        await tripReturnDatePage.enterDateFrom(daysAgo(0, referenceDate));
        await tripReturnDatePage.clickSaveAndContinue();
      });

      await test.step('I have re-submitted the amended record', async () => {
        await checkAnswersPage.clickAcceptAndSubmit();
        await confirmationPage.expectOnPage();
      });

      await test.step('I view my catch records dashboard', async () => {
        await navigationFlow.openRecords();
      });

      await test.step('The record status should be displayed as "Amended"', async () => {
        await expect(
          recordsPage.recordStatus(reference),
          `Record ${reference} status to be ${recordStatuses.amended}`
        ).toHaveText(recordStatuses.amended);
      });
    }
  );

  test(
    'A submitted catch record with edits that have not been re-submitted is displayed as Submitted',
    {
      tag: ['@ui', '@regression', '@catchRecords', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'DASH-03: Each record shows a recognised status' },
        { type: 'Scenario', description: 'AMEND-16: Leaving an edit without resubmitting keeps the submitted record' },
        { type: 'Jira', description: 'CRAR-400 AC5' }
      ]
    },
    async ({
      accountFavourites,
      catchRecordFlow,
      checkAnswersPage,
      confirmationPage,
      editReasonPage,
      navigationFlow,
      recordsPage,
      submittedRecordPage,
      tripReturnDatePage
    }) => {
      test.slow();
      const referenceDate = new Date();
      let reference = '';

      await test.step('I have submitted a catch record', async () => {
        reference = await catchRecordFlow.completeRecordToReview(buildRecord(accountFavourites, referenceDate));
        await checkAnswersPage.clickAcceptAndSubmit();
        await confirmationPage.expectOnPage();
      });

      await test.step('I have edited the submitted record without re-submitting it', async () => {
        await navigationFlow.openRecords();
        await recordsPage.openRecord(reference);
        await submittedRecordPage.clickEditCatchRecord();
        await editReasonPage.expectOnPage();
        await editReasonPage.enterReason(amendReason);
        await editReasonPage.clickSaveAndContinue();
        await checkAnswersPage.changeLinkNamed(checkAnswers.changeLinks.amendmentReturnDate).click();
        await tripReturnDatePage.enterDateFrom(daysAgo(0, referenceDate));
        await tripReturnDatePage.clickSaveAndContinue();
      });

      await test.step('I view my catch records dashboard', async () => {
        await navigationFlow.openRecords();
      });

      await test.step('The record status should be displayed as "Submitted"', async () => {
        await expect(
          recordsPage.recordStatus(reference),
          `Record ${reference} with unsubmitted edits status to remain ${recordStatuses.submitted}`
        ).toHaveText(recordStatuses.submitted);
      });
    }
  );

  test(
    'The dashboard only displays statuses supported on the web',
    {
      tag: ['@ui', '@regression', '@catchRecords', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'DASH-03: Each record shows a recognised status' },
        { type: 'Jira', description: 'CRAR-400 AC8' }
      ]
    },
    async ({ catchRecordFlow, navigationFlow, recordsPage }) => {
      await test.step('I have started a catch record without submitting it', async () => {
        await catchRecordFlow.startRecord(vessels.testVessel);
      });

      await test.step('I view my catch records dashboard', async () => {
        await navigationFlow.openRecords();
      });

      await test.step('Every record status should be displayed as "Draft", "Submitted" or "Amended"', async () => {
        await expect(recordsPage.recordStatuses().first(), 'At least one record status to be visible').toBeVisible();
        const statuses = await recordsPage.recordStatuses().allInnerTexts();
        for (const status of statuses) {
          expect(status, `Status "${status.trim()}" to match ${webStatusPattern}`).toMatch(webStatusPattern);
        }
      });
    }
  );

  test(
    'Draft and Submitted statuses are displayed in Welsh',
    {
      tag: ['@ui', '@regression', '@catchRecords', '@welshLanguage', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'DASH-18: Dashboard works in Welsh' },
        { type: 'Jira', description: 'CRAR-400 AC1, AC2' }
      ]
    },
    async ({
      accountFavourites,
      catchRecordFlow,
      checkAnswersPage,
      confirmationPage,
      navigationFlow,
      recordsPage,
      i18n
    }) => {
      test.slow();
      const referenceDate = new Date();
      let draftReference = '';
      let submittedReference = '';

      await test.step('I have a draft catch record and a submitted catch record', async () => {
        draftReference = await catchRecordFlow.startRecord(vessels.testVessel);
        submittedReference = await catchRecordFlow.completeRecordToReview(
          buildRecord(accountFavourites, referenceDate)
        );
        await checkAnswersPage.clickAcceptAndSubmit();
        await confirmationPage.expectOnPage();
      });

      await test.step('I view my catch records dashboard in Welsh', async () => {
        await navigationFlow.openRecords();
        await recordsPage.switchToWelsh();
      });

      await test.step('The draft record status should be displayed as "Drafft"', async () => {
        const welshDraft = i18n.t('recordStatuses.draft');
        await expect(
          recordsPage.recordStatus(draftReference),
          `Draft record ${draftReference} status to be ${welshDraft}`
        ).toHaveText(welshDraft);
      });

      await test.step('The submitted record status should be displayed as "Wedi’i gyflwyno"', async () => {
        const welshSubmitted = i18n.t('recordStatuses.submitted');
        await expect(
          recordsPage.recordStatus(submittedReference),
          `Submitted record ${submittedReference} status to be ${welshSubmitted}`
        ).toHaveText(welshSubmitted);
      });
    }
  );
});
