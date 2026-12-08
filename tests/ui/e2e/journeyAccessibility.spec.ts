/**
 * Automated WCAG 2.2 AA accessibility scans across every catch-recording journey page and error summary.
 * Traceability: G15 (CRAR ticket TBC).
 *
 * @author Randhir Patel
 * @since 2026-12-03
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { daysAgo, type Favourites } from '../helpers/catchRecordFlow';
import { areas, catchSpecies, gears, ports, vessels } from '../../../test-data/testData';

const testFavourites: Favourites = {
  ports: [ports.first, ports.second],
  gears: [gears.pots.name, gears.trollingLines.name],
  species: [catchSpecies.cod.name]
};

const journeyPages = [
  'catch records',
  'draft record',
  'select vessel',
  'trip date',
  'trip departure date',
  'trip return date',
  'departure port',
  'add port',
  'return port',
  'gear selection',
  'add gear',
  'remove gear',
  'statistical area',
  'statistical area other',
  'species and weight',
  'add species',
  'remove species',
  'catch not landed',
  'species not landed',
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
        draftRecordPage,
        selectVesselPage,
        tripDatePage,
        tripDepartureDatePage,
        tripReturnDatePage,
        departurePortPage,
        addPortPage,
        returnPortPage,
        gearSelectionPage,
        addGearPage,
        removeGearPage,
        statisticalAreaPage,
        statisticalAreaOtherPage,
        speciesSelectionPage,
        addSpeciesPage,
        removeSpeciesPage,
        catchNotLandedPage,
        speciesNotLandedPage,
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
        const secondGear = accountFavourites.gear(1);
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
            'draft record': async () => {
              const reference = await catchRecordFlow.startRecord(vessels.testVessel);
              createdRecords.push(reference);
              await navigationFlow.openRecords();
              await recordsPage.openRecord(reference);
              await draftRecordPage.expectOnPage();
              activePage = draftRecordPage;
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
            'trip departure date': async () => {
              await catchRecordFlow.startRecord(vessels.testVessel);
              await tripDatePage.selectSameDate(false);
              await tripDatePage.clickSaveAndContinue();
              await tripDepartureDatePage.expectOnPage();
              await expect(tripDepartureDatePage.dayInput(), 'Day input uses numeric keypad').toHaveAttribute(
                'inputmode',
                'numeric'
              );
              activePage = tripDepartureDatePage;
            },
            'trip return date': async () => {
              await catchRecordFlow.startRecord(vessels.testVessel);
              await tripDatePage.selectSameDate(false);
              await tripDatePage.clickSaveAndContinue();
              await tripDepartureDatePage.enterDateFrom(daysAgo(2));
              await tripDepartureDatePage.clickSaveAndContinue();
              await tripReturnDatePage.expectOnPage();
              await expect(tripReturnDatePage.dayInput(), 'Return day input uses numeric keypad').toHaveAttribute(
                'inputmode',
                'numeric'
              );
              activePage = tripReturnDatePage;
            },
            'departure port': async () => {
              await catchRecordFlow.startRecord(vessels.testVessel);
              await catchRecordFlow.enterSameDayTrip();
              await departurePortPage.expectOnPage();
              activePage = departurePortPage;
            },
            'add port': async () => {
              await catchRecordFlow.startRecord(vessels.testVessel);
              await catchRecordFlow.enterSameDayTrip();
              await departurePortPage.clickAddPort();
              await addPortPage.expectOnPage();
              activePage = addPortPage;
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
            'add gear': async () => {
              await catchRecordFlow.startRecord(vessels.testVessel);
              await catchRecordFlow.enterSameDayTrip();
              await catchRecordFlow.selectPorts(departurePort, returnPort);
              await gearSelectionPage.addGearLink().click();
              await expect(addGearPage.gearInput(), 'Add gear input to be visible').toBeVisible();
              activePage = addGearPage;
            },
            'remove gear': async () => {
              await catchRecordFlow.startRecord(vessels.testVessel);
              await catchRecordFlow.enterSameDayTrip();
              await catchRecordFlow.selectPorts(departurePort, returnPort);
              await gearSelectionPage.removeGearLink().click();
              await removeGearPage.expectOnPage();
              activePage = removeGearPage;
            },
            'statistical area': async () => {
              await catchRecordFlow.startRecord(vessels.testVessel);
              await catchRecordFlow.enterSameDayTrip();
              await catchRecordFlow.selectPorts(departurePort, returnPort);
              await catchRecordFlow.selectGears([gear]);
              await statisticalAreaPage.expectOnPage();
              activePage = statisticalAreaPage;
            },
            'statistical area other': async () => {
              await catchRecordFlow.startRecord(vessels.testVessel);
              await catchRecordFlow.enterSameDayTrip();
              await catchRecordFlow.selectPorts(departurePort, returnPort);
              await catchRecordFlow.selectGears([gear]);
              await statisticalAreaPage.clickOther();
              await statisticalAreaOtherPage.expectOnPage();
              activePage = statisticalAreaOtherPage;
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
            'add species': async () => {
              await catchRecordFlow.startRecord(vessels.testVessel);
              await catchRecordFlow.enterSameDayTrip();
              await catchRecordFlow.selectPorts(departurePort, returnPort);
              await catchRecordFlow.selectGears([gear]);
              await catchRecordFlow.selectAreaForCurrentGear(areas.validCode);
              await speciesSelectionPage.clickAddSpecies();
              await addSpeciesPage.expectOnPage();
              activePage = addSpeciesPage;
            },
            'remove species': async () => {
              await catchRecordFlow.startRecord(vessels.testVessel);
              await catchRecordFlow.enterSameDayTrip();
              await catchRecordFlow.selectPorts(departurePort, returnPort);
              await catchRecordFlow.selectGears([gear]);
              await catchRecordFlow.selectAreaForCurrentGear(areas.validCode);
              await speciesSelectionPage.clickRemoveSpecies();
              await removeSpeciesPage.expectOnPage();
              activePage = removeSpeciesPage;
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
            'species not landed': async () => {
              await catchRecordFlow.startRecord(vessels.testVessel);
              await catchRecordFlow.enterSameDayTrip();
              await catchRecordFlow.selectPorts(departurePort, returnPort);
              await catchRecordFlow.selectGears([gear]);
              await catchRecordFlow.enterCatchDetailsForEachGear([
                { gear, areaCode: areas.validCode, species: [species] }
              ]);
              await catchNotLandedPage.selectCatchNotLanded(true);
              await catchNotLandedPage.clickSaveAndContinue();
              await speciesNotLandedPage.expectOnPage();
              activePage = speciesNotLandedPage;
            },
            'check answers': async () => {
              await catchRecordFlow.completeRecordToReview({
                vesselName: vessels.testVessel,
                departurePort,
                returnPort,
                gearCatches: [
                  { gear, areaCode: areas.validCode, species: [species] },
                  { gear: secondGear, areaCode: areas.validCode, species: [species] }
                ]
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
    async ({
      createdRecords,
      accountFavourites,
      navigationFlow,
      catchRecordFlow,
      recordsPage,
      draftRecordPage,
      selectVesselPage,
      tripDatePage,
      tripDepartureDatePage,
      gearSelectionPage,
      speciesSelectionPage,
      catchNotLandedPage
    }) => {
      void createdRecords;
      test.slow();
      const port = accountFavourites.port(0);
      const gear = accountFavourites.gear(0);

      await test.step('Select vessel error state meets WCAG 2.2 AA', async () => {
        await navigationFlow.openRecords();
        await recordsPage.createNewRecordButton().click();
        await selectVesselPage.expectOnPage();
        await selectVesselPage.clickSaveAndContinue();
        await expect(selectVesselPage.errorSummary(), 'Select vessel error summary to be visible').toBeVisible();
        await selectVesselPage.expectNoAccessibilityViolations();
      });

      await test.step('Trip date and departure date error states meet WCAG 2.2 AA', async () => {
        createdRecords.push(await catchRecordFlow.startRecord(vessels.testVessel));
        await tripDatePage.clickSaveAndContinue();
        await expect(tripDatePage.errorSummary(), 'Trip date error summary to be visible').toBeVisible();
        await tripDatePage.expectNoAccessibilityViolations();

        await tripDatePage.selectSameDate(false);
        await tripDatePage.clickSaveAndContinue();
        await tripDepartureDatePage.clickSaveAndContinue();
        await expect(tripDepartureDatePage.errorSummary(), 'Departure date error summary to be visible').toBeVisible();
        await tripDepartureDatePage.expectNoAccessibilityViolations();
      });

      await test.step('Gear selection, species selection and catch not landed error states meet WCAG 2.2 AA', async () => {
        await tripDepartureDatePage.common.backLink().click();
        await catchRecordFlow.enterSameDayTrip();
        await catchRecordFlow.selectPorts(port, port);
        await gearSelectionPage.clickSaveAndContinue();
        await expect(gearSelectionPage.errorSummary(), 'Gear error summary to be visible').toBeVisible();
        await gearSelectionPage.expectNoAccessibilityViolations();

        await catchRecordFlow.selectGears([gear]);
        await catchRecordFlow.selectAreaForCurrentGear(areas.validCode);
        await speciesSelectionPage.clickSaveAndContinue();
        await expect(speciesSelectionPage.errorSummary(), 'Species error summary to be visible').toBeVisible();
        await speciesSelectionPage.expectNoAccessibilityViolations();

        await catchRecordFlow.enterSpeciesForCurrentGear([accountFavourites.speciesCatch(0)]);
        await catchNotLandedPage.expectOnPage();
        await catchNotLandedPage.clickSaveAndContinue();
        await expect(catchNotLandedPage.errorSummary(), 'Catch not landed error summary to be visible').toBeVisible();
        await catchNotLandedPage.expectNoAccessibilityViolations();
      });

      await test.step('Draft record error state meets WCAG 2.2 AA', async () => {
        await navigationFlow.openRecords();
        await recordsPage.openFirstDraftRecord();
        await draftRecordPage.expectOnPage();
        await draftRecordPage.clickSaveAndContinue();
        await expect(draftRecordPage.errorSummary(), 'Draft record error summary to be visible').toBeVisible();
        await draftRecordPage.expectNoAccessibilityViolations();
      });
    }
  );
});
