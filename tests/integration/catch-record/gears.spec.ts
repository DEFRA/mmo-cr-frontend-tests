/**
 * Gear pages against the real catch-recording service, reference-data gears and MongoDB:
 * favourite gears are stored on the vessel profile, and selected gears are saved on the record with
 * their measurements as reference-data characteristic snapshots.
 *
 * @since 2026-12-13
 */
import { expect, test } from '../../../fixtures/integrationFixture';
import { integrationData } from '../../../test-data/integrationData';

const { ownedVessel, port, gears } = integrationData;

test.describe('Gears', { tag: '@integration' }, () => {
  test('adding and removing a favourite gear updates the vessel profile', async ({
    catchRecordingDb,
    createdRecords,
    favouritesFlow,
    navigationFlow
  }) => {
    void createdRecords;
    const favouriteGearIds = async () =>
      (await catchRecordingDb.vesselProfiles.findOne({ _id: ownedVessel.id as never }))?.favouriteGearIds ?? [];

    await navigationFlow.openAccount();
    await favouritesFlow.addGearToAccount(gears.setGillnet.name);
    expect(await favouriteGearIds()).toContain(gears.setGillnet.id);

    await favouritesFlow.removeGearFromAccount(gears.setGillnet.name);
    expect(await favouriteGearIds()).not.toContain(gears.setGillnet.id);
  });

  test.describe('in a catch record', () => {
    test.use({
      testFavourites: { ports: [port], gears: [gears.setGillnet.name, gears.otterTrawl.name], species: [] },
      reuseExistingFavourites: false
    });

    test('a selected gear is saved with its measurement as a characteristic snapshot', async ({
      catchRecordFlow,
      catchRecordingDb,
      createdRecords,
      gearSelectionPage,
      statisticalAreaPage
    }) => {
      void createdRecords;
      const reference = await catchRecordFlow.startRecord(ownedVessel.name);
      await catchRecordFlow.enterSameDayTrip();
      await catchRecordFlow.selectPorts(port, port);

      await gearSelectionPage.expectNoAccessibilityViolations();
      await gearSelectionPage.selectGear(gears.setGillnet.name, '7');
      await gearSelectionPage.clickSaveAndContinue();
      await expect(statisticalAreaPage.pageHeadingForGear()).toBeVisible();

      expect((await catchRecordingDb.findRecord(reference))?.gears).toMatchObject([
        {
          gear: { id: gears.setGillnet.id, codeSnapshot: gears.setGillnet.code, nameSnapshot: gears.setGillnet.name },
          characteristics: [
            {
              value: 7,
              nameSnapshot: gears.setGillnet.measurement.name,
              unitSnapshot: gears.setGillnet.measurement.unit
            }
          ],
          statisticalArea: null,
          speciesCaught: []
        }
      ]);
    });

    test('two selected gears are saved as separate gear entries', async ({
      catchRecordFlow,
      catchRecordingDb,
      createdRecords,
      gearSelectionPage,
      statisticalAreaPage
    }) => {
      void createdRecords;
      const reference = await catchRecordFlow.startRecord(ownedVessel.name);
      await catchRecordFlow.enterSameDayTrip();
      await catchRecordFlow.selectPorts(port, port);

      await gearSelectionPage.selectGear(gears.setGillnet.name, '2');
      await gearSelectionPage.selectGear(gears.otterTrawl.name, '50');
      await gearSelectionPage.clickSaveAndContinue();
      await expect(statisticalAreaPage.pageHeadingForGear()).toBeVisible();

      const saved = (await catchRecordingDb.findRecord(reference))?.gears as { gear: { codeSnapshot: string } }[];
      expect(saved.map((entry) => entry.gear.codeSnapshot).sort()).toEqual(
        [gears.otterTrawl.code, gears.setGillnet.code].sort()
      );
      expect(new Set(saved.map((entry) => (entry as unknown as { associationId: string }).associationId)).size).toBe(2);
    });

    // FINDING (frontend): the measurement range from reference-data (mesh size 20-300 mm) is not enforced.
    // A value of 1 is sent, catch-recording rejects it with VALUE_OUT_OF_RANGE, and the user only sees
    // "The catch record is not ready. Check your answers." Remove fixme once the frontend validates the range.
    test.fixme('an out-of-range measurement is rejected on the gear page and not saved', async ({
      catchRecordFlow,
      catchRecordingDb,
      createdRecords,
      gearSelectionPage
    }) => {
      void createdRecords;
      const reference = await catchRecordFlow.startRecord(ownedVessel.name);
      await catchRecordFlow.enterSameDayTrip();
      await catchRecordFlow.selectPorts(port, port);

      await gearSelectionPage.selectGear(gears.otterTrawl.name, '1');
      await gearSelectionPage.clickSaveAndContinue();

      await gearSelectionPage.expectOnPage();
      await expect(gearSelectionPage.errorSummary()).toContainText(gears.otterTrawl.measurement.name);
      expect((await catchRecordingDb.findRecord(reference))?.gears).toEqual([]);
    });
  });
});
