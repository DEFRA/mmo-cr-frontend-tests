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
  gears: [gears.setLonglines.name, gears.trollingLines.name],
  species: [catchSpecies.cod.name]
};

test.describe('Journey Accessibility', () => {
  test.use({ testFavourites, reuseExistingFavourites: true });

  test(
    'Creation journey, sub-pages and two-gear review meet WCAG 2.2 AA',
    {
      tag: ['@ui', '@regression', '@accessibility', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'DASH-19: Dashboard meets accessibility standards' },
        { type: 'Scenario', description: 'DRAFT-14: Draft record page meets accessibility standards' },
        { type: 'Scenario', description: 'VES-16: Vessel question meets accessibility standards' },
        { type: 'Scenario', description: 'TRIP-22: Trip date pages meet accessibility standards' },
        { type: 'Scenario', description: 'DEP-17: Departure port meets accessibility standards' },
        { type: 'Scenario', description: 'RET-21: Return port pages meet accessibility standards' },
        { type: 'Scenario', description: 'GEAR-24: Gear pages meet accessibility standards' },
        { type: 'Scenario', description: 'AREA-25: Catch area pages meet accessibility standards' },
        { type: 'Scenario', description: 'SPEC-24: Species pages meet accessibility standards' },
        { type: 'Scenario', description: 'LAND-19: Catch landing pages meet accessibility standards' },
        { type: 'Scenario', description: 'CYR-31: Check your details meets accessibility standards' }
      ]
    },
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
      checkAnswersPage
    }) => {
      test.slow();
      const departurePort = accountFavourites.port(0);
      const returnPort = accountFavourites.port(1);
      const gear = accountFavourites.gear(0);
      const secondGear = accountFavourites.gear(1);
      const species = accountFavourites.speciesCatch(0);
      let reference = '';

      await test.step('Catch records and select vessel meet WCAG 2.2 AA', async () => {
        await navigationFlow.openRecords();
        await recordsPage.expectOnPage();
        await recordsPage.expectNoAccessibilityViolations();

        await recordsPage.createNewRecordButton().click();
        await selectVesselPage.expectOnPage();
        await selectVesselPage.expectNoAccessibilityViolations();
      });

      await test.step('Trip date and draft record action pages meet WCAG 2.2 AA', async () => {
        await selectVesselPage.selectVessel(vessels.testVessel);
        await selectVesselPage.clickSaveAndContinue();
        await tripDatePage.expectOnPage();
        reference = await tripDatePage.getRecordReference();
        createdRecords.push(reference);
        await tripDatePage.expectNoAccessibilityViolations();

        await navigationFlow.openRecords();
        await recordsPage.openRecord(reference);
        await draftRecordPage.expectOnPage();
        await draftRecordPage.expectNoAccessibilityViolations();
        await draftRecordPage.completeCatchRecordRadio().check();
        await draftRecordPage.clickSaveAndContinue();
        await tripDatePage.expectOnPage();
      });

      await test.step('Trip departure and return date pages meet WCAG 2.2 AA with numeric keypads', async () => {
        await tripDatePage.selectSameDate(false);
        await tripDatePage.clickSaveAndContinue();
        await tripDepartureDatePage.expectOnPage();
        await expect(tripDepartureDatePage.dayInput(), 'Day input uses numeric keypad').toHaveAttribute(
          'inputmode',
          'numeric'
        );
        await tripDepartureDatePage.expectNoAccessibilityViolations();
        await tripDepartureDatePage.enterDateFrom(daysAgo(2));
        await tripDepartureDatePage.clickSaveAndContinue();

        await tripReturnDatePage.expectOnPage();
        await expect(tripReturnDatePage.dayInput(), 'Return day input uses numeric keypad').toHaveAttribute(
          'inputmode',
          'numeric'
        );
        await tripReturnDatePage.expectNoAccessibilityViolations();
        await tripReturnDatePage.enterDateFrom(daysAgo(1));
        await tripReturnDatePage.clickSaveAndContinue();
      });

      await test.step('Departure port, add port and return port meet WCAG 2.2 AA', async () => {
        await departurePortPage.expectOnPage();
        await departurePortPage.expectNoAccessibilityViolations();
        await departurePortPage.clickAddPort();
        await addPortPage.expectOnPage();
        await addPortPage.expectNoAccessibilityViolations();
        await addPortPage.common.backLink().click();
        await departurePortPage.expectOnPage();

        await catchRecordFlow.selectDeparturePort(departurePort);
        await returnPortPage.expectOnPage();
        await returnPortPage.expectNoAccessibilityViolations();
        await returnPortPage.selectPort(returnPort);
        await returnPortPage.clickSaveAndContinue();
      });

      await test.step('Gear selection, add gear and remove gear meet WCAG 2.2 AA', async () => {
        await gearSelectionPage.expectOnPage();
        await gearSelectionPage.expectNoAccessibilityViolations();

        await gearSelectionPage.addGearLink().click();
        await expect(addGearPage.gearInput(), 'Add gear input to be visible').toBeVisible();
        await addGearPage.expectNoAccessibilityViolations();
        await addGearPage.common.backLink().click();
        await gearSelectionPage.expectOnPage();

        await gearSelectionPage.removeGearLink().click();
        await removeGearPage.expectOnPage();
        await removeGearPage.expectNoAccessibilityViolations();
        await removeGearPage.common.backLink().click();
        await gearSelectionPage.expectOnPage();
      });

      await test.step('Catch area map and Other search meet WCAG 2.2 AA', async () => {
        await catchRecordFlow.selectGears([gear, secondGear]);
        await statisticalAreaPage.expectOnPage();
        await statisticalAreaPage.expectNoAccessibilityViolations();

        await statisticalAreaPage.clickOther();
        await statisticalAreaOtherPage.expectOnPage();
        await statisticalAreaOtherPage.expectNoAccessibilityViolations();
        await statisticalAreaOtherPage.searchAndSelectAlternativeArea(areas.validCode);
        await statisticalAreaOtherPage.clickSaveAndContinue();
      });

      await test.step('Species selection, add species and remove species meet WCAG 2.2 AA', async () => {
        await speciesSelectionPage.expectOnPage();
        await speciesSelectionPage.expectNoAccessibilityViolations();

        await speciesSelectionPage.clickAddSpecies();
        await addSpeciesPage.expectOnPage();
        await addSpeciesPage.expectNoAccessibilityViolations();
        await addSpeciesPage.common.backLink().click();
        await speciesSelectionPage.expectOnPage();

        await speciesSelectionPage.clickRemoveSpecies();
        await removeSpeciesPage.expectOnPage();
        await removeSpeciesPage.expectNoAccessibilityViolations();
        await removeSpeciesPage.common.backLink().click();
        await speciesSelectionPage.expectOnPage();

        await catchRecordFlow.enterSpeciesForCurrentGear([species]);
        await catchRecordFlow.selectAreaForCurrentGear(areas.validCode);
        await catchRecordFlow.enterSpeciesForCurrentGear([species]);
      });

      await test.step('Catch not landed, species not landed and two-gear Check your details meet WCAG 2.2 AA', async () => {
        await catchNotLandedPage.expectOnPage();
        await catchNotLandedPage.expectNoAccessibilityViolations();

        await catchNotLandedPage.selectCatchNotLanded(true);
        await catchNotLandedPage.clickSaveAndContinue();
        await speciesNotLandedPage.expectOnPage();
        await speciesNotLandedPage.expectNoAccessibilityViolations();

        await speciesNotLandedPage.common.backLink().click();
        await catchNotLandedPage.expectOnPage();
        await catchNotLandedPage.selectCatchNotLanded(false);
        await catchNotLandedPage.clickSaveAndContinue();

        await checkAnswersPage.expectOnPage();
        await checkAnswersPage.expectNoAccessibilityViolations();
      });
    }
  );

  test(
    'Submission confirmation, submitted record and edit reason meet WCAG 2.2 AA',
    {
      tag: ['@ui', '@regression', '@accessibility', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'CONF-19: The confirmation meets accessibility standards' },
        { type: 'Scenario', description: 'AMEND-23: The submitted record and edit pages meet accessibility standards' }
      ]
    },
    async ({
      createdRecords,
      accountFavourites,
      navigationFlow,
      catchRecordFlow,
      recordsPage,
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

      const reference = await catchRecordFlow.completeRecordToReview({
        vesselName: vessels.testVessel,
        departurePort,
        returnPort,
        gearCatches: [{ gear, areaCode: areas.validCode, species: [species] }]
      });
      await checkAnswersPage.clickAcceptAndSubmit();

      await test.step('Confirmation page meets WCAG 2.2 AA', async () => {
        await confirmationPage.expectOnPage();
        await confirmationPage.expectNoAccessibilityViolations();
      });

      await test.step('Submitted record page meets WCAG 2.2 AA', async () => {
        await navigationFlow.openRecords();
        await recordsPage.openRecord(reference);
        await submittedRecordPage.expectOnPage();
        await submittedRecordPage.expectNoAccessibilityViolations();
      });

      await test.step('Edit reason page meets WCAG 2.2 AA', async () => {
        await submittedRecordPage.clickEditCatchRecord();
        await editReasonPage.expectOnPage();
        await editReasonPage.expectNoAccessibilityViolations();
      });
    }
  );

  test(
    'Error pages in the journey meet WCAG 2.2 AA',
    {
      tag: ['@ui', '@regression', '@accessibility', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'DRAFT-14: Draft record page meets accessibility standards' },
        { type: 'Scenario', description: 'VES-16: Vessel question meets accessibility standards' },
        { type: 'Scenario', description: 'TRIP-22: Trip date pages meet accessibility standards' },
        { type: 'Scenario', description: 'DEP-17: Departure port meets accessibility standards' },
        { type: 'Scenario', description: 'RET-21: Return port pages meet accessibility standards' },
        { type: 'Scenario', description: 'GEAR-24: Gear pages meet accessibility standards' },
        { type: 'Scenario', description: 'AREA-25: Catch area pages meet accessibility standards' },
        { type: 'Scenario', description: 'SPEC-24: Species pages meet accessibility standards' },
        { type: 'Scenario', description: 'LAND-19: Catch landing pages meet accessibility standards' },
        { type: 'Scenario', description: 'AMEND-23: The submitted record and edit pages meet accessibility standards' }
      ]
    },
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
      addGearPage,
      departurePortPage,
      addPortPage,
      returnPortPage,
      statisticalAreaPage,
      statisticalAreaOtherPage,
      speciesSelectionPage,
      addSpeciesPage,
      catchNotLandedPage,
      speciesNotLandedPage,
      submittedRecordPage,
      editReasonPage,
      checkAnswersPage,
      confirmationPage,
      tripReturnDatePage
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
        await catchRecordFlow.startRecord(vessels.testVessel);
        await tripDatePage.clickSaveAndContinue();
        await expect(tripDatePage.errorSummary(), 'Trip date error summary to be visible').toBeVisible();
        await tripDatePage.expectNoAccessibilityViolations();

        await tripDatePage.selectSameDate(false);
        await tripDatePage.clickSaveAndContinue();
        await tripDepartureDatePage.clickSaveAndContinue();
        await expect(tripDepartureDatePage.errorSummary(), 'Departure date error summary to be visible').toBeVisible();
        await tripDepartureDatePage.expectNoAccessibilityViolations();

        await tripDepartureDatePage.enterDateFrom(daysAgo(2));
        await tripDepartureDatePage.clickSaveAndContinue();
        await tripReturnDatePage.expectOnPage();
        await tripReturnDatePage.clickSaveAndContinue();
        await expect(tripReturnDatePage.errorSummary(), 'Return date error summary to be visible').toBeVisible();
        await tripReturnDatePage.expectNoAccessibilityViolations();
        await tripReturnDatePage.common.backLink().click();
      });

      await test.step('Departure port, Add port and Return port error states meet WCAG 2.2 AA', async () => {
        await tripDepartureDatePage.common.backLink().click();
        await catchRecordFlow.enterSameDayTrip();
        await departurePortPage.clickSaveAndContinue();
        await expect(departurePortPage.errorSummary(), 'Departure port error summary to be visible').toBeVisible();
        await departurePortPage.expectNoAccessibilityViolations();

        await departurePortPage.clickAddPort();
        await addPortPage.expectOnPage();
        await addPortPage.clickSaveAndContinue();
        await expect(addPortPage.errorSummary(), 'Add port error summary to be visible').toBeVisible();
        await addPortPage.expectNoAccessibilityViolations();
        await addPortPage.common.backLink().click();

        await catchRecordFlow.selectDeparturePort(port);
        await returnPortPage.clickSaveAndContinue();
        await expect(returnPortPage.errorSummary(), 'Return port error summary to be visible').toBeVisible();
        await returnPortPage.expectNoAccessibilityViolations();
        await returnPortPage.selectPort(port);
        await returnPortPage.clickSaveAndContinue();
      });

      await test.step('Gear, Add gear, Area Other, Species, Add species and Catch not landed error states meet WCAG 2.2 AA', async () => {
        await gearSelectionPage.clickSaveAndContinue();
        await expect(gearSelectionPage.errorSummary(), 'Gear error summary to be visible').toBeVisible();
        await gearSelectionPage.expectNoAccessibilityViolations();

        await gearSelectionPage.addGearLink().click();
        await addGearPage.expectOnPage();
        await addGearPage.clickSaveAndContinue();
        await expect(addGearPage.errorSummary(), 'Add gear error summary to be visible').toBeVisible();
        await addGearPage.expectNoAccessibilityViolations();
        await addGearPage.common.backLink().click();

        await catchRecordFlow.selectGears([gear]);
        await statisticalAreaPage.clickOther();
        await statisticalAreaOtherPage.expectOnPage();
        await statisticalAreaOtherPage.selectAreaRadio(areas.otherOption);
        await statisticalAreaOtherPage.clickSaveAndContinue();
        await expect(statisticalAreaOtherPage.errorSummary(), 'Area Other error summary to be visible').toBeVisible();
        await statisticalAreaOtherPage.expectNoAccessibilityViolations();
        await statisticalAreaOtherPage.searchAndSelectAlternativeArea(areas.validCode);
        await statisticalAreaOtherPage.clickSaveAndContinue();

        await speciesSelectionPage.clickSaveAndContinue();
        await expect(speciesSelectionPage.errorSummary(), 'Species error summary to be visible').toBeVisible();
        await speciesSelectionPage.expectNoAccessibilityViolations();

        await speciesSelectionPage.clickAddSpecies();
        await addSpeciesPage.expectOnPage();
        await addSpeciesPage.clickSaveAndContinue();
        await expect(addSpeciesPage.errorSummary(), 'Add species error summary to be visible').toBeVisible();
        await addSpeciesPage.expectNoAccessibilityViolations();
        await addSpeciesPage.common.backLink().click();

        await catchRecordFlow.enterSpeciesForCurrentGear([accountFavourites.speciesCatch(0)]);
        await catchNotLandedPage.expectOnPage();
        await catchNotLandedPage.clickSaveAndContinue();
        await expect(catchNotLandedPage.errorSummary(), 'Catch not landed error summary to be visible').toBeVisible();
        await catchNotLandedPage.expectNoAccessibilityViolations();

        await catchNotLandedPage.selectCatchNotLanded(true);
        await catchNotLandedPage.clickSaveAndContinue();
        await speciesNotLandedPage.expectOnPage();
        await speciesNotLandedPage.selectSpecies(accountFavourites.speciesCatch(0).name);
        await speciesNotLandedPage.clickSaveAndContinue();
        await expect(
          speciesNotLandedPage.errorSummary(),
          'Species not landed error summary to be visible'
        ).toBeVisible();
        await speciesNotLandedPage.expectNoAccessibilityViolations();

        await speciesNotLandedPage.common.backLink().click();
        await catchNotLandedPage.selectCatchNotLanded(false);
        await catchNotLandedPage.clickSaveAndContinue();
        await checkAnswersPage.expectOnPage();
        await checkAnswersPage.clickAcceptAndSubmit();
        await confirmationPage.expectOnPage();
      });

      await test.step('Edit reason error state meets WCAG 2.2 AA', async () => {
        await catchRecordFlow.startRecord(vessels.testVessel);
        await navigationFlow.openRecords();
        await recordsPage.openFirstDraftRecord();
        await draftRecordPage.expectOnPage();
        await draftRecordPage.clickSaveAndContinue();
        await expect(draftRecordPage.errorSummary(), 'Draft record error summary to be visible').toBeVisible();
        await draftRecordPage.expectNoAccessibilityViolations();

        const submittedRef = await catchRecordFlow.completeRecordToReview({
          vesselName: vessels.testVessel,
          departurePort: port,
          returnPort: port,
          gearCatches: [{ gear, areaCode: areas.validCode, species: [accountFavourites.speciesCatch(0)] }]
        });
        await checkAnswersPage.clickAcceptAndSubmit();
        await confirmationPage.expectOnPage();
        await navigationFlow.openRecords();
        await recordsPage.openRecord(submittedRef);
        await submittedRecordPage.clickEditCatchRecord();
        await editReasonPage.expectOnPage();
        await editReasonPage.clickSaveAndContinue();
        await expect(editReasonPage.errorSummary(), 'Edit reason error summary to be visible').toBeVisible();
        await editReasonPage.expectNoAccessibilityViolations();
      });
    }
  );

  test(
    'Complete catch record journey works on a 320px mobile screen without horizontal overflow',
    {
      tag: ['@ui', '@regression', '@accessibility', '@e2e'],
      annotation: { type: 'Scenario', description: 'E2E-17: I can complete a record on a small screen' }
    },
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
      statisticalAreaOtherPage,
      speciesSelectionPage,
      catchNotLandedPage,
      checkAnswersPage,
      confirmationPage
    }) => {
      void createdRecords;
      test.slow();
      const port = accountFavourites.port(0);
      const gear = accountFavourites.gear(0);
      const species = accountFavourites.speciesCatch(0);

      await test.step('I open the journey at 320px width and complete every screen without sideways scrolling', async () => {
        await recordsPage.setMobileViewport();
        await navigationFlow.openRecords();
        await recordsPage.expectNoHorizontalOverflow();

        await recordsPage.createNewRecordButton().click();
        await selectVesselPage.expectOnPage();
        await selectVesselPage.expectNoHorizontalOverflow();
        await selectVesselPage.selectVessel(vessels.testVessel);
        await selectVesselPage.clickSaveAndContinue();

        await tripDatePage.expectOnPage();
        await tripDatePage.expectNoHorizontalOverflow();
        await catchRecordFlow.enterSameDayTrip();

        await departurePortPage.expectOnPage();
        await departurePortPage.expectNoHorizontalOverflow();
        await catchRecordFlow.selectDeparturePort(port);

        await returnPortPage.expectOnPage();
        await returnPortPage.expectNoHorizontalOverflow();
        await returnPortPage.selectPort(port);
        await returnPortPage.clickSaveAndContinue();

        await gearSelectionPage.expectOnPage();
        await gearSelectionPage.expectNoHorizontalOverflow();
        await catchRecordFlow.selectGears([gear]);

        await statisticalAreaPage.expectOnPage();
        await statisticalAreaPage.expectNoHorizontalOverflow();
        await statisticalAreaPage.clickOther();
        await statisticalAreaOtherPage.expectOnPage();
        await statisticalAreaOtherPage.expectNoHorizontalOverflow();
        await statisticalAreaOtherPage.searchAndSelectAlternativeArea(areas.validCode);
        await statisticalAreaOtherPage.clickSaveAndContinue();

        await speciesSelectionPage.expectOnPage();
        await speciesSelectionPage.expectNoHorizontalOverflow();
        await catchRecordFlow.enterSpeciesForCurrentGear([species]);

        await catchNotLandedPage.expectOnPage();
        await catchNotLandedPage.expectNoHorizontalOverflow();
        await catchRecordFlow.confirmAllCatchLanded();

        await checkAnswersPage.expectOnPage();
        await checkAnswersPage.expectNoHorizontalOverflow();
        await checkAnswersPage.clickAcceptAndSubmit();

        await confirmationPage.expectOnPage();
        await confirmationPage.expectNoHorizontalOverflow();
      });
    }
  );
});
