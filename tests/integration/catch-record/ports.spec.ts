/**
 * Port pages against the real catch-recording service, reference-data ports and MongoDB:
 * favourite ports are stored on the vessel profile, and the trip's departure and return ports are
 * saved as snapshots of the seeded reference data.
 *
 * @since 2026-12-13
 */
import { expect, test } from '../../../fixtures/integrationFixture';
import { integrationData } from '../../../test-data/integrationData';
import { testUser } from '../support/stack';

const { ownedVessel, ports } = integrationData;

const portSnapshot = (port: { id: string; code: string; name: string }) => ({
  id: port.id,
  codeSnapshot: port.code,
  nameSnapshot: port.name
});

test.describe('Ports', { tag: '@integration' }, () => {
  test('adding and removing a favourite port updates the vessel profile', async ({
    accountPage,
    addPortPage,
    catchRecordingDb,
    createdRecords,
    navigationFlow,
    removePortPage
  }) => {
    void createdRecords;
    const favouritePortIds = async () =>
      (await catchRecordingDb.vesselProfiles.findOne({ _id: ownedVessel.id as never }))?.favouritePortIds ?? [];

    await test.step('When I add Newlyn as a favourite port from my account', async () => {
      await navigationFlow.openAccount();
      await accountPage.addPortLink().click();
      await addPortPage.expectNoAccessibilityViolations();
      await addPortPage.searchAndSelectPort(ports.newlyn.name);
      await addPortPage.clickSaveAndContinue();
      await accountPage.expectOnPage();
    });

    await test.step('Then it is stored on the vessel profile', async () => {
      expect(await favouritePortIds()).toContain(ports.newlyn.id);
      expect(await catchRecordingDb.vesselProfiles.findOne({ _id: ownedVessel.id as never })).toMatchObject({
        updatedBy: testUser.objectId
      });
    });

    await test.step('When I remove it', async () => {
      await accountPage.removePortLink().click();
      await removePortPage.expectOnPage();
      await removePortPage.expectNoAccessibilityViolations();
      await removePortPage.removePorts(ports.newlyn.name);
      await accountPage.expectOnPage();
    });

    await test.step('Then it is no longer stored', async () => {
      expect(await favouritePortIds()).not.toContain(ports.newlyn.id);
    });
  });

  test.describe('in a catch record', () => {
    test.use({
      testFavourites: { ports: [ports.plymouth.name, ports.newlyn.name], gears: [], species: [] },
      reuseExistingFavourites: false
    });

    test('different departure and return ports are saved as reference-data snapshots', async ({
      catchRecordFlow,
      catchRecordingDb,
      createdRecords,
      departurePortPage
    }) => {
      void createdRecords;
      const reference = await catchRecordFlow.startRecord(ownedVessel.name);
      await catchRecordFlow.enterSameDayTrip();
      await departurePortPage.expectNoAccessibilityViolations();
      await catchRecordFlow.selectPorts(ports.plymouth.name, ports.newlyn.name);

      expect((await catchRecordingDb.findRecord(reference))?.trip).toMatchObject({
        departurePort: portSnapshot(ports.plymouth),
        returnPort: portSnapshot(ports.newlyn)
      });
    });
  });

  test.describe('in a resumed draft that set off from and returned to the same port', () => {
    test.use({
      testFavourites: { ports: [ports.plymouth.name, ports.newlyn.name], gears: [], species: [] },
      reuseExistingFavourites: false
    });

    let reference = '';

    // Going back to the port questions of a resumed draft asks to confirm the saved port
    test.beforeEach(
      async ({
        catchRecordFlow,
        createdRecords,
        draftRecordPage,
        gearSelectionPage,
        navigationFlow,
        recordsPage,
        returnPortPage
      }) => {
        void createdRecords;
        reference = await catchRecordFlow.startRecord(ownedVessel.name);
        await catchRecordFlow.enterSameDayTrip();
        await catchRecordFlow.selectPorts(ports.plymouth.name, ports.plymouth.name);

        await navigationFlow.openRecords();
        await recordsPage.openRecord(reference);
        await draftRecordPage.completeCatchRecordRadio().check();
        await draftRecordPage.clickSaveAndContinue();
        await gearSelectionPage.expectOnPage();
        await gearSelectionPage.common.backLink().click();
        await returnPortPage.expectOnPage();
        await returnPortPage.common.backLink().click();
      }
    );

    test('confirming the same port keeps the saved ports and continues to gear', async ({
      catchRecordingDb,
      confirmSamePortPage,
      gearSelectionPage
    }) => {
      const before = await catchRecordingDb.findRecord(reference);

      await confirmSamePortPage.expectOnPage();
      await expect(confirmSamePortPage.pageHeading()).toContainText(ports.plymouth.name);
      await confirmSamePortPage.expectNoAccessibilityViolations();
      await confirmSamePortPage.selectSamePort(true);
      await confirmSamePortPage.clickSaveAndContinue();
      await gearSelectionPage.expectOnPage();

      const after = await catchRecordingDb.findRecord(reference);
      expect(after?.trip.departurePort).toEqual(before?.trip.departurePort);
      expect(after?.trip.returnPort).toEqual(before?.trip.returnPort);
    });

    test('saying no lets me choose a different return port, which is saved', async ({
      catchRecordingDb,
      confirmSamePortPage,
      departurePortPage,
      gearSelectionPage,
      returnPortPage
    }) => {
      await confirmSamePortPage.selectSamePort(false);
      await confirmSamePortPage.clickSaveAndContinue();
      await departurePortPage.expectOnPage();
      await departurePortPage.selectPort(ports.plymouth.name);
      await departurePortPage.clickSaveAndContinue();
      await returnPortPage.expectOnPage();
      await returnPortPage.portRadio(ports.newlyn.name).first().check();
      await returnPortPage.clickSaveAndContinue();
      await gearSelectionPage.expectOnPage();

      expect((await catchRecordingDb.findRecord(reference))?.trip).toMatchObject({
        departurePort: portSnapshot(ports.plymouth),
        returnPort: portSnapshot(ports.newlyn)
      });
    });
  });

  test('ports searched for during the journey are saved on the trip and as favourites', async ({
    addPortPage,
    catchRecordFlow,
    catchRecordingDb,
    createdRecords,
    gearSelectionPage,
    returnPortPage
  }) => {
    void createdRecords;
    const reference = await catchRecordFlow.startRecord(ownedVessel.name);
    await catchRecordFlow.enterSameDayTrip();

    await test.step('With no favourite ports, I search for the departure port', async () => {
      await addPortPage.expectOnPage();
      await addPortPage.expectNoAccessibilityViolations();
      await addPortPage.searchAndSelectPort(ports.plymouth.name);
      await addPortPage.clickSaveAndContinue();
    });

    await test.step('Then I add a different return port by searching', async () => {
      await returnPortPage.expectOnPage();
      await returnPortPage.expectNoAccessibilityViolations();
      await returnPortPage.clickAddPort();
      await expect(addPortPage.returnPortHeading()).toBeVisible();
      await addPortPage.searchAndSelectPort(ports.padstow.name);
      await addPortPage.clickSaveAndContinue();
      await gearSelectionPage.expectOnPage();
    });

    await test.step('Both ports are saved on the trip and on the vessel profile', async () => {
      expect((await catchRecordingDb.findRecord(reference))?.trip).toMatchObject({
        departurePort: portSnapshot(ports.plymouth),
        returnPort: portSnapshot(ports.padstow)
      });
      const profile = await catchRecordingDb.vesselProfiles.findOne({ _id: ownedVessel.id as never });
      expect(profile?.favouritePortIds).toEqual(expect.arrayContaining([ports.plymouth.id, ports.padstow.id]));
    });
  });
});
