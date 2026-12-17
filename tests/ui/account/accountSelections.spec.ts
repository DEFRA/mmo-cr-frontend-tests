/**
 * Manage account details and selections.
 * Fishers view account details, manage saved species, gear and ports, and use those selections in a catch-record journey.
 *
 * @author Randhir Patel
 * @since 2026-11-16
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type Favourites } from '../helpers/catchRecordFlow';
import { vessels, ports, gears, catchSpecies, areas } from '../../../test-data/testData';

const absentFavourites: Favourites = {
  ports: [ports.first],
  gears: [gears.setLonglines.name],
  species: [catchSpecies.cod.name]
};

test.describe('Account details and selections', () => {
  test.use({ absentFavourites });

  test(
    'Displays account details, manages selections and offers them in a catch-record journey',
    {
      tag: ['@ui', '@regression', '@account'],
      annotation: [
        { type: 'Scenario', description: 'ACC-01: I open my account' },
        { type: 'Scenario', description: 'ACC-04: My vessel details are shown' },
        { type: 'Scenario', description: 'ACC-06: I can go to my catch records from my account' },
        { type: 'Scenario', description: 'ACC-19: My favourites are offered first when I record a catch' },
        { type: 'Scenario', description: 'ACC-21: An empty list still lets me add' },
        { type: 'Scenario', description: 'ACC-31: Your account meets accessibility standards' },
        { type: 'Scenario', description: 'E2E-07: Favourites from my account are used when I record a catch' }
      ]
    },
    async ({
      createdRecords,
      accountPage,
      favouritesFlow,
      navigationFlow,
      catchRecordFlow,
      departurePortPage,
      gearSelectionPage,
      speciesSelectionPage,
      recordsPage,
      i18n
    }) => {
      test.slow();
      void createdRecords;

      const originalSpecies = await accountPage.getSpeciesCaught();
      const originalGear = await accountPage.getGearOnboardText();
      const originalPorts = await accountPage.getPortsUsed();

      await test.step('My account displays my personal and vessel details', async () => {
        await expect(accountPage.personalDetailsHeading(), 'Personal details heading is visible').toBeVisible();
        await expect(
          accountPage.personalSummaryRow(i18n.t('account.emailAddress')),
          'Email address row is visible'
        ).toBeVisible();
        await expect(
          accountPage.personalSummaryRow(i18n.t('account.password')),
          'Password row is visible'
        ).toBeVisible();
        await expect(accountPage.vesselDetailsHeading(), 'Vessel details heading is visible').toBeVisible();
        await expect(
          accountPage.vesselNameHeading(vessels.testVessel),
          `Vessel heading ${vessels.testVessel} is visible`
        ).toBeVisible();
        await expect(accountPage.summaryRow(i18n.t('account.skippers')), 'Skippers row is visible').toBeVisible();
        await expect(accountPage.summaryRow('Ports used'), 'Ports used row is visible').toBeVisible();
        await expect(accountPage.summaryRow('Gear onboard'), 'Gear onboard row is visible').toBeVisible();
        await expect(accountPage.summaryRow('Species caught'), 'Species caught row is visible').toBeVisible();
      });

      await test.step('Your account meets WCAG 2.2 AA accessibility standards', async () => {
        await accountPage.expectNoAccessibilityViolations();
      });

      await test.step('Empty groups still provide an add action', async () => {
        if (originalPorts.length === 0) {
          await expect(accountPage.portsUsedValue(), 'Ports used value is visible').toBeVisible();
          await expect(accountPage.addPortLink(), 'Add port link is visible').toBeVisible();
        }
        if (originalGear.trim().length === 0) {
          await expect(accountPage.gearOnboardValue(), 'Gear onboard value is visible').toBeVisible();
          await expect(accountPage.addGearLink(), 'Add gear link is visible').toBeVisible();
        }
        if (originalSpecies.length === 0) {
          await expect(accountPage.speciesCaughtValue(), 'Species caught value is visible').toBeVisible();
          await expect(accountPage.addSpeciesLink(), 'Add species link is visible').toBeVisible();
        }
      });

      await test.step('I add species, gear and a port to my account', async () => {
        await favouritesFlow.addSpeciesToAccount(catchSpecies.cod.name);
        await favouritesFlow.addGearToAccount(gears.setLonglines.name);
        await favouritesFlow.addPortToAccount(ports.first);
      });

      await test.step('My account selections are available in a new catch-record journey', async () => {
        await navigationFlow.startCatchRecord(vessels.testVessel);
        await expect(
          departurePortPage.portRadio(ports.first),
          `Departure port ${ports.first} is offered`
        ).toBeVisible();
        await navigationFlow.selectDepartureAndReturnPorts(ports.first, ports.first);

        await expect(gearSelectionPage.pageHeading(), 'Gear selection page is shown').toBeVisible();
        await expect(
          gearSelectionPage.gearCheckbox(gears.setLonglines.name),
          `Gear ${gears.setLonglines.name} is offered`
        ).toBeVisible();
        await catchRecordFlow.selectGears([{ name: gears.setLonglines.name }]);
        await catchRecordFlow.selectAreaForCurrentGear(areas.validCode);

        await expect(
          speciesSelectionPage.pageHeadingForGear(gears.setLonglines.name.toLowerCase()),
          'Species selection page is shown'
        ).toBeVisible();
        await expect(
          speciesSelectionPage.speciesCheckbox(catchSpecies.cod.name),
          `Species ${catchSpecies.cod.name} is offered`
        ).toBeVisible();
      });

      await test.step('I can remove selections added during this test', async () => {
        await navigationFlow.openAccount();

        await favouritesFlow.removeSpeciesFromAccount(catchSpecies.cod.name);
        await favouritesFlow.removeGearFromAccount(gears.setLonglines.name);
        await favouritesFlow.removePortFromAccount(ports.first);

        await expect(accountPage.getSpeciesCaught(), 'Species caught restored to original').resolves.toEqual(
          originalSpecies
        );
        await expect(accountPage.getGearOnboardText(), 'Gear onboard restored to original').resolves.toBe(originalGear);
        await expect(accountPage.getPortsUsed(), 'Ports used restored to original').resolves.toEqual(originalPorts);
      });

      await test.step('I can navigate to Your catch records via View all catch records', async () => {
        await accountPage.viewAllCatchRecordsButton().click();
        await recordsPage.expectOnPage();
      });
    }
  );
});
