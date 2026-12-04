# Test strategy

> Demo system, fake data only. This is how I would approach quality for a payments product, scaled down to this repo.

## 1. Test pyramid

```
            /\
           /UI\        few: critical user journeys through a real browser (Playwright)
          /----\
         / API  \      many: business rules, auth, money, idempotency (Playwright APIRequestContext, REST Assured, Karate)
        /--------\
       /   Unit   \    most: pure logic (amount parsing, limit maths). In a real codebase these live with the developers.
      /------------\
```

| Layer | What it proves | Speed | In this repo |
|---|---|---|---|
| Unit | One function is right | ms | Not included: the app is small and its logic is covered at API level. A real service would have unit tests on money and limit calculations. |
| API | Rules, status codes, schemas, security | ~0.5 s/test | `tests/api/` (Playwright), `api-java/` (REST Assured + Karate) |
| UI | The user can complete a journey | ~2 s/test | `tests/ui/` |

**Rule of thumb:** test every rule once at the lowest layer that can see it. The UI suite only checks that screens are wired to the API correctly, so it stays small and stable. For example, "insufficient funds" is fully covered by an API test, and the UI has one test that the error is shown.

## 2. Risk-based priorities for payments

Risk = how likely it fails x how bad it is when it does. Highest first:

| # | Risk | Impact | Where covered | Tag |
|---|---|---|---|---|
| 1 | **Double payment** on retry or double click (idempotency) | Customer loses money; regulatory complaint | `Idempotency` tests, including parallel duplicates | @smoke + @regression, PAY-114 |
| 2 | **Wrong amount** from float rounding | Money created or lost | Integer-cents checks, invalid amount tests (10.5, "100", 0, -1) | PAY-112 |
| 3 | **Access to another customer's data** (IDOR / broken access control) | Privacy breach | 401 vs 403 tests on accounts and transfers | @smoke, PAY-103 |
| 4 | **Overdraft** / insufficient funds not enforced | Negative balances | Insufficient funds + exact-balance boundary | PAY-111 |
| 5 | **Daily limit bypass** | Fraud exposure | Limit boundary (exact limit OK, +1 cent rejected), history counts | PAY-115 |
| 6 | **Money moves but the user sees a failure** (or the reverse) | Support calls, duplicate retries | Mocked 503 / slow backend UI tests | PAY-113 |
| 7 | Login problems, user enumeration | Lockout; info leak | Login tests, identical error for unknown user vs wrong password | PAY-101 |
| 8 | Cosmetic / layout | Low | Not automated here | - |

## 3. What runs when

| Trigger | Suite | Goal | Target time |
|---|---|---|---|
| Every pull request | `@smoke` (11 tests) + lint + typecheck + gitleaks | Fast feedback, block obviously broken changes | under 5 min |
| Nightly (03:00 UTC) | Everything: Playwright UI + API, Java API suites | Catch what smoke skips; trend over time | under 20 min |
| Before release | Nightly result + [release readiness checklist](release-readiness-template.md) | Go / no-go decision | - |

## 4. Principles

- **Isolated data.** Each test builds its own users and accounts (`tests/support/factory.ts`) and removes them afterwards. That is what makes parallel runs and retries safe.
- **No hard waits.** Web-first assertions and `expect.poll` retry until true or time out. ESLint bans `waitForTimeout`.
- **Stable locators.** Role and test-id locators follow what the user sees and survive CSS refactors.
- **Flakiness policy.** One retry locally, two in CI, with a trace on the first retry. A test that needs a retry to pass is a bug to fix, not a pass to celebrate.
- **Secrets.** Only from environment variables / CI secret store. gitleaks scans every PR.
- **Traceability.** Every test links to a story ID. `docs/traceability.md` is generated from the code, so it cannot go stale. JUnit XML carries the story as a property for Xray.

## 5. Out of scope in this demo (and what I'd add in a real project)

- Performance and load testing (k6/Gatling) on the transfer endpoint.
- Contract testing (Pact) between the UI/mobile clients and the API.
- Security testing beyond access control: DAST scans, rate limiting and lockout tests.
- Accessibility checks (axe) in the UI suite.
- Cross-browser runs (only Chromium here) and visual regression.
- Real database migrations and reconciliation checks between ledger and transfers.
- Time-based tests (the daily limit rolls over at 00:00 UTC) with a controllable clock.
