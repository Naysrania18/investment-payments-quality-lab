import type { Locator, Page } from '@playwright/test';

export class TransferPage {
  readonly from: Locator;
  readonly to: Locator;
  readonly amount: Locator;
  readonly submit: Locator;
  readonly status: Locator;
  readonly error: Locator;

  constructor(private readonly page: Page) {
    this.from = page.getByRole('combobox', { name: 'From account' });
    this.to = page.getByRole('textbox', { name: 'To account ID' });
    this.amount = page.getByRole('textbox', { name: 'Amount (USD)' });
    this.submit = page.getByRole('button', { name: /Send transfer|Sending/ });
    this.status = page.getByTestId('transfer-status');
    this.error = page.getByRole('alert');
  }

  async goto() { await this.page.goto('/transfer.html'); }

  async send(fromAccountId: string, toAccountId: string, dollars: string) {
    await this.from.selectOption(fromAccountId);
    await this.to.fill(toAccountId);
    await this.amount.fill(dollars);
    await this.submit.click();
  }
}
