# Investment Payments Quality Lab

> **Demo system. Fake data only.** Every user, account and balance here is invented. This is a portfolio project showing how I would run quality engineering for a payments product as a Senior Software Engineer in Test. It is not a real financial service and must not be used with real data or real credentials.

## What is in here
A small payments app (login, balances, money transfers) and the test engineering around it:

- **Playwright + TypeScript** UI and API tests (Page Objects, fixtures, storageState, schema checks, idempotency tests)
- **REST Assured + Karate** versions of the key API checks, to compare the frameworks
- **CI** in GitHub Actions *and* Jenkins (smoke on every PR, full regression nightly), JUnit XML + HTML reports
- **Quality guardrails:** ESLint for Playwright best practices, gitleaks secret scanning, Copilot instructions
- **Docs:** test strategy, generated traceability matrix, release readiness and bug report templates

## Architecture

```mermaid
flowchart LR
  subgraph Tests
    UI["Playwright UI tests<br/>(Page Objects, storageState)"]
    API["Playwright API tests<br/>(APIRequestContext, ajv)"]
    JAVA["api-java<br/>REST Assured + Karate"]
    DATA["Test data layer<br/>factory + SQL helpers"]
  end
  subgraph App["Demo app (Node + Express)"]
    HTML["HTML UI<br/>login / balance / transfer"]
    ROUTES["REST API<br/>/auth /accounts /transfers"]
    DB[("SQLite<br/>integer cents")]
  end
  UI -->|browser| HTML
  HTML -->|fetch + JWT| ROUTES
  API -->|HTTP| ROUTES
  JAVA -->|HTTP| ROUTES
  ROUTES --> DB
  DATA -->|"insert / query / clean up"| DB
  UI --> DATA
  API --> DATA
  subgraph CI["CI"]
    GHA["GitHub Actions<br/>PR smoke + nightly"]
    JEN["Jenkinsfile"]
  end
  CI -->|runs| Tests
  CI --> REP["HTML + JUnit XML reports"]
```

## The demo app

| Endpoint | Behaviour |
|---|---|
| `POST /auth/login` | username + password -> JWT (15 min) |
| `GET /accounts` | the caller's own accounts |
| `GET /accounts/:id` | owner only. No token -> **401**. Someone else's account -> **403**. Unknown -> 404 |
| `POST /transfers` | needs `Idempotency-Key` header. Body `{fromAccountId, toAccountId, amountCents}`. Integer cents only, insufficient funds -> 422, daily limit ($10,000) -> 422. Same key + same body replays the original response (one transfer only); same key + different body -> 409 |
| `GET /transfers/:id` | `PENDING` for ~2 seconds, then `PAID` |

UI pages: `/login.html`, `/account.html`, `/transfer.html` (the status shows Pending then Paid).
Seeded fake users: `alice` and `bob`. Their password is whatever you set as `DEMO_PASSWORD`.

## Run it locally

Requirements: Node 22+ (uses the built-in `node:sqlite`; it prints an "experimental" warning, which is harmless). Java 21 + Maven only for `api-java`.

```bash
npm ci
npx playwright install chromium
cp .env.example .env            # then put your own made-up values in .env (never commit it)

npm start                       # demo app on http://localhost:3100  (optional: tests start it for you)

npm test                        # everything: UI + API
npm run test:smoke              # only @smoke
npm run test:regression         # only @regression
npm run test:ui                 # UI project only
npm run test:api                # API project only
npm run report                  # open the HTML report
npm run lint && npm run typecheck
npm run traceability            # regenerate docs/traceability.md
npm run db:reset                # delete the local SQLite files (do this if you change DEMO_PASSWORD)
```

Java API suites (the app must be running with the same `DEMO_PASSWORD`):

```bash
npm start &                      # terminal 1
export DEMO_PASSWORD=...         # same value as in .env
mvn -f api-java/pom.xml test     # terminal 2
```

Reports are written to `playwright-report/` (HTML), `test-results/junit.xml` (JUnit, for CI and Xray) and traces under `test-results/` for retried tests.

## Repo map

