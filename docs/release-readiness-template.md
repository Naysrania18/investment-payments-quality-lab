# Release readiness: <release / version>

| | |
|---|---|
| Release | <name / version> |
| Target date | <YYYY-MM-DD> |
| Prepared by | <name> |
| Decision | GO / NO-GO / GO WITH RISKS |

## 1. Scope
- Stories included: <PAY-xxx, PAY-yyy>
- Out of scope / deferred: <...>

## 2. Test results

| Suite | Run (link) | Total | Passed | Failed | Flaky (passed on retry) | Verdict |
|---|---|---|---|---|---|---|
| PR smoke | <CI link> | | | | | |
| Nightly regression (UI + API) | <CI link> | | | | | |
| Java API (REST Assured + Karate) | <CI link> | | | | | |
| Manual / exploratory | <notes> | | | | | |

## 3. Coverage of risks
Refer to the risk list in [test-strategy.md](test-strategy.md). One line per top risk.

| Risk | Covered by | Result |
|---|---|---|
| Double payment (idempotency) | | |
| Amount handling (integer cents) | | |
| Access control (401/403) | | |
| Insufficient funds | | |
| Daily limit | | |

## 4. Open defects

| ID | Severity | Summary | Workaround | Accepted by |
|---|---|---|---|---|
| | | | | |

Exit criteria: no open Critical/High defects, unless explicitly accepted above.

## 5. Checklist
- [ ] All stories in scope have passing tests (see [traceability.md](traceability.md))
- [ ] Smoke and nightly regression green on the release commit
- [ ] No unexplained flaky tests added this release
- [ ] Secret scan (gitleaks) clean
- [ ] Database migrations tested on a copy of production-like data
- [ ] Rollback plan written and tested
- [ ] Monitoring and alerts in place for transfers (error rate, latency, duplicate rate)
- [ ] Release notes written

## 6. Risks and mitigations
| Risk | Likelihood | Impact | Mitigation / owner |
|---|---|---|---|
| | | | |

## 7. Sign-off
| Role | Name | Decision | Date |
|---|---|---|---|
| QA / SDET | | | |
| Engineering | | | |
| Product | | | |
