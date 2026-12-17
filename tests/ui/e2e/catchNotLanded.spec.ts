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
  gears: [gears.seineNets.name, gears.setLonglines.name],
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
      annotation: [
        { type: 'Scenario', description: 'LAND-01: I am asked whether any catch will not be landed straight away' },
        { type: 'Scenario', description: 'LAND-05: Some catch is not landed straight away' },
        { type: 'Scenario', description: 'LAND-08: Ticking a species asks for the weight kept' },
        { type: 'Scenario', description: 'LAND-09: I can record catch kept onboard' },
        { type: 'Scenario', description: 'CYR-11: Catch not landed shows the species and weight kept' },
        { type: 'UAT', description: 'UAT-11' }
      ]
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
    {
      tag: ['@ui', '@regression', '@catchNotLanded', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'LAND-04: I must answer the not landed question' },
        { type: 'Scenario', description: 'LAND-10: Weight kept onboard is required' },
        { type: 'Scenario', description: 'LAND-11: Weight kept onboard limits' },
        { type: 'Scenario', description: 'LAND-14: Changing my answer from Yes to No clears the species' },
        { type: 'Scenario', description: 'LAND-17: Back returns me to the previous question' }
      ]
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
    {
      tag: ['@ui', '@regression', '@catchNotLanded', '@e2e'],
      annotation: { type: 'Scenario', description: 'LAND-12: Several species can be kept onboard' }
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

  test(
    'Only species recorded on this trip are offered on Species not landed and at least one must be chosen',
    {
      tag: ['@ui', '@regression', '@catchNotLanded', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'LAND-06: Only species recorded on this trip are offered' },
        { type: 'Scenario', description: 'LAND-07: I must choose at least one species' },
        {
          type: 'Gap',
          description: 'GAP-L01 / GAP-L02: unrecorded vessel species exclusion and empty selection validation'
        }
      ]
    },
    async ({ createdRecords, accountFavourites, catchRecordFlow, catchNotLandedPage, speciesNotLandedPage }) => {
      void createdRecords;
      const port = accountFavourites.port(0);
      const gear = accountFavourites.gear(0);
      const recordedSpecies = accountFavourites.speciesCatch(0);
      const unrecordedSpecies = accountFavourites.speciesCatch(1);

      await test.step('I record only one of my saved species on this trip and select Yes for catch not landed', async () => {
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterSameDayTrip();
        await catchRecordFlow.selectPorts(port, port);
        await catchRecordFlow.selectGears([gear]);
        await catchRecordFlow.enterCatchDetailsForEachGear([{ gear, species: [recordedSpecies] }]);
        await catchNotLandedPage.selectCatchNotLanded(true);
        await catchNotLandedPage.clickSaveAndContinue();
        await speciesNotLandedPage.expectOnPage();
      });

      await test.step('Only the recorded species is offered on Species not landed', async () => {
        await expect(
          speciesNotLandedPage.speciesCheckbox(recordedSpecies.name),
          `${recordedSpecies.name} should be offered`
        ).toBeVisible();
        await expect(
          speciesNotLandedPage.speciesCheckbox(unrecordedSpecies.name),
          `${unrecordedSpecies.name} should not be offered`
        ).toHaveCount(0);
      });

      await test.step('Submitting without choosing any species keeps me on the page with an error', async () => {
        await speciesNotLandedPage.clickSaveAndContinue();
        await speciesNotLandedPage.expectOnPage();
        await expect(speciesNotLandedPage.errorSummary(), 'Error summary to be visible').toBeVisible();
      });
    }
  );

  test(
    'Species caught with two gears appears once on Species not landed and preserves answers on Back',
    {
      tag: ['@ui', '@regression', '@catchNotLanded', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'LAND-13: Species caught with two gears' },
        { type: 'Scenario', description: 'LAND-16: My answers are kept when I come back' },
        { type: 'Gap', description: 'GAP-L03: combined weight limit across gears to be confirmed' }
      ]
    },
    async ({
      createdRecords,
      accountFavourites,
      catchRecordFlow,
      catchNotLandedPage,
      speciesNotLandedPage,
      checkAnswersPage
    }) => {
      void createdRecords;
      const port = accountFavourites.port(0);
      const firstGear = accountFavourites.gear(0);
      const secondGear = accountFavourites.gear(1);
      const cod = accountFavourites.speciesCatch(0);

      await test.step('I record 50kg of the same species against two different gears', async () => {
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterSameDayTrip();
        await catchRecordFlow.selectPorts(port, port);
        await catchRecordFlow.selectGears([firstGear, secondGear]);
        await catchRecordFlow.enterCatchDetailsForEachGear([
          { gear: firstGear, species: [{ ...cod, weight: '50' }] },
          { gear: secondGear, species: [{ ...cod, weight: '50' }] }
        ]);
        await catchNotLandedPage.selectCatchNotLanded(true);
        await catchNotLandedPage.clickSaveAndContinue();
        await speciesNotLandedPage.expectOnPage();
      });

      await test.step('The species is offered once and accepts combined weight 80kg', async () => {
        await expect(
          speciesNotLandedPage.speciesCheckbox(cod.name),
          `${cod.name} checkbox should appear once`
        ).toHaveCount(1);
        await speciesNotLandedPage.selectSpecies(cod.name);
        await speciesNotLandedPage.enterWeightKeptOnboardFor(cod.code, '80');
        await speciesNotLandedPage.clickSaveAndContinue();
        await checkAnswersPage.expectOnPage();
      });

      await test.step('Returning via Back preserves my not-landed selection and kept weight', async () => {
        await checkAnswersPage.common.backLink().click();
        await catchNotLandedPage.expectOnPage();
        await expect(catchNotLandedPage.yesRadio(), 'Yes radio to remain selected').toBeChecked();
        await catchNotLandedPage.clickSaveAndContinue();
        await speciesNotLandedPage.expectOnPage();
        await expect(
          speciesNotLandedPage.speciesCheckbox(cod.name),
          `${cod.name} checkbox to remain checked`
        ).toBeChecked();
        await expect(
          speciesNotLandedPage.weightKeptOnboardInputFor(cod.code),
          'Kept onboard weight to remain 80'
        ).toHaveValue('80');
      });
    }
  );

  test(
    'Removing a species from the catch removes it from catch not landed',
    {
      tag: ['@ui', '@regression', '@catchNotLanded', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'LAND-15: Removing a species from the catch removes it from not landed' },
        { type: 'Gap', description: 'GAP-L04: removing species clears it from not landed' }
      ]
    },
    async ({
      createdRecords,
      accountFavourites,
      catchRecordFlow,
      catchNotLandedPage,
      speciesNotLandedPage,
      speciesSelectionPage,
      checkAnswersPage
    }) => {
      void createdRecords;
      const port = accountFavourites.port(0);
      const gear = accountFavourites.gear(0);
      const cod = accountFavourites.speciesCatch(0);
      const mackerel = { ...accountFavourites.speciesCatch(1), weight: catchSpecies.mackerel.weight };

      await test.step('I record two species and mark both as kept onboard', async () => {
        await catchRecordFlow.startRecord(vessels.testVessel);
        await catchRecordFlow.enterSameDayTrip();
        await catchRecordFlow.selectPorts(port, port);
        await catchRecordFlow.selectGears([gear]);
        await catchRecordFlow.enterCatchDetailsForEachGear([{ gear, species: [cod, mackerel] }]);
        await catchNotLandedPage.selectCatchNotLanded(true);
        await catchNotLandedPage.clickSaveAndContinue();
        await speciesNotLandedPage.selectSpecies(cod.name);
        await speciesNotLandedPage.enterWeightKeptOnboardFor(cod.code, '10');
        await speciesNotLandedPage.selectSpecies(mackerel.name);
        await speciesNotLandedPage.enterWeightKeptOnboardFor(mackerel.code, '10');
        await speciesNotLandedPage.clickSaveAndContinue();
        await checkAnswersPage.expectOnPage();
      });

      await test.step('I untick Mackerel from species caught and continue to review', async () => {
        await checkAnswersPage.gearSummaryChangeLink(gear.name, checkAnswers.summaryKeys.speciesCaught).click();
        await speciesSelectionPage.expectOnPage();
        await speciesSelectionPage.speciesCheckbox(mackerel.name).uncheck();
        await speciesSelectionPage.clickSaveAndContinue();
        await catchRecordFlow.continueSavedAnswersToReview();
      });

      await test.step('Mackerel is no longer shown under Species not landed', async () => {
        await expect(checkAnswersPage.notLandedSummary(), 'Not landed shows Cod').toContainText(cod.name);
        await expect(checkAnswersPage.notLandedSummary(), 'Not landed no longer shows Mackerel').not.toContainText(
          mackerel.name
        );
      });
    }
  );
});
