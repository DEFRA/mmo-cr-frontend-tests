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
const recordStatusPattern = /^\s*(Draft|Unsent|Submitted|Amended|Late)\s*$/;
const draftRecordHref = /\/draft\?recordId=/;

test.describe('View Catch Records', () => {
  let draftReference = '';

  test.beforeEach(async ({ createdRecords, catchRecordFlow }) => {
    void createdRecords;
    await test.step('I have existing catch records', async () => {
      draftReference = await catchRecordFlow.startRecord(vessels.testVessel);
    });
  });

  test(
    'View existing catch records',
    {
      tag: ['@ui', '@regression', '@catchRecords', '@e2e'],
      annotation: { type: 'UAT', description: 'UAT-03' }
    },
    async ({ recordsPage, navigationFlow }) => {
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
});
