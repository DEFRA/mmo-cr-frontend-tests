/**
 * Records pages against the real catch-recording service, MongoDB and the S3 artifact store:
 * the list reflects what is saved, drafts can be resumed or deleted, and a submitted record's
 * details and PDF receipt come from the stored submission.
 *
 * @since 2026-12-13
 */
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { expect, test } from '../../fixtures/integrationFixture';
import { checkAnswers, recordStatuses } from '../../test-data/testData';
import { integrationData } from '../../test-data/integrationData';
import { type CatchRecordData } from '../ui/helpers/catchRecordFlow';

const { ownedVessel, port, gears, area, speciesList } = integrationData;

const completeRecord: CatchRecordData = {
  vesselName: ownedVessel.name,
  departurePort: port,
  returnPort: port,
  gearCatches: [
    {
      gear: { name: gears.setGillnet.name },
      areaCode: area.code,
      species: [{ name: speciesList.cod.name, code: speciesList.cod.code, weight: '60' }]
    }
  ]
};

test.describe('Records', { tag: '@integration' }, () => {
  test.use({
    testFavourites: { ports: [port], gears: [gears.setGillnet.name], species: [speciesList.cod.name] },
    reuseExistingFavourites: false
  });

  test('the records list shows drafts and submitted records with their saved status', async ({
    catchRecordFlow,
    catchRecordingDb,
    checkAnswersPage,
    confirmationPage,
    createdRecords,
    navigationFlow,
    recordsPage
  }) => {
    void createdRecords;
    const submitted = await catchRecordFlow.completeRecordToReview(completeRecord);
    await checkAnswersPage.clickAcceptAndSubmit();
    await confirmationPage.expectOnPage();
    const draft = await catchRecordFlow.startRecord(ownedVessel.name);

    await navigationFlow.openRecords();
    await recordsPage.expectNoAccessibilityViolations();
    await expect(recordsPage.recordStatus(submitted)).toHaveText(recordStatuses.submitted);
    await expect(recordsPage.recordStatus(draft)).toHaveText(recordStatuses.draft);
    expect((await catchRecordingDb.findRecord(submitted))?.status).toBe('SUBMITTED');
    expect((await catchRecordingDb.findRecord(draft))?.status).toBe('DRAFT');
  });

  test('deleting a draft removes it from the list and from MongoDB', async ({
    catchRecordFlow,
    catchRecordingDb,
    createdRecords,
    draftRecordPage,
    navigationFlow,
    recordsPage
  }) => {
    void createdRecords;
    const draft = await catchRecordFlow.startRecord(ownedVessel.name);
    expect(await catchRecordingDb.findRecord(draft)).not.toBeNull();

    await navigationFlow.openRecords();
    await recordsPage.openRecord(draft);
    await draftRecordPage.expectOnPage();
    await draftRecordPage.expectNoAccessibilityViolations();
    await draftRecordPage.deleteDraft();

    await recordsPage.expectOnPage();
    await expect(recordsPage.recordRow(draft)).toHaveCount(0);
    expect(await catchRecordingDb.findRecord(draft)).toBeNull();
  });

  test('a draft resumes at the first unanswered question', async ({
    catchRecordFlow,
    createdRecords,
    draftRecordPage,
    gearSelectionPage,
    navigationFlow,
    recordsPage
  }) => {
    void createdRecords;
    const draft = await catchRecordFlow.startRecord(ownedVessel.name);
    await catchRecordFlow.enterSameDayTrip();
    await catchRecordFlow.selectPorts(port, port);

    await navigationFlow.openRecords();
    await recordsPage.openRecord(draft);
    await draftRecordPage.completeCatchRecordRadio().check();
    await draftRecordPage.clickSaveAndContinue();
    await gearSelectionPage.expectOnPage();
  });

  test('a submitted record shows its saved details and downloads the stored PDF receipt', async ({
    catchRecordFlow,
    catchRecordingDb,
    checkAnswersPage,
    confirmationPage,
    createdRecords,
    navigationFlow,
    recordsPage,
    submittedRecordPage
  }) => {
    void createdRecords;
    const reference = await catchRecordFlow.completeRecordToReview(completeRecord);
    await checkAnswersPage.clickAcceptAndSubmit();
    await confirmationPage.expectOnPage();
    const record = await catchRecordingDb.findRecord(reference);

    await navigationFlow.openRecords();
    await recordsPage.openRecord(reference);
    await submittedRecordPage.expectOnPage();
    await submittedRecordPage.expectNoAccessibilityViolations();
    await expect(submittedRecordPage.recordReference()).toContainText(reference);
    await expect(submittedRecordPage.summaryValue(checkAnswers.summaryKeys.vessel)).toContainText(ownedVessel.name);
    // The submitted record view labels differ from Check your details
    await expect(submittedRecordPage.summaryValue('Departure port')).toHaveText(
      record?.trip.departurePort.nameSnapshot
    );
    await expect(submittedRecordPage.summaryValue('Return port')).toHaveText(record?.trip.returnPort.nameSnapshot);
    await expect(submittedRecordPage.summaryValue(checkAnswers.summaryKeys.weightRetained).first()).toHaveText(
      String(record?.gears[0].speciesCaught[0].weightAboveMinimumKg)
    );

    const download = await submittedRecordPage.downloadPdfAndWait();
    const pdf = await readFile(await download.path());
    const stored = (record?.artifacts as { type: string; contentLength: number; checksum: string }[]).find(
      (artifact) => artifact.type === 'PDF_RECEIPT'
    );
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    expect(pdf.length).toBe(stored?.contentLength);
    expect(createHash('sha256').update(pdf).digest('hex')).toBe(stored?.checksum);
  });
});
