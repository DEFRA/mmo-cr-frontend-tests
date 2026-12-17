/**
 * Record catch for more than one fishing gear and keep each catch linked to its gear.
 * Traceability: UAT-07 (CRAR ticket TBC).
 *
 * @author Randhir Patel
 * @since 2026-11-17
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type Favourites, type GearCatch } from '../helpers/catchRecordFlow';
import { vessels, ports, gears, catchSpecies, areas, checkAnswers, errorMessages } from '../../../test-data/testData';

const testFavourites: Favourites = {
  ports: [ports.first],
  gears: [gears.setLonglines.name, gears.trollingLines.name],
  species: [catchSpecies.cod.name, catchSpecies.mackerel.name]
};

test.describe('Fishing Gear', () => {
  test.use({ testFavourites, reuseExistingFavourites: true });

  test.beforeEach(() => {
    test.slow();
  });

  test(
    'Catch using multiple gears',
    {
      tag: ['@ui', '@regression', '@fishingGear', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'GEAR-03: I can choose more than one gear' },
        { type: 'Scenario', description: 'AREA-03: Catch area is asked for each gear in turn' },
        { type: 'Scenario', description: 'LAND-02: The question comes after every gear has been recorded' },
        { type: 'Scenario', description: 'CYR-04: Every gear I used is listed' },
        { type: 'UAT', description: 'UAT-07' }
      ]
    },
    async ({ createdRecords, accountFavourites, catchRecordFlow, checkAnswersPage }) => {
      const port = accountFavourites.port(0);
      const firstGear = accountFavourites.gear(0);
      const secondGear = accountFavourites.gear(1);
      const firstSpecies = accountFavourites.speciesCatch(0);
      const secondSpecies = accountFavourites.speciesCatch(1);
      const multiGearCatches: GearCatch[] = [
        { gear: firstGear, areaCode: areas.validCode, species: [firstSpecies] },
        {
          gear: secondGear,
          areaCode: areas.validCode,
          species: [{ ...secondSpecies, weight: catchSpecies.mackerel.weight }]
        }
      ];

      await test.step('I am creating a catch record', async () => {
        void createdRecords;
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterSameDayTrip();
        await catchRecordFlow.selectPorts(port, port);
      });

      await test.step('I select more than one fishing gear', async () => {
        await catchRecordFlow.selectGears(multiGearCatches.map(({ gear }) => gear));
      });

      await test.step('I enter the catch details for each gear', async () => {
        await catchRecordFlow.enterCatchDetailsForEachGear(multiGearCatches);
        await catchRecordFlow.confirmAllCatchLanded();
      });

      await test.step('Each gear should be recorded separately', async () => {
        await checkAnswersPage.expectOnPage();
        for (const { gear } of multiGearCatches) {
          await expect(checkAnswersPage.gearSection(gear.name), 'Gear section to be visible').toBeVisible();
        }
      });

      await test.step('Each catch should remain linked to the correct gear', async () => {
        for (const { gear, species } of multiGearCatches) {
          for (const caught of species) {
            await expect(
              checkAnswersPage.gearSummaryValue(gear.name, checkAnswers.summaryKeys.speciesCaught),
              `Gear summary value to contain text ${caught.name}`
            ).toContainText(caught.name);
            await expect(
              checkAnswersPage.speciesSummaryValue(caught.name, gear.name, checkAnswers.summaryKeys.weightRetained),
              'Species summary value to have text'
            ).toHaveText(caught.weight);
          }
        }
      });
    }
  );

  test(
    'Requires at least one gear and Back returns to return port with selection preserved',
    {
      tag: ['@ui', '@regression', '@fishingGear', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'GEAR-04: I must choose at least one gear' },
        { type: 'Scenario', description: 'GEAR-22: Back returns me to the return port question' }
      ]
    },
    async ({ createdRecords, accountFavourites, catchRecordFlow, gearSelectionPage, returnPortPage }) => {
      const port = accountFavourites.port(0);

      await test.step('I reach gear selection after selecting ports', async () => {
        void createdRecords;
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterSameDayTrip();
        await catchRecordFlow.selectPorts(port, port);
      });

      await test.step('Submitting without choosing any gear displays an error', async () => {
        await gearSelectionPage.clickSaveAndContinue();
        await gearSelectionPage.expectOnPage();
        await expect(
          gearSelectionPage.errorSummary(),
          `Error summary to contain ${errorMessages.gears.selectionRequired}`
        ).toContainText(errorMessages.gears.selectionRequired);
      });

      await test.step('Selecting Back returns to return port with the return port kept', async () => {
        await gearSelectionPage.common.backLink().click();
        await returnPortPage.expectOnPage();
        await expect(returnPortPage.portRadio(port), `Return port ${port} to remain selected`).toBeChecked();
      });
    }
  );

  test(
    'Two gears keep distinct catch areas and unticking a gear removes its catch from review',
    {
      tag: ['@ui', '@regression', '@fishingGear', '@catchLocation', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'GEAR-20: Removing a gear from the trip removes its catch' },
        { type: 'Scenario', description: 'AREA-17: Each gear keeps its own area' }
      ]
    },
    async ({ createdRecords, accountFavourites, catchRecordFlow, gearSelectionPage, checkAnswersPage }) => {
      const port = accountFavourites.port(0);
      const firstGear = accountFavourites.gear(0);
      const secondGear = accountFavourites.gear(1);
      const firstSpecies = accountFavourites.speciesCatch(0);
      const secondSpecies = { ...accountFavourites.speciesCatch(1), weight: catchSpecies.mackerel.weight };
      let mapAreaCode = '';

      await test.step('I select two gears and record different catch areas for each', async () => {
        void createdRecords;
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterSameDayTrip();
        await catchRecordFlow.selectPorts(port, port);
        await catchRecordFlow.selectGears([firstGear, secondGear]);

        // First gear via map, second gear via Other (46D86)
        mapAreaCode = await catchRecordFlow.selectAreaFromMapForCurrentGear();
        await catchRecordFlow.enterSpeciesForCurrentGear([firstSpecies]);
        await catchRecordFlow.selectAreaForCurrentGear(areas.validCode);
        await catchRecordFlow.enterSpeciesForCurrentGear([secondSpecies]);
        await catchRecordFlow.confirmAllCatchLanded();
      });

      await test.step('Check your details shows each gear with its own area', async () => {
        await expect(
          checkAnswersPage.gearSummaryValue(firstGear.name, checkAnswers.summaryKeys.areaMajorityCaught),
          `First gear area to be ${mapAreaCode}`
        ).toHaveText(mapAreaCode);
        await expect(
          checkAnswersPage.gearSummaryValue(secondGear.name, checkAnswers.summaryKeys.areaMajorityCaught),
          `Second gear area to be ${areas.validCode}`
        ).toHaveText(areas.validCode);
      });

      await test.step('I go back and untick the second gear', async () => {
        await checkAnswersPage.clickChangeLinkFor(checkAnswers.summaryKeys.gearType);
        await gearSelectionPage.expectOnPage();
        await gearSelectionPage.gearCheckbox(secondGear.name).uncheck();
        await gearSelectionPage.clickSaveAndContinue();
        await catchRecordFlow.continueSavedAnswersToReview();
      });

      await test.step('Check your details no longer shows the unticked gear or its catch', async () => {
        await expect(
          checkAnswersPage.gearSection(firstGear.name),
          'First gear section to remain visible'
        ).toBeVisible();
        await expect(checkAnswersPage.gearSection(secondGear.name), 'Unticked gear section to be removed').toHaveCount(
          0
        );
        await expect(
          checkAnswersPage.speciesSection(secondSpecies.name, secondGear.name),
          'Unticked gear species section to be removed'
        ).toHaveCount(0);
      });
    }
  );
});

test.describe('Traps trip gear details', () => {
  // Ensure a TRAPS gear is saved so #traps-totalHauled and #traps-totalInWater are always rendered
  test.use({
    testFavourites: { ports: [ports.first], gears: [gears.traps.name], species: [catchSpecies.cod.name] },
    reuseExistingFavourites: false
  });

  test(
    'Traps hauled and left in water are retained on return and displayed on review',
    {
      tag: ['@ui', '@regression', '@fishingGear', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'GEAR-06: Pots and traps ask how many were hauled and left in the water' },
        { type: 'Scenario', description: 'GEAR-09: Trip gear details are kept when I return to the page' },
        { type: 'Scenario', description: 'CYR-06: Pots shows the pots hauled and pots left in the water' }
      ]
    },
    async ({ createdRecords, catchRecordFlow, gearSelectionPage, statisticalAreaPage, checkAnswersPage }) => {
      test.slow();

      await test.step('I reach gear selection and enter traps hauled and left in water', async () => {
        void createdRecords;
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterSameDayTrip();
        await catchRecordFlow.selectPorts(ports.first, ports.first);
        await gearSelectionPage.gearCheckbox(gears.traps.name).check();
        await gearSelectionPage.enterTrapsDetails('5', '4');
        await gearSelectionPage.clickSaveAndContinue();
        await statisticalAreaPage.expectOnPage();
      });

      await test.step('Returning to gear selection preserves the traps numbers', async () => {
        await statisticalAreaPage.common.backLink().click();
        await gearSelectionPage.expectOnPage();
        await expect(
          gearSelectionPage.gearCheckbox(gears.traps.name),
          'Traps gear checkbox to remain checked'
        ).toBeChecked();
        await expect(gearSelectionPage.gearInputs.traps.hauled(), 'Traps hauled value to remain 5').toHaveValue('5');
        await expect(gearSelectionPage.gearInputs.traps.inWater(), 'Traps in water value to remain 4').toHaveValue('4');
      });

      await test.step('Continuing to review displays both traps counts', async () => {
        await gearSelectionPage.clickSaveAndContinue();
        await catchRecordFlow.enterCatchDetailsForEachGear([
          { gear: { name: gears.traps.name }, areaCode: areas.validCode, species: [catchSpecies.cod] }
        ]);
        await catchRecordFlow.confirmAllCatchLanded();
        await expect(
          checkAnswersPage.gearSummaryValue(gears.traps.name, checkAnswers.summaryKeys.potsHauled),
          'Review shows 5 pots or traps hauled'
        ).toHaveText('5');
        await expect(
          checkAnswersPage.gearSummaryValue(gears.traps.name, checkAnswers.summaryKeys.potsInWater),
          'Review shows 4 pots or traps left in water'
        ).toHaveText('4');
      });
    }
  );

  for (const invalidInput of [
    { label: 'empty', hauled: '', inWater: '1' },
    { label: 'zero', hauled: '0', inWater: '0' },
    { label: 'decimal', hauled: '1.5', inWater: '1' },
    { label: 'negative', hauled: '-1', inWater: '0' },
    { label: 'non-numeric', hauled: 'abc', inWater: '1' }
  ]) {
    test(
      `Traps validation rejects ${invalidInput.label} pots hauled input`,
      {
        tag: ['@ui', '@regression', '@fishingGear', '@e2e'],
        annotation: [
          { type: 'Scenario', description: 'GEAR-07: Pots and traps numbers are validated' },
          { type: 'Gap', description: 'GAP-G02: traps validation error wording not yet in design' }
        ]
      },
      async ({ createdRecords, catchRecordFlow, gearSelectionPage }) => {
        void createdRecords;

        await test.step('I reach gear selection and select Traps', async () => {
          await catchRecordFlow.startRecord(vessels.testVessel);
          await catchRecordFlow.enterSameDayTrip();
          await catchRecordFlow.selectPorts(ports.first, ports.first);
          await gearSelectionPage.gearCheckbox(gears.traps.name).check();
        });

        await test.step(`I enter ${invalidInput.label} pots hauled and continue`, async () => {
          await gearSelectionPage.enterTrapsDetails(invalidInput.hauled, invalidInput.inWater);
          await gearSelectionPage.clickSaveAndContinue();
        });

        await test.step('I stay on gear selection with a validation error', async () => {
          await gearSelectionPage.expectOnPage();
          await expect(gearSelectionPage.errorSummary(), 'Traps validation error summary to be visible').toBeVisible();
        });
      }
    );
  }

  test(
    'Pots left in water cannot exceed pots hauled',
    {
      tag: ['@ui', '@regression', '@fishingGear', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'GEAR-08: Pots left in water cannot exceed pots hauled' },
        { type: 'Gap', description: 'GAP-G03: left in water vs hauled rule to be confirmed' }
      ]
    },
    async ({ createdRecords, catchRecordFlow, gearSelectionPage }) => {
      void createdRecords;

      await test.step('I reach gear selection and select Traps', async () => {
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterSameDayTrip();
        await catchRecordFlow.selectPorts(ports.first, ports.first);
        await gearSelectionPage.gearCheckbox(gears.traps.name).check();
      });

      await test.step('I enter 10 pots hauled and 12 left in water and continue', async () => {
        await gearSelectionPage.enterTrapsDetails('10', '12');
        await gearSelectionPage.clickSaveAndContinue();
      });

      await test.step('I stay on gear selection with a validation error', async () => {
        await gearSelectionPage.expectOnPage();
        await expect(gearSelectionPage.errorSummary(), 'Error summary to be visible').toBeVisible();
      });
    }
  );
});

test.describe('Vessel gear removal and empty-list behaviour', () => {
  test.use({
    testFavourites: { ports: [ports.first], gears: [gears.setLonglines.name], species: [catchSpecies.cod.name] },
    reuseExistingFavourites: false
  });

  test(
    'Removing gear from vessel does not change already submitted records',
    {
      tag: ['@ui', '@regression', '@fishingGear', '@e2e'],
      annotation: { type: 'Scenario', description: 'GEAR-18: Removing gear does not change submitted records' }
    },
    async ({
      createdRecords,
      accountFavourites,
      catchRecordFlow,
      checkAnswersPage,
      confirmationPage,
      navigationFlow,
      favouritesFlow,
      recordsPage,
      submittedRecordPage
    }) => {
      test.slow();
      void createdRecords;
      const gear = accountFavourites.gear(0);

      const reference = await catchRecordFlow.completeRecordToReview({
        vesselName: vessels.testVessel,
        departurePort: accountFavourites.port(0),
        returnPort: accountFavourites.port(0),
        gearCatches: [{ gear, areaCode: areas.validCode, species: [accountFavourites.speciesCatch(0)] }]
      });
      await checkAnswersPage.clickAcceptAndSubmit();
      await confirmationPage.expectOnPage();

      await test.step('I remove the gear from my vessel in Your account', async () => {
        await navigationFlow.openAccount();
        await favouritesFlow.removeGearFromAccount(gear.name);
      });

      await test.step('The submitted record still shows the gear and its catch', async () => {
        await navigationFlow.openRecords();
        await recordsPage.openRecord(reference);
        await submittedRecordPage.expectOnPage();
        await expect(
          submittedRecordPage.summaryValue(checkAnswers.summaryKeys.gearType),
          `Submitted record still lists ${gear.name}`
        ).toContainText(gear.name);
      });
    }
  );

  test(
    'When no gear is saved for my vessel I am asked to search for gear',
    {
      tag: ['@ui', '@regression', '@fishingGear', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'GEAR-05: No gear saved for my vessel' },
        { type: 'Gap', description: 'GAP-G01: first-time empty gear state to be confirmed' }
      ]
    },
    async ({
      createdRecords,
      navigationFlow,
      accountPage,
      favouritesFlow,
      catchRecordFlow,
      addGearPage,
      gearSelectionPage
    }) => {
      void createdRecords;
      let removedGears: string[] = [];

      await test.step('My vessel has no saved gears', async () => {
        await navigationFlow.openAccount();
        removedGears = await accountPage.getGearsOnboard();
        await favouritesFlow.removeGearsFromAccount(removedGears);
      });

      try {
        await test.step('I reach the gear question in a new catch record', async () => {
          await catchRecordFlow.startRecord(vessels.testVessel);
          await catchRecordFlow.enterSameDayTrip();
          await catchRecordFlow.selectPorts(ports.first, ports.first);
        });

        await test.step('I can search the gear catalogue directly or via Add gear', async () => {
          await expect(
            addGearPage.gearInput().or(gearSelectionPage.addGearLink()),
            'Gear search box or Add gear link to be visible'
          ).toBeVisible();
        });
      } finally {
        await navigationFlow.openAccount();
        for (const gearName of removedGears) {
          await favouritesFlow.ensureGearAdded(gearName);
        }
      }
    }
  );
});
