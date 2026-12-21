/**
 * Select vessel and trip date pages against the real catch-recording service and MongoDB:
 * a draft is created for the chosen vessel, trip dates are persisted, invalid dates are rejected
 * without being saved, and a vessel the user is not allowed to record for cannot be used.
 *
 * @since 2026-12-13
 */
import { expect, test } from '../../../fixtures/integrationFixture';
import { integrationData, isoDate } from '../../../test-data/integrationData';
import { daysAgo } from '../../ui/helpers/catchRecordFlow';
import { testUser } from '../support/stack';

const { ownedVessel, skipperOnlyVessel, port } = integrationData;

test.describe('Trip details', { tag: '@integration' }, () => {
  // The trip section (dates and ports) is saved when the return port is answered.
  test.use({ testFavourites: { ports: [port], gears: [], species: [] }, reuseExistingFavourites: true });

  test('selecting a vessel creates a draft for that vessel', async ({
    catchRecordFlow,
    catchRecordingDb,
    createdRecords,
    tripDatePage
  }) => {
    void createdRecords;
    const reference = await catchRecordFlow.startRecord(ownedVessel.name);

    await tripDatePage.expectOnPage();
    await tripDatePage.expectNoAccessibilityViolations();
    expect(await catchRecordingDb.findRecord(reference)).toMatchObject({
      status: 'DRAFT',
      ownerUserId: testUser.objectId,
      createdBy: testUser.objectId,
      vessel: { id: ownedVessel.id, nameSnapshot: ownedVessel.name },
      trip: {},
      gears: []
    });
  });

  test('a same-day trip is saved with today as both dates once the ports are answered', async ({
    catchRecordFlow,
    catchRecordingDb,
    createdRecords
  }) => {
    void createdRecords;
    const reference = await catchRecordFlow.startRecord(ownedVessel.name);
    await catchRecordFlow.enterSameDayTrip();
    expect(
      (await catchRecordingDb.findRecord(reference))?.trip,
      'dates are held until the section is complete'
    ).toEqual({});

    await catchRecordFlow.selectPorts(port, port);

    const today = isoDate(new Date());
    expect((await catchRecordingDb.findRecord(reference))?.trip).toMatchObject({
      startedAndFinishedToday: true,
      dateStarted: today,
      dateEnded: today
    });
  });

  test('a multi-day trip is saved with the entered departure and return dates once the ports are answered', async ({
    catchRecordFlow,
    catchRecordingDb,
    createdRecords,
    tripDepartureDatePage,
    tripReturnDatePage,
    tripDatePage
  }) => {
    void createdRecords;
    const departureDate = daysAgo(5);
    const returnDate = daysAgo(3);
    const reference = await catchRecordFlow.startRecord(ownedVessel.name);

    await tripDatePage.selectSameDate(false);
    await tripDatePage.clickSaveAndContinue();
    await tripDepartureDatePage.expectOnPage();
    await tripDepartureDatePage.expectNoAccessibilityViolations();
    await tripDepartureDatePage.enterDateFrom(departureDate);
    await tripDepartureDatePage.clickSaveAndContinue();
    await tripReturnDatePage.expectOnPage();
    await tripReturnDatePage.expectNoAccessibilityViolations();
    await tripReturnDatePage.enterDateFrom(returnDate);
    await tripReturnDatePage.clickSaveAndContinue();
    await catchRecordFlow.selectPorts(port, port);

    expect((await catchRecordingDb.findRecord(reference))?.trip).toMatchObject({
      startedAndFinishedToday: false,
      dateStarted: isoDate(departureDate),
      dateEnded: isoDate(returnDate)
    });
  });

  test('a future departure date is rejected and not saved', async ({
    catchRecordFlow,
    catchRecordingDb,
    createdRecords,
    tripDatePage,
    tripDepartureDatePage
  }) => {
    void createdRecords;
    const reference = await catchRecordFlow.startRecord(ownedVessel.name);

    await tripDatePage.selectSameDate(false);
    await tripDatePage.clickSaveAndContinue();
    await tripDepartureDatePage.enterDateFrom(daysAgo(-1));
    await tripDepartureDatePage.clickSaveAndContinue();

    await tripDepartureDatePage.expectOnPage();
    await expect(tripDepartureDatePage.errorSummary()).toContainText(
      'Date you left for your trip must be today or in the past'
    );
    await tripDepartureDatePage.expectNoAccessibilityViolations();
    expect((await catchRecordingDb.findRecord(reference))?.trip).not.toHaveProperty('dateStarted');
  });

  // FINDING (catch-recording): POST /v1/catch-records only checks catch-record.create on any vessel, then
  // validates the vessel against reference-data's full list, so a Skipper-only vessel can be used.
  // Remove fixme once vessel-scoped authorisation is enforced on draft creation.
  test.fixme('a vessel the user only skippers cannot be used to start a record', async ({
    catchRecordingDb,
    page,
    selectVesselPage
  }) => {
    const recordsBefore = await catchRecordingDb.catchRecords.countDocuments({ 'vessel.id': skipperOnlyVessel.id });

    await page.goto('/select-vessel');
    await selectVesselPage.selectVessel(skipperOnlyVessel.name);
    await selectVesselPage.clickSaveAndContinue();

    await expect(selectVesselPage.mainContent()).toContainText(/permission|cannot|not allowed/i);
    expect(await catchRecordingDb.catchRecords.countDocuments({ 'vessel.id': skipperOnlyVessel.id })).toBe(
      recordsBefore
    );
  });
});
