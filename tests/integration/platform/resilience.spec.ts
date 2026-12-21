/**
 * Backend failures against the real stack: with a backend stopped or unresponsive the frontend shows an
 * error page instead of crashing, and recovers once the backend is back.
 * Runs in its own project after every other integration test because it stops and restarts containers.
 *
 * @since 2026-12-13
 */
import { expect, test } from '../../../fixtures/integrationFixture';
import { integrationData } from '../../../test-data/integrationData';
import { stackService } from '../support/stack';

const { ownedVessel } = integrationData;

test.describe.configure({ mode: 'serial', timeout: 180_000 });

test.describe('Resilience', { tag: ['@integration', '@resilience'] }, () => {
  test('catch-recording stopped: records page shows an error, then recovers', async ({ page, recordsPage }) => {
    stackService.stop('catch-recording');
    try {
      const response = await page.goto('/records');
      expect(response?.status()).toBe(503);
    } finally {
      stackService.start('catch-recording');
    }
    await page.goto('/records');
    await recordsPage.expectOnPage();
  });

  test('catch-recording not responding: the request times out with an error page', async ({ page, recordsPage }) => {
    stackService.pause('catch-recording');
    try {
      const started = Date.now();
      const response = await page.goto('/records', { timeout: 60_000 });
      expect(response?.status()).toBe(503);
      // CATCH_RECORDING_SERVICE_TIMEOUT_MS defaults to 5000 ms
      expect(Date.now() - started).toBeLessThan(15_000);
    } finally {
      stackService.unpause('catch-recording');
    }
    await page.goto('/records');
    await recordsPage.expectOnPage();
  });

  test('reference-data stopped: vessel selection shows an error, then recovers', async ({ page, selectVesselPage }) => {
    // Restart the frontend so it has no reference data cached in memory
    stackService.stop('reference-data');
    stackService.restart('external-frontend');
    try {
      const response = await page.goto('/select-vessel');
      expect(response?.status()).toBe(503);
    } finally {
      stackService.start('reference-data');
    }
    await page.goto('/select-vessel');
    await selectVesselPage.expectOnPage();
    await expect(selectVesselPage.vesselRadio(ownedVessel.name)).toBeVisible();
  });
});
