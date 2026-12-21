/**
 * Frontend <-> catch-recording service <-> MongoDB (and reference-data / user-profile for validation and roles):
 * a catch record completed and submitted through the UI is persisted as a submitted record.
 *
 * @since 2026-12-13
 */
import { expect, test } from '../../../fixtures/integrationFixture';
import { integrationData } from '../../../test-data/integrationData';
import { recordReferencePattern } from '../../ui/helpers/catchRecordFlow';
import { expectStoredPdfReceipt } from '../support/artifacts';
import { testUser } from '../support/stack';

const { ownedVessel, port, gear, gears, area, areaCode, species, speciesList } = integrationData;
// Another seeded sub-rectangle, so each gear has its own area
const secondAreaCode = '27D89';

test.describe('Catch record journey', { tag: '@integration' }, () => {
  test.use({
    testFavourites: { ports: [port], gears: [gear.name], species: [species.name] },
    reuseExistingFavourites: true
  });

  test('submitted catch record is persisted', async ({
    accountFavourites,
    recordsPage,
    catchRecordFlow,
    catchRecordingDb,
    checkAnswersPage,
    confirmationPage,
    createdRecords
  }) => {
    void createdRecords;
    let reference = '';

    await test.step('Given I have completed a catch record for my vessel', async () => {
      reference = await catchRecordFlow.completeRecordToReview({
        vesselName: ownedVessel.name,
        departurePort: accountFavourites.port(0),
        returnPort: accountFavourites.port(0),
        gearCatches: [{ gear: accountFavourites.gear(0), areaCode, species: [accountFavourites.speciesCatch(0)] }]
      });
      expect(reference).toMatch(recordReferencePattern);
    });

    await test.step('When I accept the declaration and submit it', async () => {
      await checkAnswersPage.clickAcceptAndSubmit();
      await confirmationPage.expectOnPage();
    });

    await test.step('Then the submitted record is stored in MongoDB', async () => {
      const record = await catchRecordingDb.catchRecords.findOne({ catchRecordReference: reference });
      expect(record, `catch record ${reference} in MongoDB`).not.toBeNull();
      expect(record).toMatchObject({
        status: 'SUBMITTED',
        numberOfSubmissions: 1,
        ownerUserId: testUser.objectId,
        submittedBy: testUser.objectId,
        vessel: { id: ownedVessel.id, nameSnapshot: ownedVessel.name },
        trip: {
          startedAndFinishedToday: true,
          departurePort: { nameSnapshot: port },
          returnPort: { nameSnapshot: port }
        },
        gears: [
          {
            gear: { codeSnapshot: gear.code },
            statisticalArea: { codeSnapshot: areaCode },
            speciesCaught: [
              {
                faoCodeSnapshot: species.code,
                weightAboveMinimumKg: Number(accountFavourites.speciesCatch(0).weight)
              }
            ]
          }
        ]
      });
      expect(record?.artifacts.map((artifact: { type: string }) => artifact.type).sort()).toEqual([
        'JSON_SNAPSHOT',
        'PDF_RECEIPT'
      ]);
    });

    await test.step('And the confirmation shows its reference and downloads the stored PDF receipt', async () => {
      await confirmationPage.expectNoAccessibilityViolations();
      await expect(confirmationPage.reference()).toHaveText(reference);
      await expectStoredPdfReceipt(
        await confirmationPage.downloadPdfAndWait(),
        await catchRecordingDb.findRecord(reference)
      );
    });

    await test.step('And I can go on to my records, where it is listed', async () => {
      await confirmationPage.viewCatchRecordsAction().click();
      await recordsPage.expectOnPage();
      await expect(recordsPage.recordRow(reference)).toHaveCount(1);
    });
  });

  test.describe('with two gears', () => {
    test.use({
      testFavourites: {
        ports: [port],
        gears: [gears.setGillnet.name, gears.otterTrawl.name],
        species: [speciesList.cod.name, speciesList.haddock.name]
      },
      reuseExistingFavourites: false
    });

    test('each gear is submitted with its own area and species', async ({
      catchRecordFlow,
      catchRecordingDb,
      checkAnswersPage,
      confirmationPage,
      createdRecords,
      gearSelectionPage
    }) => {
      void createdRecords;
      const reference = await catchRecordFlow.startRecord(ownedVessel.name);
      await catchRecordFlow.enterSameDayTrip();
      await catchRecordFlow.selectPorts(port, port);

      // Measurements within each gear's reference-data range
      await gearSelectionPage.selectGear(gears.setGillnet.name, '2');
      await gearSelectionPage.selectGear(gears.otterTrawl.name, '50');
      await gearSelectionPage.clickSaveAndContinue();
      await catchRecordFlow.enterCatchDetailsForEachGear([
        {
          gear: { name: gears.setGillnet.name },
          areaCode: area.code,
          species: [{ name: speciesList.cod.name, code: speciesList.cod.code, weight: '30' }]
        },
        {
          gear: { name: gears.otterTrawl.name },
          areaCode: secondAreaCode,
          species: [{ name: speciesList.haddock.name, code: speciesList.haddock.code, weight: '45' }]
        }
      ]);
      await catchRecordFlow.confirmAllCatchLanded();
      await checkAnswersPage.clickAcceptAndSubmit();
      await confirmationPage.expectOnPage();

      const record = await catchRecordingDb.findRecord(reference);
      type SavedGear = {
        gear: { codeSnapshot: string };
        statisticalArea: { codeSnapshot: string } | null;
        speciesCaught: { faoCodeSnapshot: string; weightAboveMinimumKg: number }[];
      };
      const byGear = Object.fromEntries(
        (record?.gears as SavedGear[]).map((saved) => [saved.gear.codeSnapshot, saved])
      );
      expect(record?.status).toBe('SUBMITTED');
      expect(byGear[gears.setGillnet.code]).toMatchObject({
        statisticalArea: { codeSnapshot: area.code },
        speciesCaught: [{ faoCodeSnapshot: speciesList.cod.code, weightAboveMinimumKg: 30 }]
      });
      expect(byGear[gears.otterTrawl.code]).toMatchObject({
        statisticalArea: { codeSnapshot: secondAreaCode },
        speciesCaught: [{ faoCodeSnapshot: speciesList.haddock.code, weightAboveMinimumKg: 45 }]
      });
    });
  });

  test('the confirmation page is not shown without a submission', async ({ page }) => {
    const response = await page.goto('/confirmation');
    expect(response?.status()).toBe(400);
  });
});
