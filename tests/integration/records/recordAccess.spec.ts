/**
 * Record access against the real catch-recording service and MongoDB: a record that belongs to another user
 * is seeded directly into MongoDB, and the signed-in user can't list, open, read the history of, or download it.
 *
 * @since 2026-12-19
 */
import { randomUUID } from 'node:crypto';
import { expect, test } from '../../../fixtures/integrationFixture';
import { integrationData } from '../../../test-data/integrationData';

const { ownedVessel, port, gears, area, speciesList } = integrationData;

// Not seeded in user-profile: a user the signed-in test user has no relationship with
const otherUserId = randomUUID();
const blocked = [403, 404];

test.describe('Record access', { tag: '@integration' }, () => {
  test.use({
    testFavourites: { ports: [port], gears: [gears.setGillnet.name], species: [speciesList.cod.name] },
    reuseExistingFavourites: false
  });

  let otherRecord = { id: '', reference: '' };

  // Seeds a copy of a real submitted record (artifacts included) owned by another user
  test.beforeEach(async ({ catchRecordFlow, catchRecordingDb, checkAnswersPage, confirmationPage, createdRecords }) => {
    void createdRecords;
    const reference = await catchRecordFlow.completeRecordToReview({
      vesselName: ownedVessel.name,
      departurePort: port,
      returnPort: port,
      gearCatches: [
        {
          gear: { name: gears.setGillnet.name },
          areaCode: area.code,
          species: [{ name: speciesList.cod.name, code: speciesList.cod.code, weight: '25' }]
        }
      ]
    });
    await checkAnswersPage.clickAcceptAndSubmit();
    await confirmationPage.expectOnPage();

    const original = await catchRecordingDb.findRecord(reference);
    otherRecord = { id: randomUUID(), reference: `${reference}-OTHER` };
    await catchRecordingDb.catchRecords.insertOne({
      ...original,
      _id: otherRecord.id as never,
      catchRecordReference: otherRecord.reference,
      ownerUserId: otherUserId,
      createdBy: otherUserId,
      updatedBy: otherUserId,
      submittedBy: otherUserId
    });
  });

  test.afterEach(async ({ catchRecordingDb }) => {
    await catchRecordingDb.catchRecords.deleteOne({ _id: otherRecord.id as never });
  });

  test("another user's record is not listed", async ({ navigationFlow, recordsPage }) => {
    await navigationFlow.openRecords();
    await expect(recordsPage.recordRows().first()).toBeVisible();
    await expect(recordsPage.recordRow(otherRecord.reference)).toHaveCount(0);
  });

  test("another user's record, history and receipt can't be opened", async ({ page }) => {
    for (const path of [`/records/${otherRecord.id}`, `/records/${otherRecord.id}/history`]) {
      const response = await page.goto(path);
      expect(blocked, path).toContain(response?.status());
      await expect(page.locator('main'), path).not.toContainText(otherRecord.reference);
    }

    const receipt = await page.request.get(`/records/${otherRecord.id}/submissions/1/pdf`);
    expect(blocked, 'PDF receipt').toContain(receipt.status());
    expect(receipt.headers()['content-type'] ?? '').not.toContain('application/pdf');
  });
});
