/**
 * View a submitted catch record in full and download its PDF summary.
 * Traceability: G10 (CRAR ticket TBC).
 *
 * @author Randhir Patel
 * @since 2026-12-03
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type Favourites, type MultiDayCatchRecordData, daysAgo, reviewDate } from '../helpers/catchRecordFlow';
import { areas, catchSpecies, checkAnswers, gears, ports, recordStatuses, vessels } from '../../../test-data/testData';

const testFavourites: Favourites = {
  ports: [ports.first, ports.second],
  gears: [gears.setLonglines.name, gears.trollingLines.name],
  species: [catchSpecies.cod.name, catchSpecies.mackerel.name]
};

test.describe('View Submitted Record', () => {
  test.use({ testFavourites, reuseExistingFavourites: true });

  let submittedRecord: MultiDayCatchRecordData;
  let reference = '';

  test.beforeEach(
    async ({ createdRecords, accountFavourites, catchRecordFlow, checkAnswersPage, confirmationPage }) => {
      void createdRecords;
      test.slow();
      const referenceDate = new Date();
      submittedRecord = {
        vesselName: vessels.testVessel,
        tripDates: { departureDate: daysAgo(2, referenceDate), returnDate: daysAgo(1, referenceDate) },
        departurePort: accountFavourites.port(0),
        returnPort: accountFavourites.port(1),
        gearCatches: [
          {
            gear: accountFavourites.gear(0),
            areaCode: areas.validCode,
            species: [accountFavourites.speciesCatch(0)]
          }
        ]
      };

      await test.step('I have submitted a catch record', async () => {
        reference = await catchRecordFlow.completeRecordToReview(submittedRecord);
        await checkAnswersPage.clickAcceptAndSubmit();
        await confirmationPage.expectOnPage();
      });
    }
  );

  test(
    'View all details of a submitted record',
    {
      tag: ['@ui', '@regression', '@catchRecords', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'DASH-09: Opening a submitted record shows its details' },
        { type: 'Scenario', description: 'AMEND-01: I open a submitted record' },
        { type: 'Scenario', description: 'AMEND-02: The submitted record shows what I submitted' },
        { type: 'Scenario', description: 'AMEND-04: A submitted record cannot be changed without editing it' },
        { type: 'Scenario', description: 'AMEND-05: The record status is shown' }
      ]
    },
    async ({ navigationFlow, recordsPage, submittedRecordPage }) => {
      const firstCatch = submittedRecord.gearCatches[0];
      if (!firstCatch) throw new Error('Expected at least one gear catch on submittedRecord');
      const { areaCode, species } = firstCatch;
      const firstSpecies = species[0];
      if (!firstSpecies) throw new Error('Expected at least one species on submittedRecord');

      await test.step('I open the record from my catch records', async () => {
        await navigationFlow.openRecords();
        await recordsPage.openRecord(reference);
        await submittedRecordPage.expectOnPage();
      });

      await test.step('I should see the record reference and Submitted status', async () => {
        await expect(submittedRecordPage.recordReference(), `Record reference to be ${reference}`).toHaveText(
          reference
        );
        await expect(submittedRecordPage.recordStatus(), `Record status to be ${recordStatuses.submitted}`).toHaveText(
          recordStatuses.submitted
        );
      });

      await test.step('I should see the trip dates and ports', async () => {
        const expectedRows: [string, string][] = [
          [checkAnswers.summaryKeys.departureDate, reviewDate(submittedRecord.tripDates.departureDate)],
          [checkAnswers.summaryKeys.returnDate, reviewDate(submittedRecord.tripDates.returnDate)],
          [checkAnswers.summaryKeys.departurePort, submittedRecord.departurePort],
          [checkAnswers.summaryKeys.returnPort, submittedRecord.returnPort]
        ];
        for (const [key, value] of expectedRows) {
          await expect(submittedRecordPage.summaryValue(key), `${key} to have text ${value}`).toHaveText(value);
        }
      });

      await test.step('I should see each gear with its catch area, species and weights', async () => {
        await expect(
          submittedRecordPage.summaryValue(checkAnswers.summaryKeys.areaMajorityCaught),
          `Catch area to have text ${areaCode!}`
        ).toContainText(areaCode!);
        await expect(
          submittedRecordPage.summaryValue(checkAnswers.summaryKeys.weightRetained),
          `Species weight to have text ${firstSpecies.weight}`
        ).toContainText(firstSpecies.weight);
      });

      await test.step('I should not be able to change answers without choosing Edit catch record', async () => {
        await expect(submittedRecordPage.changeLinks(), 'No Change links to be shown on submitted record').toHaveCount(
          0
        );
        await expect(
          submittedRecordPage.editCatchRecordButton(),
          'Edit catch record button to be enabled'
        ).toBeEnabled();
      });
    }
  );

  test(
    'Download a submitted record as a PDF',
    {
      tag: ['@ui', '@regression', '@catchRecords', '@e2e'],
      annotation: { type: 'Scenario', description: 'AMEND-06: I can download a PDF of a submitted record' }
    },
    async ({ navigationFlow, recordsPage, submittedRecordPage }) => {
      let downloadedFilename = '';

      await test.step('I open the record from my catch records', async () => {
        await navigationFlow.openRecords();
        await recordsPage.openRecord(reference);
        await submittedRecordPage.expectOnPage();
      });

      await test.step('I choose to download the record as a PDF', async () => {
        const download = await submittedRecordPage.downloadPdfAndWait();
        downloadedFilename = download.suggestedFilename();
      });

      await test.step('A PDF of the catch record should be downloaded', async () => {
        expect(downloadedFilename, 'Downloaded filename to end with .pdf').toMatch(/\.pdf$/i);
      });
    }
  );

  test(
    'Submitted records cannot be deleted',
    {
      tag: ['@ui', '@regression', '@catchRecords', '@e2e'],
      annotation: { type: 'Scenario', description: 'DRAFT-11: Submitted records cannot be deleted' }
    },
    async ({ navigationFlow, recordsPage, submittedRecordPage, draftRecordPage }) => {
      await test.step('I open it', async () => {
        await navigationFlow.openRecords();
        await recordsPage.openRecord(reference);
      });

      await test.step('I should not be offered an option to delete it', async () => {
        await submittedRecordPage.expectOnPage();
        await expect(draftRecordPage.pageHeading(), 'Draft record action page to be hidden').toBeHidden();
        await expect(
          submittedRecordPage.deleteCatchRecordOption(),
          'Delete catch record option to be hidden'
        ).toBeHidden();
      });
    }
  );

  test(
    'Submitted record with two gears shows each gear separately with its own area and species',
    {
      tag: ['@ui', '@regression', '@catchRecords', '@e2e'],
      annotation: { type: 'Scenario', description: 'AMEND-03: A record with two gears shows each gear separately' }
    },
    async ({
      accountFavourites,
      catchRecordFlow,
      checkAnswersPage,
      confirmationPage,
      navigationFlow,
      recordsPage,
      submittedRecordPage
    }) => {
      const firstGear = accountFavourites.gear(0);
      const secondGear = accountFavourites.gear(1);
      const firstSpecies = accountFavourites.speciesCatch(0);
      const secondSpecies = { ...accountFavourites.speciesCatch(1), weight: catchSpecies.mackerel.weight };

      const multiGearRef = await catchRecordFlow.completeRecordToReview({
        vesselName: vessels.testVessel,
        departurePort: accountFavourites.port(0),
        returnPort: accountFavourites.port(1),
        gearCatches: [
          { gear: firstGear, areaCode: areas.validCode, species: [firstSpecies] },
          { gear: secondGear, areaCode: areas.validCode, species: [secondSpecies] }
        ]
      });
      await checkAnswersPage.clickAcceptAndSubmit();
      await confirmationPage.expectOnPage();

      await test.step('I open the two-gear submitted record from my catch records', async () => {
        await navigationFlow.openRecords();
        await recordsPage.openRecord(multiGearRef);
        await submittedRecordPage.expectOnPage();
      });

      await test.step('Both gears, their catch areas, species and weights are displayed', async () => {
        await expect(submittedRecordPage.mainContent(), `Shows first gear ${firstGear.name}`).toContainText(
          firstGear.name
        );
        await expect(submittedRecordPage.mainContent(), `Shows second gear ${secondGear.name}`).toContainText(
          secondGear.name
        );
        await expect(submittedRecordPage.mainContent(), `Shows first species ${firstSpecies.name}`).toContainText(
          firstSpecies.name
        );
        await expect(submittedRecordPage.mainContent(), `Shows second species ${secondSpecies.name}`).toContainText(
          secondSpecies.name
        );
        await expect(submittedRecordPage.mainContent(), `Shows first weight ${firstSpecies.weight}`).toContainText(
          firstSpecies.weight
        );
        await expect(submittedRecordPage.mainContent(), `Shows second weight ${secondSpecies.weight}`).toContainText(
          secondSpecies.weight
        );
      });
    }
  );
});
