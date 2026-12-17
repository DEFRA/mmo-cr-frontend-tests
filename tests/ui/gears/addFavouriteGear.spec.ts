/**
 * Add favourite gear.
 * Fishers search the gear catalogue, provide any required measurements and save the gear as a favourite,
 * so it is offered on the gear selection page of future catch records.
 *
 * @author Randhir Patel
 * @since 2026-11-16
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type Favourites, noFavourites } from '../helpers/catchRecordFlow';
import { gears, ports, errorMessages } from '../../../test-data/testData';

// Gear names and measurements confirmed by existing gear specs; validation messages confirmed on the live app
// Gears the tests save; removed at sign-in and after each test, then restored if they were already saved
const absentFavourites: Favourites = {
  ...noFavourites,
  ports: [ports.first, ports.third],
  gears: [gears.setLonglines.name, gears.traps.name, gears.seineNets.name]
};
const isSeineNets = (name: string): boolean => name === gears.seineNets.name;

test.describe('Add favourite gear', () => {
  test.use({ absentFavourites });

  // Requesting createdRecords signs in and restores the gear and drafts after each test
  test.beforeEach(async ({ createdRecords }) => {
    await test.step('I am signed in without the test gear saved as a favourite', async () => {
      void createdRecords;
    });
  });

  test(
    'Saves a gear favourite when valid measurements are provided',
    {
      tag: ['@ui', '@smoke', '@favouriteGear'],
      annotation: [
        { type: 'Scenario', description: 'GEAR-01: Gear question lists the gear saved for my vessel' },
        { type: 'Scenario', description: 'GEAR-10: I can add a gear from the gear catalogue' },
        { type: 'Scenario', description: 'ACC-15: I add favourite gear with its measurements' }
      ]
    },
    async ({ navigationFlow, accountPage, addGearPage, gearSelectionPage }) => {
      await test.step('I am creating or managing a catch record', async () => {
        await navigationFlow.openAccount();
      });

      await test.step('I search for and select a gear type', async () => {
        await accountPage.clickAddGear();
        await addGearPage.searchAndSelectGear(gears.setLonglines.name);
      });

      await test.step('I provide any required measurements', async () => {
        await addGearPage.clickSaveAndContinue();
        for (const input of await addGearPage.measurementInputs().all()) {
          await input.fill(gears.measurements.valid);
        }
        await addGearPage.gearDimensionInput().fill(gears.setLonglines.gearDimension);
      });

      await test.step('I select "Save and continue"', async () => {
        await addGearPage.clickSaveAndContinue();
      });

      await test.step('The gear is saved to my favourites', async () => {
        await accountPage.expectOnPage();
        await expect(
          accountPage.gearOnboardValue(),
          `Gear onboard value to contain text ${gears.setLonglines.name}`
        ).toContainText(gears.setLonglines.name);
        await expect(accountPage.gearOnboardValue(), 'Gear onboard value to contain text').toContainText(
          new RegExp(`Gear dimension by number.*: ${gears.setLonglines.gearDimension}`)
        );
      });

      await test.step('It is available for future catch records', async () => {
        // Favourites are saved per vessel, so a record must be started to give gear selection its vessel
        await navigationFlow.openGearSelectionForNewRecord();
        await expect(
          gearSelectionPage.gearCheckbox(gears.setLonglines.name),
          'Gear checkbox to be visible'
        ).toBeVisible();
      });
    }
  );

  test(
    'Preserves existing favourites when a different gear is added',
    {
      tag: ['@ui', '@regression', '@favouriteGear'],
      annotation: { type: 'Scenario', description: 'ACC-15: I add favourite gear with its measurements' }
    },
    async ({ navigationFlow, gearFlow, accountPage }) => {
      await test.step('I already have saved gear', async () => {
        await navigationFlow.openAddGear();
        await gearFlow.saveGearWithDimension(gears.setLonglines.gearDimension);
      });

      await test.step('I add a different gear type', async () => {
        await accountPage.clickAddGear();
        await gearFlow.saveGearFromAddPage(gears.traps.name);
      });

      await test.step('Both gears appear in my favourites list', async () => {
        await accountPage.expectOnPage();
        await expect(
          accountPage.gearOnboardValue(),
          `Gear onboard value to contain text ${gears.setLonglines.name}`
        ).toContainText(gears.setLonglines.name);
        await expect(
          accountPage.gearOnboardValue(),
          `Gear onboard value to contain text ${gears.traps.name}`
        ).toContainText(gears.traps.name);
      });
    }
  );

  test(
    'Displays errors and does not save gear when mandatory measurements are missing',
    {
      tag: ['@ui', '@regression', '@favouriteGear'],
      annotation: { type: 'Scenario', description: 'GEAR-12: Required measurements must be entered' }
    },
    async ({ navigationFlow, gearFlow, accountPage, addGearPage }) => {
      let gearBefore: string;

      await test.step('I have selected a gear that requires measurements', async () => {
        await navigationFlow.openAccount();
        gearBefore = await accountPage.getGearOnboardText();
        await accountPage.clickAddGear();
        await gearFlow.selectGearWithMeasurements(gears.seineNets.searchTerm, isSeineNets);
      });

      await test.step('I do not enter the mandatory values', async () => {
        for (const input of await addGearPage.measurementInputs().all()) {
          await input.clear();
        }
      });

      await test.step('I attempt to continue', async () => {
        await addGearPage.clickSaveAndContinue();
      });

      await test.step('The system displays a validation message', async () => {
        await expect(
          addGearPage.errorSummary(),
          `Error summary to contain text ${errorMessages.gears.missingMeshSize}`
        ).toContainText(errorMessages.gears.missingMeshSize);
        await expect(
          addGearPage.errorSummary(),
          `Error summary to contain text ${errorMessages.gears.missingGearDimension}`
        ).toContainText(errorMessages.gears.missingGearDimension);
      });

      await test.step('The gear is not saved', async () => {
        await expect(addGearPage.measurementsHeading(), 'Measurements heading to be visible').toBeVisible();
        await navigationFlow.openAccount();
        await expect(accountPage.gearOnboardValue(), `Gear onboard value to have text ${gearBefore}`).toHaveText(
          gearBefore
        );
      });
    }
  );

  test(
    'Displays an error and does not save gear when a measurement is fractional',
    {
      tag: ['@ui', '@regression', '@favouriteGear'],
      annotation: { type: 'Scenario', description: 'GEAR-13: Measurements must be whole numbers' }
    },
    async ({ navigationFlow, gearFlow, accountPage, addGearPage }) => {
      let gearBefore: string;

      await test.step('I have selected a gear', async () => {
        await navigationFlow.openAccount();
        gearBefore = await accountPage.getGearOnboardText();
        await accountPage.clickAddGear();
        await gearFlow.selectGearWithMeasurements(gears.seineNets.searchTerm, isSeineNets);
      });

      await test.step('I enter an invalid measurement value', async () => {
        await addGearPage.measurementInputs().first().fill(gears.measurements.invalid);
        await addGearPage.clickSaveAndContinue();
      });

      await test.step('The system displays an appropriate validation message', async () => {
        await expect(
          addGearPage.errorSummary(),
          `Error summary to contain text ${errorMessages.gears.invalidMeasurement}`
        ).toContainText(errorMessages.gears.invalidMeasurement);
      });

      await test.step('Prevents submission', async () => {
        await expect(addGearPage.measurementsHeading(), 'Measurements heading to be visible').toBeVisible();
        await navigationFlow.openAccount();
        await expect(accountPage.gearOnboardValue(), `Gear onboard value to have text ${gearBefore}`).toHaveText(
          gearBefore
        );
      });
    }
  );

  test(
    'Displays saved favourite gear when a new catch record is started',
    {
      tag: ['@ui', '@regression', '@favouriteGear'],
      annotation: [
        { type: 'Scenario', description: 'GEAR-01: Gear question lists the gear saved for my vessel' },
        { type: 'Scenario', description: 'ACC-19: My favourites are offered first when I record a catch' }
      ]
    },
    async ({ navigationFlow, gearFlow, gearSelectionPage }) => {
      await test.step('I previously saved a favourite gear', async () => {
        await navigationFlow.openAddGear();
        await gearFlow.saveGearWithDimension(gears.setLonglines.gearDimension);
      });

      await test.step('I start a new catch record', async () => {
        await navigationFlow.openGearSelectionForNewRecord();
      });

      await test.step('The gear appears in my available gear list', async () => {
        await expect(
          gearSelectionPage.gearCheckbox(gears.setLonglines.name),
          'Gear checkbox to be visible'
        ).toBeVisible();
      });
    }
  );
});
