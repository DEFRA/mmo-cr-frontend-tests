/**
 * Sign out of Record Your Catch, confirm the account is no longer accessible and drafts survive signing out.
 * Traceability: UAT-30 (CRAR ticket TBC).
 *
 * @author Randhir Patel
 * @since 2026-11-17
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type DateInputPage } from '../../../pages/shared/basePage';
import { type Favourites, daysAgo } from '../helpers/catchRecordFlow';
import { ports, vessels } from '../../../test-data/testData';

// Date inputs may or may not be zero-padded when pre-filled
const expectDateKept = async (datePage: DateInputPage, date: Date, label: string): Promise<void> => {
  const parts: [string, ReturnType<DateInputPage['dayInput']>, number][] = [
    ['day', datePage.dayInput(), date.getDate()],
    ['month', datePage.monthInput(), date.getMonth() + 1],
    ['year', datePage.yearInput(), date.getFullYear()]
  ];
  for (const [name, input, value] of parts) {
    await expect(input, `${label} ${name} to be ${value}`).toHaveValue(new RegExp(`^0?${value}$`));
  }
};

const draftFavourites: Favourites = { ports: [ports.first, ports.second], gears: [], species: [] };

test.describe('Account Access', () => {
  // Sign-out must run with an isolated session so it does not invalidate shared storageState
  test.use({ storageState: { cookies: [], origins: [] } });

  test(
    'Sign out',
    {
      tag: ['@ui', '@regression', '@signOut', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'SIGN-12: I can sign out' },
        { type: 'UAT', description: 'UAT-30' }
      ]
    },
    async ({ navigationFlow, recordsPage, signInPage }) => {
      await test.step('I am signed in', async () => {
        await navigationFlow.signIn();
      });

      await test.step('I choose Sign out', async () => {
        await recordsPage.header.signOutButton().click();
      });

      await test.step('I should see that I have been signed out', async () => {
        await expect(signInPage.signedOutHeading(), 'Signed out heading to be visible').toBeVisible();
      });

      await test.step('Attempting to open a protected page redirects to Sign in', async () => {
        await navigationFlow.openProtectedPage('/records');
        await signInPage.expectOnPage();
      });
    }
  );

  test(
    'I cannot see my catch records again after signing out',
    {
      tag: ['@ui', '@regression', '@signOut', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'SIGN-12: I can sign out' },
        {
          type: 'Defect',
          description:
            'Browser Back after Sign out shows the cached "Your catch records" page (found 14 Dec 2026; SIGN-12)'
        }
      ]
    },
    async ({ navigationFlow, recordsPage, signInPage }) => {
      await test.step('I am signed in', async () => {
        await navigationFlow.signIn();
      });

      await test.step('I select "Sign out"', async () => {
        await recordsPage.header.signOutButton().click();
      });

      await test.step('I should see "You have been signed out"', async () => {
        await expect(signInPage.signedOutHeading(), 'Signed out heading to be visible').toBeVisible();
      });

      await test.step('I should not be able to see my catch records again by using the browser Back button', async () => {
        await recordsPage.goBack();
        await expect(recordsPage.catchRecordsTable(), 'Catch records table to be hidden after Back').toBeHidden();
        await expect(
          signInPage.pageHeading().or(signInPage.signedOutHeading()),
          'Sign in or signed out heading to be visible after Back'
        ).toBeVisible();
      });
    }
  );

  test.describe('Drafts after signing out', () => {
    test.use({ testFavourites: draftFavourites, reuseExistingFavourites: true });

    test(
      'My draft is still there after I sign out',
      {
        tag: ['@ui', '@regression', '@signOut', '@draftRecords', '@e2e'],
        annotation: [
          { type: 'Scenario', description: 'DRAFT-07: My draft is still there after I sign out' },
          { type: 'Scenario', description: 'E2E-03: A fisher leaves part way and finishes later' }
        ]
      },
      async ({
        createdRecords,
        accountFavourites,
        navigationFlow,
        catchRecordFlow,
        recordsPage,
        signInPage,
        draftRecordPage,
        tripDepartureDatePage,
        tripReturnDatePage,
        departurePortPage,
        returnPortPage,
        gearSelectionPage
      }) => {
        void createdRecords;
        test.slow();
        const referenceDate = new Date();
        const tripDates = { departureDate: daysAgo(2, referenceDate), returnDate: daysAgo(1, referenceDate) };
        const departurePort = accountFavourites.port(0);
        const returnPort = accountFavourites.port(1);
        let reference = '';

        // Trip dates are saved to the draft once the ports have been chosen (GAP-T10)
        await test.step('I saved some answers in a new catch record', async () => {
          reference = await catchRecordFlow.startRecord(vessels.testVessel);
          await catchRecordFlow.enterMultiDayTrip(tripDates);
          await catchRecordFlow.selectPorts(departurePort, returnPort);
        });

        await test.step('I signed out', async () => {
          await recordsPage.header.signOutButton().click();
          await signInPage.signedOutHeading().waitFor();
        });

        await test.step('I sign in again and complete the draft', async () => {
          await navigationFlow.signIn();
          await recordsPage.openRecord(reference);
          await draftRecordPage.completeCatchRecordRadio().check();
          await draftRecordPage.clickSaveAndContinue();
        });

        // The draft resumes at the next unanswered question; Back walks through the saved answers
        await test.step('All my saved answers should still be there', async () => {
          await gearSelectionPage.expectOnPage();
          await gearSelectionPage.common.backLink().click();
          await returnPortPage.expectOnPage();
          await expect(
            returnPortPage.portRadio(returnPort),
            `Return port ${returnPort} to remain selected`
          ).toBeChecked();
          await returnPortPage.common.backLink().click();
          await departurePortPage.expectOnPage();
          await expect(
            departurePortPage.portRadio(departurePort),
            `Departure port ${departurePort} to remain selected`
          ).toBeChecked();
          await departurePortPage.common.backLink().click();
          await tripReturnDatePage.expectOnPage();
          await expectDateKept(tripReturnDatePage, tripDates.returnDate, 'Return');
          await tripReturnDatePage.common.backLink().click();
          await tripDepartureDatePage.expectOnPage();
          await expectDateKept(tripDepartureDatePage, tripDates.departureDate, 'Departure');
        });
      }
    );

    test(
      'My account favourites remain saved after signing out and back in',
      {
        tag: ['@ui', '@regression', '@signOut', '@favourites', '@e2e'],
        annotation: { type: 'Scenario', description: 'ACC-20: My favourites are kept' }
      },
      async ({ createdRecords, accountFavourites, navigationFlow, accountPage, recordsPage, signInPage }) => {
        void createdRecords;
        const savedPort = accountFavourites.port(0);

        await test.step('I have a saved favourite port on my account and sign out', async () => {
          await navigationFlow.openAccount();
          await expect(accountPage.portsUsedValue(), `Account shows saved port ${savedPort}`).toContainText(savedPort);
          await accountPage.header.signOutButton().click();
          await signInPage.signedOutHeading().waitFor();
        });

        await test.step('When I sign back in, my favourite port is still saved', async () => {
          await navigationFlow.signIn();
          await recordsPage.expectOnPage();
          await navigationFlow.openAccount();
          await expect(accountPage.portsUsedValue(), `Account keeps saved port ${savedPort}`).toContainText(savedPort);
        });
      }
    );
  });

  // UNVERIFIED (OQ-G6): confirm session timeout duration, timeout page (/session-timeout), and Unsent vs Draft status
  test.fixme(
    'Session expires while creating a catch record',
    {
      tag: ['@ui', '@regression', '@signOut', '@draftRecords', '@e2e'],
      annotation: { type: 'Scenario', description: 'E2E-13: My session ends part way through a record' }
    },
    async ({ createdRecords, navigationFlow, catchRecordFlow, tripDatePage, signInPage, recordsPage }) => {
      void createdRecords;
      let reference = '';

      await test.step('I have started a catch record', async () => {
        await navigationFlow.signIn();
        reference = await catchRecordFlow.startRecord(vessels.testVessel);
      });

      await test.step('My session expires', async () => {
        // Blocked (OQ-G6): trigger or simulate session expiry cleanly
      });

      await test.step('I attempt to continue', async () => {
        await tripDatePage.clickSaveAndContinue();
      });

      await test.step('I should be asked to sign in again', async () => {
        await signInPage.expectOnPage();
      });

      await test.step('After signing in my draft should appear as Unsent in my catch records', async () => {
        await navigationFlow.signIn();
        await expect(recordsPage.recordRow(reference), `Draft ${reference} to remain visible`).toBeVisible();
      });
    }
  );
});
