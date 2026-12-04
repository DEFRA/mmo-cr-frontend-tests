import { type Locator } from '@playwright/test';
import { PortSelectionPage } from '../shared/basePage';

/**
 * Select the trip's return port.
 *
 * @author Randhir Patel
 * @since 2026-09-30
 */
export class ReturnPortPage extends PortSelectionPage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', { name: this.t('ports.returnSelectHeading') });
}
