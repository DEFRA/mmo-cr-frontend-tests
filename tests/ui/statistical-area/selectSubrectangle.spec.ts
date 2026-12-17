/**
 * A fisher recording a catch on the web service can select a sea-based ICES Statistical sub-rectangle on the map,
 * sees it highlighted and retained, and has it stored against the catch record. Land-only sub-rectangles are not
 * selectable.
 *
 * @author Randhir Patel
 * @since 2026-11-16
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type MapLabel } from '../../../pages/statistical-area/statisticalAreaPage';
import { type LandFeature, MapFlow, requireDefined, type SubrectangleReference } from '../helpers/mapFlow';
import { type Favourites, noFavourites } from '../helpers/catchRecordFlow';
import { ports, gears, catchSpecies, checkAnswers } from '../../../test-data/testData';

const minimumSubrectangles = 9;

// Departure and return ports the journey saves as favourites; removed after each test unless already saved
const absentFavourites: Favourites = { ...noFavourites, ports: [ports.first, ports.third] };
// Gear and species favourites saved for the test and removed afterwards unless already saved
const testFavourites: Favourites = {
  ...noFavourites,
  gears: [gears.setLonglines.name],
  species: [catchSpecies.cod.name]
};

test.describe('ICES statistical sub-rectangle selection', () => {
  test.use({ testFavourites, absentFavourites });

  // Requesting createdRecords signs in and restores the favourites and drafts after each test
  test.beforeEach(async ({ createdRecords }) => {
    void createdRecords;
  });

  for (const seaCoverage of [
    {
      title: 'Displays and saves a selectable sub-rectangle when it partially overlaps the sea',
      tag: '@regression' as const,
      stepLabel: 'An ICES Statistical sub-rectangle is partially over the sea',
      missingMessage: 'No partially sea-based sub-rectangle is visible',
      matchesCoverage: (subrectangle: SubrectangleReference, land: LandFeature[]) =>
        MapFlow.isPartiallySeaBased(subrectangle, land)
    },
    {
      title: 'Displays and saves a selectable sub-rectangle when it is wholly over the sea',
      tag: '@smoke' as const,
      stepLabel: 'An ICES Statistical sub-rectangle is wholly over the sea',
      missingMessage: 'No wholly sea-based sub-rectangle is visible',
      matchesCoverage: (subrectangle: SubrectangleReference, land: LandFeature[]) =>
        MapFlow.isWhollySeaBased(subrectangle, land)
    }
  ]) {
    test(
      seaCoverage.title,
      {
        tag: ['@ui', seaCoverage.tag, '@statisticalAreaMap'],
        annotation: { type: 'Scenario', description: 'AREA-07: I can choose a sub-rectangle at sea' }
      },
      async ({ mapFlow, navigationFlow, statisticalAreaPage, speciesSelectionPage }) => {
        let label: MapLabel | undefined;

        await test.step(seaCoverage.stepLabel, async () => {
          await mapFlow.openMap();
          const [subrectangles, land] = await Promise.all([mapFlow.fetchSubrectangles(), mapFlow.fetchLandFeatures()]);
          const maxZoomOutAttempts = 3;
          for (let attempt = 0; attempt <= maxZoomOutAttempts; attempt++) {
            const visibleLabels = await statisticalAreaPage.filterClickableLabels(
              await statisticalAreaPage.readMapLabels()
            );
            const visibleByCode = new Map(visibleLabels.map((entry) => [entry.code, entry]));
            const match = subrectangles.find(
              (subrectangle) =>
                subrectangle.overlapsSea &&
                visibleByCode.has(subrectangle.subCode) &&
                seaCoverage.matchesCoverage(subrectangle, land)
            );
            label = match ? visibleByCode.get(match.subCode) : undefined;
            if (label || attempt === maxZoomOutAttempts) break;

            const beforeZoom = await statisticalAreaPage.canvasFingerprint();
            await statisticalAreaPage.zoomOutButton().click();
            await expect.poll(() => statisticalAreaPage.canvasFingerprint()).not.toBe(beforeZoom);
          }
        });

        await test.step('The sub-rectangle is displayed', async () => {
          expect(label, seaCoverage.missingMessage).toBeDefined();
        });

        await test.step('The user can select it', async () => {
          const target = requireDefined(label, seaCoverage.missingMessage);
          await statisticalAreaPage.clickMapLabel(target);
          await speciesSelectionPage.expectOnPage();
          await navigationFlow.returnToMap();
          await expect(statisticalAreaPage.mapRegion(), 'Map region to have attribute').toHaveAttribute(
            'data-selected-area',
            target.code
          );
        });
      }
    );
  }

  test(
    'Excludes sub-rectangles from selection when they are entirely on land',
    {
      tag: ['@ui', '@regression', '@statisticalAreaMap'],
      annotation: { type: 'Scenario', description: 'AREA-08: Sub-rectangles entirely on land cannot be chosen' }
    },
    async ({ mapFlow, statisticalAreaPage }) => {
      let seaCodes = new Set<string>();
      let landOnlyCodes = new Set<string>();
      let visibleCodes: string[] = [];

      await test.step('An ICES Statistical sub-rectangle is located entirely on land', async () => {
        await mapFlow.openMap();
        const subrectangles = await mapFlow.fetchSubrectangles();
        seaCodes = new Set(subrectangles.filter(({ overlapsSea }) => overlapsSea).map(({ subCode }) => subCode));
        landOnlyCodes = new Set(subrectangles.filter(({ overlapsSea }) => !overlapsSea).map(({ subCode }) => subCode));
      });

      await test.step('The relevant geographical area is displayed', async () => {
        visibleCodes = (await statisticalAreaPage.readMapLabels()).map(({ code }) => code);
      });

      await test.step('Land-only sub-rectangles are neither shown nor selectable', async () => {
        expect(
          await statisticalAreaPage.readMapSubrectangleCount(),
          `Read map subrectangle count to be greater than or equal ${minimumSubrectangles}`
        ).toBeGreaterThanOrEqual(minimumSubrectangles);
        for (const code of visibleCodes) {
          expect(seaCodes.has(code), `${code} should overlap the sea`).toBeTruthy();
          expect(landOnlyCodes.has(code), `${code} is land-only and should not be selectable`).toBeFalsy();
        }
      });
    }
  );

  test(
    'Highlights and retains a sub-rectangle when it is selected',
    {
      tag: ['@ui', '@regression', '@statisticalAreaMap'],
      annotation: [
        { type: 'Scenario', description: 'AREA-07: I can choose a sub-rectangle at sea' },
        { type: 'Scenario', description: 'AREA-18: My area is kept when I return to the question' }
      ]
    },
    async ({ mapFlow, navigationFlow, statisticalAreaPage, speciesSelectionPage }) => {
      let label: MapLabel | undefined;

      await test.step('A selectable ICES Statistical sub-rectangle is displayed', async () => {
        await mapFlow.openMap();
        const visibleLabels = await statisticalAreaPage.readMapLabels();
        label = requireDefined(
          visibleLabels[Math.floor(visibleLabels.length / 2)],
          'No visible ICES sub-rectangle is available to select'
        );
      });

      await test.step('The user selects it', async () => {
        await statisticalAreaPage.clickMapLabel(requireDefined(label, 'No sub-rectangle was chosen'));
        await speciesSelectionPage.expectOnPage();
      });

      await test.step('The selected sub-rectangle is clearly highlighted', async () => {
        await navigationFlow.returnToMap();
        await expect.poll(() => statisticalAreaPage.readSelectedGridCount()).toBeGreaterThan(0);
      });

      await test.step('Its identifier is captured for the fishing activity', async () => {
        const { code } = requireDefined(label, 'No sub-rectangle was chosen');
        await expect(statisticalAreaPage.mapRegion(), 'Map region to have attribute').toHaveAttribute(
          'data-selected-area',
          code
        );
      });
    }
  );

  test(
    'Stores the selected sub-rectangle against the catch record when continuing',
    {
      tag: ['@ui', '@regression', '@statisticalAreaMap'],
      annotation: { type: 'Scenario', description: 'AREA-10: Continuing saves the area and moves to species' }
    },
    async ({ catchRecordFlow, mapFlow, statisticalAreaPage, checkAnswersPage, speciesSelectionPage }) => {
      let label: MapLabel | undefined;

      await test.step('The user has selected a valid ICES Statistical sub-rectangle', async () => {
        await mapFlow.openMap();
        const visibleLabels = await statisticalAreaPage.readMapLabels();
        label = requireDefined(
          visibleLabels[Math.floor(visibleLabels.length / 2)],
          'No visible ICES sub-rectangle is available to select'
        );
      });

      await test.step('The user saves and continues to review', async () => {
        const target = requireDefined(label, 'No sub-rectangle was chosen');
        await statisticalAreaPage.clickMapLabel(target);
        await speciesSelectionPage.expectOnPage();
        await catchRecordFlow.completeSpeciesToReview([catchSpecies.cod]);
        expect(
          await checkAnswersPage.getSummaryValueText(checkAnswers.summaryKeys.statisticalSubArea),
          `Get summary value text to contain ${target.code}`
        ).toContain(target.code);
      });
    }
  );
});
