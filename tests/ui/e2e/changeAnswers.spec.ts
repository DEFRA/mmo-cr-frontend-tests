/**
 * Change answers from the catch record review page and verify changes persist on submission.
 * Traceability: G5 (CRAR ticket TBC).
 *
 * @author Randhir Patel
 * @since 2026-12-03
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type Favourites, type MultiDayCatchRecordData, daysAgo, reviewDate } from '../helpers/catchRecordFlow';
import { areas, catchSpecies, checkAnswers, gears, ports, vessels } from '../../../test-data/testData';

const testFavourites: Favourites = {
  ports: [ports.first, ports.second, ports.third],
  gears: [gears.setLonglines.name, gears.trollingLines.name],
  species: [catchSpecies.cod.name, catchSpecies.mackerel.name]
};

type AnswerTarget = 'return date' | 'departure port' | 'return port' | 'catch area' | 'catch weight';

const answerCases: { target: AnswerTarget; scenario: string }[] = [
  {
    target: 'return date',
    scenario:
      'CYR-12: Each answer I can change takes me to the right question; CYR-13: Changing an answer brings me back to my review with the new value'
  },
  {
    target: 'departure port',
    scenario:
      'CYR-12: Each answer I can change takes me to the right question; CYR-13: Changing an answer brings me back to my review with the new value'
  },
  {
    target: 'return port',
    scenario:
      'RET-17: Changing the return port from Check your details; CYR-12: Each answer I can change takes me to the right question; CYR-13: Changing an answer brings me back to my review with the new value'
  },
  {
    target: 'catch area',
    scenario:
      'AREA-19: Changing the area from Check your details; CYR-12: Each answer I can change takes me to the right question; CYR-13: Changing an answer brings me back to my review with the new value'
  },
  {
    target: 'catch weight',
    scenario:
      'CYR-12: Each answer I can change takes me to the right question; CYR-13: Changing an answer brings me back to my review with the new value'
  }
];

test.describe('Change Answers', () => {
  test.use({ testFavourites, reuseExistingFavourites: true });

  let baseRecord: MultiDayCatchRecordData;
  let reference = '';
  let referenceDate: Date;

  test.beforeEach(async ({ createdRecords, accountFavourites, catchRecordFlow, checkAnswersPage }) => {
    void createdRecords;
    test.slow();
    referenceDate = new Date();
    baseRecord = {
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

    await test.step('I have completed all required catch information', async () => {
      reference = await catchRecordFlow.completeRecordToReview(baseRecord);
    });

    await test.step('I am on the catch record review', async () => {
      await checkAnswersPage.expectOnPage();
    });
  });

  for (const { target: answer, scenario } of answerCases) {
    test(
      `Change ${answer} from the review`,
      {
        tag: ['@ui', '@regression', '@changeAnswers', '@e2e'],
        annotation: { type: 'Scenario', description: scenario }
      },
      async ({
        accountFavourites,
        catchRecordFlow,
        checkAnswersPage,
        departurePortPage,
        returnPortPage,
        speciesSelectionPage,
        tripReturnDatePage
      }) => {
        const gear = accountFavourites.gear(0);
        const species = accountFavourites.speciesCatch(0);
        const updatedReturnDate = daysAgo(0, referenceDate);
        const updatedPort = accountFavourites.port(2);
        const updatedWeight = catchSpecies.weights.edited.aboveMinimum;
        let updatedAreaCode = '';

        await test.step(`I select Change for ${answer}`, async () => {
          if (answer === 'return date') {
            await checkAnswersPage.changeLinkNamed(checkAnswers.changeLinks.returnDate).click();
          } else if (answer === 'departure port') {
            await checkAnswersPage.changeLinkNamed(checkAnswers.changeLinks.departurePort).click();
          } else if (answer === 'return port') {
            await checkAnswersPage.changeLinkNamed(checkAnswers.changeLinks.returnPort).click();
          } else if (answer === 'catch area') {
            await checkAnswersPage
              .gearSummaryChangeLink(gear.name, checkAnswers.summaryKeys.areaMajorityCaught)
              .click();
          } else {
            await checkAnswersPage
              .speciesSummaryChangeLink(species.name, gear.name, checkAnswers.summaryKeys.weightRetained)
              .click();
          }
        });

        await test.step(`I enter a new ${answer}`, async () => {
          if (answer === 'return date') {
            await tripReturnDatePage.enterDateFrom(updatedReturnDate);
          } else if (answer === 'departure port') {
            await departurePortPage.selectPort(updatedPort);
          } else if (answer === 'return port') {
            await returnPortPage.selectPort(updatedPort);
          } else if (answer === 'catch area') {
            updatedAreaCode = await catchRecordFlow.selectAreaFromMapForCurrentGear();
          } else {
            await speciesSelectionPage.enterSpeciesWeights(species.code, updatedWeight);
          }
        });

        await test.step('I save and continue', async () => {
          if (answer === 'return date') {
            await tripReturnDatePage.clickSaveAndContinue();
          } else if (answer === 'departure port') {
            await departurePortPage.clickSaveAndContinue();
          } else if (answer === 'return port') {
            await returnPortPage.clickSaveAndContinue();
          } else if (answer === 'catch weight') {
            await speciesSelectionPage.clickSaveAndContinue();
          }
        });

        await test.step('I should return to the catch record review', async () => {
          await checkAnswersPage.expectOnPage();
        });

        await test.step(`The review should show the new ${answer}`, async () => {
          if (answer === 'return date') {
            await expect(
              checkAnswersPage.summaryValue(checkAnswers.summaryKeys.returnDate),
              `Return date to be ${reviewDate(updatedReturnDate)}`
            ).toHaveText(reviewDate(updatedReturnDate));
          } else if (answer === 'departure port') {
            await expect(
              checkAnswersPage.summaryValue(checkAnswers.summaryKeys.departurePort),
              `Departure port to be ${updatedPort}`
            ).toHaveText(updatedPort);
          } else if (answer === 'return port') {
            await expect(
              checkAnswersPage.summaryValue(checkAnswers.summaryKeys.returnPort),
              `Return port to be ${updatedPort}`
            ).toHaveText(updatedPort);
          } else if (answer === 'catch area') {
            await expect(
              checkAnswersPage.gearSummaryValue(gear.name, checkAnswers.summaryKeys.areaMajorityCaught),
              `Catch area to be ${updatedAreaCode}`
            ).toHaveText(updatedAreaCode);
          } else {
            await expect(
              checkAnswersPage.speciesSummaryValue(species.name, gear.name, checkAnswers.summaryKeys.weightRetained),
              `Weight retained to be ${updatedWeight}`
            ).toHaveText(updatedWeight);
          }
        });

        await test.step('The other answers should be unchanged', async () => {
          await expect(
            checkAnswersPage.summaryValue(checkAnswers.summaryKeys.vessel),
            `Vessel to remain ${baseRecord.vesselName}`
          ).toHaveText(baseRecord.vesselName);
          await expect(
            checkAnswersPage.summaryValue(checkAnswers.summaryKeys.departureDate),
            `Departure date to remain ${reviewDate(baseRecord.tripDates.departureDate)}`
          ).toHaveText(reviewDate(baseRecord.tripDates.departureDate));
        });
      }
    );
  }

  test(
    'Add another gear from the review',
    {
      tag: ['@ui', '@regression', '@changeAnswers', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'GEAR-21: Changing gear from Check your details' },
        { type: 'Scenario', description: 'CYR-14: Adding a gear asks for its details before I return to my review' }
      ]
    },
    async ({ accountFavourites, catchRecordFlow, checkAnswersPage, gearSelectionPage }) => {
      const firstGear = accountFavourites.gear(0);
      const secondGear = accountFavourites.gear(1);
      const secondSpecies = accountFavourites.speciesCatch(1);

      await test.step('I select Change for fishing gear', async () => {
        await checkAnswersPage.clickChangeLinkFor(checkAnswers.summaryKeys.gearType);
        await gearSelectionPage.expectOnPage();
      });

      await test.step('I add another fishing gear with its catch area and species', async () => {
        await gearSelectionPage.selectGear(secondGear.name);
        await gearSelectionPage.clickSaveAndContinue();
        await catchRecordFlow.enterCatchDetailsForEachGear([
          {
            gear: secondGear,
            areaCode: areas.validCode,
            species: [{ ...secondSpecies, weight: catchSpecies.mackerel.weight }]
          }
        ]);
        await catchRecordFlow.confirmAllCatchLanded();
      });

      await test.step('I should return to the catch record review', async () => {
        await checkAnswersPage.expectOnPage();
      });

      await test.step('Both gears should be shown with their own catch', async () => {
        await expect(checkAnswersPage.gearSection(firstGear.name), 'First gear section to be visible').toBeVisible();
        await expect(checkAnswersPage.gearSection(secondGear.name), 'Second gear section to be visible').toBeVisible();
        await expect(
          checkAnswersPage.speciesSummaryValue(
            secondSpecies.name,
            secondGear.name,
            checkAnswers.summaryKeys.weightRetained
          ),
          `Second gear species weight to be ${catchSpecies.mackerel.weight}`
        ).toHaveText(catchSpecies.mackerel.weight);
      });
    }
  );

  test(
    'Changed answers are submitted',
    {
      tag: ['@ui', '@regression', '@changeAnswers', '@e2e'],
      annotation: {
        type: 'Scenario',
        description: 'CYR-13: Changing an answer brings me back to my review with the new value'
      }
    },
    async ({
      checkAnswersPage,
      confirmationPage,
      navigationFlow,
      recordsPage,
      submittedRecordPage,
      tripReturnDatePage
    }) => {
      const updatedReturnDate = daysAgo(0, referenceDate);

      await test.step('I have changed the return date from the review', async () => {
        await checkAnswersPage.changeLinkNamed(checkAnswers.changeLinks.returnDate).click();
        await tripReturnDatePage.enterDateFrom(updatedReturnDate);
        await tripReturnDatePage.clickSaveAndContinue();
        await checkAnswersPage.expectOnPage();
      });

      await test.step('I submit the record', async () => {
        await checkAnswersPage.clickAcceptAndSubmit();
        await confirmationPage.expectOnPage();
      });

      await test.step('The submitted record should show the new return date', async () => {
        await navigationFlow.openRecords();
        await recordsPage.openRecord(reference);
        await expect(
          submittedRecordPage.summaryValue(checkAnswers.summaryKeys.returnDate),
          `Submitted return date to be ${reviewDate(updatedReturnDate)}`
        ).toHaveText(reviewDate(updatedReturnDate));
      });
    }
  );

  test(
    'Change departure date and species selection from review, and Back keeps original answer',
    {
      tag: ['@ui', '@regression', '@changeAnswers', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'CYR-12: Each answer I can change takes me to the right question' },
        { type: 'Scenario', description: 'CYR-15: Leaving a Change question without saving keeps my answer' }
      ]
    },
    async ({
      accountFavourites,
      catchRecordFlow,
      checkAnswersPage,
      tripDepartureDatePage,
      tripReturnDatePage,
      speciesSelectionPage
    }) => {
      const gear = accountFavourites.gear(0);
      const firstSpecies = accountFavourites.speciesCatch(0);
      const secondSpecies = { ...accountFavourites.speciesCatch(1), weight: catchSpecies.mackerel.weight };
      const updatedDepartureDate = daysAgo(3, referenceDate);

      await test.step('Clicking Back after choosing Change Date returned keeps the original return date', async () => {
        await checkAnswersPage.changeLinkNamed(checkAnswers.changeLinks.returnDate).click();
        await tripReturnDatePage.expectOnPage();
        await tripReturnDatePage.common.backLink().click();
        await checkAnswersPage.expectOnPage();
        await expect(
          checkAnswersPage.summaryValue(checkAnswers.summaryKeys.returnDate),
          'Return date remains unchanged after Back'
        ).toHaveText(reviewDate(baseRecord.tripDates.returnDate));
      });

      await test.step('I change Date left from Check your details', async () => {
        await checkAnswersPage.changeLinkNamed(checkAnswers.changeLinks.departureDate).click();
        await tripDepartureDatePage.expectOnPage();
        await tripDepartureDatePage.enterDateFrom(updatedDepartureDate);
        await tripDepartureDatePage.clickSaveAndContinue();
        if (await tripReturnDatePage.pageHeading().isVisible()) {
          await tripReturnDatePage.clickSaveAndContinue();
        }
        await checkAnswersPage.expectOnPage();
        await expect(
          checkAnswersPage.summaryValue(checkAnswers.summaryKeys.departureDate),
          `Departure date updated to ${reviewDate(updatedDepartureDate)}`
        ).toHaveText(reviewDate(updatedDepartureDate));
      });

      await test.step('I change Species caught for the gear from Check your details', async () => {
        await checkAnswersPage.gearSummaryChangeLink(gear.name, checkAnswers.summaryKeys.speciesCaught).click();
        await speciesSelectionPage.expectOnPage();
        await speciesSelectionPage.selectSpecies(secondSpecies.name);
        await speciesSelectionPage.enterSpeciesWeights(secondSpecies.code, secondSpecies.weight);
        await speciesSelectionPage.clickSaveAndContinue();
        await catchRecordFlow.continueSavedAnswersToReview();
        await expect(
          checkAnswersPage.gearSummaryValue(gear.name, checkAnswers.summaryKeys.speciesCaught),
          `Gear summary includes ${secondSpecies.name}`
        ).toContainText(secondSpecies.name);
        await expect(
          checkAnswersPage.speciesSection(firstSpecies.name, gear.name),
          'Original species remains shown'
        ).toBeVisible();
      });
    }
  );

  test(
    'Changing departure port keeps the return port consistent on Check your details',
    {
      tag: ['@ui', '@regression', '@changeAnswers', '@e2e'],
      annotation: {
        type: 'Scenario',
        description: 'RET-18: Changing the departure port keeps the return port consistent'
      }
    },
    async ({ accountFavourites, checkAnswersPage, departurePortPage, returnPortPage }) => {
      const newDeparturePort = accountFavourites.port(2);

      await test.step('I select Change next to Port left from', async () => {
        await checkAnswersPage.changeLinkNamed(checkAnswers.changeLinks.departurePort).click();
        await departurePortPage.expectOnPage();
      });

      await test.step('I choose a different departure port and save', async () => {
        await departurePortPage.selectPort(newDeparturePort);
        await departurePortPage.clickSaveAndContinue();
        if (await returnPortPage.pageHeading().isVisible()) {
          await returnPortPage.selectPort(baseRecord.returnPort);
          await returnPortPage.clickSaveAndContinue();
        }
      });

      await test.step('Check your details shows the new departure port and valid return port', async () => {
        await checkAnswersPage.expectOnPage();
        await expect(
          checkAnswersPage.summaryValue(checkAnswers.summaryKeys.departurePort),
          `Departure port to be ${newDeparturePort}`
        ).toHaveText(newDeparturePort);
        await expect(
          checkAnswersPage.summaryValue(checkAnswers.summaryKeys.returnPort),
          `Return port to remain ${baseRecord.returnPort}`
        ).toHaveText(baseRecord.returnPort);
      });
    }
  );

  test(
    'Using browser Back and Forward buttons keeps my latest answers on Check your details',
    {
      tag: ['@ui', '@regression', '@changeAnswers', '@e2e'],
      annotation: {
        type: 'Scenario',
        description: 'E2E-14: Using the browser back and forward buttons keeps my answers'
      }
    },
    async ({ accountFavourites, checkAnswersPage, returnPortPage }) => {
      const updatedReturnPort = accountFavourites.port(2);

      await test.step('I open Change return port and go back and forward in the browser', async () => {
        await checkAnswersPage.changeLinkNamed(checkAnswers.changeLinks.returnPort).click();
        await returnPortPage.expectOnPage();
        await returnPortPage.goBack();
        await checkAnswersPage.expectOnPage();
        await checkAnswersPage.goForward();
        await returnPortPage.expectOnPage();
      });

      await test.step('I change the return port and save', async () => {
        await returnPortPage.selectPort(updatedReturnPort);
        await returnPortPage.clickSaveAndContinue();
      });

      await test.step('Check your details displays only my latest return port answer', async () => {
        await checkAnswersPage.expectOnPage();
        await expect(
          checkAnswersPage.summaryValue(checkAnswers.summaryKeys.returnPort),
          `Return port to reflect latest answer ${updatedReturnPort}`
        ).toHaveText(updatedReturnPort);
      });
    }
  );
});
