# Copilot instructions: test conventions for this repo

This is a **demo** payments app with fake data. Follow these rules when generating or editing tests.

## Locators
- Use `getByRole` first, then `getByLabel`, then `getByTestId`. Never `page.locator()` with CSS or XPath (ESLint blocks it).
- Locators live in Page Objects under `tests/ui/pages/`, not inside spec files.

## Waiting and assertions
- **No hard waits.** Never use `page.waitForTimeout()` or `setTimeout` in tests.
- Use web-first assertions that retry: `await expect(locator).toHaveText(...)`. Do not read `.textContent()` and compare it by hand.
- For API state that changes over time, use `expect.poll(...)`.

## Fixtures and test data
- Import `test` and `expect` from `tests/support/fixtures.ts`, not from `@playwright/test`.
- Use the `testData` fixture and the builders in `tests/support/factory.ts`. Every test creates its own users and accounts and the fixture cleans them up.
- Do not depend on another test's data or on test order. Tests must be safe to run in parallel.
- UI tests are already logged in through `storageState`. Do not log in through the UI inside a test unless you are testing login.

## Secrets
- **No hardcoded secrets**, passwords, tokens or keys. Read them from environment variables via `tests/support/env.ts`.
- Never commit `.env`. Only `.env.example` with placeholders is allowed (gitleaks runs in CI).

## Money
- Amounts are **integer cents** (`amountCents: 1999`), never floats or strings.

## Tagging
- Tag each test with the `meta('PAY-xxx', 'smoke' | 'regression')` helper from `tests/support/tags.ts`. It adds `@smoke`/`@regression`, the `@PAY-xxx` story tag, and a JUnit `story` property.
- `@smoke` = fast, critical path, runs on every PR. Everything else is `@regression`.

## Before you finish
- Run `npm run lint`, `npm run typecheck` and `npm test`. Do not leave `test.only` or `test.skip` in the code.
