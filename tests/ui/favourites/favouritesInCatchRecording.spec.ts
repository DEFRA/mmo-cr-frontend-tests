/**
 * Favourites offered during catch recording.
 * Saved favourite gear, species and ports are displayed before the wider catalogue is searched.
 *
 * @author Randhir Patel
 * @since 2026-11-16
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { ports, gears, catchSpecies } from '../../../test-data/testData';

test.describe('Favourites offered during catch recording', () => {
  test.beforeEach(async ({ navigationFlow }) => {
    await test.step('I am signed in and on the account page', async () => {
      await navigationFlow.signInAndOpenAccount({
        requiredCredentialsMessage:
          'CATCH_RECORDING_EMAIL and CATCH_RECORDING_PASSWORD are required for favourites UI tests'
      });
    });
  });

  // Page fixtures are per test, so clean-up runs after each test rather than in afterAll
  test.afterEach(async ({ navigationFlow, favouritesFlow, catchRecordFlow }) => {
    try {
      await catchRecordFlow.deleteCreatedDrafts();
    } finally {
      await navigationFlow.openAccount();
      await favouritesFlow.removeSpeciesFromAccount(catchSpecies.cod.name);
      await favouritesFlow.removeGearFromAccount(gears.setLonglines.name);
      await favouritesFlow.removePortsFromAccount([ports.first, ports.second, ports.third]);
    }
  });

  test(
    'Displays favourite gear before the wider catalogue is searched',
    {
      tag: ['@ui', '@smoke', '@favouriteGear'],
      annotation: { type: 'Scenario', description: 'ACC-19: My favourites are offered first when I record a catch' }
    },
    async ({ favouritesFlow, navigationFlow, gearSelectionPage, addGearPage }) => {
      await test.step('I have previously saved favourite gear', async () => {
        await favouritesFlow.ensureGearAdded(gears.setLonglines.name);
      });

      await test.step('I open gear selection during catch recording', async () => {
        // Favourites are saved per vessel, so a record must be started to give gear selection its vessel
        await navigationFlow.openGearSelectionForNewRecord();
      });

      await test.step('My favourite is displayed before I search the wider catalogue', async () => {
        await expect(
          gearSelectionPage.gearCheckbox(gears.setLonglines.name),
          'Gear checkbox to be visible'
        ).toBeVisible();
      });

      await test.step('I can still search the wider gear catalogue', async () => {
        await gearSelectionPage.addGearLink().click();
        await expect(addGearPage.gearInput(), 'Gear input to be empty').toBeEmpty();
        await addGearPage.searchGearOptions(gears.searchable.searchTerm);
        await expect(addGearPage.gearOption(gears.searchable.name), 'Gear option to be visible').toBeVisible();
      });
    }
  );

  test(
    'Displays favourite species before the wider catalogue is searched',
    {
      tag: ['@ui', '@smoke', '@favouriteSpecies'],
      annotation: { type: 'Scenario', description: 'ACC-19: My favourites are offered first when I record a catch' }
    },
    async ({ favouritesFlow, speciesSelectionPage, navigationFlow, addSpeciesPage }) => {
      await test.step('I have previously saved a favourite species', async () => {
        await favouritesFlow.ensureSpeciesAdded(catchSpecies.cod.name);
      });

      await test.step('I open species selection during catch recording', async () => {
        await favouritesFlow.ensureGearAdded(gears.setLonglines.name);
        await navigationFlow.openSpeciesSelectionForNewRecord();
      });

      await test.step('My favourite is displayed before I search the wider catalogue', async () => {
        await expect(
          speciesSelectionPage.speciesCheckbox(catchSpecies.cod.name),
          'Species checkbox to be visible'
        ).toBeVisible();
      });

      await test.step('I can still search the wider species catalogue', async () => {
        await navigationFlow.openAddSpecies();
        await expect(addSpeciesPage.speciesInput(), 'Species input to be empty').toBeEmpty();
        await addSpeciesPage.speciesInput().fill(catchSpecies.searchTerms.second);
        await expect(addSpeciesPage.searchResults().first(), 'Search results to be visible').toBeVisible();
      });
    }
  );

  test(
    'Prevents progression when a favourite species has no mandatory catch weight',
    {
      tag: ['@ui', '@regression', '@favouriteSpecies'],
      annotation: [
        { type: 'Scenario', description: 'SPEC-07: Weight above minimum size is required' },
        { type: 'Scenario', description: 'ACC-19: My favourites are offered first when I record a catch' }
      ]
    },
    async ({ favouritesFlow, navigationFlow, speciesSelectionPage }) => {
      await test.step('I have a saved favourite species', async () => {
        await favouritesFlow.ensureSpeciesAdded(catchSpecies.cod.name);
      });

      await test.step('I open species selection during catch recording', async () => {
        await favouritesFlow.ensureGearAdded(gears.setLonglines.name);
        await navigationFlow.openSpeciesSelectionForNewRecord();
      });

      await test.step('My favourite is available without searching the catalogue', async () => {
        await expect(
          speciesSelectionPage.speciesCheckbox(catchSpecies.cod.name),
          'Species checkbox to be visible'
        ).toBeVisible();
      });

      await test.step('I select the favourite and continue without entering its catch weight', async () => {
        await speciesSelectionPage.uncheckAllSpecies();
        await speciesSelectionPage.speciesCheckbox(catchSpecies.cod.name).check();
        await speciesSelectionPage.weightAboveMinimumInput(catchSpecies.cod.code).clear();
        await speciesSelectionPage.clickSaveAndContinue();
      });

      await test.step('Mandatory catch-weight validation prevents progression', async () => {
        await speciesSelectionPage.expectOnPage();
        await expect(
          speciesSelectionPage.speciesCheckbox(catchSpecies.cod.name),
          'Species checkbox to be checked'
        ).toBeChecked();
        await expect(
          speciesSelectionPage.weightAboveMinimumInput(catchSpecies.cod.code),
          'Weight above minimum input to be empty'
        ).toBeEmpty();
        await expect(speciesSelectionPage.errorSummary(), 'Error summary to be visible').toBeVisible();
        await expect(
          speciesSelectionPage.weightAboveMinimumError(catchSpecies.cod.code),
          'Weight above minimum error to be visible'
        ).toBeVisible();
      });
    }
  );

  for (const portType of ['departure', 'return'] as const) {
    test(
      `Suggests favourite ports before searching during ${portType}-port entry`,
      {
        tag: ['@ui', '@smoke', '@favouritePorts'],
        annotation: {
          type: 'Scenario',
          description:
            portType === 'departure'
              ? 'DEP-05: Returning user chooses from previously used ports; ACC-19: My favourites are offered first when I record a catch'
              : 'RET-09: Returning user chooses from previously used ports; ACC-19: My favourites are offered first when I record a catch'
        }
      },
      async ({ favouritesFlow, navigationFlow, addPortPage, departurePortPage, returnPortPage }) => {
        const portPage = portType === 'departure' ? departurePortPage : returnPortPage;

        await test.step('I have a saved favourite port', async () => {
          await favouritesFlow.ensurePortAdded(ports.first);
        });

        await test.step(`I start a new catch record and reach ${portType}-port selection`, async () => {
          await navigationFlow.startCatchRecord();
          await departurePortPage.expectOnPage();

          if (portType === 'return') {
            await departurePortPage.selectPort(ports.first);
            await departurePortPage.clickSaveAndContinue();
            await returnPortPage.expectOnPage();
          }
        });

        await test.step('My favourite port is displayed before I enter a search', async () => {
          await expect(portPage.portRadio(ports.first), 'Port radio to be visible').toBeVisible();
        });

        await test.step('I can search the wider port catalogue', async () => {
          await portPage.clickAddPort();
          await expect(addPortPage.portInput(), 'Port input to be empty').toBeEmpty();
          await addPortPage.searchPorts(ports.searchTerms.second);
          await expect(
            addPortPage.portResultItem(ports.second).getByRole('option'),
            'Port result item to be visible'
          ).toBeVisible();
        });
      }
    );
  }
});
