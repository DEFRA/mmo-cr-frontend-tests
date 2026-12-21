/**
 * Your account and skipper pages against the real reference-data, catch-recording and user-profile services:
 * the account shows the signed-in user, seeded vessels and saved favourites, and skippers added or removed
 * are stored on the vessel profile.
 *
 * @since 2026-12-13
 */
import { expect, test } from '../../../fixtures/integrationFixture';
import { integrationData, seededReferenceData } from '../../../test-data/integrationData';
import { testUser } from '../support/stack';

const { ownedVessel, skipperOnlyVessel, port, gears, speciesList } = integrationData;
const skipper = {
  firstName: 'Alex',
  lastName: 'Mariner',
  email: 'alex.mariner@example.com',
  phoneNumber: '07700900123'
};
const skipperName = `${skipper.firstName} ${skipper.lastName}`;

test.describe('Your account', { tag: '@integration' }, () => {
  test.describe('with saved favourites', () => {
    test.use({
      testFavourites: { ports: [port], gears: [gears.setGillnet.name], species: [speciesList.cod.name] },
      reuseExistingFavourites: false
    });

    test('shows the signed-in user, the seeded vessels and the saved favourites', async ({
      accountPage,
      createdRecords,
      navigationFlow
    }) => {
      void createdRecords;
      await navigationFlow.openAccount();
      await accountPage.expectNoAccessibilityViolations();

      await expect(accountPage.mainContent()).toContainText(testUser.email);
      for (const vessel of seededReferenceData.vessels().filter((seeded) => seeded.status === 'active')) {
        await expect(accountPage.vesselNameHeading(vessel.name)).toContainText(vessel.identifiers.externalMark);
      }
      expect(await accountPage.getPortsUsed(ownedVessel.name)).toEqual([port]);
      expect(await accountPage.getGearsOnboard(ownedVessel.name)).toEqual([gears.setGillnet.name]);
      expect(await accountPage.getSpeciesCaught(ownedVessel.name)).toEqual([speciesList.cod.name]);
    });
  });

  // FINDING (frontend): "Vessel owned" lists every vessel from reference-data, not the user's roles.
  // The test user owns ACHILLES and is only a Skipper of SEA SPRAY. Remove fixme once fixed.
  test.fixme('lists owned and skippered vessels according to the user roles', async ({
    accountPage,
    createdRecords,
    navigationFlow
  }) => {
    void createdRecords;
    await navigationFlow.openAccount();
    await expect(accountPage.summaryValue('Vessel owned', ownedVessel.name)).not.toContainText(skipperOnlyVessel.name);
    await expect(accountPage.mainContent()).toContainText(/Vessels skipper of\s+SEA SPRAY/);
  });

  test('a skipper added from the account is stored on the vessel profile', async ({
    accountPage,
    addSkipperPage,
    catchRecordingDb,
    createdRecords,
    navigationFlow,
    page,
    skipperCheckPage,
    skipperConfirmationPage,
    skipperDetailsPage
  }) => {
    void createdRecords;
    await navigationFlow.openAccount();
    await page
      .getByRole('link', { name: /^Add skipper/ })
      .first()
      .click();

    await addSkipperPage.expectOnPage();
    await addSkipperPage.expectNoAccessibilityViolations();
    await addSkipperPage.selectAddSkipper(true);
    await addSkipperPage.clickSaveAndContinue();

    await skipperDetailsPage.expectOnPage();
    await skipperDetailsPage.expectNoAccessibilityViolations();
    await skipperDetailsPage.enterDetails(skipper);
    await skipperDetailsPage.clickSaveAndContinue();

    await skipperCheckPage.expectOnPage();
    await skipperCheckPage.expectNoAccessibilityViolations();
    await expect(skipperCheckPage.mainContent()).toContainText(skipper.email);
    await skipperCheckPage.confirmAndSubmit();

    await skipperConfirmationPage.expectOnPage();
    await skipperConfirmationPage.expectNoAccessibilityViolations();

    const profile = await catchRecordingDb.vesselProfiles.findOne({ _id: ownedVessel.id as never });
    expect(profile?.skippers).toEqual([
      expect.objectContaining({
        name: skipperName,
        email: skipper.email,
        phoneNumber: skipper.phoneNumber,
        createdBy: testUser.objectId
      })
    ]);

    await skipperConfirmationPage.goToAccountButton().click();
    await accountPage.expectOnPage();
    await expect(accountPage.summaryValue('Skippers', ownedVessel.name)).toContainText(skipperName);
  });

  // FINDING (frontend): the confirmation heading reads "Skipper added for vessel selected vessel".
  test.fixme('the skipper confirmation names the vessel', async ({ page, skipperConfirmationPage }) => {
    await page.goto(`/skipper-confirmation?vesselId=${ownedVessel.id}`);
    await expect(skipperConfirmationPage.pageHeading()).toContainText(ownedVessel.name);
  });

  test('skipper names are required and nothing is saved without them', async ({
    addSkipperPage,
    catchRecordingDb,
    page,
    skipperDetailsPage
  }) => {
    await page.goto(`/add-skipper?vesselId=${ownedVessel.id}`);
    await addSkipperPage.selectAddSkipper(true);
    await addSkipperPage.clickSaveAndContinue();
    await skipperDetailsPage.clickSaveAndContinue();

    await skipperDetailsPage.expectOnPage();
    await expect(skipperDetailsPage.errorSummary()).toBeVisible();
    await skipperDetailsPage.expectNoAccessibilityViolations();
    expect((await catchRecordingDb.vesselProfiles.findOne({ _id: ownedVessel.id as never }))?.skippers ?? []).toEqual(
      []
    );
  });

  test('removing a skipper deletes it from the vessel profile', async ({
    accountPage,
    addSkipperPage,
    catchRecordingDb,
    createdRecords,
    navigationFlow,
    page,
    removeSkipperPage,
    skipperCheckPage,
    skipperConfirmationPage,
    skipperDetailsPage
  }) => {
    void createdRecords;
    await page.goto(`/add-skipper?vesselId=${ownedVessel.id}`);
    await addSkipperPage.selectAddSkipper(true);
    await addSkipperPage.clickSaveAndContinue();
    await skipperDetailsPage.enterDetails(skipper);
    await skipperDetailsPage.clickSaveAndContinue();
    await skipperCheckPage.confirmAndSubmit();
    await skipperConfirmationPage.expectOnPage();

    await navigationFlow.openAccount();
    await page
      .getByRole('link', { name: /^Remove skipper/ })
      .first()
      .click();
    await removeSkipperPage.expectOnPage();
    await removeSkipperPage.expectNoAccessibilityViolations();
    await removeSkipperPage.removeSkippers(skipperName);

    await accountPage.expectOnPage();
    expect((await catchRecordingDb.vesselProfiles.findOne({ _id: ownedVessel.id as never }))?.skippers).toEqual([]);
    await expect(accountPage.summaryValue('Skippers', ownedVessel.name)).not.toContainText(skipperName);
  });
});
