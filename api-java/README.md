# api-java: REST Assured vs Karate

The same key API checks as `tests/api/`, written two ways so the frameworks can be compared side by side.
Needs Java 21+ and Maven. The demo app must be running (`npm start` in the repo root) with the same `DEMO_PASSWORD` in your environment.

```bash
export DEMO_PASSWORD=...        # same value the app was started with
mvn test                        # runs REST Assured (JUnit 5) and Karate
```

| Check | REST Assured (`RestAssuredApiTest.java`) | Karate (`src/test/resources/karate/*.feature`) |
|---|---|---|
| Login 200 + token | yes | `login.feature` |
| 401 vs 403 | yes | `accounts.feature` |
| JSON schema | `matchesJsonSchemaInClasspath` with JSON Schema files | inline `match response == {...}` fuzzy matching |
| Idempotent duplicate POST | yes | `transfers.feature` |
| Insufficient funds / invalid amount | yes | `transfers.feature` (Scenario Outline with an Examples table) |

## Comparing them
- **REST Assured:** plain Java. Full IDE support, debugging, reuse of helper classes, good for developers and for logic-heavy setup. More boilerplate.
- **Karate:** Gherkin-like DSL, no Java needed for most tests, readable by non-programmers, data tables built in. Less flexible when logic gets complex, and its own JS/DSL to learn.
- Both run under JUnit 5 and Surefire, so reports and CI are the same (`target/surefire-reports`).

Note: these tests use the seeded fake users (alice, bob) and small amounts, because the Java side has no direct database access. The Playwright suite creates isolated data per test instead.
