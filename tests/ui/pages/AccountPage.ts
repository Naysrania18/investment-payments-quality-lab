import type { Locator, Page } from '@playwright/test';

export class AccountPage {
  readonly heading: Locator;
  readonly transferLink: Locator;
  readonly signOut: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Your accounts' });
    this.transferLink = page.getByRole('link', { name: 'Make a transfer' });
    this.signOut = page.getByRole('button', { name: 'Sign out' });
  }

  balanceOf(accountId: string) { return this.page.getByTestId(`balance-${accountId}`); }

  async goto() { await this.page.goto('/account.html'); }
}
