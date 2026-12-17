import { type Locator } from '@playwright/test';
import { BasePage, escapeRegExp } from '../shared/basePage';

/**
 * View and manage catch records (the signed-in home page linked from the "Home" menu item).
 * Display the records list, pagination, help sections and actions to create a new record.
 *
 * @author Randhir Patel
 * @since 2026-09-03
 */
export class RecordsPage extends BasePage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', { name: this.t('records.heading'), exact: true });

  public readonly topMenu = {
    home: (): Locator => this.page.getByRole('link', { name: this.t('records.home') }),
    yourAccount: (): Locator => this.page.getByRole('link', { name: this.t('records.yourAccount') }),
    signOutButton: (): Locator => this.page.getByRole('button', { name: this.t('records.signOut') })
  };

  public readonly notificationBanner = (): Locator => this.page.locator('.govuk-notification-banner');

  public readonly createNewRecordButton = (): Locator =>
    this.page.getByRole('button', { name: this.t('records.createNewRecord') });

  public readonly catchRecordsTable = (): Locator => this.page.getByTestId('app-records-table');
  public readonly columnHeaders = (): Locator => this.catchRecordsTable().getByRole('columnheader');

  // Data rows contain cells; the header row only contains column headers
  public readonly recordRows = (): Locator =>
    this.catchRecordsTable()
      .getByRole('row')
      .filter({ has: this.page.getByRole('cell') });

  public readonly draftRecordRows = (): Locator =>
    this.recordRows().filter({
      has: this.page.locator('.app-records-status', {
        hasText: new RegExp(`^\\s*${escapeRegExp(this.t('recordStatuses.draft'))}\\s*$`)
      })
    });

  // Link text is the trip end date; the reference is appended in a visually hidden span
  public readonly recordLink = (reference: string): Locator =>
    this.recordRows().getByRole('link', { name: new RegExp(escapeRegExp(reference)) });

  public readonly recordRow = (reference: string): Locator =>
    this.recordRows().filter({ has: this.page.getByRole('link', { name: new RegExp(escapeRegExp(reference)) }) });

  public readonly recordStatuses = (): Locator => this.recordRows().locator('.app-records-status');

  public readonly recordStatus = (reference: string): Locator =>
    this.recordRow(reference).locator('.app-records-status');

  public readonly recordCreatedBy = (reference: string): Locator =>
    this.recordRow(reference).getByTestId('app-records-created-by');

  public readonly draftRecordLinks = (): Locator => this.draftRecordRows().getByRole('link');
  public readonly recordRowLinks = (): Locator => this.recordRows().getByRole('link');

  async openRecord(reference: string) {
    await this.recordLink(reference).click();
  }

  async openFirstDraftRecord(): Promise<string> {
    const referenceLink = this.draftRecordRows().first().getByRole('link');
    const linkText = ((await referenceLink.textContent()) ?? '').trim();
    const reference = /\(([^)]+)\)\s*$/.exec(linkText)?.[1] ?? linkText;
    await referenceLink.click();
    return reference;
  }

  public readonly resultsSummary = (): Locator => this.page.getByTestId('app-records-results');
  public readonly pagination = (): Locator => this.page.locator('.govuk-pagination');
  public readonly currentPaginationLink = (): Locator => this.pagination().locator('a[aria-current="page"]');
  // Previous/next controls sit beside the results summary, outside the pagination nav
  public readonly previousPaginationLink = (): Locator => this.page.locator('.app-records-pagination a[rel="prev"]');
  public readonly nextPaginationLink = (): Locator => this.page.locator('.app-records-pagination a[rel="next"]');

  public readonly howToRecordDetails = (): Locator => this.page.locator('.govuk-details');
  public readonly howToRecordSummary = (): Locator => this.page.locator('.govuk-details__summary-text');
  public readonly helpWithCatchRecordingDetails = (): Locator => this.page.locator('#help-with-catch-recording');
  public readonly catchRecordStatusesDetails = (): Locator =>
    this.howToRecordDetails().filter({ has: this.page.getByTestId('app-status-help') });
  public readonly statusHelpItems = (): Locator => this.page.getByTestId('app-status-help');

  async ensureDetailsOpen(details: Locator): Promise<void> {
    if ((await details.getAttribute('open')) === null) {
      await details.locator('summary').click();
    }
  }
}
