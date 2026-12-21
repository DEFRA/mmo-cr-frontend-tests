/**
 * Check your details page against the real catch-recording service and MongoDB:
 * the review shows what is saved, a change made from the review updates only that answer,
 * and the declaration is required before the record is submitted.
 *
 * @since 2026-12-13
 */
import { expect, test } from '../../../fixtures/integrationFixture';
import { checkAnswers } from '../../../test-data/testData';
import { integrationData } from '../../../test-data/integrationData';

const { ownedVessel, ports, gears, area, speciesList } = integrationData;
const keys = checkAnswers.summaryKeys;

test.describe('Check your details', { tag: '@integration' }, () => {
  test.use({
    testFavourites: {
      ports: [ports.plymouth.name, ports.newlyn.name],
      gears: [gears.setGillnet.name],
      species: [speciesList.cod.name]
    },
    reuseExistingFavourites: false
  });

  let reference = '';

  test.beforeEach(async ({ catchRecordFlow, checkAnswersPage, createdRecords }) => {
    void createdRecords;
    reference = await catchRecordFlow.completeRecordToReview({
      vesselName: ownedVessel.name,
      departurePort: ports.plymouth.name,
      returnPort: ports.plymouth.name,
      gearCatches: [
        {
          gear: { name: gears.setGillnet.name },
          areaCode: area.code,
          species: [{ name: speciesList.cod.name, code: speciesList.cod.code, weight: '80' }]
        }
      ]
    });
    await checkAnswersPage.expectOnPage();
  });

  test('the review shows the record as saved', async ({ catchRecordingDb, checkAnswersPage }) => {
    const record = await catchRecordingDb.findRecord(reference);
    expect(record?.status).toBe('DRAFT');

    await expect(checkAnswersPage.summaryValue(keys.vessel)).toContainText(record?.vessel.nameSnapshot);
    await expect(checkAnswersPage.summaryValue(keys.departurePort)).toContainText(
      record?.trip.departurePort.nameSnapshot
    );
    await expect(checkAnswersPage.summaryValue(keys.returnPort)).toContainText(record?.trip.returnPort.nameSnapshot);
    await expect(checkAnswersPage.gearSummaryValue(gears.setGillnet.name, keys.areaMajorityCaught)).toContainText(
      record?.gears[0].statisticalArea.codeSnapshot
    );
    await expect(
      checkAnswersPage.speciesSummaryValue(speciesList.cod.name, gears.setGillnet.name, keys.weightRetained)
    ).toContainText(String(record?.gears[0].speciesCaught[0].weightAboveMinimumKg));
    await checkAnswersPage.expectNoAccessibilityViolations();
  });

  test('changing the return port from the review updates only that answer', async ({
    catchRecordingDb,
    checkAnswersPage,
    returnPortPage
  }) => {
    const before = await catchRecordingDb.findRecord(reference);

    await checkAnswersPage.changeLinkNamed(checkAnswers.changeLinks.returnPort).click();
    await returnPortPage.expectOnPage();
    await returnPortPage.portRadio(ports.newlyn.name).first().check();
    await returnPortPage.clickSaveAndContinue();
    await checkAnswersPage.expectOnPage();
    await expect(checkAnswersPage.summaryValue(keys.returnPort)).toContainText(ports.newlyn.name);

    const after = await catchRecordingDb.findRecord(reference);
    expect(after?.trip.returnPort).toMatchObject({ id: ports.newlyn.id, nameSnapshot: ports.newlyn.name });
    expect(after?.trip.departurePort).toEqual(before?.trip.departurePort);
    expect(after?.gears).toEqual(before?.gears);
    expect(after?.version).toBeGreaterThan(before?.version);
  });

  test('changing a species weight from the review updates only that weight', async ({
    catchRecordingDb,
    checkAnswersPage,
    speciesSelectionPage
  }) => {
    const before = await catchRecordingDb.findRecord(reference);

    await checkAnswersPage
      .speciesSummaryChangeLink(speciesList.cod.name, gears.setGillnet.name, keys.weightRetained)
      .click();
    await speciesSelectionPage.expectOnPage();
    await speciesSelectionPage.enterSpeciesWeights(speciesList.cod.code, '95');
    await speciesSelectionPage.clickSaveAndContinue();
    await checkAnswersPage.expectOnPage();
    await expect(
      checkAnswersPage.speciesSummaryValue(speciesList.cod.name, gears.setGillnet.name, keys.weightRetained)
    ).toContainText('95');

    const after = await catchRecordingDb.findRecord(reference);
    expect(after?.gears[0].speciesCaught).toMatchObject([{ id: speciesList.cod.id, weightAboveMinimumKg: 95 }]);
    expect(after?.gears[0].statisticalArea).toEqual(before?.gears[0].statisticalArea);
    expect(after?.trip).toEqual(before?.trip);
  });

  // GOV.UK declaration pattern: the statement is shown above an "Accept and submit" button (no checkbox).
  test('accepting the declaration submits once, even if the user goes back and submits again', async ({
    catchRecordingDb,
    checkAnswersPage,
    confirmationPage,
    page
  }) => {
    await expect(checkAnswersPage.mainContent()).toContainText(checkAnswers.declarationText);
    await expect(checkAnswersPage.declarationCheckbox()).toHaveCount(0);

    await checkAnswersPage.submitButton().click();
    await confirmationPage.expectOnPage();

    // Back may show the cached review page; submitting from it again must not create a second submission
    await page.goBack();
    await expect(checkAnswersPage.pageHeading().or(confirmationPage.pageHeading())).toBeVisible();
    if (await checkAnswersPage.submitButton().isVisible()) {
      await checkAnswersPage.submitButton().click();
      await expect(checkAnswersPage.mainHeading()).toBeVisible();
    }

    expect(await catchRecordingDb.findRecord(reference)).toMatchObject({ status: 'SUBMITTED', numberOfSubmissions: 1 });
  });
});
