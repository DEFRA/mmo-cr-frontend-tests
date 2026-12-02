/**
 * Select a previously used port, or add another port through the "Add port" link, on the departure-port and
 * return-port screens of a new catch record.
 * Traceability: CRAR-422.
 *
 * @author Hemasrivani07
 * @since 2026-11-24
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type Favourites, type TripDates, daysAgo } from '../helpers/catchRecordFlow';
import { areas, catchSpecies, checkAnswers, errorMessages, gears, ports, vessels } from '../../../test-data/testData';

const testFavourites: Favourites = {
  ports: [ports.first, ports.second],
  gears: [gears.pots.name],
  species: [catchSpecies.cod.name]
};
const absentFavourites: Favourites = { ports: [ports.third], gears: [], species: [] };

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
  test.describe('Add a port that is not among my previously used ports', () => {
    test.use({ testFavourites, absentFavourites });

    // Requesting createdRecords signs in, saves testFavourites and removes absentFavourites before the Background steps
    test.beforeEach(async ({ createdRecords }) => {
      await test.step(`"${ports.first}" and "${ports.second}" are ports I have previously used`, async () => {
        // Saved at sign-in by the createdRecords fixture; this test has not created any draft yet
        void createdRecords;
      });

      await test.step(`"${ports.third}" is not a port I have previously used`, async () => {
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
        { tag: ['@ui', '@regression', '@favouritePorts'] },
        async ({
          catchRecordFlow,
          departurePortPage,
          returnPortPage,
          confirmSamePortPage,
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
              await expect(
                confirmSamePortPage.pageHeading().or(returnPortPage.pageHeading()).or(addPortPage.returnPortHeading()),
                'Return port step heading to be visible'
              ).toBeVisible();
              if (await returnPortPage.pageHeading().isVisible()) {
                await returnPortPage.selectPort(ports.first);
                await returnPortPage.clickSaveAndContinue();
              } else if (await confirmSamePortPage.pageHeading().isVisible()) {
                await confirmSamePortPage.selectSamePort(true);
                await confirmSamePortPage.clickSaveAndContinue();
              } else {
                await addPortPage.searchAndSelectPort(ports.first);
                await addPortPage.clickSaveAndContinue();
              }
            } else {
              await gearSelectionPage.expectOnPage();
            }

            await catchRecordFlow.completeCatchToReview([
              { gear: gears.pots, areaCode: areas.validCode, species: [catchSpecies.cod] }
            ]);
            await expect(
              checkAnswersPage.summaryValue(checkAnswers.summaryKeys.departurePort),
              'Departure port summary to match'
            ).toHaveText(isDeparture ? ports.third : ports.first);
            if (!isDeparture) {
              await expect(
                checkAnswersPage.summaryValue(checkAnswers.summaryKeys.returnPort),
                `Summary value to have text ${ports.third}`
              ).toHaveText(ports.third);
            }
          });
        }
      );
    }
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
      { tag: ['@ui', '@regression', '@favouritePorts'] },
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
            { gear: gears.pots, areaCode: areas.validCode, species: [catchSpecies.cod] }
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
        { tag: ['@ui', '@regression', '@favouritePorts'] },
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
      'Only one previously used port can be selected at a time',
      { tag: ['@ui', '@regression', '@favouritePorts'] },
      async ({ catchRecordFlow, departurePortPage }) => {
        await test.step(`I have started a new same-day catch record for "${vessels.testVessel}"`, async () => {
          await catchRecordFlow.startRecord(vessels.testVessel);
          await catchRecordFlow.enterSameDayTrip();
        });

        await test.step(`I select "${ports.first}" as the port I set off from`, async () => {
          await departurePortPage.selectPort(ports.first);
        });

        await test.step(`"${ports.first}" is selected`, async () => {
          await expect(departurePortPage.portRadio(ports.first), 'Port radio to be checked').toBeChecked();
        });

        await test.step(`I select "${ports.second}" as the port I set off from`, async () => {
          await departurePortPage.selectPort(ports.second);
        });

        await test.step(`"${ports.second}" is selected`, async () => {
          await expect(departurePortPage.portRadio(ports.second), 'Port radio to be checked').toBeChecked();
        });

        await test.step(`"${ports.first}" is no longer selected`, async () => {
          await expect(departurePortPage.portRadio(ports.first), 'Port radio not to be checked').not.toBeChecked();
        });
      }
    );

    for (const { tripType, tripDates, previousScreen } of backNavigationScenarios) {
      test(
        `Back from the departure port screen returns to the previous screen of a ${tripType} catch record`,
        { tag: ['@ui', '@regression', '@favouritePorts'] },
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
      { tag: ['@ui', '@regression', '@favouritePorts'] },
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

        await test.step('The "Select the port you set off from" screen is displayed', async () => {
          await departurePortPage.expectOnPage();
        });
      }
    );

    test(
      'A previously used port is offered again on my next new catch record',
      { tag: ['@ui', '@regression', '@favouritePorts'] },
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
        { tag: ['@ui', '@regression', '@favouritePorts'] },
        async ({ catchRecordFlow, departurePortPage, returnPortPage }) => {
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
        }
      );
    }
  });
});
