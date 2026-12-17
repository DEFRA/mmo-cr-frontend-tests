/**
 * Create and amend favourites.
 * Fishers save, view and remove favourite species, gear and ports, with validation for duplicate and unapproved entries.
 * Favourites offered during catch recording are covered in favouritesInCatchRecording.spec.ts.
 *
 * @author Randhir Patel
 * @since 2026-11-16
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { ports, gears, catchSpecies, errorMessages } from '../../../test-data/testData';
import { searchTermFor } from '../../../utils/search';
import { type AccountPage } from '../../../pages/account/accountPage';
import { type AddGearPage } from '../../../pages/gears/addGearPage';
import { type AddPortPage } from '../../../pages/ports/addPortPage';
import { type AddSpeciesPage } from '../../../pages/species/addSpeciesPage';
import { type RemoveGearPage } from '../../../pages/gears/removeGearPage';
import { type RemovePortPage } from '../../../pages/ports/removePortPage';
import { type RemoveSpeciesPage } from '../../../pages/species/removeSpeciesPage';
import { type FavouritesFlow } from '../helpers/favouritesFlow';

import { type SpeciesFlow } from '../helpers/speciesFlow';

const duplicateSpeciesError = `${catchSpecies.cod.name}${errorMessages.species.duplicateSuffix}`;
const duplicateGearError = `${gears.setLonglines.name}${errorMessages.gears.duplicateSuffix}`;

type SaveFixtures = {
  favouritesFlow: FavouritesFlow;
  accountPage: AccountPage;
};

const saveableFavourites = [
  {
    kind: 'species',
    tag: '@favouriteSpecies',
    scenario: 'ACC-16: I add a favourite species',
    searchStep: 'I search for and save an approved species',
    removeExisting: ({ favouritesFlow }: SaveFixtures) =>
      favouritesFlow.removeSpeciesFromAccount(catchSpecies.cod.name),
    addFavourite: ({ favouritesFlow }: SaveFixtures) => favouritesFlow.addSpeciesToAccount(catchSpecies.cod.name)
  },
  {
    kind: 'gear',
    tag: '@favouriteGear',
    scenario: 'ACC-15: I add favourite gear with its measurements',
    searchStep: 'I search for and save approved gear with its required measurements',
    removeExisting: ({ favouritesFlow }: SaveFixtures) => favouritesFlow.removeGearFromAccount(gears.setLonglines.name),
    addFavourite: ({ favouritesFlow }: SaveFixtures) => favouritesFlow.addGearToAccount(gears.setLonglines.name)
  },
  {
    kind: 'port',
    tag: '@favouritePorts',
    scenario: 'ACC-07: I add a favourite port',
    searchStep: 'I search for and save an approved port',
    removeExisting: ({ favouritesFlow }: SaveFixtures) => favouritesFlow.removePortFromAccount(ports.first),
    addFavourite: ({ favouritesFlow }: SaveFixtures) => favouritesFlow.addPortToAccount(ports.first)
  }
];

type DuplicateFixtures = {
  favouritesFlow: FavouritesFlow;
  speciesFlow: SpeciesFlow;
  accountPage: AccountPage;
  addSpeciesPage: AddSpeciesPage;
  addGearPage: AddGearPage;
  addPortPage: AddPortPage;
  removeGearPage: RemoveGearPage;
};

const duplicateFavouriteCases = [
  {
    kind: 'species',
    tag: '@favouriteSpecies',
    scenario: 'ACC-17: I cannot add the same gear or species twice',
    errorMatcher: duplicateSpeciesError as string | RegExp,
    ensureAdded: ({ favouritesFlow }: DuplicateFixtures) => favouritesFlow.ensureSpeciesAdded(catchSpecies.cod.name),
    attemptDuplicate: async ({ accountPage, speciesFlow }: DuplicateFixtures) => {
      await accountPage.addSpeciesLink().click();
      await speciesFlow.submitSpecies(catchSpecies.cod.name);
    },
    expectOnAddPage: ({ addSpeciesPage }: DuplicateFixtures) => addSpeciesPage.expectOnPage(),
    errorSummary: ({ addSpeciesPage }: DuplicateFixtures) => addSpeciesPage.errorSummary(),
    expectSingleCopy: async ({ accountPage }: DuplicateFixtures) => {
      await expect
        .poll(
          async () => (await accountPage.getSpeciesCaught()).filter((name) => name === catchSpecies.cod.name).length
        )
        .toBe(1);
    }
  },
  {
    kind: 'gear',
    tag: '@favouriteGear',
    scenario: 'ACC-17: I cannot add the same gear or species twice',
    errorMatcher: duplicateGearError as string | RegExp,
    ensureAdded: ({ favouritesFlow }: DuplicateFixtures) => favouritesFlow.ensureGearAdded(gears.setLonglines.name),
    attemptDuplicate: async ({ accountPage, addGearPage }: DuplicateFixtures) => {
      await accountPage.clickAddGear();
      await addGearPage.gearInput().fill(gears.setLonglines.name);
      await addGearPage.clickSaveAndContinue();
    },
    expectOnAddPage: ({ addGearPage }: DuplicateFixtures) => addGearPage.expectOnPage(),
    errorSummary: ({ addGearPage }: DuplicateFixtures) => addGearPage.errorSummary(),
    expectSingleCopy: async ({ accountPage, removeGearPage }: DuplicateFixtures) => {
      await accountPage.clickRemoveGear();
      await expect(removeGearPage.gearCheckbox(gears.setLonglines.name), 'Gear checkbox to have count').toHaveCount(1);
    }
  },
  {
    kind: 'port',
    tag: '@favouritePorts',
    scenario: 'ACC-08: I cannot add the same port twice',
    errorMatcher: /already/i as string | RegExp,
    ensureAdded: ({ favouritesFlow }: DuplicateFixtures) => favouritesFlow.ensurePortAdded(ports.first),
    attemptDuplicate: async ({ accountPage, addPortPage }: DuplicateFixtures) => {
      await accountPage.addPortLink().click();
      await addPortPage.searchAndSelectPort(ports.first);
      await addPortPage.clickSaveAndContinue();
    },
    expectOnAddPage: async ({ addPortPage }: DuplicateFixtures) => {
      await expect(addPortPage.favouritesHeading(), 'Add port heading to be visible').toBeVisible();
    },
    errorSummary: ({ addPortPage }: DuplicateFixtures) => addPortPage.errorSummary(),
    expectSingleCopy: async ({ accountPage }: DuplicateFixtures) => {
      await expect
        .poll(async () => (await accountPage.getPortsUsed()).filter((name) => name === ports.first).length)
        .toBe(1);
    }
  }
];

type RemovalFixtures = {
  favouritesFlow: FavouritesFlow;
  accountPage: AccountPage;
  removeSpeciesPage: RemoveSpeciesPage;
  removeGearPage: RemoveGearPage;
  removePortPage: RemovePortPage;
};

const removableFavourites = [
  {
    kind: 'species',
    tag: '@favouriteSpecies',
    scenario: 'ACC-18: I remove favourite gear and species',
    name: catchSpecies.cod.name,
    haveStep: 'I have a favourite species',
    ensureAdded: ({ favouritesFlow }: RemovalFixtures) => favouritesFlow.ensureSpeciesAdded(catchSpecies.cod.name),
    chooseToRemove: async ({ accountPage, removeSpeciesPage }: RemovalFixtures) => {
      await accountPage.removeSpeciesLink().click();
      await removeSpeciesPage.selectSpeciesToRemove(catchSpecies.cod.name);
    },
    confirmRemoval: ({ removeSpeciesPage }: RemovalFixtures) => removeSpeciesPage.clickContinue(),
    savedValue: (accountPage: AccountPage) => accountPage.speciesCaughtValue()
  },
  {
    kind: 'gear',
    tag: '@favouriteGear',
    scenario: 'ACC-18: I remove favourite gear and species',
    name: gears.setLonglines.name,
    haveStep: 'I have favourite gear',
    ensureAdded: ({ favouritesFlow }: RemovalFixtures) => favouritesFlow.ensureGearAdded(gears.setLonglines.name),
    chooseToRemove: async ({ accountPage, removeGearPage }: RemovalFixtures) => {
      await accountPage.clickRemoveGear();
      await removeGearPage.selectGearToRemove(gears.setLonglines.name);
    },
    confirmRemoval: ({ removeGearPage }: RemovalFixtures) => removeGearPage.clickContinue(),
    savedValue: (accountPage: AccountPage) => accountPage.gearOnboardValue()
  },
  {
    kind: 'port',
    tag: '@favouritePorts',
    scenario: 'ACC-10: I remove a favourite port',
    name: ports.first,
    haveStep: 'I have a favourite port',
    ensureAdded: ({ favouritesFlow }: RemovalFixtures) => favouritesFlow.ensurePortAdded(ports.first),
    chooseToRemove: async ({ accountPage, removePortPage }: RemovalFixtures) => {
      await accountPage.removePortLink().click();
      await removePortPage.portCheckbox(ports.first).check();
    },
    confirmRemoval: ({ removePortPage }: RemovalFixtures) => removePortPage.continueButton().click(),
    savedValue: (accountPage: AccountPage) => accountPage.portsUsedValue()
  }
];

type AddFavouritePages = {
  accountPage: AccountPage;
  addGearPage: AddGearPage;
  addSpeciesPage: AddSpeciesPage;
  addPortPage: AddPortPage;
};

const unapprovedFavourites = [
  {
    kind: 'gear',
    tag: '@favouriteGear',
    scenario: 'GEAR-11: Gear must be chosen from the catalogue',
    trySaveStep: 'I try to save gear outside the approved catalogue',
    rejectedStep: 'I must select valid gear from the list',
    error: errorMessages.gears.unapproved,
    heading: ({ addGearPage }: AddFavouritePages) => addGearPage.pageHeading(),
    openAdd: ({ accountPage }: AddFavouritePages) => accountPage.clickAddGear(),
    enterUnapproved: ({ addGearPage }: AddFavouritePages) => addGearPage.gearInput().fill(gears.unapproved),
    addPage: ({ addGearPage }: AddFavouritePages) => addGearPage
  },
  {
    kind: 'species',
    tag: '@favouriteSpecies',
    scenario: 'SPEC-13: Species must be chosen from the catalogue',
    trySaveStep: 'I try to save a species outside the approved catalogue',
    rejectedStep: 'I cannot save the unapproved species',
    error: errorMessages.species.unapprovedFavourite,
    heading: ({ addSpeciesPage }: AddFavouritePages) => addSpeciesPage.pageHeading(),
    openAdd: ({ accountPage }: AddFavouritePages) => accountPage.addSpeciesLink().click(),
    enterUnapproved: async ({ addSpeciesPage }: AddFavouritePages) => {
      await addSpeciesPage.speciesInput().fill(`${catchSpecies.unapprovedPrefix} ${Date.now()}`);
      await expect(addSpeciesPage.noResultsMessage(), 'No results message to be visible').toBeVisible();
      await addSpeciesPage.speciesInput().press('Tab');
    },
    addPage: ({ addSpeciesPage }: AddFavouritePages) => addSpeciesPage
  },
  {
    kind: 'port',
    tag: '@favouritePorts',
    scenario: 'ACC-09: I can only add ports from the list',
    trySaveStep: 'I try to save a port outside the approved catalogue',
    rejectedStep: 'I must select a valid port from the list',
    error: errorMessages.ports.unapproved,
    heading: ({ addPortPage }: AddFavouritePages) => addPortPage.favouritesHeading(),
    openAdd: ({ accountPage }: AddFavouritePages) => accountPage.addPortLink().click(),
    enterUnapproved: ({ addPortPage }: AddFavouritePages) =>
      addPortPage.portInput().fill(`${ports.unapprovedPrefix} ${Date.now()}`),
    addPage: ({ addPortPage }: AddFavouritePages) => addPortPage
  }
];

test.describe('Create and amend favourites', () => {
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
    'Displays saved favourites grouped by species, ports and gear',
    {
      tag: ['@ui', '@regression', '@favouriteSpecies'],
      annotation: { type: 'Scenario', description: 'ACC-04: My vessel details are shown' }
    },
    async ({ accountPage }) => {
      await test.step('My account displays species, ports and gear in separate groups', async () => {
        await expect(accountPage.summaryRow('Species caught'), 'Summary row to be visible').toBeVisible();
        await expect(accountPage.summaryRow('Ports used'), 'Summary row to be visible').toBeVisible();
        await expect(accountPage.summaryRow('Gear onboard'), 'Summary row to be visible').toBeVisible();
      });
    }
  );

  for (const favourite of saveableFavourites) {
    test(
      `Saves a ${favourite.kind} favourite when an approved catalogue entry is selected`,
      {
        tag: ['@ui', '@smoke', favourite.tag],
        annotation: { type: 'Scenario', description: favourite.scenario }
      },
      async ({ favouritesFlow, accountPage }) => {
        const fixtures = { favouritesFlow, accountPage };

        await test.step(`The ${favourite.kind} is not already a favourite`, async () => {
          await favourite.removeExisting(fixtures);
        });

        await test.step(favourite.searchStep, async () => {
          await favourite.addFavourite(fixtures);
        });
      }
    );
  }

  for (const duplicate of duplicateFavouriteCases) {
    test(
      `Displays an error and prevents duplicates when an existing ${duplicate.kind} favourite is added again`,
      {
        tag: ['@ui', '@regression', duplicate.tag],
        annotation: { type: 'Scenario', description: duplicate.scenario }
      },
      async ({
        favouritesFlow,
        speciesFlow,
        accountPage,
        addSpeciesPage,
        addGearPage,
        addPortPage,
        removeGearPage,
        navigationFlow
      }) => {
        const fixtures = {
          favouritesFlow,
          speciesFlow,
          accountPage,
          addSpeciesPage,
          addGearPage,
          addPortPage,
          removeGearPage
        };

        await test.step(`I already have a favourite ${duplicate.kind}`, async () => {
          await duplicate.ensureAdded(fixtures);
        });

        await test.step(`I attempt to add the same ${duplicate.kind} again`, async () => {
          await duplicate.attemptDuplicate(fixtures);
        });

        await test.step(`I am informed that the ${duplicate.kind} is already a favourite`, async () => {
          await expect(duplicate.errorSummary(fixtures), 'Error summary to show duplicate message').toContainText(
            duplicate.errorMatcher
          );
          await duplicate.expectOnAddPage(fixtures);
        });

        await test.step('Exactly one copy remains saved after reloading the account', async () => {
          await navigationFlow.openAccount();
          await duplicate.expectSingleCopy(fixtures);
        });
      }
    );
  }

  for (const favourite of removableFavourites) {
    test(
      `Removes a ${favourite.kind} favourite when removal is confirmed`,
      {
        tag: ['@ui', '@regression', favourite.tag],
        annotation: { type: 'Scenario', description: favourite.scenario }
      },
      async ({ favouritesFlow, accountPage, removeSpeciesPage, removeGearPage, removePortPage }) => {
        const fixtures = { favouritesFlow, accountPage, removeSpeciesPage, removeGearPage, removePortPage };

        await test.step(favourite.haveStep, async () => {
          await favourite.ensureAdded(fixtures);
        });

        await test.step(`I choose the ${favourite.kind} to remove`, async () => {
          await favourite.chooseToRemove(fixtures);
        });

        await test.step('I explicitly confirm removal by continuing', async () => {
          await favourite.confirmRemoval(fixtures);
        });

        await test.step(`The ${favourite.kind} is no longer saved as a favourite`, async () => {
          await accountPage.expectOnPage();
          await accountPage.reload();
          await expect(
            favourite.savedValue(accountPage),
            `Saved value not to contain text ${favourite.name}`
          ).not.toContainText(favourite.name);
        });
      }
    );
  }

  test(
    'Saves the replacement port when an existing favourite is removed and another is added',
    {
      tag: ['@ui', '@regression', '@favouritePorts'],
      annotation: [
        { type: 'Scenario', description: 'ACC-07: I add a favourite port' },
        { type: 'Scenario', description: 'ACC-10: I remove a favourite port' },
        { type: 'Scenario', description: 'ACC-13: A removed port is no longer offered but can still be found' }
      ]
    },
    async ({ favouritesFlow, accountPage }) => {
      await test.step('I have a favourite port', async () => {
        await favouritesFlow.ensurePortAdded(ports.first);
      });

      await test.step('I replace it with a different favourite port', async () => {
        await favouritesFlow.removePortFromAccount(ports.first);
        await favouritesFlow.ensurePortAdded(ports.second);
      });

      await test.step('Only the replacement port is saved', async () => {
        await expect(
          accountPage.portsUsedValue(),
          `Ports used value not to contain text ${ports.first}`
        ).not.toContainText(ports.first);
        await expect(accountPage.portsUsedValue(), `Ports used value to contain text ${ports.second}`).toContainText(
          ports.second
        );
      });
    }
  );

  test(
    'Suggests matching approved ports when part of a port name is entered',
    {
      tag: ['@ui', '@regression', '@favouritePorts'],
      annotation: { type: 'Scenario', description: 'ACC-07: I add a favourite port' }
    },
    async ({ accountPage, addPortPage }) => {
      await test.step('I am adding a port favourite', async () => {
        await accountPage.addPortLink().click();
      });

      await test.step('I enter part of a port name', async () => {
        await addPortPage.searchPorts(searchTermFor(ports.first));
      });

      await test.step('Matching approved ports are suggested', async () => {
        await expect(
          addPortPage.portResultItem(ports.first).getByRole('option'),
          'Port result item to be visible'
        ).toBeVisible();
      });
    }
  );

  for (const favourite of unapprovedFavourites) {
    test(
      `Rejects ${favourite.kind} favourites when free text is outside the approved catalogue`,
      {
        tag: ['@ui', '@regression', favourite.tag],
        annotation: { type: 'Scenario', description: favourite.scenario }
      },
      async ({ accountPage, addGearPage, addSpeciesPage, addPortPage }) => {
        const pages = { accountPage, addGearPage, addSpeciesPage, addPortPage };

        await test.step(`I am adding a ${favourite.kind} favourite`, async () => {
          await favourite.openAdd(pages);
        });

        await test.step(favourite.trySaveStep, async () => {
          await favourite.enterUnapproved(pages);
          await favourite.addPage(pages).clickSaveAndContinue();
        });

        await test.step(favourite.rejectedStep, async () => {
          await expect(
            favourite.addPage(pages).errorSummary(),
            `Add page to contain text ${favourite.error}`
          ).toContainText(favourite.error);
          await expect(favourite.heading(pages), `Add ${favourite.kind} heading to be visible`).toBeVisible();
        });
      }
    );
  }

  test(
    'Preserves saved favourites when the account page is reloaded',
    {
      tag: ['@ui', '@regression', '@favourites'],
      annotation: { type: 'Scenario', description: 'ACC-20: My favourites are kept' }
    },
    async ({ favouritesFlow, accountPage }) => {
      await test.step('I have saved species, gear and port favourites', async () => {
        await favouritesFlow.ensureSpeciesAdded(catchSpecies.cod.name);
        await favouritesFlow.ensureGearAdded(gears.setLonglines.name);
        await favouritesFlow.ensurePortAdded(ports.first);
      });

      await test.step('I reload my account', async () => {
        await accountPage.reload();
      });

      await test.step('All three favourites remain saved', async () => {
        await expect(
          accountPage.speciesCaughtValue(),
          `Species caught value to contain text ${catchSpecies.cod.name}`
        ).toContainText(catchSpecies.cod.name);
        await expect(
          accountPage.gearOnboardValue(),
          `Gear onboard value to contain text ${gears.setLonglines.name}`
        ).toContainText(gears.setLonglines.name);
        await expect(accountPage.portsUsedValue(), `Ports used value to contain text ${ports.first}`).toContainText(
          ports.first
        );
      });
    }
  );

  test(
    'Removes multiple favourite ports at once while keeping unselected ports',
    {
      tag: ['@ui', '@regression', '@favouritePorts'],
      annotation: { type: 'Scenario', description: 'ACC-11: I remove several ports at once' }
    },
    async ({ favouritesFlow, accountPage, removePortPage }) => {
      await test.step('I have three favourite ports saved', async () => {
        await favouritesFlow.ensurePortAdded(ports.first);
        await favouritesFlow.ensurePortAdded(ports.second);
        await favouritesFlow.ensurePortAdded(ports.third);
      });

      await test.step('I select two ports on Remove ports from your favourites and continue', async () => {
        await accountPage.removePortLink().click();
        await removePortPage.expectOnPage();
        await removePortPage.removePorts(ports.first, ports.second);
      });

      await test.step('Only the unselected third port remains saved', async () => {
        await accountPage.expectOnPage();
        await expect(accountPage.portsUsedValue(), `${ports.first} should be removed`).not.toContainText(ports.first);
        await expect(accountPage.portsUsedValue(), `${ports.second} should be removed`).not.toContainText(ports.second);
        await expect(accountPage.portsUsedValue(), `${ports.third} should remain`).toContainText(ports.third);
      });
    }
  );

  test(
    'Submitting Remove ports without choosing a port keeps all saved ports',
    {
      tag: ['@ui', '@regression', '@favouritePorts'],
      annotation: [
        { type: 'Scenario', description: 'ACC-12: I must choose a port to remove' },
        { type: 'Gap', description: 'GAP-U06: empty remove ports behaviour not designed' }
      ]
    },
    async ({ favouritesFlow, accountPage, removePortPage }) => {
      await test.step('I have a favourite port saved', async () => {
        await favouritesFlow.ensurePortAdded(ports.first);
      });

      await test.step('I open Remove ports and select Continue without ticking a port', async () => {
        await accountPage.removePortLink().click();
        await removePortPage.expectOnPage();
        await removePortPage.clickContinue();
      });

      await test.step('Either a validation error is shown or I return to account with the port kept', async () => {
        await expect(
          removePortPage.errorSummary().or(accountPage.pageHeading()),
          'Shows error summary or returns to Your account'
        ).toBeVisible();
        if (await removePortPage.errorSummary().isVisible()) {
          await removePortPage.common.backLink().click();
          await accountPage.expectOnPage();
        }
        await expect(accountPage.portsUsedValue(), `${ports.first} remains saved`).toContainText(ports.first);
      });
    }
  );
});
