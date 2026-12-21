import { type Locator } from '@playwright/test';
import { YesNoPage } from '../../shared/basePage';

/**
 * Choose whether to add a skipper to a vessel (from Your account).
 *
 * @since 2026-12-13
 */
export class AddSkipperPage extends YesNoPage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', { name: new RegExp(this.t('skippers.addHeading', { vesselName: '.+' })) });

  protected override get yesLabel(): string {
    return this.t('common.yes');
  }

  protected override get noLabel(): string {
    return this.t('common.no');
  }

  async selectAddSkipper(add: boolean): Promise<void> {
    await this.selectYesNo(add);
  }
}
