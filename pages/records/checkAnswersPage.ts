import { type Locator } from '@playwright/test';
import { BasePage, escapeRegExp } from '../shared/basePage';

/**
 * Review a catch record before submission.
 * Check summary details, change answers, read the declaration warning and submit the record.
 *
 * @author Randhir Patel
 * @since 2026-09-30
 */
export class CheckAnswersPage extends BasePage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', { name: this.t('checkAnswers.heading'), exact: true });

  // Shown instead of "Check your details" when reviewing changes to a submitted record
  public readonly amendmentHeading = (vesselName: string): Locator =>
    this.page.getByRole('heading', { level: 1, name: this.t('checkAnswers.amendmentHeading', { vesselName }) });

  public readonly summaryRow = (key: string): Locator => this.summaryRowIn(this.mainContent(), key);

  public readonly summaryValue = (key: string): Locator => this.summaryValueIn(this.mainContent(), key);

  public readonly changeLink = (key: string): Locator => this.summaryRow(key).locator('.govuk-summary-list__actions a');

  public readonly changeLinks = (): Locator => this.mainContent().locator('.govuk-summary-list__actions a');

  // Accessible names add hidden context, e.g. "Change Change Date returned"; getByRole matches substrings
  public readonly changeLinkNamed = (accessibleName: string): Locator =>
    this.page.getByRole('link', { name: accessibleName });

  public readonly sectionHeading = (name: string): Locator =>
    this.page.getByRole('heading', { level: 2, name, exact: true });

  public readonly gearSection = (gearName: string): Locator =>
    this.page.getByRole('region', { name: gearName, exact: true });

  public readonly gearSummaryValue = (gearName: string, key: string): Locator =>
    this.summaryValueIn(this.gearSection(gearName), key);

  public readonly gearSummaryChangeLink = (gearName: string, key: string): Locator =>
    this.summaryRowIn(this.gearSection(gearName), key).locator('.govuk-summary-list__actions a');

  // Multi-gear summaries append ", caught with <gear>" to the species region heading; filter by gear in the change link
  public readonly speciesSection = (speciesName: string, gearName: string): Locator =>
    this.page.getByRole('region', { name: new RegExp(`^${escapeRegExp(speciesName)}(?:\\s*,|$)`) }).filter({
      has: this.page.getByRole('link', {
        name: new RegExp(
          `^${escapeRegExp(this.t('checkAnswers.changeWeightPrefix'))} .* ${escapeRegExp(this.t('checkAnswers.changeWeightForConnector'))} ${escapeRegExp(speciesName)}, ${escapeRegExp(gearName)}$`
        )
      })
    });

  public readonly speciesSummaryValue = (speciesName: string, gearName: string, key: string): Locator =>
    this.summaryValueIn(this.speciesSection(speciesName, gearName), key);

  public readonly speciesSummaryChangeLink = (speciesName: string, gearName: string, key: string): Locator =>
    this.summaryRowIn(this.speciesSection(speciesName, gearName), key).locator('.govuk-summary-list__actions a');

  public readonly notLandedSummary = (): Locator =>
    this.page.locator('.govuk-summary-list').filter({
      has: this.page.locator('.govuk-summary-list__key', { hasText: this.t('checkAnswers.notLandedSummaryKey') })
    });

  public readonly notLandedValue = (key: string): Locator => this.summaryValueIn(this.notLandedSummary(), key);

  public readonly declarationWarning = (): Locator => this.page.locator('.govuk-warning-text');

  public readonly declarationCheckbox = (): Locator => this.page.locator('#confirmAccurate');

  public readonly submitButton = (): Locator =>
    this.page.getByRole('button', { name: this.t('checkAnswers.acceptAndSubmit') });

  async getSummaryValueText(key: string): Promise<string> {
    return this.textOf(this.summaryValue(key));
  }

  async clickChangeLinkFor(key: string) {
    await this.changeLink(key).click();
  }

  async clickAcceptAndSubmit() {
    if (await this.declarationCheckbox().isVisible()) {
      await this.declarationCheckbox().check();
    }
    await this.submitButton().click();
  }

  async failNextSubmission(): Promise<void> {
    await this.page.route('**/check-answers*', async (route) => {
      if (route.request().method() === 'POST') {
        await route.fulfill({ status: 500, body: 'Service unavailable' });
        return;
      }
      await route.continue();
    });
  }
}
