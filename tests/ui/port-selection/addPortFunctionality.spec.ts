/**
 * Port selection flows on the departure-port and return-port screens of a new catch record:
 * first-time entry (no saved ports), second-time entry with a single saved port, and choosing
 * from multiple previously used ports. Adding a new port via "Add port" is covered in addNewPort.spec.ts.
 * Traceability: CRAR-422.
 *
 * @author Hemasrivani07
 * @since 2026-11-24
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type Favourites, type TripDates, daysAgo } from '../helpers/catchRecordFlow';
import { areas, catchSpecies, checkAnswers, errorMessages, gears, ports, vessels } from '../../../test-data/testData';

const sharedCatchFavourites = {
  gears: [gears.setLonglines.name],
  species: [catchSpecies.cod.name]
};

const firstTimeFavourites: Favourites = {
  ports: [],
  ...sharedCatchFavourites
};

const singlePortFavourites: Favourites = {
  ports: [ports.first],
  ...sharedCatchFavourites
};

const testFavourites: Favourites = {
  ports: [ports.first, ports.second],
  ...sharedCatchFavourites
};

const allTestPorts: Favourites = {
  ports: [ports.first, ports.second, ports.third, ports.fourth, ports.fifth],
  gears: [],
  species: []
};

const extraPortsExceptFirst: Favourites = {
  ports: [ports.second, ports.third, ports.fourth, ports.fifth],
  gears: [],
  species: []
};

type BackNavigationScenario = {
  tripType: string;
  tripDates?: TripDates;
  previousScreen: string;
};

type WelshScenario = {
  portScreen: string;
  isReturnScreen: boolean;
};

const welshScenarios: WelshScenario[] = [
  { portScreen: 'Select the port you set off from', isReturnScreen: false },
  { portScreen: 'Select the port you returned to', isReturnScreen: true }
];

const backNavigationScenarios: BackNavigationScenario[] = [
  { tripType: 'same-day', previousScreen: 'Did your trip start and finish today?' },
  {
    tripType: 'multi-day',
    // Departure two days ago, return yesterday
    tripDates: { departureDate: daysAgo(2), returnDate: daysAgo(1) },
    previousScreen: 'Which date did you return from your trip?'
  }
];

test.describe('Select a previously used port or add another port', () => {
  test.describe('First-time entry with no previously used ports', () => {
    test.use({ testFavourites: firstTimeFavourites, absentFavourites: allTestPorts });

    let extraPortsRemoved: string[] = [];

    test.beforeEach(async ({ createdRecords, accountPage, favouritesFlow, navigationFlow }) => {
      void createdRecords;
      await test.step('No previously used ports are saved for my vessel', async () => {
        if (!(await accountPage.pageHeading().isVisible())) {
          await navigationFlow.openAccount();
        }
        extraPortsRemoved = (await accountPage.removePortLink().count()) > 0 ? await accountPage.getPortsUsed() : [];
        await favouritesFlow.removePortsFromAccount(extraPortsRemoved);
      });
    });

    test.afterEach(async ({ navigationFlow, favouritesFlow }) => {
      if (extraPortsRemoved.length === 0) return;
      await navigationFlow.openAccount();
      for (const port of extraPortsRemoved) {
        await favouritesFlow.ensurePortAdded(port);
      }
      extraPortsRemoved = [];
    });

    test(
      'First-time entry searches for departure port, offers it on return port, and uses radio selection on the next record',
      {
        tag: ['@ui', '@regression', '@favouritePorts'],
        annotation: [
          { type: 'Scenario', description: 'DEP-01: First-time user is asked to enter the port they set off from' },
          { type: 'Scenario', description: 'DEP-02: Typing part of a port name suggests matching ports' },
          { type: 'Scenario', description: 'DEP-03: I can save the port I set off from' },
          { type: 'Scenario', description: 'DEP-10: A port I use is offered on my next record' }
        ]
      },
      async ({
        catchRecordFlow,
        addPortPage,
        departurePortPage,
        returnPortPage,
        confirmSamePortPage,
        gearSelectionPage,
        checkAnswersPage
      }) => {
        await test.step(`I start a new same-day catch record for "${vessels.testVessel}"`, async () => {
          await catchRecordFlow.startRecord(vessels.testVessel);
          await catchRecordFlow.enterSameDayTrip();
        });

        await test.step('The "Enter the port or closest port you set off from" screen is displayed', async () => {
          await addPortPage.expectOnPage();
          await expect(departurePortPage.pageHeading(), 'Departure port selection heading to be hidden').toBeHidden();
        });

        await test.step(`I enter "${ports.first}" as the departure port`, async () => {
          await addPortPage.searchAndSelectPort(ports.first);
          await addPortPage.clickSaveAndContinue();
        });

        await test.step(`"Select the port you returned to" is displayed offering "${ports.first}" and "Add port"`, async () => {
          await returnPortPage.expectOnPage();
          await expect(confirmSamePortPage.pageHeading(), 'Confirm same port heading to be hidden').toBeHidden();
          await expect(returnPortPage.portRadio(ports.first), `Return port ${ports.first} to be offered`).toBeVisible();
          await expect(returnPortPage.checkedPortRadios(), 'Checked return port radios to be 0').toHaveCount(0);
          await expect(returnPortPage.addPortLink(), 'Add port link to be visible').toBeVisible();
          await expect.poll(() => returnPortPage.isAddPortLinkBelowPortOptions()).toBe(true);
        });

        await test.step(`I select "${ports.first}" as the return port and continue to gear selection`, async () => {
          await returnPortPage.selectPort(ports.first);
          await returnPortPage.clickSaveAndContinue();
          await gearSelectionPage.expectOnPage();
        });

        await test.step(`"${ports.first}" is recorded for both departure and return ports`, async () => {
          await catchRecordFlow.completeCatchToReview([
            { gear: gears.setLonglines, areaCode: areas.validCode, species: [catchSpecies.cod] }
          ]);
          await expect(
            checkAnswersPage.summaryValue(checkAnswers.summaryKeys.departurePort),
            `Departure port summary to be ${ports.first}`
          ).toHaveText(ports.first);
          await expect(
            checkAnswersPage.summaryValue(checkAnswers.summaryKeys.returnPort),
            `Return port summary to be ${ports.first}`
          ).toHaveText(ports.first);
        });

        await test.step('My next catch record uses radio selection on departure port with the saved port offered', async () => {
          await catchRecordFlow.startRecord(vessels.testVessel);
          await catchRecordFlow.enterSameDayTrip();
          await departurePortPage.expectOnPage();
          await expect(
            departurePortPage.portRadio(ports.first),
            `Departure port ${ports.first} to be offered`
          ).toBeVisible();
          await expect(departurePortPage.checkedPortRadios(), 'Checked departure port radios to be 0').toHaveCount(0);
        });
      }
    );

    test(
      'First-time entry allows adding a different return port via Add port and offers both on the next record',
      {
        tag: ['@ui', '@regression', '@favouritePorts'],
        annotation: [
          { type: 'Scenario', description: 'RET-05: I am asked to enter the port I returned to' },
          { type: 'Scenario', description: 'RET-06: Typing part of a port name suggests matching ports' },
          { type: 'Scenario', description: 'RET-07: I can save the port I returned to from the search' },
          { type: 'Scenario', description: 'RET-14: I can add a return port that is not in my list' },
          { type: 'Scenario', description: 'RET-16: A return port I use is offered on my next record' },
          { type: 'Scenario', description: 'RET-19: Back returns me to the departure port question' }
        ]
      },
      async ({
        catchRecordFlow,
        addPortPage,
        departurePortPage,
        returnPortPage,
        gearSelectionPage,
        checkAnswersPage
      }) => {
        await test.step(`I enter "${ports.first}" on first-time departure port search`, async () => {
          await catchRecordFlow.startRecord(vessels.testVessel);
          await catchRecordFlow.enterSameDayTrip();
          await addPortPage.expectOnPage();
          await addPortPage.searchAndSelectPort(ports.first);
          await addPortPage.clickSaveAndContinue();
        });

        await test.step(`I click "Add port" on return port and enter "${ports.second}"`, async () => {
          await returnPortPage.expectOnPage();
          await returnPortPage.clickAddPort();
          await expect(addPortPage.returnPortHeading(), 'Return port search heading to be visible').toBeVisible();
          await addPortPage.searchAndSelectPort(ports.second);
          await addPortPage.clickSaveAndContinue();
          await gearSelectionPage.expectOnPage();
        });

        await test.step('Back from gear selection returns to return port selection with both ports offered', async () => {
          await gearSelectionPage.common.backLink().click();
          await returnPortPage.expectOnPage();
          await expect(returnPortPage.portRadio(ports.first), `Port ${ports.first} to be offered`).toBeVisible();
          await expect(returnPortPage.portRadio(ports.second), `Port ${ports.second} to be offered`).toBeVisible();
          await expect(
            returnPortPage.portRadio(ports.second),
            `Return port ${ports.second} to remain selected`
          ).toBeChecked();
          await returnPortPage.clickSaveAndContinue();
          await gearSelectionPage.expectOnPage();
        });

        await test.step('Both ports are recorded on Check your details and offered on the next record', async () => {
          await catchRecordFlow.completeCatchToReview([
            { gear: gears.setLonglines, areaCode: areas.validCode, species: [catchSpecies.cod] }
          ]);
          await expect(
            checkAnswersPage.summaryValue(checkAnswers.summaryKeys.departurePort),
            `Departure port summary to be ${ports.first}`
          ).toHaveText(ports.first);
          await expect(
            checkAnswersPage.summaryValue(checkAnswers.summaryKeys.returnPort),
            `Return port summary to be ${ports.second}`
          ).toHaveText(ports.second);

          await catchRecordFlow.startRecord(vessels.testVessel);
          await catchRecordFlow.enterSameDayTrip();
          await departurePortPage.expectOnPage();
          await expect(departurePortPage.portRadio(ports.first), `Port ${ports.first} to be offered`).toBeVisible();
          await expect(departurePortPage.portRadio(ports.second), `Port ${ports.second} to be offered`).toBeVisible();
        });
      }
    );

    test(
      'First-time entry validates empty and unapproved departure input and Back returns to trip date',
      {
        tag: ['@ui', '@regression', '@favouritePorts'],
        annotation: [
          { type: 'Scenario', description: 'DEP-04: Port must be chosen from the list' },
          { type: 'Scenario', description: 'DEP-15: Back returns me to the previous question' }
        ]
      },
      async ({ catchRecordFlow, addPortPage, tripDatePage }) => {
        await test.step(`I reach first-time departure port entry for "${vessels.testVessel}"`, async () => {
          await catchRecordFlow.startRecord(vessels.testVessel);
          await catchRecordFlow.enterSameDayTrip();
          await addPortPage.expectOnPage();
        });

        await test.step('Submitting an empty departure port shows an inline validation error', async () => {
          await addPortPage.clickSaveAndContinue();
          await addPortPage.expectOnPage();
          await expect(
            addPortPage.errorSummary(),
            `Error summary to contain ${errorMessages.ports.unapproved}`
          ).toContainText(errorMessages.ports.unapproved);
        });

        await test.step('Submitting an unapproved port shows an inline validation error', async () => {
          await addPortPage.portInput().fill(`${ports.unapprovedPrefix} XYZ`);
          await addPortPage.clickSaveAndContinue();
          await addPortPage.expectOnPage();
          await expect(
            addPortPage.errorSummary(),
            `Error summary to contain ${errorMessages.ports.unapproved}`
          ).toContainText(errorMessages.ports.unapproved);
        });

        await test.step('Selecting Back returns to the trip date screen', async () => {
          await addPortPage.common.backLink().click();
          await tripDatePage.expectOnPage();
        });
      }
    );
  });

  test.describe('Second-time entry with a single previously used port', () => {
    test.use({ testFavourites: singlePortFavourites, absentFavourites: extraPortsExceptFirst });

    test.beforeEach(async ({ createdRecords }) => {
      await test.step(`Only "${ports.first}" is saved as a previously used port`, async () => {
        void createdRecords;
      });
    });

    test(
      'Single previously used port uses radio selection for departure and return instead of same-port confirmation',
      {
        tag: ['@ui', '@regression', '@favouritePorts'],
        annotation: [
          { type: 'Scenario', description: 'DEP-05: Returning user chooses from previously used ports' },
          { type: 'Scenario', description: 'RET-09: Returning user chooses from previously used ports' }
        ]
      },
      async ({ catchRecordFlow, departurePortPage, returnPortPage, confirmSamePortPage, gearSelectionPage }) => {
        await test.step(`I start a new same-day catch record for "${vessels.testVessel}"`, async () => {
          await catchRecordFlow.startRecord(vessels.testVessel);
          await catchRecordFlow.enterSameDayTrip();
        });

        await test.step(`"Select the port you set off from" offers "${ports.first}" and "Add port"`, async () => {
          await departurePortPage.expectOnPage();
          await expect(departurePortPage.portRadio(ports.first), `Port ${ports.first} to be offered`).toBeVisible();
          await expect(departurePortPage.checkedPortRadios(), 'Checked departure port radios to be 0').toHaveCount(0);
          await expect(departurePortPage.addPortLink(), 'Add port link to be visible').toBeVisible();
        });

        await test.step('Selecting the departure port proceeds to return port radio selection rather than same-port confirmation', async () => {
          await departurePortPage.selectPort(ports.first);
          await departurePortPage.clickSaveAndContinue();
          await returnPortPage.expectOnPage();
          await expect(confirmSamePortPage.pageHeading(), 'Confirm same port heading to be hidden').toBeHidden();
          await expect(returnPortPage.portRadio(ports.first), `Port ${ports.first} to be offered`).toBeVisible();
          await expect(returnPortPage.checkedPortRadios(), 'Checked return port radios to be 0').toHaveCount(0);
          await expect(returnPortPage.addPortLink(), 'Add port link to be visible').toBeVisible();
        });

        await test.step('Selecting the return port continues to gear selection', async () => {
          await returnPortPage.selectPort(ports.first);
          await returnPortPage.clickSaveAndContinue();
          await gearSelectionPage.expectOnPage();
        });
      }
    );
  });

  test.describe('Choose from my previously used ports', () => {
    test.use({ testFavourites });

    // Requesting createdRecords signs in and saves testFavourites before the Background step
    test.beforeEach(async ({ createdRecords }) => {
      await test.step(`"${ports.first}" and "${ports.second}" are ports I have previously used`, async () => {
        // Saved at sign-in by the createdRecords fixture; this test has not created any draft yet
        void createdRecords;
      });
    });

    test(
      'Record the same previously used port as the departure and return port',
      {
        tag: ['@ui', '@regression', '@favouritePorts'],
        annotation: [
          { type: 'Scenario', description: 'DEP-06: I can choose a previously used port' },
          { type: 'Scenario', description: 'RET-11: I can choose the same port I set off from' }
        ]
      },
      async ({ catchRecordFlow, returnPortPage, gearSelectionPage, checkAnswersPage }) => {
        await test.step(`I have started a new same-day catch record for "${vessels.testVessel}"`, async () => {
          await catchRecordFlow.startRecord(vessels.testVessel);
          await catchRecordFlow.enterSameDayTrip();
        });

        await test.step(`I have selected "${ports.first}" as the port I set off from`, async () => {
          await catchRecordFlow.selectDeparturePort(ports.first);
        });

        await test.step(`I select "${ports.first}" as the port I returned to`, async () => {
          await returnPortPage.selectPort(ports.first);
        });

        await test.step('I select "Save and continue"', async () => {
          await returnPortPage.clickSaveAndContinue();
        });

        await test.step('The "What gear did you use?" screen is displayed', async () => {
          await gearSelectionPage.expectOnPage();
        });

        await test.step(`"${ports.first}" is recorded as the departure port`, async () => {
          await catchRecordFlow.completeCatchToReview([
            { gear: gears.setLonglines, areaCode: areas.validCode, species: [catchSpecies.cod] }
          ]);
          await expect(
            checkAnswersPage.summaryValue(checkAnswers.summaryKeys.departurePort),
            `Summary value to have text ${ports.first}`
          ).toHaveText(ports.first);
        });

        await test.step(`"${ports.first}" is recorded as the return port`, async () => {
          await expect(
            checkAnswersPage.summaryValue(checkAnswers.summaryKeys.returnPort),
            `Summary value to have text ${ports.first}`
          ).toHaveText(ports.first);
        });
      }
    );

    for (const portType of ['departure', 'return'] as const) {
      const isDeparture = portType === 'departure';
      const expectedError = isDeparture ? errorMessages.ports.departureRequired : errorMessages.ports.returnRequired;

      test(
        `A ${portType} port must be selected`,
        {
          tag: ['@ui', '@regression', '@favouritePorts'],
          annotation: {
            type: 'Scenario',
            description: isDeparture ? 'DEP-07: I must choose a port' : 'RET-12: I must choose a return port'
          }
        },
        async ({ catchRecordFlow, departurePortPage, returnPortPage, gearSelectionPage }) => {
          const currentPage = isDeparture ? departurePortPage : returnPortPage;
          const nextPage = isDeparture ? returnPortPage : gearSelectionPage;

          await test.step(`I have started a new same-day catch record for "${vessels.testVessel}"`, async () => {
            await catchRecordFlow.startRecord(vessels.testVessel);
            await catchRecordFlow.enterSameDayTrip();
            if (!isDeparture) {
              await catchRecordFlow.selectDeparturePort(ports.first);
            }
          });

          await test.step('I select "Save and continue" without selecting a port', async () => {
            await currentPage.clickSaveAndContinue();
          });

          await test.step(`I remain on the ${portType} port screen with an inline error`, async () => {
            await currentPage.expectOnPage();
            await expect(nextPage.pageHeading(), 'Next page heading to be hidden').toBeHidden();
            await expect(currentPage.errorMessage(), `Error message to contain text ${expectedError}`).toContainText(
              expectedError
            );
          });
        }
      );
    }

    test(
      'Only one previously used port can be selected at a time on departure and return port screens',
      {
        tag: ['@ui', '@regression', '@favouritePorts'],
        annotation: [
          { type: 'Scenario', description: 'DEP-08: Only one port can be chosen' },
          { type: 'Scenario', description: 'RET-13: Only one return port can be chosen' }
        ]
      },
      async ({ catchRecordFlow, departurePortPage, returnPortPage }) => {
        await test.step(`I have started a new same-day catch record for "${vessels.testVessel}"`, async () => {
          await catchRecordFlow.startRecord(vessels.testVessel);
          await catchRecordFlow.enterSameDayTrip();
        });

        await test.step(`I select "${ports.first}" then "${ports.second}" on departure port`, async () => {
          await departurePortPage.selectPort(ports.first);
          await expect(departurePortPage.portRadio(ports.first), 'First departure radio to be checked').toBeChecked();
          await departurePortPage.selectPort(ports.second);
          await expect(departurePortPage.portRadio(ports.second), 'Second departure radio to be checked').toBeChecked();
          await expect(
            departurePortPage.portRadio(ports.first),
            'First departure radio not to be checked'
          ).not.toBeChecked();
          await departurePortPage.clickSaveAndContinue();
        });

        await test.step(`I select "${ports.first}" then "${ports.second}" on return port`, async () => {
          await returnPortPage.expectOnPage();
          await returnPortPage.selectPort(ports.first);
          await expect(returnPortPage.portRadio(ports.first), 'First return radio to be checked').toBeChecked();
          await returnPortPage.selectPort(ports.second);
          await expect(returnPortPage.portRadio(ports.second), 'Second return radio to be checked').toBeChecked();
          await expect(returnPortPage.portRadio(ports.first), 'First return radio not to be checked').not.toBeChecked();
        });
      }
    );

    for (const { tripType, tripDates, previousScreen } of backNavigationScenarios) {
      test(
        `Back from the departure port screen returns to the previous screen of a ${tripType} catch record`,
        {
          tag: ['@ui', '@regression', '@favouritePorts'],
          annotation: { type: 'Scenario', description: 'DEP-15: Back returns me to the previous question' }
        },
        async ({ catchRecordFlow, departurePortPage, tripDatePage, tripReturnDatePage }) => {
          const previousPage = tripDates ? tripReturnDatePage : tripDatePage;

          await test.step(`I have started a new ${tripType} catch record for "${vessels.testVessel}"`, async () => {
            await catchRecordFlow.startRecord(vessels.testVessel);
            if (tripDates) {
              await catchRecordFlow.enterMultiDayTrip(tripDates);
            } else {
              await catchRecordFlow.enterSameDayTrip();
            }
          });

          await test.step('I select "Back"', async () => {
            await departurePortPage.common.backLink().click();
          });

          await test.step(`The "${previousScreen}" screen is displayed`, async () => {
            await previousPage.expectOnPage();
          });
        }
      );
    }

    test(
      'Back from the return port screen returns to the departure port screen',
      {
        tag: ['@ui', '@regression', '@favouritePorts'],
        annotation: { type: 'Scenario', description: 'RET-19: Back returns me to the departure port question' }
      },
      async ({ catchRecordFlow, departurePortPage, returnPortPage }) => {
        await test.step(`I have started a new same-day catch record for "${vessels.testVessel}"`, async () => {
          await catchRecordFlow.startRecord(vessels.testVessel);
          await catchRecordFlow.enterSameDayTrip();
        });

        await test.step(`I have selected "${ports.first}" as the port I set off from`, async () => {
          await catchRecordFlow.selectDeparturePort(ports.first);
        });

        await test.step('I select "Back"', async () => {
          await returnPortPage.common.backLink().click();
        });

        await test.step('The "Select the port you set off from" screen is displayed with my selection kept', async () => {
          await departurePortPage.expectOnPage();
          await expect(
            departurePortPage.portRadio(ports.first),
            `Departure port ${ports.first} to remain selected`
          ).toBeChecked();
        });
      }
    );

    test(
      'Previously used ports are listed in alphabetical order with none selected',
      {
        tag: ['@ui', '@regression', '@favouritePorts'],
        annotation: { type: 'Scenario', description: 'DEP-05: Returning user chooses from previously used ports' }
      },
      async ({ catchRecordFlow, departurePortPage }) => {
        await test.step(`I have started a new same-day catch record for "${vessels.testVessel}"`, async () => {
          await catchRecordFlow.startRecord(vessels.testVessel);
          await catchRecordFlow.enterSameDayTrip();
        });

        await test.step('The "Select the port you set off from" screen is displayed', async () => {
          await departurePortPage.expectOnPage();
        });

        await test.step('My previously used ports are listed in alphabetical order', async () => {
          const portNames = await departurePortPage.getPortOptionNames();
          const alphabetical = [...portNames].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
          expect(portNames, `Ports to be listed as ${alphabetical.join(', ')}`).toEqual(alphabetical);
        });

        await test.step('No port is selected', async () => {
          await expect(departurePortPage.checkedPortRadios(), 'Checked departure port radios to be 0').toHaveCount(0);
        });
      }
    );

    test(
      'A previously used port is offered again on my next new catch record',
      {
        tag: ['@ui', '@regression', '@favouritePorts'],
        annotation: { type: 'Scenario', description: 'DEP-10: A port I use is offered on my next record' }
      },
      async ({ catchRecordFlow, departurePortPage }) => {
        await test.step(`I have recorded "${ports.first}" as the port I set off from on a new same-day catch record for "${vessels.testVessel}"`, async () => {
          await catchRecordFlow.startRecord(vessels.testVessel);
          await catchRecordFlow.enterSameDayTrip();
          await catchRecordFlow.selectDeparturePort(ports.first);
        });

        await test.step(`I start another new same-day catch record for "${vessels.testVessel}"`, async () => {
          await catchRecordFlow.startRecord(vessels.testVessel);
          await catchRecordFlow.enterSameDayTrip();
        });

        await test.step(`"${ports.first}" is displayed as a port option on the "Select the port you set off from" screen`, async () => {
          await expect(departurePortPage.pageHeading(), 'Page heading to be visible').toBeVisible();
          await expect(departurePortPage.portRadio(ports.first), 'Port radio to be visible').toBeVisible();
        });

        await test.step(`"${ports.first}" is not selected`, async () => {
          await expect(departurePortPage.portRadio(ports.first), 'Port radio not to be checked').not.toBeChecked();
        });
      }
    );

    for (const { portScreen, isReturnScreen } of welshScenarios) {
      test(
        `The "${portScreen}" screen is displayed in Welsh`,
        {
          tag: ['@ui', '@regression', '@favouritePorts'],
          annotation: {
            type: 'Scenario',
            description: isReturnScreen
              ? 'RET-20: Return port pages work in Welsh'
              : 'DEP-16: Departure port works in Welsh'
          }
        },
        async ({ catchRecordFlow, departurePortPage, returnPortPage, i18n }) => {
          const portPage = isReturnScreen ? returnPortPage : departurePortPage;

          await test.step(`I am on the "${portScreen}" screen of a new same-day catch record for "${vessels.testVessel}"`, async () => {
            await catchRecordFlow.startRecord(vessels.testVessel);
            await catchRecordFlow.enterSameDayTrip();
            if (isReturnScreen) await catchRecordFlow.selectDeparturePort(ports.first);
            await expect(portPage.pageHeading(), 'Page heading to be visible').toBeVisible();
          });

          await test.step('I select "Cymraeg"', async () => {
            await portPage.switchToWelsh();
          });

          await test.step(`The "${portScreen}" screen is displayed in Welsh`, async () => {
            await portPage.expectLanguage('cy');
            await portPage.expectOnPage();
          });

          await test.step(`"${ports.first}" and "${ports.second}" are still displayed as port options`, async () => {
            await expect(portPage.portRadio(ports.first), 'Port radio to be visible').toBeVisible();
            await expect(portPage.portRadio(ports.second), 'Port radio to be visible').toBeVisible();
          });

          await test.step(`The "Add port" link is displayed in Welsh`, async () => {
            await expect(portPage.addPortLink(), `Add port link to be ${i18n.t('common.addPort')}`).toBeVisible();
          });

          await test.step('I select "Save and continue" without selecting a port', async () => {
            await portPage.clickSaveAndContinue();
          });

          await test.step('The error message is displayed in Welsh', async () => {
            const expectedError = i18n.t(
              isReturnScreen ? 'ports.errors.returnRequired' : 'ports.errors.departureRequired'
            );
            await portPage.expectLanguage('cy');
            await expect(portPage.errorSummary(), `Error summary to contain ${expectedError}`).toContainText(
              expectedError
            );
            await expect(portPage.errorMessage(), `Inline error to contain ${expectedError}`).toContainText(
              expectedError
            );
          });
        }
      );
    }
  });
});
