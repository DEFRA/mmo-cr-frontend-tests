/**
 * Remove species from a catch record.
 * Removing a species also removes its catch-weight data and hides it from the selected list;
 * removing all species returns the user to Add Species until at least one is selected.
 *
 * @author Randhir Patel
 * @since 2026-11-11
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type Favourites, noFavourites } from '../helpers/catchRecordFlow';
import { catchSpecies, gears, ports } from '../../../test-data/testData';

// A third vessel species, so removing two species never removes all of them (confirmed in the live catalogue)

const testFavourites: Favourites = {
  ...noFavourites,
  gears: [gears.setLonglines.name],
  species: [catchSpecies.cod.name, catchSpecies.mackerel.name]
};
// Departure and return ports the journey saves as favourites; removed after each test unless already saved
const absentFavourites: Favourites = { ...noFavourites, ports: [ports.first, ports.third] };

test.describe('Remove species', () => {
  test.use({ testFavourites, absentFavourites });

  // Requesting createdRecords signs in and saves the species; its teardown removes only what it added
  test.beforeEach(async ({ navigationFlow, speciesSelectionPage, createdRecords }) => {
    void createdRecords;
    await test.step('The user has one or more species displayed', async () => {
      await navigationFlow.openSpeciesSelectionForNewRecord();
      for (const species of [catchSpecies.cod, catchSpecies.mackerel]) {
        await speciesSelectionPage.selectSpecies(species.name);
        await speciesSelectionPage.enterSpeciesWeights(species.code, species.weight);
      }
      await navigationFlow.saveSpeciesAndReturn();
    });
  });

  // Tests remove species from the vessel, so put them back before the fixture removes the ones it added
  test.afterEach(async ({ navigationFlow, favouritesFlow }) => {
    await navigationFlow.openAccount();
    for (const species of [catchSpecies.cod, catchSpecies.mackerel]) {
      await favouritesFlow.ensureSpeciesAdded(species.name);
    }
    await favouritesFlow.removeSpeciesFromAccount(catchSpecies.shads.name);
  });

  test(
    'Displays saved species and allows selecting them for removal',
    {
      tag: ['@ui', '@regression', '@removeSpecies'],
      annotation: { type: 'Scenario', description: 'SPEC-15: I can remove species I no longer catch' }
    },
    async ({ speciesSelectionPage, removeSpeciesPage }) => {
      await test.step('The user selects Remove Species', async () => {
        await speciesSelectionPage.clickRemoveSpecies();
      });

      await test.step('The user is taken to the Remove Species page', async () => {
        await expect(removeSpeciesPage.pageHeading(), 'Page heading to be visible').toBeVisible();
      });

      await test.step('All selected species are displayed', async () => {
        await expect(
          removeSpeciesPage.speciesCheckbox(catchSpecies.cod.name),
          'Species checkbox to be visible'
        ).toBeVisible();
        await expect(
          removeSpeciesPage.speciesCheckbox(catchSpecies.mackerel.name),
          'Species checkbox to be visible'
        ).toBeVisible();
      });

      await test.step('The user can select one or more species to remove', async () => {
        await removeSpeciesPage.selectSpeciesToRemove(catchSpecies.cod.name);
        await removeSpeciesPage.selectSpeciesToRemove(catchSpecies.mackerel.name);
        await expect(
          removeSpeciesPage.speciesCheckbox(catchSpecies.cod.name),
          'Species checkbox to be checked'
        ).toBeChecked();
        await expect(
          removeSpeciesPage.speciesCheckbox(catchSpecies.mackerel.name),
          'Species checkbox to be checked'
        ).toBeChecked();
      });
    }
  );

  test(
    'Removes selected species and their catch weights when removal is confirmed',
    {
      tag: ['@ui', '@regression', '@removeSpecies'],
      annotation: { type: 'Scenario', description: 'SPEC-15: I can remove species I no longer catch' }
    },
    async ({ navigationFlow, addSpeciesPage, speciesSelectionPage, removeSpeciesPage }) => {
      await test.step('The user has multiple species selected', async () => {
        // The Remove Species page lists the vessel's saved species, so the third species is added to the vessel first
        await navigationFlow.openAddSpecies();
        await addSpeciesPage.searchAndSelectSpecies(catchSpecies.shads.name);
        await addSpeciesPage.clickSaveAndContinue();
        await speciesSelectionPage.expectOnPage();
        await speciesSelectionPage.selectSpecies(catchSpecies.shads.name);
        await speciesSelectionPage.enterSpeciesWeights(catchSpecies.shads.code, catchSpecies.shads.weight);
        await navigationFlow.saveSpeciesAndReturn();
        for (const species of [catchSpecies.cod, catchSpecies.mackerel, catchSpecies.shads]) {
          await expect(
            speciesSelectionPage.weightAboveMinimumInput(species.code),
            `Weight above minimum input to have value ${species.weight}`
          ).toHaveValue(species.weight);
        }
      });

      await test.step('The user selects more than one species for removal', async () => {
        await speciesSelectionPage.clickRemoveSpecies();
        await removeSpeciesPage.selectSpeciesToRemove(catchSpecies.cod.name, catchSpecies.shads.name);
      });

      await test.step('The user confirms removal', async () => {
        await removeSpeciesPage.clickSaveAndContinue();
      });

      await test.step('All selected species are removed from the catch record', async () => {
        await expect(
          speciesSelectionPage.speciesCheckbox(catchSpecies.cod.name),
          'Species checkbox to be hidden'
        ).toBeHidden();
        await expect(
          speciesSelectionPage.speciesCheckbox(catchSpecies.shads.name),
          'Species checkbox to be hidden'
        ).toBeHidden();
        await expect(
          speciesSelectionPage.speciesCheckbox(catchSpecies.mackerel.name),
          'Species checkbox to be visible'
        ).toBeVisible();
      });

      await test.step('Associated catch-weight data is removed', async () => {
        await expect(
          speciesSelectionPage.weightAboveMinimumInput(catchSpecies.cod.code),
          'Weight above minimum input to be hidden'
        ).toBeHidden();
        await expect(
          speciesSelectionPage.weightAboveMinimumInput(catchSpecies.shads.code),
          'Weight above minimum input to be hidden'
        ).toBeHidden();
        await expect(
          speciesSelectionPage.weightAboveMinimumInput(catchSpecies.mackerel.code),
          `Weight above minimum input to have value ${catchSpecies.mackerel.weight}`
        ).toHaveValue(catchSpecies.mackerel.weight);
      });
    }
  );

  test(
    'Preserves species and catch weights when removal is cancelled',
    {
      tag: ['@ui', '@regression', '@removeSpecies'],
      annotation: { type: 'Scenario', description: 'SPEC-16: Leaving Remove species keeps all my species' }
    },
    async ({ speciesSelectionPage, removeSpeciesPage }) => {
      await test.step('The user has selected Remove Species', async () => {
        await speciesSelectionPage.clickRemoveSpecies();
        await expect(removeSpeciesPage.pageHeading(), 'Page heading to be visible').toBeVisible();
      });

      await test.step('The user selects Cancel or Back', async () => {
        await removeSpeciesPage.selectSpeciesToRemove(catchSpecies.cod.name);
        await removeSpeciesPage.common.backLink().click();
      });

      await test.step('No species are removed', async () => {
        await expect(
          speciesSelectionPage.weightAboveMinimumInput(catchSpecies.cod.code),
          `Weight above minimum input to have value ${catchSpecies.cod.weight}`
        ).toHaveValue(catchSpecies.cod.weight);
        await expect(
          speciesSelectionPage.weightAboveMinimumInput(catchSpecies.mackerel.code),
          `Weight above minimum input to have value ${catchSpecies.mackerel.weight}`
        ).toHaveValue(catchSpecies.mackerel.weight);
      });

      await test.step('The user returns to the previous page', async () => {
        await expect(speciesSelectionPage.pageHeading(), 'Page heading to be visible').toBeVisible();
      });
    }
  );

  test(
    'Preserves the remaining species when a previously saved species is removed',
    {
      tag: ['@ui', '@regression', '@removeSpecies'],
      annotation: { type: 'Scenario', description: 'SPEC-15: I can remove species I no longer catch' }
    },
    async ({ speciesSelectionPage, removeSpeciesPage }) => {
      await test.step('Previously selected species are displayed', async () => {
        await expect(
          speciesSelectionPage.weightAboveMinimumInput(catchSpecies.cod.code),
          `Weight above minimum input to have value ${catchSpecies.cod.weight}`
        ).toHaveValue(catchSpecies.cod.weight);
        await expect(
          speciesSelectionPage.weightAboveMinimumInput(catchSpecies.mackerel.code),
          `Weight above minimum input to have value ${catchSpecies.mackerel.weight}`
        ).toHaveValue(catchSpecies.mackerel.weight);
      });

      await test.step('The user can remove existing species', async () => {
        await speciesSelectionPage.clickRemoveSpecies();
        await removeSpeciesPage.selectSpeciesToRemove(catchSpecies.cod.name);
        await removeSpeciesPage.clickSaveAndContinue();
        await expect(
          speciesSelectionPage.speciesCheckbox(catchSpecies.cod.name),
          'Species checkbox to be hidden'
        ).toBeHidden();
        await expect(
          speciesSelectionPage.speciesCheckbox(catchSpecies.mackerel.name),
          'Species checkbox to be visible'
        ).toBeVisible();
      });
    }
  );

  test(
    'Requires selecting at least one species before continuing on Remove species',
    {
      tag: ['@ui', '@regression', '@removeSpecies'],
      annotation: [
        { type: 'Scenario', description: 'SPEC-17: I must choose species to remove' },
        { type: 'Gap', description: 'GAP-S08: empty removal validation wording not designed' }
      ]
    },
    async ({ speciesSelectionPage, removeSpeciesPage }) => {
      await test.step('I open Remove species from vessel', async () => {
        await speciesSelectionPage.clickRemoveSpecies();
        await removeSpeciesPage.expectOnPage();
      });

      await test.step('I select Save and continue without choosing a species', async () => {
        await removeSpeciesPage.clickSaveAndContinue();
      });

      await test.step('I remain on Remove species with an error shown', async () => {
        await removeSpeciesPage.expectOnPage();
        await expect(removeSpeciesPage.errorSummary(), 'Error summary to be visible').toBeVisible();
      });
    }
  );
});
