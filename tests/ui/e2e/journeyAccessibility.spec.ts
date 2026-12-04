/**
 * Automated WCAG 2.2 AA accessibility scans across every catch-recording journey page and error summary.
 * Traceability: G15 (CRAR ticket TBC).
 *
 * @author Randhir Patel
 * @since 2026-12-03
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type Favourites } from '../helpers/catchRecordFlow';
import { areas, catchSpecies, gears, ports, vessels } from '../../../test-data/testData';

const testFavourites: Favourites = {
  ports: [ports.first, ports.second],
  gears: [gears.pots.name],
  species: [catchSpecies.cod.name]
};

const journeyPages = [
  'catch records',
  'select vessel',
  'trip date',
  'departure port',
  'return port',
  'gear selection',
  'statistical area',
  'species and weight',
  'catch not landed',
  'check answers',
  'confirmation',
  'submitted record',
  'edit reason'
] as const;

type JourneyPageName = (typeof journeyPages)[number];

test.describe('Journey Accessibility', () => {
  test.use({ testFavourites, reuseExistingFavourites: true });

  for (const pageName of journeyPages) {
    test(
      `${pageName} meets WCAG 2.2 AA`,
      { tag: ['@ui', '@regression', '@accessibility', '@e2e'] },
      async ({
        createdRecords,
        accountFavourites,
        navigationFlow,
        catchRecordFlow,
        recordsPage,
        selectVesselPage,
        tripDatePage,
        departurePortPage,
        returnPortPage,
        gearSelectionPage,
        statisticalAreaPage,
        speciesSelectionPage,
        catchNotLandedPage,
        checkAnswersPage,
        confirmationPage,
        submittedRecordPage,
        editReasonPage
      }) => {
        void createdRecords;
        test.slow();
        const departurePort = accountFavourites.port(0);
        const returnPort = accountFavourites.port(1);
        const gear = accountFavourites.gear(0);
        const species = accountFavourites.speciesCatch(0);
        let activePage: { expectNoAccessibilityViolations: () => Promise<void> } = recordsPage;

        await test.step('I am signed in', async () => {
          await navigationFlow.openRecords();
        });

        await test.step(`I reach the ${pageName} page in a catch record`, async () => {
          const stepsToReach: Record<JourneyPageName, () => Promise<void>> = {
            'catch records': async () => {
              await recordsPage.expectOnPage();
              activePage = recordsPage;
            },
            'select vessel': async () => {
              await recordsPage.createNewRecordButton().click();
              await selectVesselPage.expectOnPage();
              activePage = selectVesselPage;
            },
            'trip date': async () => {
              await catchRecordFlow.startRecord(vessels.testVessel);
              await tripDatePage.expectOnPage();
              activePage = tripDatePage;
            },
            'departure port': async () => {
              await catchRecordFlow.startRecord(vessels.testVessel);
              await catchRecordFlow.enterSameDayTrip();
              await departurePortPage.expectOnPage();
              activePage = departurePortPage;
            },
            'return port': async () => {
              await catchRecordFlow.startRecord(vessels.testVessel);
              await catchRecordFlow.enterSameDayTrip();
              await catchRecordFlow.selectDeparturePort(departurePort);
              await returnPortPage.expectOnPage();
              activePage = returnPortPage;
            },
            'gear selection': async () => {
              await catchRecordFlow.startRecord(vessels.testVessel);
              await catchRecordFlow.enterSameDayTrip();
              await catchRecordFlow.selectPorts(departurePort, returnPort);
              await gearSelectionPage.expectOnPage();
              activePage = gearSelectionPage;
            },
            'statistical area': async () => {
              await catchRecordFlow.startRecord(vessels.testVessel);
              await catchRecordFlow.enterSameDayTrip();
              await catchRecordFlow.selectPorts(departurePort, returnPort);
              await catchRecordFlow.selectGears([gear]);
              await statisticalAreaPage.expectOnPage();
              activePage = statisticalAreaPage;
            },
            'species and weight': async () => {
              await catchRecordFlow.startRecord(vessels.testVessel);
              await catchRecordFlow.enterSameDayTrip();
              await catchRecordFlow.selectPorts(departurePort, returnPort);
              await catchRecordFlow.selectGears([gear]);
              await catchRecordFlow.selectAreaForCurrentGear(areas.validCode);
              await speciesSelectionPage.expectOnPage();
              activePage = speciesSelectionPage;
            },
            'catch not landed': async () => {
              await catchRecordFlow.startRecord(vessels.testVessel);
              await catchRecordFlow.enterSameDayTrip();
              await catchRecordFlow.selectPorts(departurePort, returnPort);
              await catchRecordFlow.selectGears([gear]);
              await catchRecordFlow.enterCatchDetailsForEachGear([
                { gear, areaCode: areas.validCode, species: [species] }
              ]);
              await catchNotLandedPage.expectOnPage();
              activePage = catchNotLandedPage;
            },
            'check answers': async () => {
              await catchRecordFlow.completeRecordToReview({
                vesselName: vessels.testVessel,
                departurePort,
                returnPort,
                gearCatches: [{ gear, areaCode: areas.validCode, species: [species] }]
              });
              await checkAnswersPage.expectOnPage();
              activePage = checkAnswersPage;
            },
            confirmation: async () => {
              await catchRecordFlow.completeRecordToReview({
                vesselName: vessels.testVessel,
                departurePort,
                returnPort,
                gearCatches: [{ gear, areaCode: areas.validCode, species: [species] }]
              });
              await checkAnswersPage.clickAcceptAndSubmit();
              await confirmationPage.expectOnPage();
              activePage = confirmationPage;
            },
            'submitted record': async () => {
              const reference = await catchRecordFlow.completeRecordToReview({
                vesselName: vessels.testVessel,
                departurePort,
                returnPort,
                gearCatches: [{ gear, areaCode: areas.validCode, species: [species] }]
              });
              await checkAnswersPage.clickAcceptAndSubmit();
              await confirmationPage.expectOnPage();
              await navigationFlow.openRecords();
              await recordsPage.openRecord(reference);
              await submittedRecordPage.expectOnPage();
              activePage = submittedRecordPage;
            },
            'edit reason': async () => {
              const reference = await catchRecordFlow.completeRecordToReview({
                vesselName: vessels.testVessel,
                departurePort,
                returnPort,
                gearCatches: [{ gear, areaCode: areas.validCode, species: [species] }]
              });
              await checkAnswersPage.clickAcceptAndSubmit();
              await confirmationPage.expectOnPage();
              await navigationFlow.openRecords();
              await recordsPage.openRecord(reference);
              await submittedRecordPage.clickEditCatchRecord();
              await editReasonPage.expectOnPage();
              activePage = editReasonPage;
            }
          };

          await stepsToReach[pageName]();
        });

        await test.step('The page should meet WCAG 2.2 AA accessibility standards', async () => {
          await activePage.expectNoAccessibilityViolations();
        });
      }
    );
  }

  test(
    'Error pages in the journey meet WCAG 2.2 AA',
    { tag: ['@ui', '@regression', '@accessibility', '@e2e'] },
    async ({ createdRecords, catchRecordFlow, tripDatePage }) => {
      void createdRecords;

      await test.step('I am creating a catch record', async () => {
        await catchRecordFlow.startRecord(vessels.testVessel);
      });

      await test.step('I attempt to continue without required information', async () => {
        await tripDatePage.clickSaveAndContinue();
      });

      await test.step('The error summary should meet WCAG 2.2 AA accessibility standards', async () => {
        await expect(tripDatePage.errorSummary(), 'Error summary to be visible').toBeVisible();
        await tripDatePage.expectNoAccessibilityViolations();
      });
    }
  );
});
