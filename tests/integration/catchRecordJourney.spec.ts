/**
 * Frontend <-> catch-recording service <-> MongoDB (and reference-data / user-profile for validation and roles):
 * a catch record completed and submitted through the UI is persisted as a submitted record.
 *
 * @since 2026-12-13
 */
import { expect, test } from '../../fixtures/integrationFixture';
import { integrationData } from '../../test-data/integrationData';
import { recordReferencePattern } from '../ui/helpers/catchRecordFlow';
import { testUser } from './support/stack';

const { ownedVessel, port, gear, areaCode, species } = integrationData;

test.describe('Catch record journey', { tag: '@integration' }, () => {
  test.use({
    testFavourites: { ports: [port], gears: [gear.name], species: [species.name] },
    reuseExistingFavourites: true
  });

  test('submitted catch record is persisted', async ({
    accountFavourites,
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
  });
});
