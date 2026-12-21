/**
 * Statistical area pages against the real reference-data map layers and catch-recording service:
 * the map data served to the browser is the seeded GeoJSON, and the chosen area is saved on the gear.
 *
 * @since 2026-12-13
 */
import { expect, test } from '../../../fixtures/integrationFixture';
import { integrationData, seededReferenceData } from '../../../test-data/integrationData';

const { ownedVessel, port, gears, area } = integrationData;

type FeatureCollection = { features: { properties: Record<string, unknown> }[] };

test.describe('Statistical area', { tag: '@integration' }, () => {
  test('the map data served to the browser is the seeded reference data', async ({ page }) => {
    await page.goto('/records');
    const layer = async (path: string): Promise<FeatureCollection> => {
      const response = await page.request.get(path);
      expect(response.status(), path).toBe(200);
      return (await response.json()) as FeatureCollection;
    };

    const areas = await layer('/map-data/statistical-areas');
    expect(areas.features.map((feature) => feature.properties.sub_code).sort()).toEqual(
      seededReferenceData
        .statisticalAreas()
        .features.map((feature) => feature.properties.sub_code)
        .sort()
    );

    const land = await layer('/map-data/land');
    expect(land.features.map((feature) => feature.properties.name).sort()).toEqual(
      seededReferenceData
        .land()
        .features.map((feature) => feature.properties.name)
        .sort()
    );

    // The ports layer is derived by reference-data from ports that have coordinates
    const ports = await layer('/map-data/ports');
    expect(ports.features.map((feature) => feature.properties.code).sort()).toEqual(
      seededReferenceData
        .ports()
        .filter((seeded) => seeded.coordinate)
        .map((seeded) => seeded.code)
        .sort()
    );
  });

  // FINDING (frontend): reference-data serves the raw ArcGIS feature (OBJECTID, sub_code) but the frontend's item
  // validator requires a feature `id` and `properties.code`, so every lookup is answered with 503.
  // Remove fixme once the frontend accepts the reference-data feature shape.
  test.fixme('a single statistical area is served by its reference id', async ({ page }) => {
    await page.goto('/records');
    const response = await page.request.get(`/map-data/statistical-areas/${area.id}`);
    expect(response.status()).toBe(200);
    expect(((await response.json()) as { properties: Record<string, unknown> }).properties.sub_code).toBe(area.code);
  });

  test.describe('in a catch record', () => {
    test.use({
      testFavourites: { ports: [port], gears: [gears.setGillnet.name], species: [] },
      reuseExistingFavourites: false
    });

    let reference = '';

    test.beforeEach(async ({ catchRecordFlow, createdRecords }) => {
      void createdRecords;
      reference = await catchRecordFlow.startRecord(ownedVessel.name);
      await catchRecordFlow.enterSameDayTrip();
      await catchRecordFlow.selectPorts(port, port);
      await catchRecordFlow.selectGears([{ name: gears.setGillnet.name }]);
    });

    test('an area chosen by code under "Other" is saved on the gear', async ({
      catchRecordingDb,
      speciesSelectionPage,
      statisticalAreaOtherPage,
      statisticalAreaPage
    }) => {
      await statisticalAreaPage.clickOther();
      await statisticalAreaOtherPage.expectOnPage();
      await statisticalAreaOtherPage.expectNoAccessibilityViolations();
      await statisticalAreaOtherPage.searchAndSelectAlternativeArea(area.code);
      await statisticalAreaOtherPage.clickSaveAndContinue();
      await speciesSelectionPage.expectOnPage();

      expect((await catchRecordingDb.findRecord(reference))?.gears).toMatchObject([
        { statisticalArea: { id: area.id, codeSnapshot: area.code, nameSnapshot: area.name } }
      ]);
    });

    test('an unknown area code is rejected and nothing is saved', async ({
      catchRecordingDb,
      statisticalAreaOtherPage,
      statisticalAreaPage
    }) => {
      await statisticalAreaPage.clickOther();
      await statisticalAreaOtherPage.expectOnPage();
      await statisticalAreaOtherPage.typeInAlternativeArea('ZZZZZ');
      await statisticalAreaOtherPage.clickSaveAndContinue();

      await statisticalAreaOtherPage.expectOnPage();
      await expect(statisticalAreaOtherPage.errorSummary()).toBeVisible();
      await statisticalAreaOtherPage.expectNoAccessibilityViolations();
      expect((await catchRecordingDb.findRecord(reference))?.gears).toMatchObject([{ statisticalArea: null }]);
    });
  });
});
