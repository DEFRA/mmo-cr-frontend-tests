/**
 * Add another port through the "Add port" link, on the departure-port and return-port screens of a new catch record.
 * Traceability: CRAR-422.
 *
 * @author Hemasrivani07
 * @since 2026-11-24
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type Favourites } from '../helpers/catchRecordFlow';
import { areas, catchSpecies, checkAnswers, errorMessages, gears, ports, vessels } from '../../../test-data/testData';

const testFavourites: Favourites = {
  ports: [ports.first, ports.second],
  gears: [gears.setLonglines.name],
  species: [catchSpecies.cod.name]
};
const absentFavourites: Favourites = { ports: [ports.third, ports.fourth], gears: [], species: [] };

test.describe('Add a port that is not among my previously used ports', () => {
  test.use({ testFavourites, absentFavourites });

  // Requesting createdRecords signs in, saves testFavourites and removes absentFavourites before the Background steps
  test.beforeEach(async ({ createdRecords }) => {
    await test.step(`"${ports.first}" and "${ports.second}" are ports I have previously used`, async () => {
      // Saved at sign-in by the createdRecords fixture; this test has not created any draft yet
      void createdRecords;
    });

    await test.step(`"${ports.third}" and "${ports.fourth}" are not ports I have previously used`, async () => {
      // Removed at sign-in by the createdRecords fixture and restored after the test
    });
  });

  for (const portType of ['departure', 'return'] as const) {
    const isDeparture = portType === 'departure';
    const screenName = isDeparture ? 'Select the port you set off from' : 'Select the port you returned to';
    const addScreenName = isDeparture
      ? 'Enter the port or closest port you set off from'
      : 'Enter the port or closest port you returned to';

    test(
      `Add a ${portType} port from the "${screenName}" screen`,
      {
        tag: ['@ui', '@regression', '@favouritePorts'],
        annotation: {
          type: 'Scenario',
          description: isDeparture
            ? 'DEP-09: I can add a port that is not in my list'
            : 'RET-14: I can add a return port that is not in my list'
        }
      },
      async ({
        catchRecordFlow,
        departurePortPage,
        returnPortPage,
        addPortPage,
        gearSelectionPage,
        checkAnswersPage
      }) => {
        const portPage = isDeparture ? departurePortPage : returnPortPage;
        let reference = '';

        await test.step(`I have started a new same-day catch record for "${vessels.testVessel}"`, async () => {
          reference = await catchRecordFlow.startRecord(vessels.testVessel);
          await catchRecordFlow.enterSameDayTrip();
          if (!isDeparture) {
            await departurePortPage.selectPort(ports.first);
            await departurePortPage.clickSaveAndContinue();
          }
        });

        await test.step(`The "${screenName}" screen is displayed with options and actions`, async () => {
          await portPage.expectOnPage();
          await expect(portPage.pageHeading(), `Page heading to contain text ${reference}`).toContainText(reference);
          await expect(portPage.portRadio(ports.first), 'Port radio to be visible').toBeVisible();
          await expect(portPage.portRadio(ports.second), 'Port radio to be visible').toBeVisible();
          await expect(portPage.checkedPortRadios(), 'Checked port radios to have count').toHaveCount(0);
          await expect(portPage.addPortLink(), 'Add port link to be visible').toBeVisible();
          // OQ-13: the link's top must be at or below the bottom of the last port radio
          await expect.poll(() => portPage.isAddPortLinkBelowPortOptions()).toBe(true);
          await expect(portPage.common.saveAndContinueButton(), 'Save and continue to be visible').toBeVisible();
          await expect(portPage.common.backLink(), 'Back link to be visible').toBeVisible();
        });

        await test.step(`I add "${ports.third}" via "${addScreenName}"`, async () => {
          await portPage.clickAddPort();
          await expect(
            isDeparture ? addPortPage.pageHeading() : addPortPage.returnPortHeading(),
            'Add port heading to be visible'
          ).toBeVisible();
          await addPortPage.searchAndSelectPort(ports.third);
          await addPortPage.clickSaveAndContinue();
        });

        await test.step(`"${ports.third}" is recorded as the ${portType} port`, async () => {
          if (isDeparture) {
            await returnPortPage.expectOnPage();
            await expect(returnPortPage.portRadio(ports.third), `Port ${ports.third} to be offered`).toBeVisible();
            await returnPortPage.selectPort(ports.first);
            await returnPortPage.clickSaveAndContinue();
          }
          await gearSelectionPage.expectOnPage();

          await catchRecordFlow.completeCatchToReview([
            { gear: gears.setLonglines, areaCode: areas.validCode, species: [catchSpecies.cod] }
          ]);
          await expect(
            checkAnswersPage.summaryValue(checkAnswers.summaryKeys.departurePort),
            'Departure port summary to match'
          ).toHaveText(isDeparture ? ports.third : ports.first);
          await expect(
            checkAnswersPage.summaryValue(checkAnswers.summaryKeys.returnPort),
            'Return port summary to match'
          ).toHaveText(isDeparture ? ports.first : ports.third);
        });
      }
    );
  }

  for (const portType of ['departure', 'return'] as const) {
    const isDeparture = portType === 'departure';

    test(
      `Port search on ${portType} port rejects empty and unapproved input`,
      {
        tag: ['@ui', '@regression', '@favouritePorts'],
        annotation: {
          type: 'Scenario',
          description: isDeparture
            ? 'DEP-04: Port must be chosen from the list'
            : 'RET-08: Return port must be chosen from the list'
        }
      },
      async ({ catchRecordFlow, departurePortPage, returnPortPage, addPortPage }) => {
        await test.step(`I open Add port for ${portType} port`, async () => {
          await catchRecordFlow.startRecord(vessels.testVessel);
          await catchRecordFlow.enterSameDayTrip();
          if (isDeparture) {
            await departurePortPage.clickAddPort();
            await addPortPage.expectOnPage();
          } else {
            await catchRecordFlow.selectDeparturePort(ports.first);
            await returnPortPage.clickAddPort();
            await expect(addPortPage.returnPortHeading(), 'Return Add port heading to be visible').toBeVisible();
          }
        });

        await test.step('Submitting an empty search shows "Select a port from the list"', async () => {
          await addPortPage.clickSaveAndContinue();
          await expect(
            addPortPage.errorSummary(),
            `Error summary to contain ${errorMessages.ports.unapproved}`
          ).toContainText(errorMessages.ports.unapproved);
        });

        await test.step('Submitting free text outside the approved list shows "Select a port from the list"', async () => {
          await addPortPage.portInput().fill(`${ports.unapprovedPrefix} XYZ`);
          await addPortPage.clickSaveAndContinue();
          await expect(
            addPortPage.errorSummary(),
            `Error summary to contain ${errorMessages.ports.unapproved}`
          ).toContainText(errorMessages.ports.unapproved);
        });
      }
    );
  }

  for (const portType of ['departure', 'return'] as const) {
    const isDeparture = portType === 'departure';

    test(
      `Back from Add port on ${portType} port returns to port selection`,
      {
        tag: ['@ui', '@regression', '@favouritePorts'],
        annotation: {
          type: 'Scenario',
          description: isDeparture
            ? 'DEP-15: Back returns me to the previous question'
            : 'RET-19: Back returns me to the departure port question'
        }
      },
      async ({ catchRecordFlow, departurePortPage, returnPortPage, addPortPage }) => {
        const portPage = isDeparture ? departurePortPage : returnPortPage;

        await test.step(`I open Add port from ${portType} port selection`, async () => {
          await catchRecordFlow.startRecord(vessels.testVessel);
          await catchRecordFlow.enterSameDayTrip();
          if (!isDeparture) {
            await catchRecordFlow.selectDeparturePort(ports.first);
          }
          await portPage.clickAddPort();
          await expect(
            isDeparture ? addPortPage.pageHeading() : addPortPage.returnPortHeading(),
            'Add port heading to be visible'
          ).toBeVisible();
        });

        await test.step('Selecting Back returns to the port selection screen', async () => {
          await addPortPage.common.backLink().click();
          await portPage.expectOnPage();
        });
      }
    );
  }

  test(
    'Adding a new departure port offers it on return port selection, and adding a new return port offers both on the next record',
    {
      tag: ['@ui', '@regression', '@favouritePorts'],
      annotation: [
        { type: 'Scenario', description: 'DEP-10: A port I use is offered on my next record' },
        { type: 'Scenario', description: 'RET-16: A return port I use is offered on my next record' },
        { type: 'Scenario', description: 'E2E-08: A port added during a trip is remembered' }
      ]
    },
    async ({
      catchRecordFlow,
      departurePortPage,
      returnPortPage,
      confirmSamePortPage,
      addPortPage,
      gearSelectionPage
    }) => {
      await test.step(`I add "${ports.third}" via "Add port" on departure port`, async () => {
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterSameDayTrip();
        await departurePortPage.clickAddPort();
        await addPortPage.expectOnPage();
        await addPortPage.searchAndSelectPort(ports.third);
        await addPortPage.clickSaveAndContinue();
      });

      await test.step(`Return port selection opens with "${ports.third}" offered and I add "${ports.fourth}" via "Add port"`, async () => {
        await returnPortPage.expectOnPage();
        await expect(confirmSamePortPage.pageHeading(), 'Confirm same port heading to be hidden').toBeHidden();
        await expect(returnPortPage.portRadio(ports.third), `Port ${ports.third} to be offered`).toBeVisible();
        await returnPortPage.clickAddPort();
        await expect(addPortPage.returnPortHeading(), 'Return port search heading to be visible').toBeVisible();
        await addPortPage.searchAndSelectPort(ports.fourth);
        await addPortPage.clickSaveAndContinue();
        await gearSelectionPage.expectOnPage();
      });

      await test.step('Both newly added ports are offered in previously used ports on my next catch record', async () => {
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterSameDayTrip();
        await departurePortPage.expectOnPage();
        await expect(departurePortPage.portRadio(ports.third), `Port ${ports.third} to be offered`).toBeVisible();
        await expect(departurePortPage.portRadio(ports.fourth), `Port ${ports.fourth} to be offered`).toBeVisible();
      });
    }
  );

  test(
    'A port can be searched for and chosen using only the keyboard',
    {
      tag: ['@ui', '@regression', '@favouritePorts', '@accessibility'],
      annotation: { type: 'Scenario', description: 'DEP-17: Departure port meets accessibility standards' }
    },
    async ({ catchRecordFlow, departurePortPage, addPortPage, returnPortPage }) => {
      await test.step(`I have started a new same-day catch record for "${vessels.testVessel}"`, async () => {
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterSameDayTrip();
      });

      await test.step('I open "Add port" using the keyboard', async () => {
        await departurePortPage.tabUntilFocused(departurePortPage.addPortLink(), 30);
        await departurePortPage.pressKey('Enter');
        await addPortPage.expectOnPage();
      });

      await test.step(`I search for and choose "${ports.third}" using the keyboard`, async () => {
        await addPortPage.searchAndSelectPortUsingKeyboard(ports.third);
      });

      await test.step('I select "Save and continue" using the keyboard', async () => {
        await addPortPage.saveAndContinueUsingKeyboard();
      });

      await test.step(`"${ports.third}" is offered as a port I returned to`, async () => {
        await returnPortPage.expectOnPage();
        await expect(returnPortPage.portRadio(ports.third), `Return port ${ports.third} to be offered`).toBeVisible();
      });
    }
  );

  test(
    'Inactive ports cannot be chosen from port search',
    {
      tag: ['@ui', '@regression', '@favouritePorts'],
      annotation: { type: 'Scenario', description: 'DEP-11: Only active approved ports can be chosen' }
    },
    async ({ referenceDataApi, catchRecordFlow, departurePortPage, addPortPage }) => {
      test.skip(!process.env.CATCH_RECORDING_API_BASE_URL, 'CATCH_RECORDING_API_BASE_URL must be set');
      const allPorts = await referenceDataApi.getItems('ports');
      const inactivePort = allPorts.find((port) => !port.active);
      test.skip(!inactivePort, 'No inactive port found in reference data');

      await test.step('I open Add port for departure port', async () => {
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterSameDayTrip();
        await departurePortPage.clickAddPort();
        await addPortPage.expectOnPage();
      });

      await test.step(`I search for inactive port "${inactivePort!.name}"`, async () => {
        await addPortPage.searchPorts(inactivePort!.name);
      });

      await test.step('The inactive port should not be offered', async () => {
        await expect(
          addPortPage.portResultItem(inactivePort!.name).getByRole('option'),
          `Inactive port ${inactivePort!.name} not to appear in search suggestions`
        ).toHaveCount(0);
      });
    }
  );

  test(
    'Ports outside England can be chosen from port search',
    {
      tag: ['@ui', '@regression', '@favouritePorts'],
      annotation: { type: 'Scenario', description: 'DEP-12: Ports outside England can be chosen' }
    },
    async ({ referenceDataApi, catchRecordFlow, departurePortPage, addPortPage, returnPortPage }) => {
      test.skip(!process.env.CATCH_RECORDING_API_BASE_URL, 'CATCH_RECORDING_API_BASE_URL must be set');
      const allPorts = await referenceDataApi.getItems('ports');
      const externalPort = allPorts.find((port) => port.active && port.countryCode !== 'GBR');
      test.skip(!externalPort, 'No active non-GBR port found in reference data');

      await test.step('I open Add port for departure port', async () => {
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterSameDayTrip();
        await departurePortPage.clickAddPort();
        await addPortPage.expectOnPage();
      });

      await test.step(`I search for and choose "${externalPort!.name}"`, async () => {
        await addPortPage.searchAndSelectPort(externalPort!.name);
        await addPortPage.clickSaveAndContinue();
      });

      await test.step('The port should be accepted and I continue to return port', async () => {
        await returnPortPage.expectOnPage();
      });
    }
  );
});
