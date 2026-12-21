/**
 * Frontend <-> reference-data service <-> S3, with real token validation and role lookup:
 * the vessels a signed-in user can choose are exactly the ones seeded into S3.
 *
 * @since 2026-12-13
 */
import { expect, test } from '../../../fixtures/integrationFixture';
import { seededReferenceData } from '../../../test-data/integrationData';

test.describe('Reference data', { tag: '@integration' }, () => {
  test('signed-in user sees the seeded vessels on the select vessel page', async ({ page, selectVesselPage }) => {
    const expectedVesselNames = seededReferenceData
      .vessels()
      .filter((vessel) => vessel.status === 'active')
      .map((vessel) => vessel.name);
    expect(expectedVesselNames.length).toBeGreaterThan(0);

    await test.step('Given I am signed in and open the select vessel page', async () => {
      await page.goto('/select-vessel');
      await selectVesselPage.expectOnPage();
    });

    await test.step('Then every seeded vessel is offered, and nothing else', async () => {
      await expect(selectVesselPage.vesselRadios()).toHaveCount(expectedVesselNames.length);
      for (const name of expectedVesselNames) {
        await expect(selectVesselPage.vesselRadio(name)).toBeVisible();
      }
    });

    await test.step('And the page has no accessibility violations', async () => {
      await selectVesselPage.expectNoAccessibilityViolations();
    });
  });
});
