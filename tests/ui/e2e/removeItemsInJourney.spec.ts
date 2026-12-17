/**
 * Remove a fishing gear or species mid-journey and submit the remaining catch record.
 * Traceability: G7 (CRAR ticket TBC).
 *
 * @author Randhir Patel
 * @since 2026-12-03
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type Favourites } from '../helpers/catchRecordFlow';
import { areas, catchSpecies, checkAnswers, errorMessages, gears, ports, vessels } from '../../../test-data/testData';

const testFavourites: Favourites = {
  ports: [ports.first],
  gears: [gears.setLonglines.name, gears.trollingLines.name],
  species: [catchSpecies.cod.name, catchSpecies.mackerel.name]
};

test.describe('Remove Items During Journey', () => {
  test.use({ testFavourites, reuseExistingFavourites: true });

  test.afterEach(async ({ navigationFlow, favouritesFlow, accountFavourites }) => {
    await navigationFlow.openAccount();
    await favouritesFlow.ensureGearAdded(accountFavourites.gear(1).name);
    await favouritesFlow.ensureSpeciesAdded(accountFavourites.speciesCatch(0).name);
    await favouritesFlow.ensureSpeciesAdded(accountFavourites.speciesCatch(1).name);
  });

  test(
    'Remove a gear before submitting',
    {
      tag: ['@ui', '@regression', '@removeItems', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'GEAR-15: I can remove gear I no longer use' },
        { type: 'Scenario', description: 'GEAR-20: Removing a gear from the trip removes its catch' }
      ]
    },
    async ({
      createdRecords,
      accountFavourites,
      catchRecordFlow,
      checkAnswersPage,
      gearSelectionPage,
      removeGearPage,
      confirmationPage
    }) => {
      void createdRecords;
      test.slow();
      const firstGear = accountFavourites.gear(0);
      const secondGear = accountFavourites.gear(1);
      const firstSpecies = accountFavourites.speciesCatch(0);
      const secondSpecies = { ...accountFavourites.speciesCatch(1), weight: catchSpecies.mackerel.weight };

      await test.step('I have recorded catch against two fishing gears', async () => {
        await catchRecordFlow.completeRecordToReview({
          vesselName: vessels.testVessel,
          departurePort: accountFavourites.port(0),
          returnPort: accountFavourites.port(0),
          gearCatches: [
            { gear: firstGear, areaCode: areas.validCode, species: [firstSpecies] },
            { gear: secondGear, areaCode: areas.validCode, species: [secondSpecies] }
          ]
        });
        await checkAnswersPage.clickChangeLinkFor(checkAnswers.summaryKeys.gearType);
        await gearSelectionPage.expectOnPage();
      });

      await test.step('I remove one fishing gear', async () => {
        await gearSelectionPage.removeGearLink().click();
        await removeGearPage.expectOnPage();
        await removeGearPage.selectGearToRemove(secondGear.name);
      });

      await test.step('I confirm the removal', async () => {
        await removeGearPage.clickSaveAndContinue();
        await gearSelectionPage.expectOnPage();
        await gearSelectionPage.clickSaveAndContinue();
        await catchRecordFlow.continueSavedAnswersToReview();
      });

      await test.step('Only the remaining gear and its catch should be shown on the review', async () => {
        await expect(
          checkAnswersPage.gearSection(firstGear.name),
          'Remaining gear section to be visible'
        ).toBeVisible();
        await expect(checkAnswersPage.gearSection(secondGear.name), 'Removed gear section to be absent').toHaveCount(0);
      });

      await test.step('I should be able to submit the record', async () => {
        await checkAnswersPage.clickAcceptAndSubmit();
        await confirmationPage.expectOnPage();
      });
    }
  );

  test(
    'Remove a species before submitting',
    {
      tag: ['@ui', '@regression', '@removeItems', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'SPEC-15: I can remove species I no longer catch' },
        { type: 'Scenario', description: 'SPEC-19: Only species I chose appear on Check your details' }
      ]
    },
    async ({
      createdRecords,
      accountFavourites,
      catchRecordFlow,
      speciesSelectionPage,
      removeSpeciesPage,
      checkAnswersPage,
      confirmationPage
    }) => {
      void createdRecords;
      test.slow();
      const port = accountFavourites.port(0);
      const gear = accountFavourites.gear(0);
      const firstSpecies = accountFavourites.speciesCatch(0);
      const secondSpecies = { ...accountFavourites.speciesCatch(1), weight: catchSpecies.mackerel.weight };

      await test.step('I have recorded two species against a fishing gear', async () => {
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterSameDayTrip();
        await catchRecordFlow.selectPorts(port, port);
        await catchRecordFlow.selectGears([gear]);
        await catchRecordFlow.selectAreaForCurrentGear(areas.validCode);
        await catchRecordFlow.enterSpeciesForCurrentGear([firstSpecies, secondSpecies]);
      });

      await test.step('I remove one species', async () => {
        await speciesSelectionPage.common.backLink().click();
        await speciesSelectionPage.expectOnPage();
        await speciesSelectionPage.clickRemoveSpecies();
        await removeSpeciesPage.expectOnPage();
        await removeSpeciesPage.selectSpeciesToRemove(secondSpecies.name);
      });

      await test.step('I confirm the removal', async () => {
        await removeSpeciesPage.clickSaveAndContinue();
        await speciesSelectionPage.expectOnPage();
        await speciesSelectionPage.clickSaveAndContinue();
        await catchRecordFlow.confirmAllCatchLanded();
      });

      await test.step('Only the remaining species and its weight should be shown on the review', async () => {
        await expect(
          checkAnswersPage.speciesSection(firstSpecies.name, gear.name),
          'Remaining species section to be visible'
        ).toBeVisible();
        await expect(
          checkAnswersPage.speciesSection(secondSpecies.name, gear.name),
          'Removed species section to be absent'
        ).toHaveCount(0);
      });

      await test.step('I should be able to submit the record', async () => {
        await checkAnswersPage.clickAcceptAndSubmit();
        await confirmationPage.expectOnPage();
      });
    }
  );

  test(
    'Removing the only species requires a species to be added',
    {
      tag: ['@ui', '@regression', '@removeItems', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'SPEC-03: I must choose at least one species' },
        { type: 'Scenario', description: 'SPEC-15: I can remove species I no longer catch' }
      ]
    },
    async ({ createdRecords, accountFavourites, catchRecordFlow, speciesSelectionPage, removeSpeciesPage }) => {
      void createdRecords;
      const port = accountFavourites.port(0);
      const gear = accountFavourites.gear(0);
      const firstSpecies = accountFavourites.speciesCatch(0);

      await test.step('I have recorded one species against a fishing gear', async () => {
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterSameDayTrip();
        await catchRecordFlow.selectPorts(port, port);
        await catchRecordFlow.selectGears([gear]);
        await catchRecordFlow.selectAreaForCurrentGear(areas.validCode);
        await catchRecordFlow.enterSpeciesForCurrentGear([firstSpecies]);
      });

      await test.step('I remove that species', async () => {
        await speciesSelectionPage.common.backLink().click();
        await speciesSelectionPage.clickRemoveSpecies();
        await removeSpeciesPage.selectSpeciesToRemove(firstSpecies.name);
        await removeSpeciesPage.clickSaveAndContinue();
      });

      await test.step('I attempt to continue', async () => {
        await speciesSelectionPage.clickSaveAndContinue();
      });

      await test.step('I should be told to add at least one species', async () => {
        await expect(
          speciesSelectionPage.errorSummary(),
          `Error summary to contain ${errorMessages.species.noneSelected}`
        ).toContainText(errorMessages.species.noneSelected);
      });
    }
  );
});
