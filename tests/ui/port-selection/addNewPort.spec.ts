/**
 * Add another port through the "Add port" link, on the departure-port and return-port screens of a new catch record.
 * Traceability: CRAR-422.
 *
 * @author Hemasrivani07
 * @since 2026-11-24
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type Favourites } from '../helpers/catchRecordFlow';
import { areas, catchSpecies, checkAnswers, gears, ports, vessels } from '../../../test-data/testData';

const testFavourites: Favourites = {
  ports: [ports.first, ports.second],
  gears: [gears.pots.name],
  species: [catchSpecies.cod.name]
};
const absentFavourites: Favourites = { ports: [ports.third], gears: [], species: [] };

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