| Folder / file | Purpose |
|---|---|
| `app/` | Demo app: Express routes, SQLite schema, seed data, static HTML UI |
| `tests/ui/` | Playwright UI tests and Page Objects (`pages/`), login setup |
| `tests/api/` | Playwright API tests |
| `tests/support/` | Fixtures, test-data factory, DB helpers, JSON schemas, tag helper, env config |
| `api-java/` | Maven project: REST Assured (JUnit 5) and Karate versions of the key API checks |
| `docs/` | Test strategy, traceability, release readiness, bug report, AI review log templates |
| `scripts/` | `traceability.ts`: builds the story-to-test matrix from the test list |
| `.github/` | GitHub Actions workflows and Copilot instructions |
| `Jenkinsfile` | Same pipeline for Jenkins |

## Job requirement -> where it is shown

The left column lists typical Senior SDET requirements for a financial services firm; adjust the wording to match the real job description.

| Requirement | Where it is shown |
|---|---|
| UI test automation with Playwright + TypeScript | `tests/ui/`, `playwright.config.ts` |
| Page Object Model, fixtures, maintainable framework design | `tests/ui/pages/`, `tests/support/fixtures.ts` |
| Reliable tests: no flakiness, no hard waits, parallel runs | web-first assertions, `expect.poll`, `fullyParallel`, isolated data, ESLint ban on `waitForTimeout` (`eslint.config.mjs`) |
| Login reuse / authentication handling | `tests/ui/auth.setup.ts` (storageState), `tests/api/accounts.api.spec.ts` (401 vs 403) |
| Mocking / network control | `tests/ui/mocked-backend.spec.ts` (`page.route`) |
| Debuggability | trace on first retry, screenshots on failure, HTML report (`playwright.config.ts`) |
| API testing: status, schema, headers, timing | `tests/api/*.api.spec.ts`, `tests/support/schemas.ts` (ajv) |
| Payments domain risks: idempotency, limits, money precision | `tests/api/transfers.api.spec.ts`, `app/routes/transfers.ts`, [test strategy](docs/test-strategy.md) |
| Security basics: authN/authZ, IDOR, no user enumeration | 401/403 tests, identical login errors, `.gitleaks.toml` |
| REST Assured | `api-java/src/test/java/lab/payments/RestAssuredApiTest.java` |
| Karate | `api-java/src/test/resources/karate/*.feature` |
| Test data management | `tests/support/factory.ts`, `tests/support/db.ts` (builders, SQL seed, query helpers, cleanup) |
| CI/CD: GitHub Actions | `.github/workflows/pr-smoke.yml`, `nightly-regression.yml` |
| CI/CD: Jenkins | `Jenkinsfile` |
| Test reporting (HTML, JUnit XML) | `playwright-report/`, `test-results/junit.xml`, uploaded as CI artifacts |
| Secrets handling | env vars only (`app/config.ts`, `tests/support/env.ts`, CI secrets), gitleaks in CI |
| Static analysis / code quality for tests | ESLint + `eslint-plugin-playwright`, `tsc` in CI |
| Test strategy, risk-based testing, test pyramid | [docs/test-strategy.md](docs/test-strategy.md) |
| Traceability to Jira/Xray | [docs/traceability.md](docs/traceability.md), story tags + JUnit `story` property |
| Release readiness, defect reporting | [release template](docs/release-readiness-template.md), [bug template](docs/bug-report-template.md) |
| Responsible use of AI tooling | `.github/copilot-instructions.md`, [docs/ai-review-log.md](docs/ai-review-log.md) (template for human review notes) |

## CI setup

GitHub Actions needs two repository secrets: `JWT_SECRET` and `DEMO_PASSWORD` (any made-up values). Jenkins needs two "Secret text" credentials with IDs `jwt-secret` and `demo-password`. The Jenkinsfile has not been run on a live Jenkins server in this repo; GitHub Actions is the pipeline verified here.

## Known limits
Demo-grade on purpose: JWT stored in localStorage, no rate limiting, one currency, SQLite, Chromium only. See "Out of scope" in the [test strategy](docs/test-strategy.md).
