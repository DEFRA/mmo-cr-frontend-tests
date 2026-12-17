/**
 * Review a completed catch record before submission.
 * Traceability: UAT-13 (CRAR ticket TBC).
 *
 * @author Randhir Patel
 * @since 2026-11-17
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type Favourites, type MultiDayCatchRecordData, daysAgo, reviewDate } from '../helpers/catchRecordFlow';
import { vessels, ports, gears, catchSpecies, areas, checkAnswers } from '../../../test-data/testData';

const testFavourites: Favourites = {
  ports: [ports.first, ports.second],
  gears: [gears.setLonglines.name, gears.trollingLines.name],
  species: [catchSpecies.cod.name, catchSpecies.mackerel.name]
};

test.describe('Review Catch Record', () => {
  test.use({ testFavourites, reuseExistingFavourites: true });

  let reviewRecord: MultiDayCatchRecordData;

  test.beforeEach(({ accountFavourites }) => {
    // Completing a record to review exceeds the default test timeout
    test.slow();
    const departurePort = accountFavourites.port(0);
    const returnPort = accountFavourites.port(1);
    const firstGear = accountFavourites.gear(0);
    const secondGear = accountFavourites.gear(1);
    const firstSpecies = accountFavourites.speciesCatch(0);
    const secondSpecies = accountFavourites.speciesCatch(1);
    reviewRecord = {
      vesselName: vessels.testVessel,
      tripDates: { departureDate: daysAgo(2), returnDate: daysAgo(1) },
      departurePort,
      returnPort,
      gearCatches: [
        { gear: firstGear, areaCode: areas.validCode, species: [firstSpecies] },
        {
          gear: secondGear,
          areaCode: areas.validCode,
          species: [{ ...secondSpecies, weight: catchSpecies.mackerel.weight }]
        }
      ]
    };
  });

  test(
    'Review completed information',
    {
      tag: ['@ui', '@regression', '@reviewCatchRecord', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'CYR-01: I review my whole record before submitting' },
        { type: 'Scenario', description: 'CYR-02: Trip details are shown as I entered them' },
        { type: 'Scenario', description: 'CYR-05: Each gear shows its own area and species' },
        { type: 'Scenario', description: 'CYR-08: Weights are shown for each species' },
        { type: 'Scenario', description: 'CYR-16: The vessel cannot be changed from my review' },
        { type: 'Scenario', description: 'CYR-18: I see the declaration before submitting' },
        { type: 'UAT', description: 'UAT-13' }
      ]
    },
    async ({ createdRecords, catchRecordFlow, checkAnswersPage }) => {
      await test.step('I have completed all required catch information', async () => {
        void createdRecords;
        await catchRecordFlow.completeRecordToReview(reviewRecord);
      });

      await test.step('I open the catch record review', async () => {
        await checkAnswersPage.expectOnPage();
      });

      await test.step('I should see the trip information', async () => {
        const tripInformation: [string, string][] = [
          [checkAnswers.summaryKeys.vessel, reviewRecord.vesselName],
          [checkAnswers.summaryKeys.departureDate, reviewDate(reviewRecord.tripDates.departureDate)],
          [checkAnswers.summaryKeys.returnDate, reviewDate(reviewRecord.tripDates.returnDate)],
          [checkAnswers.summaryKeys.departurePort, reviewRecord.departurePort],
          [checkAnswers.summaryKeys.returnPort, reviewRecord.returnPort]
        ];
        for (const [key, value] of tripInformation) {
          await expect(checkAnswersPage.summaryValue(key), `Summary value to have text ${value}`).toHaveText(value);
        }
      });

      await test.step('I should see gear and catch areas', async () => {
        for (const { gear } of reviewRecord.gearCatches) {
          await expect(checkAnswersPage.gearSection(gear.name), 'Gear section to be visible').toBeVisible();
          await expect(
            checkAnswersPage.gearSummaryValue(gear.name, checkAnswers.summaryKeys.areaMajorityCaught),
            `Gear summary value to have text ${areas.validCode}`
          ).toHaveText(areas.validCode);
        }
      });

      await test.step('I should see species and weights', async () => {
        for (const { gear, species } of reviewRecord.gearCatches) {
          for (const caught of species) {
            await expect(
              checkAnswersPage.speciesSummaryValue(caught.name, gear.name, checkAnswers.summaryKeys.weightRetained),
              'Species summary value to have text'
            ).toHaveText(caught.weight);
          }
        }
      });

      // UNVERIFIED (OQ-6): "identify anything requiring correction" is assumed to mean every answer has a Change link
      await test.step('I should be able to identify anything requiring correction', async () => {
        for (const { gear } of reviewRecord.gearCatches) {
          await expect(
            checkAnswersPage.summaryValue(checkAnswers.summaryKeys.gearType),
            `Gear used summary lists ${gear.name}`
          ).toContainText(gear.name);
        }
        await expect(
          checkAnswersPage.changeLink(checkAnswers.summaryKeys.vessel),
          'Vessel row should not have a Change link'
        ).toHaveCount(0);
        const creationChangeLinks = [
          checkAnswers.changeLinks.departureDate,
          checkAnswers.changeLinks.returnDate,
          checkAnswers.changeLinks.departurePort,
          checkAnswers.changeLinks.returnPort
        ];
        for (const changeLink of creationChangeLinks) {
          await expect(checkAnswersPage.changeLinkNamed(changeLink), 'Change link named to be visible').toBeVisible();
        }
      });

      await test.step('I should see the declaration, warning and submit button', async () => {
        await expect(checkAnswersPage.mainContent(), 'Declaration text to be visible').toContainText(
          checkAnswers.declarationText
        );
        await expect(checkAnswersPage.declarationWarning(), 'Declaration warning to be visible').toContainText(
          checkAnswers.warningText
        );
        await expect(checkAnswersPage.submitButton(), 'Accept and submit button to be visible').toBeVisible();
      });
    }
  );

  test(
    'Same-day trip shows today for both dates and Back returns to Catch not landed',
    {
      tag: ['@ui', '@regression', '@reviewCatchRecord', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'CYR-03: A same-day trip shows the same date for leaving and returning' },
        { type: 'Scenario', description: 'CYR-29: Back returns me to the not landed question' }
      ]
    },
    async ({ createdRecords, accountFavourites, catchRecordFlow, catchNotLandedPage, checkAnswersPage }) => {
      const referenceDate = new Date();
      const todayText = reviewDate(daysAgo(0, referenceDate));

      await test.step('I complete a same-day catch record to review', async () => {
        void createdRecords;
        await catchRecordFlow.completeRecordToReview({
          vesselName: vessels.testVessel,
          departurePort: accountFavourites.port(0),
          returnPort: accountFavourites.port(1),
          gearCatches: [
            {
              gear: accountFavourites.gear(0),
              areaCode: areas.validCode,
              species: [accountFavourites.speciesCatch(0)]
            }
          ]
        });
      });

      await test.step('Date left and Date returned both show today on Check your details', async () => {
        await expect(
          checkAnswersPage.summaryValue(checkAnswers.summaryKeys.departureDate),
          `Date left to be ${todayText}`
        ).toHaveText(todayText);
        await expect(
          checkAnswersPage.summaryValue(checkAnswers.summaryKeys.returnDate),
          `Date returned to be ${todayText}`
        ).toHaveText(todayText);
      });

      await test.step('Selecting Back returns to Catch not landed with my answer kept', async () => {
        await checkAnswersPage.common.backLink().click();
        await catchNotLandedPage.expectOnPage();
        await expect(catchNotLandedPage.noRadio(), 'No radio to remain checked').toBeChecked();
      });
    }
  );

  test(
    'Each Change link identifies what it changes including multi-gear species',
    {
      tag: ['@ui', '@regression', '@reviewCatchRecord', '@accessibility', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'CYR-09: The same species caught with two gears is shown for each gear' },
        { type: 'Scenario', description: 'CYR-17: Each Change link says what it changes' },
        {
          type: 'Defect',
          description: 'GAP-C08: Change links may read "Change Change Date left" with duplicated Change text'
        }
      ]
    },
    async ({ createdRecords, accountFavourites, catchRecordFlow, checkAnswersPage }) => {
      void createdRecords;
      const firstGear = accountFavourites.gear(0);
      const secondGear = accountFavourites.gear(1);
      const sharedSpecies = accountFavourites.speciesCatch(0);

      await test.step('I complete a two-gear record with the same species on both gears', async () => {
        await catchRecordFlow.completeRecordToReview({
          vesselName: vessels.testVessel,
          departurePort: accountFavourites.port(0),
          returnPort: accountFavourites.port(1),
          gearCatches: [
            { gear: firstGear, areaCode: areas.validCode, species: [sharedSpecies] },
            { gear: secondGear, areaCode: areas.validCode, species: [sharedSpecies] }
          ]
        });
      });

      await test.step('Each Change link describes its target and distinguishes same species by gear', async () => {
        const changeLinkNames = await checkAnswersPage.changeLinks().allInnerTexts();
        expect(changeLinkNames.length, 'Multiple Change links should be displayed').toBeGreaterThan(0);
        for (const text of changeLinkNames) {
          expect(text, 'Change link should not repeat "Change Change"').not.toMatch(/Change\s+Change/i);
        }
        await expect(
          checkAnswersPage.speciesSummaryChangeLink(
            sharedSpecies.name,
            firstGear.name,
            checkAnswers.summaryKeys.weightRetained
          ),
          `First gear species change link should be visible for ${firstGear.name}`
        ).toBeVisible();
        await expect(
          checkAnswersPage.speciesSummaryChangeLink(
            sharedSpecies.name,
            secondGear.name,
            checkAnswers.summaryKeys.weightRetained
          ),
          `Second gear species change link should be visible for ${secondGear.name}`
        ).toBeVisible();
      });
    }
  );

  test(
    'Incomplete draft opened at Check your details cannot be submitted and shows no undefined values',
    {
      tag: ['@ui', '@regression', '@reviewCatchRecord', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'CYR-20: I cannot submit until the trip dates and ports are saved' },
        { type: 'Scenario', description: 'CYR-25: My review only shows answers I gave' },
        {
          type: 'Gap',
          description: 'GAP-C10 / GAP-T11: direct check-answers access before ports/gear are saved'
        }
      ]
    },
    async ({ createdRecords, catchRecordFlow, navigationFlow, checkAnswersPage }) => {
      void createdRecords;

      await test.step('I start a draft and answer only the same-day question without saving ports or gear', async () => {
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterSameDayTrip();
      });

      await test.step('I open Check your details directly', async () => {
        await navigationFlow.openPath('/check-answers');
      });

      await test.step('No value shows as "undefined" and incomplete trip cannot be submitted', async () => {
        await expect(checkAnswersPage.mainContent(), 'Review page should not display "undefined"').not.toContainText(
          'undefined'
        );
        if (await checkAnswersPage.submitButton().isVisible()) {
          await checkAnswersPage.clickAcceptAndSubmit();
          await expect(
            checkAnswersPage.mainContent(),
            'Incomplete trip notice should be displayed or stay on review'
          ).toContainText(checkAnswers.incompleteTripNotice);
        } else {
          await expect(checkAnswersPage.mainContent(), 'Incomplete trip notice should be displayed').toContainText(
            checkAnswers.incompleteTripNotice
          );
        }
      });
    }
  );
});
