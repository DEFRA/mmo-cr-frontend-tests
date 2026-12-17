/**
 * View catch records and their statuses after signing in.
 * Traceability: UAT-03 (CRAR ticket TBC).
 *
 * @author Randhir Patel
 * @since 2026-11-17
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { vessels, recordStatuses } from '../../../test-data/testData';

// Table statuses seen in the test environment plus those listed in the status guidance (OQ-5)
// The tag text is wrapped in line breaks, so surrounding whitespace is allowed
const recordStatusPattern = /^\s*(Draft|Unsent|Received|Amended|Late)\s*$/;
const draftRecordHref = /\/draft\?recordId=/;

test.describe('View Catch Records', () => {
  test(
    'View existing catch records',
    {
      tag: ['@ui', '@regression', '@catchRecords', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'DASH-01: Signed-in fisher sees their catch records' },
        { type: 'Scenario', description: 'DASH-02: Each record shows its key details' },
        { type: 'Scenario', description: 'DASH-03: Each record shows a recognised status' },
        { type: 'UAT', description: 'UAT-03' }
      ]
    },
    async ({ createdRecords, catchRecordFlow, recordsPage, navigationFlow }) => {
      void createdRecords;
      let draftReference = '';

      await test.step('I have existing catch records', async () => {
        draftReference = await catchRecordFlow.startRecord(vessels.testVessel);
      });

      await test.step('I open my catch records', async () => {
        await navigationFlow.openRecords();
      });

      await test.step('I should see my catch records', async () => {
        await expect(recordsPage.catchRecordsTable(), 'Catch records table to be visible').toBeVisible();
        await expect(recordsPage.recordRows().first(), 'Record rows to be visible').toBeVisible();
      });

      await test.step('I should see the status of each record', async () => {
        const rowCount = await recordsPage.recordRows().count();
        await expect(recordsPage.recordStatuses(), 'Record statuses to have count').toHaveCount(rowCount);
        const statuses = await recordsPage.recordStatuses().allInnerTexts();
        for (const status of statuses) {
          expect(status, `Status to match ${recordStatusPattern}`).toMatch(recordStatusPattern);
        }
      });

      await test.step('I should identify records requiring action', async () => {
        await expect(
          recordsPage.recordRow(draftReference),
          `Draft row to display vessel ${vessels.testVessel}`
        ).toContainText(vessels.testVessel);
        await expect(
          recordsPage.recordStatus(draftReference),
          `Record status to have text ${recordStatuses.draft}`
        ).toHaveText(recordStatuses.draft);
        const draftLinks = await recordsPage.draftRecordLinks().all();
        await Promise.all(
          draftLinks.map((draftLink) =>
            expect(draftLink, 'Draft link to have attribute').toHaveAttribute('href', draftRecordHref)
          )
        );
      });
    }
  );

  test(
    'Displays dashboard navigation links, help sections and pagination controls',
    {
      tag: ['@ui', '@regression', '@catchRecords', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'DASH-05: Many records are split into pages' },
        { type: 'Scenario', description: 'DASH-10: Header links take me around the service' },
        { type: 'Scenario', description: 'DASH-11: Help with catch recording is available on the dashboard' },
        { type: 'Scenario', description: 'DASH-12: Status explanations are available' }
      ]
    },
    async ({ createdRecords, recordsPage, accountPage, navigationFlow }) => {
      void createdRecords;

      await test.step('I open my catch records', async () => {
        await navigationFlow.openRecords();
      });

      await test.step('Help with catch recording and status sections expand when selected', async () => {
        const detailSummaries = recordsPage.howToRecordSummary();
        const summaryCount = await detailSummaries.count();
        expect(summaryCount, 'Expected at least one expandable help section on dashboard').toBeGreaterThan(0);
        for (let i = 0; i < summaryCount; i++) {
          const details = recordsPage.howToRecordDetails().nth(i);
          const summary = detailSummaries.nth(i);
          if ((await details.getAttribute('open')) !== null) {
            await summary.click();
            await expect(details, 'Details section to collapse').not.toHaveAttribute('open', '');
          }
          await summary.click();
          await expect(details, 'Details section to be open').toHaveAttribute('open', '');
        }
      });

      await test.step('Pagination navigates cleanly when multiple pages of records exist', async () => {
        if (await recordsPage.pagination().isVisible()) {
          await expect(recordsPage.recordRows(), 'Dashboard displays at most 10 records per page').toHaveCount(10);
          await expect(recordsPage.resultsSummary(), 'Results summary shows record range').toContainText(
            /Showing \d+ to \d+ of \d+/i
          );
          if (await recordsPage.nextPaginationLink().isVisible()) {
            const firstPageLinks = await recordsPage.recordRowLinks().allInnerTexts();
            await recordsPage.nextPaginationLink().click();
            await recordsPage.expectOnPage();
            const secondPageLinks = await recordsPage.recordRowLinks().allInnerTexts();
            for (const linkText of secondPageLinks) {
              expect(firstPageLinks, `Record "${linkText}" should not repeat across pages`).not.toContain(linkText);
            }
            if (await recordsPage.previousPaginationLink().isVisible()) {
              await recordsPage.previousPaginationLink().click();
              await recordsPage.expectOnPage();
            }
          }
        }
      });

      await test.step('Header links navigate to Home and Your account', async () => {
        await expect(recordsPage.topMenu.signOutButton(), 'Sign out button to be visible').toBeVisible();
        await recordsPage.topMenu.home().click();
        await recordsPage.expectOnPage();
        await recordsPage.topMenu.yourAccount().click();
        await accountPage.expectOnPage();
      });
    }
  );

  test(
    'Displays catch records dashboard cleanly on a 320px mobile screen',
    {
      tag: ['@ui', '@regression', '@catchRecords', '@accessibility', '@e2e'],
      annotation: { type: 'Scenario', description: 'DASH-19: Dashboard meets accessibility standards' }
    },
    async ({ createdRecords, recordsPage, navigationFlow }) => {
      void createdRecords;

      await test.step('I open my catch records at 320px width', async () => {
        await recordsPage.setMobileViewport();
        await navigationFlow.openRecords();
      });

      await test.step('The dashboard meets WCAG 2.2 AA and renders the records table', async () => {
        await expect(recordsPage.catchRecordsTable(), 'Catch records table to be visible').toBeVisible();
        await recordsPage.expectNoHorizontalOverflow();
        await recordsPage.expectNoAccessibilityViolations();
      });
    }
  );

  test(
    'Dashboard help and status explanations match service guidance',
    {
      tag: ['@ui', '@regression', '@catchRecords', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'DASH-11: Help with catch recording is available on the dashboard' },
        { type: 'Scenario', description: 'DASH-12: Status explanations are available' },
        {
          type: 'Defect',
          description:
            'GAP-D02 / GAP-D06: dashboard help shows 8am to 6pm instead of 9am to 5pm and status help explains Unsent instead of Draft'
        }
      ]
    },
    async ({ createdRecords, recordsPage, navigationFlow }) => {
      void createdRecords;

      await test.step('I open my catch records', async () => {
        await navigationFlow.openRecords();
      });

      await test.step('Help with catch recording shows guidance and 9am to 5pm helpline hours', async () => {
        const helpDetails = recordsPage.helpWithCatchRecordingDetails();
        await recordsPage.ensureDetailsOpen(helpDetails);
        await expect(helpDetails, 'Dashboard help shows helpline number').toContainText('0300 020 3788');
        await expect(helpDetails, 'Dashboard help matches homepage 9am to 5pm hours').toContainText(
          'Monday to Friday, 9am to 5pm'
        );
      });

      await test.step('Catch record statuses explains Draft, Submitted, Amended and Late', async () => {
        const statusDetails = recordsPage.catchRecordStatusesDetails();
        await recordsPage.ensureDetailsOpen(statusDetails);
        for (const statusName of ['Draft', 'Submitted', 'Amended', 'Late']) {
          await expect(statusDetails, `Status help explains ${statusName}`).toContainText(statusName);
        }
      });
    }
  );
});
