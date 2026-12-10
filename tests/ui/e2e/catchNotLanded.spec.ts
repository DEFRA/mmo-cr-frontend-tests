/**
 * Record catch that will not be landed straight away and show it on the review.
 * Traceability: UAT-11 (CRAR ticket TBC).
 *
 * @author Randhir Patel
 * @since 2026-11-17
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type Favourites } from '../helpers/catchRecordFlow';
import { vessels, ports, gears, catchSpecies, checkAnswers, errorMessages } from '../../../test-data/testData';

const testFavourites: Favourites = {
  ports: [ports.first],
  gears: [gears.seineNets.name],
  species: [catchSpecies.cod.name, catchSpecies.mackerel.name]
};

test.describe('Catch Not Landed', () => {
  test.use({ testFavourites, reuseExistingFavourites: true });

  test.beforeEach(() => {
    test.slow();
  });

  test(
    'Record catch not landed straight away',
    {
      tag: ['@ui', '@regression', '@catchNotLanded', '@e2e'],
      annotation: { type: 'UAT', description: 'UAT-11' }
    },
    async ({
      createdRecords,
      accountFavourites,
      catchRecordFlow,
      catchNotLandedPage,
      speciesNotLandedPage,
      checkAnswersPage
    }) => {
      const port = accountFavourites.port(0);
      const gear = accountFavourites.gear(0);
      const species = accountFavourites.speciesCatch(0);

      await test.step('I am completing my catch record', async () => {
        void createdRecords;
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterSameDayTrip();
        await catchRecordFlow.selectPorts(port, port);
        await catchRecordFlow.selectGears([gear]);
        await catchRecordFlow.enterCatchDetailsForEachGear([{ gear, species: [species] }]);
      });

      await test.step('I confirm that some catch will not be landed straight away', async () => {
        await catchNotLandedPage.selectCatchNotLanded(true);
        await catchNotLandedPage.clickSaveAndContinue();
      });

      await test.step('I select the relevant species', async () => {
        await speciesNotLandedPage.selectSpecies(species.name);
      });

      await test.step('I enter the weight kept onboard or in keep pots', async () => {
        await speciesNotLandedPage.enterWeightKeptOnboard(catchSpecies.weights.keptOnboard);
        await speciesNotLandedPage.clickSaveAndContinue();
      });

      await test.step('The catch not landed should be recorded', async () => {
        await checkAnswersPage.expectOnPage();
        await expect(
          checkAnswersPage.notLandedValue(checkAnswers.summaryKeys.notLanded),
          `Not landed value to have text ${checkAnswers.answers.yes}`
        ).toHaveText(checkAnswers.answers.yes);
      });

      await test.step('It should appear correctly on the review screen', async () => {
        await expect(
          checkAnswersPage.notLandedValue(checkAnswers.summaryKeys.notLandedSpecies),
          `Not landed value to have text ${species.name}`
        ).toHaveText(species.name);
        await expect(
          checkAnswersPage.notLandedValue(checkAnswers.summaryKeys.weightKeptOnboard),
          `Not landed value to have text ${catchSpecies.weights.keptOnboard}`
        ).toHaveText(catchSpecies.weights.keptOnboard);
      });
    }
  );

  test(
    'Not landed validation, weight limits, Back preservation, and Yes-to-No clearing',
    { tag: ['@ui', '@regression', '@catchNotLanded', '@e2e'] },
    async ({
      createdRecords,
      accountFavourites,
      catchRecordFlow,
      catchNotLandedPage,
      speciesNotLandedPage,
      checkAnswersPage
    }) => {
      const port = accountFavourites.port(0);
      const gear = accountFavourites.gear(0);
      const cod = accountFavourites.speciesCatch(0);

      await test.step('I reach Catch not landed with 100kg of Cod recorded', async () => {
        void createdRecords;
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterSameDayTrip();
        await catchRecordFlow.selectPorts(port, port);
        await catchRecordFlow.selectGears([gear]);
        await catchRecordFlow.enterCatchDetailsForEachGear([{ gear, species: [cod] }]);
      });

      await test.step('Submitting Catch not landed without Yes or No displays an error', async () => {
        await catchNotLandedPage.clickSaveAndContinue();
        await catchNotLandedPage.expectOnPage();
        await expect(
          catchNotLandedPage.errorSummary(),
          `Error summary to contain ${errorMessages.catchNotLanded.selectionRequired}`
        ).toContainText(errorMessages.catchNotLanded.selectionRequired);
        await expect(
          catchNotLandedPage.errorMessage(),
          `Inline error message to contain ${errorMessages.catchNotLanded.selectionRequired}`
        ).toContainText(errorMessages.catchNotLanded.selectionRequired);
      });

      await test.step('Selecting Yes opens Species not landed and Back preserves Yes', async () => {
        await catchNotLandedPage.selectCatchNotLanded(true);
        await catchNotLandedPage.clickSaveAndContinue();
        await speciesNotLandedPage.expectOnPage();
        await speciesNotLandedPage.common.backLink().click();
        await catchNotLandedPage.expectOnPage();
        await expect(catchNotLandedPage.yesRadio(), 'Yes radio to remain selected').toBeChecked();
        await catchNotLandedPage.clickSaveAndContinue();
        await speciesNotLandedPage.expectOnPage();
      });

      await test.step('Empty and invalid weights kept onboard are rejected', async () => {
        await speciesNotLandedPage.selectSpecies(cod.name);
        await speciesNotLandedPage.clickSaveAndContinue();
        await expect(
          speciesNotLandedPage.errorSummary(),
          `Error summary to contain ${errorMessages.catchNotLanded.weightRequired}`
        ).toContainText(errorMessages.catchNotLanded.weightRequired);
        await expect(
          speciesNotLandedPage.errorMessage(),
          `Inline error message to contain ${errorMessages.catchNotLanded.weightRequired}`
        ).toContainText(errorMessages.catchNotLanded.weightRequired);

        for (const invalid of [
          { value: '0', expected: errorMessages.catchNotLanded.moreThanZero },
          { value: '10.55', expected: errorMessages.catchNotLanded.oneDecimalPlace },
          { value: '150', expected: /100/i }
        ]) {
          await speciesNotLandedPage.enterWeightKeptOnboardFor(cod.code, invalid.value);
          await speciesNotLandedPage.clickSaveAndContinue();
          await speciesNotLandedPage.expectOnPage();
          await expect(speciesNotLandedPage.errorSummary(), `Rejects kept weight ${invalid.value}`).toContainText(
            invalid.expected
          );
          await expect(
            speciesNotLandedPage.errorMessage(),
            `Inline error rejects kept weight ${invalid.value}`
          ).toContainText(invalid.expected);
        }
      });

      await test.step('Valid kept weight 10.5 is accepted, then changing Yes to No from review clears it', async () => {
        await speciesNotLandedPage.enterWeightKeptOnboardFor(cod.code, '10.5');
        await speciesNotLandedPage.clickSaveAndContinue();
        await checkAnswersPage.expectOnPage();
        await expect(
          checkAnswersPage.notLandedValue(checkAnswers.summaryKeys.weightKeptOnboard),
          'Weight kept onboard shows 10.5'
        ).toHaveText('10.5');

        await checkAnswersPage.changeLinkNamed(checkAnswers.changeLinks.catchNotLanded).click();
        await catchNotLandedPage.expectOnPage();
        await catchNotLandedPage.selectCatchNotLanded(false);
        await catchNotLandedPage.clickSaveAndContinue();
        await checkAnswersPage.expectOnPage();
        await expect(
          checkAnswersPage.notLandedValue(checkAnswers.summaryKeys.notLanded),
          'Not landed shows No'
        ).toHaveText(checkAnswers.answers.no);
        await expect(
          checkAnswersPage.notLandedValue(checkAnswers.summaryKeys.notLandedSpecies),
          'Cleared species should not be shown'
        ).toHaveCount(0);
      });
    }
  );

  test(
    'Record multiple species kept onboard with separate weights',
    { tag: ['@ui', '@regression', '@catchNotLanded', '@e2e'] },
    async ({
      createdRecords,
      accountFavourites,
      catchRecordFlow,
      catchNotLandedPage,
      speciesNotLandedPage,
      checkAnswersPage
    }) => {
      const port = accountFavourites.port(0);
      const gear = accountFavourites.gear(0);
      const cod = accountFavourites.speciesCatch(0);
      const mackerel = { ...accountFavourites.speciesCatch(1), weight: catchSpecies.mackerel.weight };

      await test.step('I record two species caught and select Yes for catch not landed', async () => {
        void createdRecords;
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterSameDayTrip();
        await catchRecordFlow.selectPorts(port, port);
        await catchRecordFlow.selectGears([gear]);
        await catchRecordFlow.enterCatchDetailsForEachGear([{ gear, species: [cod, mackerel] }]);
        await catchNotLandedPage.selectCatchNotLanded(true);
        await catchNotLandedPage.clickSaveAndContinue();
      });

      await test.step('I tick both species and enter separate kept-onboard weights', async () => {
        await speciesNotLandedPage.selectSpecies(cod.name);
        await speciesNotLandedPage.enterWeightKeptOnboardFor(cod.code, '10');
        await speciesNotLandedPage.selectSpecies(mackerel.name);
        await speciesNotLandedPage.enterWeightKeptOnboardFor(mackerel.code, '12.5');
        await speciesNotLandedPage.clickSaveAndContinue();
      });

      await test.step('Check your details displays both species and weights', async () => {
        await checkAnswersPage.expectOnPage();
        await expect(checkAnswersPage.notLandedSummary(), 'Review shows Cod kept onboard').toContainText(cod.name);
        await expect(checkAnswersPage.notLandedSummary(), 'Review shows Mackerel kept onboard').toContainText(
          mackerel.name
        );
        await expect(checkAnswersPage.notLandedSummary(), 'Review shows 10 kg').toContainText('10');
        await expect(checkAnswersPage.notLandedSummary(), 'Review shows 12.5 kg').toContainText('12.5');
      });
    }
  );
});
