import { type Locator } from '@playwright/test';
import { YesNoPage } from '../shared/basePage';

/**
 * Record catch that will not be landed straight away.
 * Select whether any catch will be landed later.
 *
 * @author Randhir Patel
 * @since 2026-09-30
 */
export class CatchNotLandedPage extends YesNoPage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', { name: this.t('catchNotLanded.heading') });

  protected override get yesLabel(): string {
    return this.t('catchNotLanded.yes');
  }

  protected override get noLabel(): string {
    return this.t('catchNotLanded.no');
  }

  async selectCatchNotLanded(notLanded: boolean): Promise<void> {
    await this.selectYesNo(notLanded);
  }
}
