/**
 * A fisher recording a catch on the web service sees the ICES Statistical sub-rectangle map open around the
 * declared departure port with at least the 9 nearest sub-rectangles, can zoom and pan the map, and can select
 * the sea-based sub-rectangle where the majority of the catch was caught.
 * Sub-rectangle selection is covered in selectSubrectangle.spec.ts.
 *
 * @author Randhir Patel
 * @since 2026-11-16
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type MapLabel } from '../../../pages/statistical-area/statisticalAreaPage';
import { type Favourites, noFavourites } from '../helpers/catchRecordFlow';
import { requireDefined } from '../helpers/mapFlow';
import { ports, gears, catchSpecies, areas, errorMessages } from '../../../test-data/testData';

type ViewportSize = { width: number; height: number };
type PanScenario = { scenario: string; direction: string; dragStep: string; offsetX: number; offsetY: number };

const mapSignInOptions = {
  requiredCredentialsMessage: 'CATCH_RECORDING_EMAIL and CATCH_RECORDING_PASSWORD are required for map UI tests'
};
const minimumSubrectangles = 9;
const zoomInClicks = 8;
const panZoomInClicks = 2;
const largerScreen: ViewportSize = { width: 1600, height: 1000 };
const narrowScreen: ViewportSize = { width: 700, height: 900 };

const panScenarios: PanScenario[] = [
  {
    scenario: 'Pan Left and Right',
    direction: 'left',
    dragStep: 'The user drags the map left or right',
    offsetX: -60,
    offsetY: 0
  },
  {
    scenario: 'Pan Left and Right',
    direction: 'right',
    dragStep: 'The user drags the map left or right',
    offsetX: 60,
    offsetY: 0
  },
  {
    scenario: 'Pan Up and Down',
    direction: 'up',
    dragStep: 'The user drags the map up or down',
    offsetX: 0,
    offsetY: -60
  },
  {
    scenario: 'Pan Up and Down',
    direction: 'down',
    dragStep: 'The user drags the map up or down',
    offsetX: 0,
    offsetY: 60
  }
];

// Departure and return ports the journey saves as favourites; removed after each test unless already saved
const absentFavourites: Favourites = { ...noFavourites, ports: [ports.first, ports.third] };
// Gear and species favourites saved for the test and removed afterwards unless already saved
const testFavourites: Favourites = {
  ...noFavourites,
  gears: [gears.setLonglines.name],
  species: [catchSpecies.cod.name]
};

test.describe('ICES statistical sub-rectangle map', () => {
  test.use({ testFavourites, absentFavourites });

  // Requesting createdRecords signs in and restores the favourites and drafts after each test
  test.beforeEach(async ({ createdRecords }) => {
    void createdRecords;
  });

  test(
    'Displays at least nine sub-rectangles around the declared departure port when the map opens',
    {
      tag: ['@ui', '@smoke', '@statisticalAreaMap'],
      annotation: [
        { type: 'Scenario', description: 'AREA-01: Catch area question names the gear' },
        { type: 'Scenario', description: 'AREA-02: Map opens around my departure port' },
        { type: 'Scenario', description: 'DEP-13: The port I set off from centres the catch area map' }
      ]
    },
    async ({ mapFlow, statisticalAreaPage }) => {
      await test.step('The user opens the ICES Statistical sub-rectangle web map around the departure port', async () => {
        await mapFlow.openMap(ports.third);
      });

      await test.step('The map is positioned around the declared departure port', async () => {
        await expect(statisticalAreaPage.mapRegion(), 'Map region to have attribute').toHaveAttribute(
          'data-departure-port',
          ports.third
        );
      });

      await test.step('At least the 9 nearest relevant sub-rectangles are displayed', async () => {
        await expect
          .poll(() => statisticalAreaPage.readMapSubrectangleCount())
          .toBeGreaterThanOrEqual(minimumSubrectangles);
      });
    }
  );

  test(
    'Displays more than nine sub-rectangles when zoomed out on a larger screen',
    {
      tag: ['@ui', '@regression', '@statisticalAreaMap'],
      annotation: { type: 'Scenario', description: 'AREA-04: I can zoom in and out of the map' }
    },
    async ({ mapFlow, statisticalAreaPage }) => {
      await test.step('The map is opened on a larger supported screen', async () => {
        await statisticalAreaPage.setViewportSize(largerScreen.width, largerScreen.height);
        await mapFlow.openMap();
      });

      await test.step('The visible map area can accommodate more than 9 sub-rectangles', async () => {
        await statisticalAreaPage.zoomOutButton().click();
      });

      await test.step('The display is not restricted to exactly 9', async () => {
        await expect(statisticalAreaPage.mapCanvas(), 'Map canvas to be visible').toBeVisible();
        const resizedBounds = await statisticalAreaPage.mapCanvas().boundingBox();
        expect(resizedBounds?.width, 'Width to be greater than').toBeGreaterThan(0);
        expect(resizedBounds?.height, 'Height to be greater than').toBeGreaterThan(0);
        await expect.poll(() => statisticalAreaPage.readMapSubrectangleCount()).toBeGreaterThan(minimumSubrectangles);
      });
    }
  );

  test(
    'Displays a larger map area when zooming out',
    {
      tag: ['@ui', '@regression', '@statisticalAreaMap'],
      annotation: { type: 'Scenario', description: 'AREA-04: I can zoom in and out of the map' }
    },
    async ({ mapFlow, statisticalAreaPage }) => {
      let initialImage = '';

      await test.step('The map is displaying the initial departure-port area', async () => {
        await mapFlow.openMap();
        initialImage = await statisticalAreaPage.canvasFingerprint();
      });

      await test.step('The user zooms out', async () => {
        await statisticalAreaPage.zoomOutButton().click();
      });

      await test.step('A larger geographical area is displayed', async () => {
        await expect.poll(() => statisticalAreaPage.canvasFingerprint()).not.toBe(initialImage);
      });

      await test.step('Additional relevant sub-rectangles within the visible area are displayed', async () => {
        await expect(statisticalAreaPage.mapCanvas(), 'Map canvas to be visible').toBeVisible();
        await expect.poll(() => statisticalAreaPage.readMapSubrectangleCount()).toBeGreaterThan(0);
      });
    }
  );

  test(
    'Displays fewer sub-rectangles when zooming in',
    {
      tag: ['@ui', '@regression', '@statisticalAreaMap'],
      annotation: { type: 'Scenario', description: 'AREA-04: I can zoom in and out of the map' }
    },
    async ({ mapFlow, statisticalAreaPage }) => {
      let visibleImage = '';
      let visibleCount = 0;

      await test.step('Multiple sub-rectangles are visible', async () => {
        await mapFlow.openMap();
        const initialImage = await statisticalAreaPage.canvasFingerprint();
        await statisticalAreaPage.zoomOutButton().click();
        await expect.poll(() => statisticalAreaPage.canvasFingerprint()).not.toBe(initialImage);
        visibleImage = await statisticalAreaPage.canvasFingerprint();
        visibleCount = await statisticalAreaPage.readMapSubrectangleCount();
      });

      await test.step('The user zooms in', async () => {
        for (let zoom = 0; zoom < zoomInClicks; zoom++) {
          await statisticalAreaPage.zoomInButton().click();
        }
      });

      await test.step('A smaller geographical area is displayed', async () => {
        await expect.poll(() => statisticalAreaPage.canvasFingerprint()).not.toBe(visibleImage);
      });

      await test.step('The number of visible sub-rectangles may decrease according to the visible area', async () => {
        await expect.poll(() => statisticalAreaPage.readMapSubrectangleCount()).toBeLessThan(visibleCount);
      });
    }
  );

  for (const pan of panScenarios) {
    test(
      `Updates the visible map when panned ${pan.direction}`,
      {
        tag: ['@ui', '@regression', '@statisticalAreaMap'],
        annotation: { type: 'Scenario', description: 'AREA-05: I can move the map' }
      },
      async ({ mapFlow, statisticalAreaPage }) => {
        let initialImage = '';

        await test.step('The web map is displayed', async () => {
          await mapFlow.openMap();
          for (let zoom = 0; zoom < panZoomInClicks; zoom++) {
            await statisticalAreaPage.zoomInButton().click();
          }
          initialImage = await statisticalAreaPage.canvasFingerprint();
        });

        await test.step(pan.dragStep, async () => {
          await statisticalAreaPage.dragMap(pan.offsetX, pan.offsetY);
        });

        await test.step('The map moves in the selected direction', async () => {
          await expect.poll(() => statisticalAreaPage.canvasFingerprint()).not.toBe(initialImage);
        });

        await test.step('The coastline and sub-rectangles visible within the new map area are displayed', async () => {
          await expect(statisticalAreaPage.mapCanvas(), 'Map canvas to be visible').toBeVisible();
          await expect.poll(() => statisticalAreaPage.readMapSubrectangleCount()).toBeGreaterThan(0);
        });
      }
    );
  }

  test(
    'Redirects to port entry when the map opens without a declared departure port',
    {
      tag: ['@ui', '@regression', '@statisticalAreaMap'],
      annotation: { type: 'Scenario', description: 'AREA-22: Map without a departure port' }
    },
    async ({ navigationFlow, mapFlow, statisticalAreaPage, addPortPage }) => {
      await test.step('No departure port has been declared for the trip', async () => {
        await navigationFlow.signIn(mapSignInOptions);
      });

      await test.step('The user attempts to open the ICES Statistical sub-rectangle map', async () => {
        await mapFlow.openMapWithoutDeparturePort();
      });

      await test.step('The system does not calculate or display the nearest 9 sub-rectangles', async () => {
        await expect(statisticalAreaPage.mapRegion(), 'Map region to have count').toHaveCount(0);
      });

      await test.step('The user is directed to provide or select a departure port before continuing', async () => {
        await addPortPage.expectOnPage();
      });
    }
  );

  test(
    'Displays an error and allows retrying when map data cannot be loaded',
    {
      tag: ['@ui', '@regression', '@statisticalAreaMap'],
      annotation: { type: 'Scenario', description: 'AREA-21: Map cannot be loaded' }
    },
    async ({ navigationFlow, statisticalAreaPage, mapFlow }) => {
      await test.step('The user opens the web map', async () => {
        await navigationFlow.signIn(mapSignInOptions);
        await navigationFlow.startCatchRecord();
        await navigationFlow.selectDepartureAndReturnPorts(ports.third);
      });

      await test.step('The required map or reference data cannot be loaded', async () => {
        await mapFlow.failFirstSubrectanglesRequest();
        await mapFlow.installCanvasProbe();
        await navigationFlow.selectGearForMap();
      });

      await test.step('The system displays a clear error message', async () => {
        await expect(statisticalAreaPage.mapError(), 'Map error to be visible').toBeVisible();
        await expect(
          statisticalAreaPage.mapError(),
          `Map error to contain text ${errorMessages.map.loadFailed}`
        ).toContainText(errorMessages.map.loadFailed);
      });

      await test.step('The user is not allowed to submit an unverified map selection', async () => {
        await expect(statisticalAreaPage.selectedAreaInput(), 'Selected area input to be disabled').toBeDisabled();
        await expect(statisticalAreaPage.mapCanvas(), 'Map canvas to have attribute').toHaveAttribute('hidden', '');
      });

      await test.step('The user is given an option to retry', async () => {
        await expect(statisticalAreaPage.otherButton(), 'Other button remains available on map failure').toBeEnabled();
        await statisticalAreaPage.retryButton().click();
        await expect(statisticalAreaPage.mapCanvas(), 'Map canvas to be visible').toBeVisible();
        await expect(statisticalAreaPage.mapError(), 'Map error to be hidden').toBeHidden();
        await expect
          .poll(() => statisticalAreaPage.readMapSubrectangleCount())
          .toBeGreaterThanOrEqual(minimumSubrectangles);
      });
    }
  );

  test(
    'Replaces the prior selection when another sub-rectangle is selected',
    {
      tag: ['@ui', '@regression', '@statisticalAreaMap'],
      annotation: { type: 'Scenario', description: 'AREA-09: Choosing another sub-rectangle replaces my choice' }
    },
    async ({ mapFlow, navigationFlow, statisticalAreaPage, speciesSelectionPage }) => {
      let first: MapLabel | undefined;
      let second: MapLabel | undefined;

      await test.step('The user has selected a sub-rectangle on the map', async () => {
        await mapFlow.openMap();
        const initialLabels = await statisticalAreaPage.readMapLabels();
        const middleIndex = Math.floor(initialLabels.length / 2);
        first = requireDefined(initialLabels[middleIndex], 'At least two visible sub-rectangles are required');
        second = requireDefined(
          initialLabels[middleIndex + 1] ?? initialLabels[middleIndex - 1],
          'At least two visible sub-rectangles are required'
        );
        await statisticalAreaPage.clickMapLabel(first);
        await speciesSelectionPage.expectOnPage();
      });

      await test.step('The user returns to the map', async () => {
        await navigationFlow.returnToMap();
      });

      await test.step('The prior selection is shown on the map', async () => {
        const { code } = requireDefined(first, 'No first sub-rectangle was chosen');
        await expect(statisticalAreaPage.mapRegion(), 'Map region to have attribute').toHaveAttribute(
          'data-selected-area',
          code
        );
        await expect
          .poll(() => statisticalAreaPage.readMapSubrectangleCount())
          .toBeGreaterThanOrEqual(minimumSubrectangles);
      });

      await test.step('The user selects a different sub-rectangle', async () => {
        const { code } = requireDefined(second, 'No second sub-rectangle was chosen');
        const currentLabels = await statisticalAreaPage.readMapLabels();
        const replacement = requireDefined(
          currentLabels.find((label) => label.code === code),
          'The second sub-rectangle is not visible after revisiting the map'
        );
        await statisticalAreaPage.clickMapLabel(replacement);
        await speciesSelectionPage.expectOnPage();
      });

      await test.step('Only the new sub-rectangle is stored as the selection', async () => {
        const { code } = requireDefined(second, 'No second sub-rectangle was chosen');
        await navigationFlow.returnToMap();
        await expect(statisticalAreaPage.mapRegion(), 'Map region to have attribute').toHaveAttribute(
          'data-selected-area',
          code
        );
        await expect(statisticalAreaPage.selectedAreaInput(), 'Selected area input to have count').toHaveCount(1);
      });

      await test.step('The new selection is highlighted on the map', async () => {
        await expect.poll(() => statisticalAreaPage.readSelectedGridCount()).toBeGreaterThan(0);
      });
    }
  );

  test(
    'Keeps the map and controls visible when the browser is resized to a narrow width',
    {
      tag: ['@ui', '@regression', '@statisticalAreaMap'],
      annotation: { type: 'Scenario', description: 'AREA-26: Map works on a small screen' }
    },
    async ({ mapFlow, statisticalAreaPage }) => {
      await test.step('The web map is opened in a narrow viewport', async () => {
        await statisticalAreaPage.setViewportSize(narrowScreen.width, narrowScreen.height);
        await mapFlow.openMap();
      });

      await test.step('The map is displayed within the narrow viewport', async () => {
        await expect(statisticalAreaPage.mapCanvas(), 'Map canvas to be visible').toBeVisible();
        const bounds = await statisticalAreaPage.mapCanvas().boundingBox();
        expect(bounds?.width, 'Width to be greater than').toBeGreaterThan(0);
        expect(bounds?.height, 'Height to be greater than').toBeGreaterThan(0);
      });

      await test.step('The zoom controls remain visible', async () => {
        await expect(statisticalAreaPage.zoomInButton(), 'Zoom in button to be visible').toBeVisible();
        await expect(statisticalAreaPage.zoomOutButton(), 'Zoom out button to be visible').toBeVisible();
      });

      await test.step('At least 9 sub-rectangles are displayed', async () => {
        await expect
          .poll(() => statisticalAreaPage.readMapSubrectangleCount())
          .toBeGreaterThanOrEqual(minimumSubrectangles);
      });
    }
  );

  test(
    'Reinitialises the map without losing the departure port when the page is refreshed',
    {
      tag: ['@ui', '@regression', '@statisticalAreaMap'],
      annotation: { type: 'Scenario', description: 'AREA-18: My area is kept when I return to the question' }
    },
    async ({ mapFlow, statisticalAreaPage }) => {
      let portName = '';

      await test.step('The web map is displayed for the declared departure port', async () => {
        portName = await mapFlow.openMap();
      });

      await test.step('The user refreshes the map page', async () => {
        await statisticalAreaPage.reload();
      });

      await test.step('The map is reinitialised', async () => {
        await expect(statisticalAreaPage.pageHeading(), 'Page heading to be visible').toBeVisible();
        await expect(statisticalAreaPage.mapCanvas(), 'Map canvas to be visible').toBeVisible();
        await expect
          .poll(() => statisticalAreaPage.readMapSubrectangleCount())
          .toBeGreaterThanOrEqual(minimumSubrectangles);
      });

      await test.step('The declared departure port is retained', async () => {
        await expect(statisticalAreaPage.mapRegion(), 'Map region to have attribute').toHaveAttribute(
          'data-departure-port',
          portName
        );
      });
    }
  );

  test(
    'Displays labelled zoom controls and updates the map when zoom is activated by keyboard',
    {
      tag: ['@ui', '@regression', '@statisticalAreaMap'],
      annotation: { type: 'Scenario', description: 'AREA-06: I can use the map with a keyboard' }
    },
    async ({ mapFlow, statisticalAreaPage }) => {
      let initialImage = '';

      await test.step('The web map is displayed', async () => {
        await mapFlow.openMap();
        initialImage = await statisticalAreaPage.canvasFingerprint();
      });

      await test.step('The zoom controls are labelled "Zoom in" and "Zoom out"', async () => {
        await expect(
          statisticalAreaPage.zoomInButton(),
          `Zoom in button to have accessible name ${areas.mapControls.zoomIn}`
        ).toHaveAccessibleName(areas.mapControls.zoomIn);
        await expect(
          statisticalAreaPage.zoomOutButton(),
          `Zoom out button to have accessible name ${areas.mapControls.zoomOut}`
        ).toHaveAccessibleName(areas.mapControls.zoomOut);
      });

      await test.step('The user activates "Zoom in" using the keyboard', async () => {
        await statisticalAreaPage.zoomInButton().focus();
        await statisticalAreaPage.pressKey('Enter');
      });

      await test.step('The visible map area is updated', async () => {
        await expect.poll(() => statisticalAreaPage.canvasFingerprint()).not.toBe(initialImage);
      });

      await test.step('The user can reach "Other" using the keyboard', async () => {
        await statisticalAreaPage.tabUntilFocused(statisticalAreaPage.otherButton(), 10);
      });
    }
  );

  test(
    'Back from catch area map returns to gear selection with gear selected and works at 320px width',
    {
      tag: ['@ui', '@regression', '@statisticalAreaMap'],
      annotation: [
        { type: 'Scenario', description: 'AREA-23: Back returns me to the gear question' },
        { type: 'Scenario', description: 'AREA-26: Map works on a small screen' }
      ]
    },
    async ({ mapFlow, statisticalAreaPage, gearSelectionPage }) => {
      await test.step('The map opens at 320px mobile width without horizontal overflow', async () => {
        await statisticalAreaPage.setMobileViewport();
        await mapFlow.openMap();
        await expect(statisticalAreaPage.mapCanvas(), 'Map canvas to be visible').toBeVisible();
        await expect(statisticalAreaPage.zoomInButton(), 'Zoom in button to be visible').toBeVisible();
        await expect(statisticalAreaPage.zoomOutButton(), 'Zoom out button to be visible').toBeVisible();
        await expect(statisticalAreaPage.otherButton(), 'Other button to be visible').toBeVisible();
        await statisticalAreaPage.expectNoHorizontalOverflow();
      });

      await test.step('Selecting Back returns to gear selection with the chosen gear kept', async () => {
        await statisticalAreaPage.common.backLink().click();
        await gearSelectionPage.expectOnPage();
        await expect(
          gearSelectionPage.gearCheckbox(gears.setLonglines.name),
          'Selected gear to remain checked'
        ).toBeChecked();
      });
    }
  );
});
