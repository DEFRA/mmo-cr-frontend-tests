/**
 * Amending a submitted record against the real catch-recording service, MongoDB and S3:
 * an amendment with a reason creates a second submission with new receipts and a history entry,
 * and a reason is required before anything is changed.
 *
 * @since 2026-12-13
 */
import { expect, test } from '../../../fixtures/integrationFixture';
import { amendReason, checkAnswers, recordStatuses } from '../../../test-data/testData';
import { integrationData, isoDate } from '../../../test-data/integrationData';
import { daysAgo } from '../../ui/helpers/catchRecordFlow';

const { ownedVessel, port, gears, area, speciesList } = integrationData;

test.describe('Amend a submitted record', { tag: '@integration' }, () => {
  test.use({
    testFavourites: { ports: [port], gears: [gears.setGillnet.name], species: [speciesList.cod.name] },
    reuseExistingFavourites: false
  });

  let reference = '';

  test.beforeEach(async ({ catchRecordFlow, checkAnswersPage, confirmationPage, createdRecords, navigationFlow }) => {
    void createdRecords;
    reference = await catchRecordFlow.completeRecordToReview({
      vesselName: ownedVessel.name,
      tripDates: { departureDate: daysAgo(3), returnDate: daysAgo(2) },
      departurePort: port,
      returnPort: port,
      gearCatches: [
        {
          gear: { name: gears.setGillnet.name },
          areaCode: area.code,
          species: [{ name: speciesList.cod.name, code: speciesList.cod.code, weight: '70' }]
        }
      ]
    });
    await checkAnswersPage.clickAcceptAndSubmit();
    await confirmationPage.expectOnPage();
    await navigationFlow.openRecords();
  });

  test('an amendment with a reason creates a second submission with new receipts and a history entry', async ({
    catchRecordingDb,
    checkAnswersPage,
    confirmationPage,
    editReasonPage,
    navigationFlow,
    page,
    recordsPage,
    submittedRecordPage,
    tripReturnDatePage
  }) => {
    const amendedReturnDate = daysAgo(1);

    await recordsPage.openRecord(reference);
    await submittedRecordPage.clickEditCatchRecord();
    await editReasonPage.expectOnPage();
    await editReasonPage.expectNoAccessibilityViolations();
    await editReasonPage.enterReason(amendReason);
    await editReasonPage.clickSaveAndContinue();
    await expect(checkAnswersPage.amendmentHeading(ownedVessel.name)).toBeVisible();
    await checkAnswersPage.expectNoAccessibilityViolations();

    await checkAnswersPage.changeLinkNamed(checkAnswers.changeLinks.amendmentReturnDate).click();
    await tripReturnDatePage.enterDateFrom(amendedReturnDate);
    await tripReturnDatePage.clickSaveAndContinue();
    await checkAnswersPage.clickAcceptAndSubmit();
    await confirmationPage.expectOnPage();

    await navigationFlow.openRecords();
    await expect(recordsPage.recordStatus(reference)).toHaveText(recordStatuses.amended);

    const record = await catchRecordingDb.findRecord(reference);
    expect(record).toMatchObject({
      status: 'SUBMITTED',
      numberOfSubmissions: 2,
      amendmentReason: amendReason,
      trip: { dateEnded: isoDate(amendedReturnDate) }
    });
    const artifacts = record?.artifacts as { submissionNumber: number; type: string }[];
    expect(
      artifacts
        .filter((artifact) => artifact.submissionNumber === 2)
        .map((artifact) => artifact.type)
        .sort()
    ).toEqual(['JSON_SNAPSHOT', 'PDF_RECEIPT']);

    const events = (
      await catchRecordingDb.catchRecordHistory.find({ catchRecordId: record?._id }).sort({ timestamp: 1 }).toArray()
    ).map((event) => event.eventType);
    // Only the user-visible milestones: intermediate events are the service's implementation detail
    expect(events.filter((event) => event === 'SUBMITTED' || event === 'RESUBMITTED')).toEqual([
      'SUBMITTED',
      'RESUBMITTED'
    ]);

    await page.goto(`/records/${record?._id}/history`);
    await expect(page.locator('main')).toContainText('RESUBMITTED');
    await expect(page.locator('main')).toContainText('submission 2');
  });

  test('a reason is required and nothing changes without one', async ({
    catchRecordingDb,
    editReasonPage,
    recordsPage,
    submittedRecordPage
  }) => {
    const before = await catchRecordingDb.findRecord(reference);

    await recordsPage.openRecord(reference);
    await submittedRecordPage.clickEditCatchRecord();
    await editReasonPage.expectOnPage();
    await editReasonPage.clickSaveAndContinue();

    await editReasonPage.expectOnPage();
    // The latest frontend copy differs from locales/en.ts, so match on the subject of the message
    await expect(editReasonPage.errorSummary()).toContainText(/reason for editing this catch record/i);
    await editReasonPage.expectNoAccessibilityViolations();
    expect(await catchRecordingDb.findRecord(reference)).toEqual(before);
  });
});
