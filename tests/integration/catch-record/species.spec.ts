/**
 * Species pages against the real reference-data species and catch-recording service:
 * favourite species are stored on the vessel profile, caught weights are saved on the gear, and
 * catch kept onboard (not landed) is saved as its own section.
 *
 * @since 2026-12-13
 */
import { expect, test } from '../../../fixtures/integrationFixture';
import { integrationData } from '../../../test-data/integrationData';

const { ownedVessel, port, gears, area, speciesList } = integrationData;

test.describe('Species', { tag: '@integration' }, () => {
  test('adding and removing a favourite species updates the vessel profile', async ({
    catchRecordingDb,
    createdRecords,
    favouritesFlow,
    navigationFlow
  }) => {
    void createdRecords;
    const favouriteSpeciesIds = async () =>
      (await catchRecordingDb.vesselProfiles.findOne({ _id: ownedVessel.id as never }))?.favouriteSpeciesIds ?? [];

    await navigationFlow.openAccount();
    await favouritesFlow.addSpeciesToAccount(speciesList.haddock.name);
    expect(await favouriteSpeciesIds()).toContain(speciesList.haddock.id);

    await favouritesFlow.removeSpeciesFromAccount(speciesList.haddock.name);
    expect(await favouriteSpeciesIds()).not.toContain(speciesList.haddock.id);
  });

  test('species are searchable by name and code, falling back to the scientific name', async ({
    accountPage,
    addSpeciesPage,
    createdRecords,
    navigationFlow
  }) => {
    void createdRecords;
    await navigationFlow.openAccount();
    await accountPage.addSpeciesLink().click();
    await addSpeciesPage.expectOnPage();
    await addSpeciesPage.expectNoAccessibilityViolations();

    expect(await addSpeciesPage.searchSpeciesOptions('Had')).toEqual([speciesList.haddock.name]);
    expect(await addSpeciesPage.searchSpeciesOptions('COD')).toEqual([speciesList.cod.name]);
    // MAC has no common or local name in the seed
    expect(await addSpeciesPage.searchSpeciesOptions('MAC')).toEqual(['Scomber scombrus (MAC)']);
  });

  test.describe('in a catch record', () => {
    test.use({
      testFavourites: {
        ports: [port],
        gears: [gears.setGillnet.name],
        species: [speciesList.cod.name, speciesList.haddock.name]
      },
      reuseExistingFavourites: false
    });

    let reference = '';

    test.beforeEach(async ({ catchRecordFlow, createdRecords }) => {
      void createdRecords;
      reference = await catchRecordFlow.startRecord(ownedVessel.name);
      await catchRecordFlow.enterSameDayTrip();
      await catchRecordFlow.selectPorts(port, port);
      await catchRecordFlow.selectGears([{ name: gears.setGillnet.name }]);
      await catchRecordFlow.selectAreaForCurrentGear(area.code);
    });

    test('caught species and their weights are saved on the gear', async ({
      catchNotLandedPage,
      catchRecordingDb,
      speciesSelectionPage
    }) => {
      await speciesSelectionPage.expectNoAccessibilityViolations();
      await speciesSelectionPage.selectSpecies(speciesList.cod.name);
      await speciesSelectionPage.enterSpeciesWeights(speciesList.cod.code, '100', '5', '2');
      await speciesSelectionPage.selectSpecies(speciesList.haddock.name);
      await speciesSelectionPage.enterSpeciesWeights(speciesList.haddock.code, '40');
      await speciesSelectionPage.clickSaveAndContinue();
      await catchNotLandedPage.expectOnPage();

      const [gear] = ((await catchRecordingDb.findRecord(reference))?.gears ?? []) as {
        speciesCaught: { faoCodeSnapshot: string }[];
      }[];
      const byCode = Object.fromEntries((gear?.speciesCaught ?? []).map((caught) => [caught.faoCodeSnapshot, caught]));
      expect(byCode).toMatchObject({
        [speciesList.cod.code]: {
          id: speciesList.cod.id,
          weightAboveMinimumKg: 100,
          weightBelowMinimumKg: 5,
          weightLegallyDiscardedKg: 2
        },
        [speciesList.haddock.code]: { id: speciesList.haddock.id, weightAboveMinimumKg: 40 }
      });
    });

    test('a non-numeric weight is rejected and nothing is saved', async ({
      catchRecordingDb,
      speciesSelectionPage
    }) => {
      await speciesSelectionPage.selectSpecies(speciesList.cod.name);
      await speciesSelectionPage.enterSpeciesWeights(speciesList.cod.code, 'lots');
      await speciesSelectionPage.clickSaveAndContinue();

      await speciesSelectionPage.expectOnPage();
      await expect(speciesSelectionPage.errorSummary()).toBeVisible();
      await expect(speciesSelectionPage.weightAboveMinimumError(speciesList.cod.code)).toBeVisible();
      await speciesSelectionPage.expectNoAccessibilityViolations();
      expect((await catchRecordingDb.findRecord(reference))?.gears).toMatchObject([{ speciesCaught: [] }]);
    });

    test('catch kept onboard is saved as species not landed', async ({
      catchNotLandedPage,
      catchRecordingDb,
      checkAnswersPage,
      speciesNotLandedPage,
      speciesSelectionPage
    }) => {
      await speciesSelectionPage.selectSpecies(speciesList.cod.name);
      await speciesSelectionPage.enterSpeciesWeights(speciesList.cod.code, '100');
      await speciesSelectionPage.clickSaveAndContinue();

      await catchNotLandedPage.expectOnPage();
      await catchNotLandedPage.expectNoAccessibilityViolations();
      await catchNotLandedPage.selectCatchNotLanded(true);
      await catchNotLandedPage.clickSaveAndContinue();
      await speciesNotLandedPage.expectOnPage();
      await speciesNotLandedPage.expectNoAccessibilityViolations();
      await speciesNotLandedPage.selectSpecies(speciesList.cod.name);
      await speciesNotLandedPage.enterWeightKeptOnboard('12');
      await speciesNotLandedPage.clickSaveAndContinue();
      await checkAnswersPage.expectOnPage();

      expect((await catchRecordingDb.findRecord(reference))?.speciesNotLanded).toEqual([
        { id: speciesList.cod.id, faoCodeSnapshot: speciesList.cod.code, nameSnapshot: 'Cod', weightAboveMinimumKg: 12 }
      ]);
    });
  });
});
